from pydantic import BaseModel, Field


class VoteRequest(BaseModel):
    voter_token: str = Field(..., min_length=1)
    candidate_id: str = Field(..., min_length=1)
    election_id: str = Field(..., min_length=1)


class HealthResponse(BaseModel):
    status: str
    service: str
