from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Tiguidou audio-ml", version="0.0.0")


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: Literal["audio-ml"]


@app.get("/health")
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="audio-ml")
