"""pytest-bdd harness: binds only @py scenarios from /features (docs/04, ADR-0007).

Options:
  --bdd-dry-run          match steps without executing them (undefined and ambiguous steps check)
  --bdd-update-baseline  rewrite undefined-baseline.txt with the scenarios that are undefined now

pytest-bdd has no dry run and no ambiguity check of its own. The dry run uses its step lookup
(`find_fixturedefs_for_step`, an internal of pytest-bdd 9.0.1, pinned): zero matching step definitions means
undefined, more than one means ambiguous.
"""

from collections import defaultdict
from collections.abc import Generator
from pathlib import Path
from typing import Any, cast

import pytest
from pytest_bdd.exceptions import StepDefinitionNotFoundError
from pytest_bdd.parser import Feature, Scenario, ScenarioTemplate, Step
from pytest_bdd.scenario import find_fixturedefs_for_step, scenario_wrapper_template_registry

from tests.bdd.baseline import (
    ScenarioStatus,
    format_baseline,
    judge_against_baseline,
    parse_baseline,
    scenario_key,
    worst_status,
)

BASELINE_PATH = Path(__file__).with_name("undefined-baseline.txt")
BASELINE_HEADER = """\
# @py scenarios that are allowed to be undefined (not implemented yet).
# One "<feature file>: <scenario name>" per line. This list may only shrink: when you implement a scenario,
# remove its line. Rewrite it with: pnpm test:bdd:py:check --bdd-update-baseline (then review the diff).
"""
# Scenarios bound here carry @py; these tags exclude a scenario from the default run (same as cucumber.mjs).
EXCLUDED_TAGS = {"wip", "ui", "contract", "slow", "mobile"}
# Every tag used in /features, registered so pytest does not warn about unknown marks (docs/04 § Tags).
KNOWN_TAGS = {
    "mvp", "v1.x", "diagnostic", "oral", "ecrit", "paiement", "auth", "partage", "conformite", "calibration",
    "progression", "specs", "faible-connexion", "ui", "py", "mobile", "wip", "contract", "slow", "ia",
}  # fmt: skip

_STATE_KEY = pytest.StashKey[dict[str, Any]]()


def pytest_addoption(parser: pytest.Parser) -> None:
    group = parser.getgroup("tiguidou-bdd")
    group.addoption("--bdd-dry-run", action="store_true", help="match steps without executing them")
    group.addoption("--bdd-update-baseline", action="store_true", help="rewrite the undefined baseline")


def pytest_configure(config: pytest.Config) -> None:
    for tag in sorted(KNOWN_TAGS):
        config.addinivalue_line("markers", f"{tag}: Gherkin tag @{tag}")
    config.stash[_STATE_KEY] = {
        "keys": {},  # nodeid -> scenario key
        "results": {},  # scenario key -> status
        "per_feature": defaultdict(set),  # feature file -> scenario keys
        "runs": defaultdict(int),  # scenario key -> number of examples
    }


def _template_of(item: pytest.Item) -> ScenarioTemplate | None:
    function = getattr(item, "obj", None)
    return scenario_wrapper_template_registry.get(function) if function is not None else None


def _rendered(item: pytest.Item, template: ScenarioTemplate) -> Scenario:
    callspec = getattr(item, "callspec", None)
    example = cast(dict[str, str], callspec.params.get("_pytest_bdd_example", {})) if callspec else {}
    return template.render(example)


def _record(config: pytest.Config, key: str, status: ScenarioStatus) -> None:
    results: dict[str, ScenarioStatus] = config.stash[_STATE_KEY]["results"]
    results[key] = worst_status(results.get(key, "passed"), status)


