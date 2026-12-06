# Career model API
1. In your tailored-career-prediction project, after training, save the fitted model with `joblib.dump(model, "career_prediction_model.pkl")`
   (the model must take the five trait scores in the order OPN, CSN, EXT, AGR, EST and return a cluster 0 to 3).
2. Put the .pkl file next to main.py, then:  `pip install -r requirements.txt && uvicorn main:app --port 8000`
3. Deploy it anywhere that runs Python (Render, Fly, Railway, Hugging Face Spaces). Set ALLOWED_ORIGINS to your site URL.
4. Set NEXT_PUBLIC_CAREER_API=https://your-service-url in the portfolio. The lab then shows the hosted model next to the demo one.
`train_demo.py` builds a synthetic model so you can test the service before you wire in the real one.
