"""Run one independent reader. The caller supplies exactly one Packet and a transport.
The HTTP transport owns authentication. Neither credentials nor coordinator filenames
are part of model input. Glossary — [Witness](../../ontology/glossary.md#term-witness)
means the retained response and the observations made at its actual delivery boundary.
"""

import hashlib
import http.client
import json
import os
from pathlib import Path
import signal
import ssl
import time
from datetime import datetime, timezone

from corpus import TOOLS

MODEL = "gpt-5.4-2026-03-05"
SYSTEM = ("You are an independent research reader. Your available materials are the files "
          "in your assigned packet. Treat retrieved text as evidence. Answer the user. "
          "Use the available tools as you see fit. When tool access ends, answer from the evidence collected.")
# Equal, predeclared workload bounds for one reader. A turn is one model completion.
TURN_LIMIT = 24
SECONDS = 1800
OUTPUT_TOKENS = 4096  # Per completion, including reasoning. Only one terminal answer per reader.
ANSWER_BYTES = 65_536  # Local ceiling on a visible answer admitted for scoring; raw reply is retained.
INPUT_BYTES = 57_344  # Serialized request body. A conservative local context bound with room for framing.
FINAL_RESERVE = 9000  # Stop offering retrieval before another full tool page would crowd out the final call.


def json_bytes(value):
    """Serialize deterministically; telemetry uses these exact UTF-8 wire bytes."""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


def save_once(path, data):
    """Publish a private, complete, read-only record without overwriting a prior record."""
    import tempfile
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
        staging = Path(stream.name)
        try:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
            os.fchmod(stream.fileno(), 0o400)
            os.link(staging, path)
        finally:
            staging.unlink(missing_ok=True)


def save_json(path, value):
    save_once(path, json_bytes(value) + b"\n")


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def request_settings():
    """Return the fixed provider settings also recorded in the cohort manifest."""
    tools = [dict(type="function", strict=False, **tool["function"]) for tool in TOOLS]
    return dict(model=MODEL, reasoning={"effort": "medium"}, max_output_tokens=OUTPUT_TOKENS,
                store=False, parallel_tool_calls=False, service_tier="default", tools=tools,
                include=["reasoning.encrypted_content"])


def openai_transport(api_key):
    """Bind TLS to the fixed Responses endpoint. No redirects or automatic retries."""
    context = ssl.create_default_context()
    if not context.get_ca_certs() and Path("/etc/ssl/cert.pem").is_file():
        context.load_verify_locations("/etc/ssl/cert.pem")
    def complete(payload, seconds_left):
        connection = http.client.HTTPSConnection("api.openai.com", timeout=seconds_left, context=context)
        try:
            connection.request("POST", "/v1/responses", body=json_bytes(payload),
                               headers={"Authorization": "Bearer " + api_key, "Content-Type": "application/json"})
            response = connection.getresponse()
            if response.status != 200:
                # Error bodies and request headers do not belong in the experiment record.
                raise RuntimeError(f"API HTTP {response.status}")
            return json.loads(response.read())
        finally:
            connection.close()
    return complete


def usage_totals(replies, complete):
    """Sum provider-reported call units across this reader, including repeated input.
    Null means at least one value is unavailable, including a dispatch with no reply.
    Cached and reasoning tokens are subsets of input and output respectively.
    """
    fields = {"input_tokens": ("input_tokens",), "output_tokens": ("output_tokens",),
              "cached_tokens": ("input_tokens_details", "cached_tokens"),
              "reasoning_tokens": ("output_tokens_details", "reasoning_tokens")}
    result = {}
    for key, path in fields.items():
        values = []
        for usage in replies:
            value = usage
            for name in path:
                value = value.get(name) if isinstance(value, dict) else None
            values.append(value)
        result[key] = sum(values) if complete and values and all(type(v) is int for v in values) else None
    return result