def pytest_collection_modifyitems(
    session: pytest.Session, config: pytest.Config, items: list[pytest.Item]
) -> None:
    state = config.stash[_STATE_KEY]
    kept: list[pytest.Item] = []
    deselected: list[pytest.Item] = []
    for item in items:
        template = _template_of(item)
        if template is None:
            kept.append(item)
            continue
        tags = set(template.tags) | set(template.feature.tags)
        if "py" not in tags or tags & EXCLUDED_TAGS:
            deselected.append(item)  # bound in TypeScript, or excluded from the default run
            continue
        key = scenario_key(template.feature.filename, template.name)
        state["keys"][item.nodeid] = key
        state["per_feature"][Path(template.feature.filename).name].add(key)
        state["runs"][key] += 1
        kept.append(item)

    if config.getoption("--bdd-dry-run"):
        fixture_manager = session._fixturemanager  # pyright: ignore[reportPrivateUsage]
        for item in kept:
            template = _template_of(item)
            if template is None:
                continue
            key = state["keys"][item.nodeid]
            _record(config, key, "skipped")
            for step in _rendered(item, template).steps:
                matches = list(find_fixturedefs_for_step(step, fixture_manager, item))
                if len(matches) == 0:
                    _record(config, key, "undefined")
                elif len(matches) > 1:
                    _record(config, key, "ambiguous")
        deselected.extend(kept)  # nothing executes in a dry run
        kept = []

    if deselected:
        config.hook.pytest_deselected(items=deselected)
    items[:] = kept


def pytest_bdd_step_func_lookup_error(
    request: pytest.FixtureRequest,
    feature: Feature,
    scenario: Scenario,
    step: Step,
    exception: Exception,
) -> None:
    """An undefined step: allowed (reported as skipped) only if the scenario is in the baseline."""
    key = scenario_key(feature.filename, scenario.name)
    _record(request.config, key, "undefined")
    if key in parse_baseline(BASELINE_PATH.read_text(encoding="utf-8")):
        pytest.skip(f"undefined step (in the baseline): {step.keyword} {step.name}")


@pytest.hookimpl(wrapper=True)
def pytest_runtest_makereport(
    item: pytest.Item, call: pytest.CallInfo[None]
) -> Generator[None, pytest.TestReport, pytest.TestReport]:
    report: pytest.TestReport = yield
    key = item.config.stash[_STATE_KEY]["keys"].get(item.nodeid)
    if key is not None and call.when == "call":
        undefined_step = call.excinfo is not None and call.excinfo.errisinstance(StepDefinitionNotFoundError)
        if report.failed and not undefined_step:  # an undefined step is judged against the baseline instead
            _record(item.config, key, "failed")
        elif report.passed:
            _record(item.config, key, "passed")
    return report


def pytest_sessionfinish(session: pytest.Session, exitstatus: int) -> None:
    config = session.config
    state = config.stash[_STATE_KEY]
    results: dict[str, ScenarioStatus] = state["results"]
    if not state["keys"]:
        return
    dry = config.getoption("--bdd-dry-run")
    lines = [f"\npytest-bdd (Python, @py){', dry run' if dry else ''}: scenarios per feature file"]
    for feature_file in sorted(state["per_feature"]):
        keys = state["per_feature"][feature_file]
        counts: dict[str, int] = defaultdict(int)
        for key in keys:
            counts[results.get(key, "passed")] += 1
        runs = sum(state["runs"][key] for key in keys)
        detail = ", ".join(f"{n} {status}" for status, n in sorted(counts.items()))
        lines.append(f"  {feature_file:34} {len(keys):3} scenarios ({runs} runs): {detail}")

    if config.getoption("--bdd-update-baseline"):
        undefined = [key for key, status in results.items() if status == "undefined"]
        BASELINE_PATH.write_text(format_baseline(undefined, BASELINE_HEADER), encoding="utf-8")
        lines.append(f"\nBaseline rewritten: {len(undefined)} undefined scenarios. Review the diff.")

    verdict = judge_against_baseline(results, parse_baseline(BASELINE_PATH.read_text(encoding="utf-8")))
    lines.append(
        f"\n{len(results)} scenarios: {verdict.allowed_undefined} undefined and listed in the baseline, "
        f"{len(verdict.problems)} problem(s)."
    )
    lines.extend(f"  ✗ {problem}" for problem in verdict.problems)
    reporter = config.pluginmanager.get_plugin("terminalreporter")
    if reporter is not None:
        for line in lines:
            reporter.write_line(line)
    if verdict.problems:
        session.exitstatus = pytest.ExitCode.TESTS_FAILED
    elif dry or exitstatus == pytest.ExitCode.NO_TESTS_COLLECTED:
        session.exitstatus = pytest.ExitCode.OK
