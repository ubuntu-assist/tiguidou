import json
from pathlib import Path

from audio_ml.openapi import main, render_schema


def test_schema_describes_the_health_endpoint() -> None:
    schema = json.loads(render_schema())
    assert schema["info"]["title"] == "Tiguidou audio-ml"
    assert "/health" in schema["paths"]


def test_schema_is_deterministic() -> None:
    assert render_schema() == render_schema()


def test_main_writes_the_schema(tmp_path: Path) -> None:
    output = tmp_path / "openapi.json"
    assert main([str(output)]) == 0
    assert output.read_text(encoding="utf-8") == render_schema()


def test_main_needs_an_output_path() -> None:
    assert main([]) == 2
