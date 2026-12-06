"""Builds a synthetic stand-in model with the same pipeline shape (StandardScaler -> KMeans k=4) for testing the API."""
import joblib, numpy as np
from sklearn.cluster import KMeans
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(7)
X = np.clip(rng.normal([3.4, 3.2, 3.0, 3.7, 2.9], [0.8, 0.8, 0.9, 0.7, 0.9], (800, 5)), 1, 5)
joblib.dump(make_pipeline(StandardScaler(), KMeans(n_clusters=4, n_init=10, random_state=0)).fit(X), "career_prediction_model.pkl")
