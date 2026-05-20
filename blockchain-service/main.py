import os
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from blockchain import Blockchain
from database import load_chain, save_block
from models import (
    ChainValidationResponse,
    HealthResponse,
    MineRequest,
    MineResponse,
    ResultsResponse,
    TamperResponse,
    VoteRequest,
    VoteResponse,
)


def create_blockchain() -> tuple[Blockchain, str | None]:
    try:
        return Blockchain(load_chain()), None
    except Exception as error:
        return Blockchain(), str(error)


def get_cors_origins() -> list[str]:
    configured_origins = os.environ.get("FRONTEND_ORIGINS")
    if configured_origins:
        return [origin.strip() for origin in configured_origins.split(",") if origin.strip()]

    return ["http://localhost:3000", "http://127.0.0.1:3000"]


blockchain, startup_persistence_error = create_blockchain()

app = FastAPI(title="VoteChain Blockchain Service")
app.state.persistence_error = startup_persistence_error

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    persistence = "connected" if app.state.persistence_error is None else "memory-only"
    return HealthResponse(status="ok", service="blockchain", persistence=persistence)


@app.post("/api/vote", response_model=VoteResponse)
def submit_vote(vote: VoteRequest) -> VoteResponse:
    transaction = blockchain.add_transaction(
        voter_token=vote.voter_token,
        candidate_id=vote.candidate_id,
        election_id=vote.election_id,
    )

    return VoteResponse(
        message="Vote transaction added to pending pool.",
        pending_transactions=len(blockchain.pending_transactions),
        transaction=transaction,
    )


@app.post("/api/mine", response_model=MineResponse)
def mine_pending_transactions(request: MineRequest | None = None) -> MineResponse:
    difficulty = request.difficulty if request else 4

    try:
        mined_block = blockchain.mine_block(difficulty=difficulty)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    block_payload = mined_block.to_dict()

    try:
        save_block(block_payload)
        app.state.persistence_error = None
        return MineResponse(message="Block mined and persisted.", persisted=True, block=block_payload)
    except Exception as error:
        app.state.persistence_error = str(error)
        return MineResponse(
            message="Block mined in memory, but persistence failed.",
            persisted=False,
            block=block_payload,
            persistence_error=str(error),
        )


@app.get("/api/chain", response_model=list[dict[str, Any]])
def get_chain() -> list[dict[str, Any]]:
    return blockchain.get_chain()


@app.get("/api/chain/validate", response_model=ChainValidationResponse)
def validate_chain(difficulty: int = 0) -> ChainValidationResponse:
    return ChainValidationResponse(**blockchain.validate_chain(difficulty=difficulty))


@app.get("/api/results/{election_id}", response_model=ResultsResponse)
def get_results(election_id: str) -> ResultsResponse:
    return ResultsResponse(election_id=election_id, results=blockchain.get_results(election_id))


@app.post("/api/tamper/{block_index}", response_model=TamperResponse)
def tamper_block(block_index: int) -> TamperResponse:
    if os.environ.get("APP_ENV") == "production":
        raise HTTPException(status_code=403, detail="Tamper endpoint is disabled in production.")

    try:
        block = blockchain.tamper_block(block_index)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error

    return TamperResponse(message="Block was deliberately corrupted.", block=block.to_dict())
