from typing import Any

from pydantic import BaseModel, Field


class VoteRequest(BaseModel):
    voter_token: str = Field(..., min_length=1)
    candidate_id: str = Field(..., min_length=1)
    election_id: str = Field(..., min_length=1)


class MineRequest(BaseModel):
    difficulty: int = Field(default=4, ge=1, le=6)


class HealthResponse(BaseModel):
    status: str
    service: str
    persistence: str


class VoteResponse(BaseModel):
    message: str
    pending_transactions: int
    transaction: dict[str, Any]


class MineResponse(BaseModel):
    message: str
    persisted: bool
    block: dict[str, Any]
    persistence_error: str | None = None


class ChainValidationResponse(BaseModel):
    valid: bool
    error: str | None = None
    broken_block_index: int | None = None


class ResultsResponse(BaseModel):
    election_id: str
    results: dict[str, int]


class TamperResponse(BaseModel):
    message: str
    block: dict[str, Any]
