"""Collects every scenario in /features; conftest.py keeps only the @py ones (docs/04)."""

from pathlib import Path

from pytest_bdd import scenarios

FEATURES = Path(__file__).resolve().parents[4] / "features"

scenarios(str(FEATURES))
