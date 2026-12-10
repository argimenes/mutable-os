"""Exercise the production retrieval, transcript, transport and recording paths with dummy
packets and a scripted provider. No real questions, credentials, answers or network access.
Glossary — [Correctness oracle](../../ontology/glossary.md#term-oracle) here is the
independently specified dummy result checked at the next outbound request.
"""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import corpus
import run_trial as trial
import session


DUMMY_PROMPT = "Inspect the assigned toy catalogue and report its label."
SECRET = "isolated sentinel: ice cream sundae"


def write_fixture_packet(path, label):
    """Create an archive with one common path and one packet-exclusive member."""
    path.parent.mkdir(parents=True)
    with ZipFile(path, "w") as z:
        z.writestr("notes.txt", f"fruit\n{label}\npeach\n")
        z.writestr(label + ".txt", label)
        z.writestr("long.txt", ("🍐" * 2000 + "\n") * 100)


def scripted_reply(message, finish="stop"):
    return {"id": "dummy-response", "model": session.MODEL,
            "status": "completed" if finish == "stop" else "incomplete",
            "incomplete_details": {"reason": "max_output_tokens"} if finish == "length" else None,
            "output": [{"type": "message", "content": [{"type": "output_text", "text": message["content"]}]}],
            "usage": {"input_tokens": 100, "output_tokens": 10,
                      "input_tokens_details": {"cached_tokens": 5},
                      "output_tokens_details": {"reasoning_tokens": 2}}}


def tool_call(name, **args):
    reply = scripted_reply({"content": ""})
    reply["output"] = [{"type": "reasoning", "encrypted_content": "dummy-opaque", "summary": []},
                       {"type": "function_call", "call_id": "dummy-call", "name": name,
                        "arguments": json.dumps(args)}]
    return reply


