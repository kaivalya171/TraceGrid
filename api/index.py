"""Vercel Serverless Function entrypoint for R4C TraceGrid API."""
import os
import sys
from pathlib import Path

# Add project root directory to sys.path so backend imports work seamlessly
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.main import app