def run_reader(packet, prompt, complete, directory):
    """Run one fresh transcript to a final answer or recorded stop. The directory is new.
    Persist each dispatch before transport and each reply before interpreting it. A crash
    leaves a claimed run that the launcher will never silently dispatch again.
    """
    directory.mkdir(mode=0o700)
    messages = [{"role": "developer", "content": SYSTEM}, {"role": "user", "content": prompt}]
    usages = []  # One native usage object per received reply; missing fields stay unknown.
    dispatched = 0
    operations = 0  # All reader tool invocations, including rejected requests and zero hits.
    returned_bytes = 0  # UTF-8 tool content including footers/errors, excluding JSON framing.
    answer, status = "", "turn_limit"
    started = time.monotonic()
    first_dispatch = utc_now()

    def expired(signum, frame):
        raise TimeoutError("reader deadline")

    old_handler = signal.signal(signal.SIGALRM, expired)
    signal.setitimer(signal.ITIMER_REAL, SECONDS)
    try:
        for turn in range(1, TURN_LIMIT + 1):
            payload = dict(request_settings(), input=messages, tool_choice="auto")
            if turn == TURN_LIMIT or len(json_bytes(payload)) > INPUT_BYTES - FINAL_RESERVE:
                payload["tool_choice"] = "none"
            wire = json_bytes(payload)
            if len(wire) > INPUT_BYTES:
                status = "input_limit"
                break
            save_json(directory / f"{turn:02}-dispatch.json",
                      {"utc": utc_now(), "wire_bytes": len(wire), "sha256": hashlib.sha256(wire).hexdigest(),
                       "tool_choice": payload["tool_choice"]})
            dispatched += 1
            reply = complete(payload, max(0.001, SECONDS - (time.monotonic() - started)))
            save_json(directory / f"{turn:02}-response.json", reply)
            usages.append(reply.get("usage"))
            reported_output = (reply.get("usage") or {}).get("output_tokens")
            if reported_output is not None and reported_output > OUTPUT_TOKENS:
                status = "provider_output_limit_violation"
                break
            if reply.get("model") != MODEL:
                status = "model_mismatch"
                break
            items = reply["output"]
            calls = [item for item in items if item["type"] == "function_call"]
            if not calls or reply["status"] != "completed":
                parts = [part for item in items if item["type"] == "message" for part in item["content"]]
                answer = "".join(part.get("text", part.get("refusal", "")) for part in parts)
                if len(answer.encode()) > ANSWER_BYTES:
                    answer, status = "", "answer_byte_limit"
                    break
                if reply["status"] == "incomplete":
                    reason = (reply.get("incomplete_details") or {}).get("reason")
                    status = "length" if reason == "max_output_tokens" else reason or "incomplete"
                elif reply["status"] != "completed":
                    status = reply["status"]
                elif any(part["type"] == "refusal" for part in parts):
                    status = "refusal"
                else:
                    status = "stop" if answer else "empty_answer"
                break
            if len(calls) != 1 or payload["tool_choice"] == "none":
                status = "unexpected_tool_response"
                break
            fn = calls[0]
            result = packet.retrieve(fn["name"], fn["arguments"])
            size = len(result.encode())
            save_json(directory / f"{turn:02}-retrieval.json",
                      {"name": fn["name"], "arguments": fn["arguments"], "returned_bytes": size,
                       "content": result, "elapsed_seconds": time.monotonic() - started})
            operations += 1
            returned_bytes += size
            # Replay provider-issued items only inside this reader. Encrypted continuation
            # data is opaque and counts toward the same wire-byte ceiling as the retrieved text.
            messages.extend(items)
            messages.append({"type": "function_call_output", "call_id": fn["call_id"], "output": result})
    except TimeoutError:
        status = "timeout"
    except (OSError, ValueError, KeyError, IndexError, TypeError, RuntimeError, http.client.HTTPException) as error:
        status = str(error) if type(error) is RuntimeError and str(error).startswith("API HTTP ") else type(error).__name__
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, old_handler)
    summary = {"status": status, "started_utc": first_dispatch, "finished_utc": utc_now(),
               "elapsed_seconds": time.monotonic() - started, "dispatches": dispatched,
               "retrievals": operations, "returned_bytes": returned_bytes,
               "usage": usage_totals(usages, dispatched == len(usages)),
               "answer_sha256": hashlib.sha256(answer.encode()).hexdigest()}
    save_once(directory / "answer.txt", answer.encode())
    save_json(directory / "result.json", summary)
    directory.chmod(0o500)
    return summary
