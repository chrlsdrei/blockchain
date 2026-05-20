import hashlib
import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

GENESIS_TIMESTAMP = "2026-01-01T00:00:00.000Z"
GENESIS_PREVIOUS_HASH = "0"


def canonical_timestamp(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def utc_now_iso() -> str:
    return canonical_timestamp(datetime.now(timezone.utc))


def normalize_timestamp(value: Any) -> str:
    if isinstance(value, datetime):
        return canonical_timestamp(value)

    if value is None:
        return utc_now_iso()

    timestamp = str(value)
    try:
        parsed_timestamp = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        return canonical_timestamp(parsed_timestamp)
    except ValueError:
        return timestamp


def normalize_transaction(transaction: dict[str, Any]) -> dict[str, Any]:
    return {
        **transaction,
        "timestamp": normalize_timestamp(transaction.get("timestamp")),
    }


@dataclass
class Block:
    index: int
    timestamp: str
    transactions: list[dict[str, Any]]
    previous_hash: str
    nonce: int = 0
    hash: str = field(default="")

    def __post_init__(self) -> None:
        self.timestamp = normalize_timestamp(self.timestamp)
        self.transactions = [normalize_transaction(transaction) for transaction in self.transactions]
        if not self.hash:
            self.hash = self.calculate_hash()

    def calculate_hash(self) -> str:
        block_payload = {
            "index": self.index,
            "timestamp": self.timestamp,
            "transactions": self.transactions,
            "previous_hash": self.previous_hash,
            "nonce": self.nonce,
        }
        encoded_block = json.dumps(block_payload, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(encoded_block.encode("utf-8")).hexdigest()

    def to_dict(self) -> dict[str, Any]:
        return {
            "index": self.index,
            "timestamp": self.timestamp,
            "transactions": self.transactions,
            "previous_hash": self.previous_hash,
            "nonce": self.nonce,
            "hash": self.hash,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Block":
        return cls(
            index=int(data["index"]),
            timestamp=normalize_timestamp(data.get("timestamp")),
            transactions=list(data.get("transactions", [])),
            previous_hash=data.get("previous_hash") or data.get("previousHash") or "",
            nonce=int(data.get("nonce", 0)),
            hash=data.get("hash", ""),
        )


class Blockchain:
    def __init__(self, blocks: list[Block | dict[str, Any]] | None = None) -> None:
        loaded_blocks = [block if isinstance(block, Block) else Block.from_dict(block) for block in blocks or []]
        loaded_blocks.sort(key=lambda block: block.index)

        if loaded_blocks:
            self.chain = self._with_genesis_if_needed(loaded_blocks)
        else:
            self.chain = [self.create_genesis_block()]

        self.pending_transactions: list[dict[str, Any]] = []

    @staticmethod
    def create_genesis_block() -> Block:
        return Block(
            index=0,
            timestamp=GENESIS_TIMESTAMP,
            transactions=[],
            previous_hash=GENESIS_PREVIOUS_HASH,
        )

    def _with_genesis_if_needed(self, blocks: list[Block]) -> list[Block]:
        if blocks[0].index == 0:
            return blocks

        return [self.create_genesis_block(), *blocks]

    def add_transaction(self, voter_token: str, candidate_id: str, election_id: str) -> dict[str, Any]:
        transaction = {
            "voter_token": voter_token,
            "candidate_id": candidate_id,
            "election_id": election_id,
            "timestamp": utc_now_iso(),
        }
        self.pending_transactions.append(transaction)
        return transaction

    def mine_block(self, difficulty: int = 4) -> Block:
        if not self.pending_transactions:
            raise ValueError("Cannot mine a block with no pending transactions.")

        if difficulty < 1:
            raise ValueError("Mining difficulty must be at least 1.")

        previous_block = self.chain[-1]
        new_block = Block(
            index=previous_block.index + 1,
            timestamp=utc_now_iso(),
            transactions=list(self.pending_transactions),
            previous_hash=previous_block.hash,
        )

        target_prefix = "0" * difficulty
        while not new_block.hash.startswith(target_prefix):
            new_block.nonce += 1
            new_block.hash = new_block.calculate_hash()

        self.chain.append(new_block)
        self.pending_transactions.clear()
        return new_block

    def validate_chain(self, difficulty: int = 0) -> dict[str, Any]:
        target_prefix = "0" * difficulty

        for position, block in enumerate(self.chain):
            recalculated_hash = block.calculate_hash()
            if block.hash != recalculated_hash:
                return {
                    "valid": False,
                    "error": "Block hash does not match its contents.",
                    "broken_block_index": block.index,
                }

            if position == 0:
                continue

            previous_block = self.chain[position - 1]
            if block.previous_hash != previous_block.hash:
                return {
                    "valid": False,
                    "error": "Block previous_hash does not match the previous block hash.",
                    "broken_block_index": block.index,
                }

            if difficulty > 0 and not block.hash.startswith(target_prefix):
                return {
                    "valid": False,
                    "error": f"Block hash does not satisfy difficulty {difficulty}.",
                    "broken_block_index": block.index,
                }

        return {"valid": True}

    def get_chain(self) -> list[dict[str, Any]]:
        return [block.to_dict() for block in self.chain]

    def get_results(self, election_id: str) -> dict[str, int]:
        results: dict[str, int] = {}

        for block in self.chain:
            for transaction in block.transactions:
                if transaction.get("election_id") != election_id:
                    continue

                candidate_id = str(transaction["candidate_id"])
                results[candidate_id] = results.get(candidate_id, 0) + 1

        return results

    def tamper_block(self, block_index: int) -> Block:
        for block in self.chain:
            if block.index != block_index:
                continue

            if block.transactions:
                block.transactions[0]["candidate_id"] = "tampered-candidate"
            else:
                block.previous_hash = "tampered-previous-hash"

            return block

        raise ValueError(f"Block {block_index} was not found.")