class ReaderPreflight(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        self.root = Path(self.work.name)
        self.source = self.root / "toy"
        self.out = self.root / "trial"
        packets = {}
        for arm in "ABC":
            path = self.source / arm / "corpus.zip"
            write_fixture_packet(path, f"fruit-{arm}")
            packets[arm] = trial.digest(path.read_bytes())
        (self.source / "reader-prompt.txt").write_text(DUMMY_PROMPT)
        (self.root / "private.txt").write_text(SECRET)
        for variable, value in [("PACKETS", packets), ("PROMPT", trial.digest(DUMMY_PROMPT.encode()))]:
            override = patch.object(trial, variable, value)
            override.start()
            self.addCleanup(override.stop)
        self.packet = corpus.Packet((self.source / "A/corpus.zip").read_bytes(), packets["A"])

    def test_lookup_pagination_and_utf8_bounds(self):
        call = lambda name, **args: self.packet.retrieve(name, json.dumps(args))
        self.assertEqual(call("list", prefix="notes"), "notes.txt")
        self.assertEqual(call("search", query="PEACH"), "notes.txt:3: peach")
        self.assertEqual(call("read", path="notes.txt", start=2, end=2), "2: fruit-A")
        self.assertEqual(call("read", path="notes.txt").splitlines()[-1], "3: peach")
        for name, args in [("read", {"path": "long.txt"}), ("search", {"query": "🍐"})]:
            text = call(name, **args)
            self.assertLessEqual(len(text.encode()), corpus.RESULT_BYTES)
            self.assertIn("line clipped", text)
            self.assertIn("[more:", text)
        self.assertIn("4:", call("read", path="long.txt", start=4))
        self.assertIn("long.txt:4:", call("search", query="🍐", offset=3))
        self.assertEqual(call("list", offset=2), "notes.txt")

    def test_only_assigned_packet_is_addressable(self):
        for path in (str(self.root / "private.txt"), "../private.txt", "sub/../../private.txt",
                     "C:\\private.txt", "private.txt", "fruit-B.txt", "https://example.test"):
            self.assertTrue(self.packet.retrieve("read", json.dumps({"path": path})).startswith("Error:"))
        for name in ("shell", "web_search", "git", "connector", "__dict__"):
            self.assertEqual(self.packet.retrieve(name, "{}"), "Error: unavailable tool.")
        self.assertIn("Error:", self.packet.retrieve("read", '{"path":"notes.txt","packet":"B"}'))
        self.assertEqual(self.packet.retrieve("search", json.dumps({"query": SECRET})), "[no results]")

    def test_frozen_materials_and_assignment_refuse_drift(self):
        self.assertEqual(trial.verify_materials(self.source), DUMMY_PROMPT)
        trial.prepare_assignment(self.out)
        with self.assertRaises(FileExistsError):
            trial.prepare_assignment(self.out)
        plan = trial.read_assignment(self.out)
        self.assertEqual(sorted(r["arm"] for r in plan), list("ABC"))
        self.assertEqual(len(set(r["reader"] for r in plan)), 3)
        prompt = self.source / "reader-prompt.txt"
        prompt.write_text("changed")
        with self.assertRaises(ValueError):
            trial.verify_materials(self.source)
        prompt.write_text(DUMMY_PROMPT)
        (self.source / "B/corpus.zip").write_bytes(b"changed")
        with self.assertRaises(ValueError):
            trial.verify_materials(self.source)
        with patch.object(trial, "SYSTEM", "different settings"):
            with self.assertRaises(ValueError):
                trial.read_assignment(self.out)

    def test_three_stateless_sessions_and_private_telemetry(self):
        trial.prepare_assignment(self.out)
        plan = trial.read_assignment(self.out)
        # The fake TLS endpoint checks the real serialized requests. Nothing leaves this process.
        requests = []
        replies = []

        def request(method, route, body, headers):
            self.assertEqual((method, route), ("POST", "/v1/responses"))
            self.assertEqual(headers["Authorization"], "Bearer unused-dummy-key")
            payload = json.loads(body)
            msgs = payload["input"]
            self.assertNotIn(SECRET.encode(), body)
            self.assertNotIn(b"unused-dummy-key", body)
            self.assertEqual({t["name"] for t in payload["tools"]}, {"list", "search", "read"})
            self.assertFalse(payload["store"])
            self.assertEqual(payload["max_output_tokens"], 4096)
            self.assertEqual(payload["reasoning"]["effort"], "medium")
            self.assertEqual(payload["model"], session.MODEL)
            arm = plan[len(requests) // 5]["arm"]
            requests.append(payload)
            step = (len(msgs) - 2) // 3
            if step:
                self.assertEqual(msgs[-3]["encrypted_content"], "dummy-opaque")
                self.assertEqual(msgs[-2]["call_id"], msgs[-1]["call_id"])
            if step == 0:
                self.assertEqual(msgs, [{"role": "developer", "content": session.SYSTEM},
                                        {"role": "user", "content": DUMMY_PROMPT}])
                reply = tool_call("list", prefix="fruit")
            elif step == 1:
                self.assertEqual(msgs[-1]["output"], f"fruit-{arm}.txt")
                reply = tool_call("search", query="peach")
            elif step == 2:
                self.assertEqual(msgs[-1]["output"], "notes.txt:3: peach")
                reply = tool_call("read", path="notes.txt", start=2, end=2)
            elif step == 3:
                self.assertEqual(msgs[-1]["output"], f"2: fruit-{arm}")
                reply = tool_call("read", path="../private.txt")
            else:
                self.assertTrue(msgs[-1]["output"].startswith("Error:"))
                reply = scripted_reply({"role": "assistant", "content": "Toy catalogue inspected."})
            replies.append(reply)

        with patch("session.http.client.HTTPSConnection") as connect:
            connection = connect.return_value
            connection.request.side_effect = request
            response = connection.getresponse.return_value
            response.status = 200
            response.read.side_effect = lambda: json.dumps(replies[-1]).encode()
            trial.launch_readers(self.source, self.out, DUMMY_PROMPT, session.openai_transport("unused-dummy-key"))
            self.assertEqual(connect.call_count, 15)
            self.assertTrue(all(args.args == ("api.openai.com",) for args in connect.call_args_list))
        for row in plan:
            raw = self.out / "raw" / row["reader"]
            result = json.loads((raw / "result.json").read_text())
            self.assertEqual(result["status"], "stop")
            self.assertEqual(result["usage"], {"input_tokens": 500, "output_tokens": 50,
                                              "cached_tokens": 25, "reasoning_tokens": 10})
            tools = [json.loads(f.read_text()) for f in raw.glob("*retrieval.json")]
            self.assertEqual(result["returned_bytes"], sum(len(t["content"].encode()) for t in tools))
            self.assertEqual((result["retrievals"], result["dispatches"]), (4, 5))
            self.assertGreaterEqual(result["elapsed_seconds"], 0)
            self.assertFalse((raw / "answer.txt").stat().st_mode & 0o222)
            self.assertNotIn(b"unused-dummy-key", b"".join(f.read_bytes() for f in raw.iterdir()))
        # Repeat launch can neither overwrite receipts nor spend on an already claimed session.
        trial.launch_readers(self.source, self.out, DUMMY_PROMPT, lambda *_: self.fail("duplicate dispatch"))
        trial.seal_blinded_copies(self.out)
        self.assertEqual({f.name for f in (self.out / "blinded").iterdir()},
                         {r["reader"] + ".txt" for r in plan})

    def test_final_turn_refuses_tools_and_preserves_partial_output(self):
        with patch.object(session, "TURN_LIMIT", 1):
            def truncated(payload, _):
                self.assertEqual(payload["tool_choice"], "none")
                self.assertEqual(payload["max_output_tokens"], 4096)
                return scripted_reply({"role": "assistant", "content": "Partial"}, "length")
            raw = self.root / "partial"
            self.assertEqual(session.run_reader(self.packet, "dummy", truncated, raw)["status"], "length")
            self.assertEqual((raw / "answer.txt").read_text(), "Partial")
            result = session.run_reader(self.packet, "dummy", lambda *_: tool_call("read", path="notes.txt"),
                                        self.root / "unexpected")
            self.assertEqual((result["status"], result["retrievals"]), ("unexpected_tool_response", 0))

    def test_optional_connection_check_uses_its_own_dummy_material(self):
        def fake_model(payload, _):
            msgs = payload["input"]
            self.assertIn("what blooms", msgs[1]["content"])
            if len(msgs) == 2:
                return tool_call("list")
            if len(msgs) == 5:
                self.assertEqual(msgs[-1]["output"], "orchard.txt")
                return tool_call("search", query="bloom")
            if len(msgs) == 8:
                return tool_call("read", path="orchard.txt")
            self.assertEqual(msgs[-1]["output"], "1: Pear trees bloom here.")
            return scripted_reply({"role": "assistant", "content": "Pear trees."})
        with patch.object(trial, "verify_materials", side_effect=AssertionError("read trial material")):
            trial.check_api_with_dummy(fake_model, self.root / "live-check-fixture")

    def test_over_limit_reply_retained_privately_excluded_from_scoring(self):
        reply = scripted_reply({"role": "assistant", "content": "🍐" * 17000})
        raw = self.root / "oversize"
        result = session.run_reader(self.packet, "dummy", lambda *_: reply, raw)
        self.assertEqual(result["status"], "answer_byte_limit")
        self.assertEqual((raw / "answer.txt").read_text(), "")
        self.assertEqual(json.loads((raw / "01-response.json").read_bytes()), reply)
        reply["usage"]["output_tokens"] = session.OUTPUT_TOKENS + 1
        result = session.run_reader(self.packet, "dummy", lambda *_: reply, self.root / "over-tokens")
        self.assertEqual(result["status"], "provider_output_limit_violation")

    def test_rendering_visits_only_the_page_and_one_lookahead_row(self):
        for available in (100, 1000):
            visited = []
            def rows():
                for i in range(available):
                    visited.append(i)
                    yield "p" * 1400
            text = corpus.page_rows(rows(), 0, "offset")
            self.assertEqual(len(visited), 5)
            self.assertIn("offset=4", text)

    def test_timeout_missing_usage_and_context_limits(self):
        def unavailable(*_):
            raise TimeoutError
        result = session.run_reader(self.packet, "dummy", unavailable, self.root / "timeout")
        self.assertEqual(result["status"], "timeout")
        self.assertTrue(all(v is None for v in result["usage"].values()))
        result = session.run_reader(self.packet, "x" * session.INPUT_BYTES, unavailable, self.root / "full")
        self.assertEqual((result["status"], result["dispatches"]), ("input_limit", 0))


if __name__ == "__main__":
    unittest.main(verbosity=2)
