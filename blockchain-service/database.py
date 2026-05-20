import os
from pathlib import Path

from dotenv import load_dotenv
from supabase import Client, create_client

ROOT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(ROOT_DIR / ".env.local")
load_dotenv(ROOT_DIR / ".env")


def get_supabase_client() -> Client:
    supabase_url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    service_role_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

    if not supabase_url or not service_role_key:
        raise RuntimeError(
            "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable."
        )

    return create_client(supabase_url, service_role_key)


def load_chain() -> list[dict]:
    """Phase 1 will load persisted Block and Transaction records here."""
    return []


def save_block(block: dict) -> dict:
    """Phase 1 will persist mined blocks and transactions here."""
    return block
