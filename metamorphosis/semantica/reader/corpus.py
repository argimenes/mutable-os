"""Reader retrieval boundary. Only the coordinator can supply archive bytes and their digest.
After admission, every operation selects immutable text by member name in this packet.
Glossary — [Authority](../../ontology/glossary.md#term-authority) is the right to
choose the packet. Readers receive only the three functions described in TOOLS.
"""

from hashlib import sha256
from io import BytesIO
from itertools import islice
import json
from pathlib import PureWindowsPath
from types import MappingProxyType
from zipfile import ZipFile


# Trial limits in UTF-8 bytes. Keep room for multiple sources in one reader's context.
RESULT_BYTES = 6000
ROW_BYTES = 1500


def function_schema(name, description, fields, required=()):
    """Describe the same arguments the local dispatcher admits, for every reader."""
    return {"type": "function", "function": {
        "name": name, "description": description, "parameters": {
            "type": "object", "properties": fields, "required": list(required),
            "additionalProperties": False,
        },
    }}


STRING = {"type": "string"}
OFFSET = {"type": "integer", "minimum": 0}
LINE = {"type": "integer", "minimum": 1}
TOOLS = [
    function_schema("list", "List sorted packet paths. Optional literal path prefix and zero-based result offset.",
                    {"prefix": STRING, "offset": OFFSET}),
    function_schema("search", "Find case-insensitive literal text, one result per matching line. Optional path prefix and zero-based result offset.",
                    {"query": STRING, "prefix": STRING, "offset": OFFSET}, ["query"]),
    function_schema("read", "Read an exact packet path. Optional start and end are one-based inclusive line numbers. Follow the next-start footer to read further.",
                    {"path": STRING, "start": LINE, "end": LINE}, ["path"]),
]


def valid_member_name(name):
    """Accept only canonical relative member keys, regardless of the coordinator OS."""
    return (isinstance(name, str) and bool(name) and not PureWindowsPath(name).drive
            and not any(char in name for char in ('\\', '\x00'))
            and all(part not in ('', '.', '..') for part in name.split('/')))


def page_rows(rows, offset, next_field):
    """Render a bounded page. Read at most one extra row after the page fills."""
    result = []
    size = 0
    for index, row in enumerate(rows, offset):
        data = row.encode()
        if len(data) > ROW_BYTES:
            row = data[:ROW_BYTES - 20].decode(errors="ignore") + " …[line clipped]"
        charge = len(row.encode()) + 1
        if size + charge > RESULT_BYTES - 80:
            result.append(f"[more: {next_field}={index}]")
            break
        size += charge
        result.append(row)
    return "\n".join(result) or "[no results]"


class Packet:
    """Index one digest-verified ZIP in memory. No member is extracted or opened by path."""

    def __init__(self, archive, expected_digest):
        if sha256(archive).hexdigest() != expected_digest:
            raise ValueError("packet digest mismatch")
        files = {}
        with ZipFile(BytesIO(archive)) as packet:
            for member in packet.infolist():
                key = member.filename
                if not valid_member_name(key) or key in files:
                    raise ValueError("invalid or duplicate packet member")
                files[key] = tuple(packet.read(member).decode("utf-8").splitlines())
        # Sorted once at admission. Values are tuples of lines in the member's own coordinate space.
        self._files = MappingProxyType(dict(sorted(files.items())))

    def retrieve(self, name, arguments):
        """Dispatch one untrusted JSON call. Both errors and successes are reader-visible text."""
        schema = next((t["function"] for t in TOOLS if t["function"]["name"] == name), None)
        if schema is None:
            return "Error: unavailable tool."
        try:
            args = json.loads(arguments)
            fields = schema["parameters"]["properties"]
            if (not isinstance(args, dict) or args.keys() - fields.keys()
                    or not set(schema["parameters"]["required"]) <= args.keys()):
                raise ValueError
            for key, value in args.items():
                if fields[key]["type"] == "integer":
                    if type(value) is not int or not fields[key]["minimum"] <= value <= 2**31-1:
                        raise ValueError
                elif not isinstance(value, str) or len(value) > 1024:
                    raise ValueError
        except (ValueError, TypeError, RecursionError):
            return "Error: invalid tool arguments."

        if name == "read":
            path = args["path"]
            if not valid_member_name(path) or path not in self._files:
                return "Error: path unavailable in this packet."
            lines = self._files[path]
            start, end = args.get("start", 1), args.get("end", len(lines))
            if "end" in args and end < start:
                return "Error: invalid line range."
            return page_rows((f"{i}: {lines[i-1]}" for i in range(start, min(end, len(lines)) + 1)),
                             start, "start")

        prefix = args.get("prefix", "")
        if prefix and not valid_member_name(prefix.removesuffix("/")):
            return "Error: invalid packet prefix."
        paths = (p for p in self._files if p.startswith(prefix))
        if name == "search":
            query = args["query"].casefold()
            if not query:
                return "Error: empty search query."
            rows = (f"{p}:{i}: {line}" for p in paths for i, line in enumerate(self._files[p], 1)
                    if query in line.casefold())
        else:
            rows = paths
        offset = args.get("offset", 0)
        return page_rows(islice(rows, offset, None), offset, "offset")
