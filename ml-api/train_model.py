"""
ML Model Training Script
Generates synthetic insurance claim data and trains a RandomForest classifier
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os
from pathlib import Path

# Create models directory if it doesn't exist
Path("models").mkdir(exist_ok=True)

def generate_synthetic_data(n_samples=3000):
    """Generate synthetic insurance claim data"""
    np.random.seed(42)
    
    data = {
        'age': np.random.randint(18, 80, n_samples),
        'gender': np.random.choice(['Male', 'Female', 'Other'], n_samples),
        'policy_type': np.random.choice(['Health', 'Vehicle', 'Life'], n_samples),
        'premium_amount': np.round(np.random.uniform(1000, 50000, n_samples), 2),
        'claim_amount': np.round(np.random.uniform(500, 100000, n_samples), 2),
        'claim_reason': np.random.choice(['Accident', 'Illness', 'Repair', 'Other'], n_samples),
        'previous_claims_count': np.random.poisson(1, n_samples),
        'days_since_policy_start': np.random.randint(1, 3650, n_samples),
    }
    
    df = pd.DataFrame(data)
    
    # Create target variable with business rules
    # Claims are more likely to be rejected if:
    # 1. Claim amount is very high compared to premium (ratio > 10)
    # 2. Multiple previous claims (>= 3)
    # 3. Very new policy (< 30 days)
    # 4. Age-related factors
    
    conditions = (
        (df['claim_amount'] > df['premium_amount'] * 10) |
        (df['previous_claims_count'] >= 3) |
        (df['days_since_policy_start'] < 30) |
        ((df['age'] < 25) & (df['claim_amount'] > df['premium_amount'] * 5))
    )
    
    # Add some randomness (70% of flagged conditions result in rejection)
    rejection_probs = np.where(conditions, 0.7, 0.2)
    df['target'] = (np.random.random(n_samples) < rejection_probs).astype(int)
    df['target'] = df['target'].map({0: 'Approved', 1: 'Rejected'})
    
    return df

def preprocess_data(df):
    """Preprocess data for model training"""
    df = df.copy()
    
    # Label encoding for categorical variables
    label_encoders = {}
    categorical_cols = ['gender', 'policy_type', 'claim_reason']
    
    for col in categorical_cols:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col])
        label_encoders[col] = le
    
    # Features
    feature_cols = [
        'age', 'gender', 'policy_type', 'premium_amount', 
        'claim_amount', 'claim_reason', 'previous_claims_count', 
        'days_since_policy_start'
    ]
    
    X = df[feature_cols]
    y = df['target']
    
    return X, y, label_encoders, feature_cols

def train_model():
    """Train RandomForest model"""
    print("Generating synthetic data...")
    df = generate_synthetic_data(n_samples=3000)
    
    print(f"Dataset shape: {df.shape}")
    print(f"Target distribution:\n{df['target'].value_counts()}")
    
    print("\nPreprocessing data...")
    X, y, label_encoders, feature_cols = preprocess_data(df)
    
    print("\nSplitting data...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    print("\nTraining RandomForest model...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    
    model.fit(X_train, y_train)
    
    print("\nEvaluating model...")
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"Test Accuracy: {accuracy:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    print("\nSaving model and encoders...")
    joblib.dump(model, 'models/model.pkl')
    joblib.dump(label_encoders, 'models/label_encoders.pkl')
    joblib.dump(feature_cols, 'models/feature_cols.pkl')
    
    print("\n✅ Model training completed!")
    print("Files saved:")
    print("  - models/model.pkl")
    print("  - models/label_encoders.pkl")
    print("  - models/feature_cols.pkl")

if __name__ == "__main__":
    train_model()
