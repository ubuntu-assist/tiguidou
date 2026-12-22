"""Writes the service's OpenAPI schema for `pnpm contracts:gen` (ADR-0007).

Usage: python -m audio_ml.openapi <output path>
The output is deterministic (sorted keys, fixed indentation) so CI can tell when the generated client
is stale.
"""

import json
import sys
from pathlib import Path

from audio_ml.main import app


def render_schema() -> str:
    return json.dumps(app.openapi(), indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def main(argv: list[str]) -> int:
    if len(argv) != 1:
        print("usage: python -m audio_ml.openapi <output path>", file=sys.stderr)
        return 2
    Path(argv[0]).write_text(render_schema(), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
