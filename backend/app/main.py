"""
AI SkillFit — FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from backend.app.core.database import init_db
from backend.app.routers import sessions, admin

app = FastAPI(
    title="AI SkillFit",
    description="AI-powered video assessment for workforce fitment — Karnataka EDCS",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sessions.router, tags=["Interview"])
app.include_router(admin.router, tags=["Admin"])

# Serve uploaded media files
os.makedirs("media", exist_ok=True)
app.mount("/media", StaticFiles(directory="media"), name="media")


@app.on_event("startup")
def startup():
    init_db()


@app.get("/health")
def health():
    return {"status": "ok", "service": "AI SkillFit"}
