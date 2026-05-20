import os
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlsplit
from uuid import uuid4

import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from supabase import Client, create_client

ROOT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(ROOT_DIR / ".env.local")


def get_supabase_client() -> Client:
    supabase_url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    service_role_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")

    if not supabase_url or not service_role_key:
        raise RuntimeError(
            "Missing NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local."
        )

    return create_client(supabase_url, service_role_key)


def get_database_url() -> str:
    database_url = os.environ.get("DIRECT_URL") or os.environ.get("DATABASE_URL")

    if not database_url:
        raise RuntimeError("Missing DIRECT_URL or DATABASE_URL in .env.local.")

    return database_url


def get_postgres_connection_params() -> dict[str, Any]:
    parsed_url = urlsplit(get_database_url())
    query = parse_qs(parsed_url.query)
    host = parsed_url.hostname
    params: dict[str, Any] = {
        "dbname": parsed_url.path.lstrip("/") or "postgres",
        "user": unquote(parsed_url.username or ""),
        "password": unquote(parsed_url.password or ""),
        "host": host,
        "port": parsed_url.port or 5432,
    }

    sslmode = query.get("sslmode", [None])[0]
    if sslmode:
        params["sslmode"] = sslmode
    elif host and host not in {"localhost", "127.0.0.1"}:
        params["sslmode"] = "require"

    return params


def has_supabase_rest_config() -> bool:
    return bool(
        os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
        and (os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY"))
    )


def _normalize_transaction(record: dict[str, Any]) -> dict[str, Any]:
    return {
        "voter_token": record["voterToken"],
        "candidate_id": record["candidateId"],
        "election_id": record["electionId"],
        "timestamp": record.get("timestamp"),
    }


def _load_chain_with_supabase_rest() -> list[dict[str, Any]]:
    client = get_supabase_client()
    blocks_response = client.table("Block").select("*").order("index").execute()
    transactions_response = client.table("Transaction").select("*").execute()

    transactions_by_block_id: dict[str, list[dict[str, Any]]] = {}
    for transaction in transactions_response.data or []:
        block_id = transaction["blockId"]
        transactions_by_block_id.setdefault(block_id, []).append(_normalize_transaction(transaction))

    blocks: list[dict[str, Any]] = []
    for block in blocks_response.data or []:
        blocks.append(
            {
                "index": block["index"],
                "timestamp": block["timestamp"],
                "previous_hash": block["previousHash"],
                "hash": block["hash"],
                "nonce": block["nonce"],
                "transactions": transactions_by_block_id.get(block["id"], []),
            }
        )

    return blocks


def _load_chain_with_postgres() -> list[dict[str, Any]]:
    with psycopg.connect(**get_postgres_connection_params(), row_factory=dict_row) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT id, index, timestamp, "previousHash", hash, nonce
                FROM "Block"
                ORDER BY index ASC
                """
            )
            block_records = cursor.fetchall()

            cursor.execute(
                """
                SELECT id, "voterToken", "candidateId", "electionId", timestamp, "blockId"
                FROM "Transaction"
                ORDER BY timestamp ASC
                """
            )
            transaction_records = cursor.fetchall()

    transactions_by_block_id: dict[str, list[dict[str, Any]]] = {}
    for transaction in transaction_records:
        block_id = transaction["blockId"]
        transactions_by_block_id.setdefault(block_id, []).append(_normalize_transaction(transaction))

    return [
        {
            "index": block["index"],
            "timestamp": block["timestamp"],
            "previous_hash": block["previousHash"],
            "hash": block["hash"],
            "nonce": block["nonce"],
            "transactions": transactions_by_block_id.get(block["id"], []),
        }
        for block in block_records
    ]


def load_chain() -> list[dict[str, Any]]:
    if has_supabase_rest_config():
        return _load_chain_with_supabase_rest()

    return _load_chain_with_postgres()


def _save_block_with_supabase_rest(block: dict[str, Any]) -> dict[str, Any]:
    client = get_supabase_client()
    block_id = uuid4().hex

    block_record = {
        "id": block_id,
        "index": block["index"],
        "timestamp": block["timestamp"],
        "previousHash": block["previous_hash"],
        "hash": block["hash"],
        "nonce": block["nonce"],
    }

    client.table("Block").insert(block_record).execute()

    transaction_records = []
    for transaction in block["transactions"]:
        transaction_records.append(
            {
                "id": uuid4().hex,
                "voterToken": transaction["voter_token"],
                "candidateId": transaction["candidate_id"],
                "electionId": transaction["election_id"],
                "timestamp": transaction["timestamp"],
                "blockId": block_id,
            }
        )

    if transaction_records:
        client.table("Transaction").insert(transaction_records).execute()

    return {**block_record, "transactions": transaction_records}


def _save_block_with_postgres(block: dict[str, Any]) -> dict[str, Any]:
    block_id = uuid4().hex
    block_record = {
        "id": block_id,
        "index": block["index"],
        "timestamp": block["timestamp"],
        "previousHash": block["previous_hash"],
        "hash": block["hash"],
        "nonce": block["nonce"],
    }

    transaction_records = [
        {
            "id": uuid4().hex,
            "voterToken": transaction["voter_token"],
            "candidateId": transaction["candidate_id"],
            "electionId": transaction["election_id"],
            "timestamp": transaction["timestamp"],
            "blockId": block_id,
        }
        for transaction in block["transactions"]
    ]

    with psycopg.connect(**get_postgres_connection_params()) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO "Block" (id, index, timestamp, "previousHash", hash, nonce)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    block_record["id"],
                    block_record["index"],
                    block_record["timestamp"],
                    block_record["previousHash"],
                    block_record["hash"],
                    block_record["nonce"],
                ),
            )

            for transaction_record in transaction_records:
                cursor.execute(
                    """
                    INSERT INTO "Transaction"
                      (id, "voterToken", "candidateId", "electionId", timestamp, "blockId")
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (
                        transaction_record["id"],
                        transaction_record["voterToken"],
                        transaction_record["candidateId"],
                        transaction_record["electionId"],
                        transaction_record["timestamp"],
                        transaction_record["blockId"],
                    ),
                )

        connection.commit()

    return {**block_record, "transactions": transaction_records}


def save_block(block: dict[str, Any]) -> dict[str, Any]:
    if has_supabase_rest_config():
        return _save_block_with_supabase_rest(block)

    return _save_block_with_postgres(block)
