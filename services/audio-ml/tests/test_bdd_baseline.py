import pytest

from tests.bdd.baseline import (
    ScenarioStatus,
    format_baseline,
    judge_against_baseline,
    parse_baseline,
    scenario_key,
    worst_status,
)


def test_listed_undefined_scenario_is_allowed() -> None:
    verdict = judge_against_baseline({"a": "undefined"}, {"a"})
    assert verdict.problems == []
    assert verdict.allowed_undefined == 1


def test_unlisted_undefined_scenario_is_a_problem() -> None:
    assert judge_against_baseline({"a": "undefined"}, set()).problems == [
        "Undefined and not in the baseline: a"
    ]


@pytest.mark.parametrize("status", ["passed", "skipped"])
def test_listed_scenario_that_is_now_defined_must_leave_the_baseline(
    status: ScenarioStatus,
) -> None:
    assert judge_against_baseline({"a": status}, {"a"}).problems == [
        "Now defined, remove it from the baseline: a"
    ]


@pytest.mark.parametrize(("status", "message"), [("ambiguous", "Ambiguous step: a"), ("failed", "Failed: a")])
def test_ambiguous_or_failed_is_always_a_problem(status: ScenarioStatus, message: str) -> None:
    assert judge_against_baseline({"a": status}, {"a"}).problems == [message]
    assert judge_against_baseline({"a": status}, set()).problems == [message]


def test_stale_entry_is_a_problem() -> None:
    assert judge_against_baseline({}, {"gone"}).problems == [
        "Stale baseline entry (no such scenario in this run): gone"
    ]


def test_helpers() -> None:
    assert scenario_key("/x/features/analyse-audio.feature", "Pauses") == "analyse-audio.feature: Pauses"
    assert worst_status("passed", "undefined") == "undefined"
    assert worst_status("failed", "undefined") == "failed"
    text = format_baseline(["b", "a"], "# header\n")
    assert text == "# header\na\nb\n"
    assert parse_baseline(text + "\n  \n# note\n") == {"a", "b"}
