"""
FastAPI ML Prediction Service
Provides insurance claim prediction endpoint
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import joblib
import numpy as np
from typing import List, Optional
import os

app = FastAPI(title="Insurance Claim Prediction API")

# CORS middleware to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model and encoders
MODEL_PATH = os.getenv("MODEL_PATH", "models/model.pkl")
ENCODERS_PATH = os.getenv("ENCODERS_PATH", "models/label_encoders.pkl")
FEATURE_COLS_PATH = os.getenv("FEATURE_COLS_PATH", "models/feature_cols.pkl")

try:
    model = joblib.load(MODEL_PATH)
    label_encoders = joblib.load(ENCODERS_PATH)
    feature_cols = joblib.load(FEATURE_COLS_PATH)
    print("✅ Model and encoders loaded successfully")
except Exception as e:
    print(f"❌ Error loading model: {e}")
    raise

# Request model
class ClaimRequest(BaseModel):
    age: int = Field(..., ge=18, le=100)
    gender: str = Field(..., pattern="^(Male|Female|Other)$")
    policy_type: str = Field(..., pattern="^(Health|Vehicle|Life)$")
    premium_amount: float = Field(..., gt=0)
    claim_amount: float = Field(..., gt=0)
    claim_reason: str = Field(..., pattern="^(Accident|Illness|Repair|Other)$")
    previous_claims_count: int = Field(..., ge=0)
    days_since_policy_start: int = Field(..., ge=0)

# Response model
class ClaimPrediction(BaseModel):
    prediction: str
    probability: float
    risk_flags: List[str]
    agent_message: str

def generate_risk_flags(claim_data: ClaimRequest) -> List[str]:
    """Generate rule-based risk flags"""
    flags = []
    
    # High claim amount compared to premium
    if claim_data.claim_amount > claim_data.premium_amount * 10:
        flags.append("High claim amount compared to premium")
    
    # Multiple previous claims
    if claim_data.previous_claims_count >= 3:
        flags.append("Multiple previous claims")
    
    # New policy high risk
    if claim_data.days_since_policy_start < 30:
        flags.append("New policy high risk")
    
    # Age-related risk for young drivers/claimants
    if claim_data.age < 25 and claim_data.claim_amount > claim_data.premium_amount * 5:
        flags.append("Young claimant with high claim amount")
    
    # High claim amount in absolute terms
    if claim_data.claim_amount > 50000:
        flags.append("Very high absolute claim amount")
    
    return flags

def generate_agent_message(prediction: str, probability: float, risk_flags: List[str]) -> str:
    """Generate human-readable explanation"""
    if prediction == "Approved":
        base_msg = f"This claim is likely to be approved (confidence: {probability:.1%})."
        if not risk_flags:
            base_msg += " No significant risk flags detected."
        else:
            base_msg += f" However, note: {', '.join(risk_flags[:2])}."
    else:
        base_msg = f"This claim is likely to be rejected (confidence: {probability:.1%})."
        if risk_flags:
            base_msg += f" Reasons: {', '.join(risk_flags)}."
        else:
            base_msg += " Based on historical patterns and risk assessment."
    
    return base_msg

@app.get("/")
def root():
    return {"message": "Insurance Claim Prediction API", "status": "operational"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.post("/predict", response_model=ClaimPrediction)
def predict_claim(claim: ClaimRequest):
    """
    Predict insurance claim approval/rejection
    """
    try:
        # Preprocess input data
        input_data = {
            'age': claim.age,
            'gender': claim.gender,
            'policy_type': claim.policy_type,
            'premium_amount': claim.premium_amount,
            'claim_amount': claim.claim_amount,
            'claim_reason': claim.claim_reason,
            'previous_claims_count': claim.previous_claims_count,
            'days_since_policy_start': claim.days_since_policy_start,
        }
        
        # Encode categorical variables
        encoded_data = {}
        for col in feature_cols:
            if col in ['gender', 'policy_type', 'claim_reason']:
                le = label_encoders[col]
                # Handle unseen categories gracefully
                if input_data[col] in le.classes_:
                    encoded_data[col] = le.transform([input_data[col]])[0]
                else:
                    # Default to first class if unseen
                    encoded_data[col] = 0
            else:
                encoded_data[col] = input_data[col]
        
        # Create feature array in correct order
        feature_array = np.array([[encoded_data[col] for col in feature_cols]])
        
        # Make prediction
        prediction = model.predict(feature_array)[0]
        probabilities = model.predict_proba(feature_array)[0]
        
        # Get probability for predicted class
        class_idx = list(model.classes_).index(prediction)
        probability = float(probabilities[class_idx])
        
        # Generate risk flags
        risk_flags = generate_risk_flags(claim)
        
        # Generate agent message
        agent_message = generate_agent_message(prediction, probability, risk_flags)
        
        return ClaimPrediction(
            prediction=prediction,
            probability=probability,
            risk_flags=risk_flags,
            agent_message=agent_message
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
