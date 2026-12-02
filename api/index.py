"""Pintu masuk backend di Vercel: FastAPI yang sama dengan backend/main.py, memakai model ONNX."""
import os
import sys

AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
os.environ.setdefault("MODEL_PATH", os.path.join(AKAR, "deploy", "siaga.onnx"))
sys.path.insert(0, os.path.join(AKAR, "backend"))

from main import app  # noqa: E402,F401
