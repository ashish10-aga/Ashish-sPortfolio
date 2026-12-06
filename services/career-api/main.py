"""Hosted model for the career-prediction lab.
Loads the trained pipeline you saved with joblib (see README) and serves POST /predict.
The portfolio calls it when NEXT_PUBLIC_CAREER_API is set; otherwise the lab uses its in-browser demo model."""
import os
from pathlib import Path
import joblib
import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Same mapping as assign_career() in tailored-career-prediction/model_train.py
CAREERS = [
    "Data Analyst, Business Analyst, Project Manager",
    "Software Developer, Engineer, Researcher",
    "Artist, Designer, Scientist, Writer",
    "HR, Product Manager, Customer Success, Teaching",
]
MODEL_PATH = Path(os.getenv("CAREER_MODEL", "career_prediction_model.pkl"))
ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]

app = FastAPI(title="Career prediction model")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["POST", "GET"], allow_headers=["Content-Type"])
model = joblib.load(MODEL_PATH)


class Traits(BaseModel):
    openness: float = Field(ge=1, le=5)
    conscientiousness: float = Field(ge=1, le=5)
    extraversion: float = Field(ge=1, le=5)
    agreeableness: float = Field(ge=1, le=5)
    neuroticism: float = Field(ge=1, le=5)


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/predict")
def predict(t: Traits):
    x = np.array([[t.openness, t.conscientiousness, t.extraversion, t.agreeableness, t.neuroticism]])
    cluster = int(model.predict(x)[0])
    return {"cluster": cluster, "career": CAREERS[cluster]}
