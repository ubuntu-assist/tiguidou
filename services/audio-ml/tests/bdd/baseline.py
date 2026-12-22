"""Undefined-scenario baseline for the Python BDD runner (docs/04).

Same rules as the TypeScript runner (packages/test-support/src/bdd/baseline.ts). The baseline lists scenarios
allowed to be undefined and can only shrink. A run fails on an ambiguous or failing step, on an undefined
scenario that is not listed, on a listed scenario that is now defined, and on stale entries.
"""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

ScenarioStatus = Literal["passed", "skipped", "undefined", "ambiguous", "failed"]

_SEVERITY: dict[ScenarioStatus, int] = {
    "passed": 0,
    "skipped": 1,
    "undefined": 2,
    "ambiguous": 3,
    "failed": 4,
}


def worst_status(a: ScenarioStatus, b: ScenarioStatus) -> ScenarioStatus:
    """A scenario outline yields one result per example; the scenario takes the worst status."""
    return b if _SEVERITY[b] > _SEVERITY[a] else a


def scenario_key(feature_path: str, scenario_name: str) -> str:
    """'analyse-audio.feature: Les pauses longues sont comptées' (stable across line moves)."""
    return f"{Path(feature_path).name}: {scenario_name}"


def parse_baseline(text: str) -> set[str]:
    lines = (line.strip() for line in text.splitlines())
    return {line for line in lines if line and not line.startswith("#")}


def format_baseline(keys: Iterable[str], header: str) -> str:
    return header.rstrip("\n") + "\n" + "".join(f"{key}\n" for key in sorted(keys))


@dataclass(frozen=True)
class Verdict:
    problems: list[str]
    allowed_undefined: int


def judge_against_baseline(results: Mapping[str, ScenarioStatus], baseline: set[str]) -> Verdict:
    problems: list[str] = []
    allowed = 0
    for key, status in results.items():
        listed = key in baseline
        if status == "ambiguous":
            problems.append(f"Ambiguous step: {key}")
        elif status == "failed":
            problems.append(f"Failed: {key}")
        elif status == "undefined":
            if listed:
                allowed += 1
            else:
                problems.append(f"Undefined and not in the baseline: {key}")
        elif listed:
            problems.append(f"Now defined, remove it from the baseline: {key}")
    problems.extend(
        f"Stale baseline entry (no such scenario in this run): {key}"
        for key in sorted(baseline - results.keys())
    )
    return Verdict(problems=problems, allowed_undefined=allowed)
