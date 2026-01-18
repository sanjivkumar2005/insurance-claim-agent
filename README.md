# Insurance Claim Approval Prediction Agent

A complete end-to-end insurance claim approval prediction system built with React, Supabase, and FastAPI ML service.

## Features

- 🔐 User authentication with Supabase Auth
- 📝 Submit insurance claims with detailed information
- 🤖 ML-powered claim prediction using RandomForest
- 📊 View claim history and predictions
- 👨‍💼 Admin dashboard to review and approve/reject claims
- 🛡️ Row Level Security (RLS) for data protection
- 🎨 Modern UI with Tailwind CSS

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth)
- **ML Service**: FastAPI + scikit-learn RandomForest
- **Deployment**: Environment variables for configuration

## Project Structure

```
insurance-claim-agent/
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── lib/          # Supabase client
│   │   ├── api/          # ML API client
│   │   ├── components/   # React components
│   │   └── pages/        # Page components
│   ├── package.json
│   └── vite.config.js
├── ml-api/               # FastAPI ML service
│   ├── main.py          # FastAPI server
│   ├── train_model.py   # Model training script
│   ├── requirements.txt
│   └── models/          # Trained models
└── supabase/            # Database schema and policies
    ├── schema.sql
    └── rls_policies.sql
```

## Setup Instructions

### 1. Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project
3. Note down your project URL and anon key from Settings → API

### 2. Set Up Database

1. Open Supabase SQL Editor
2. Run `supabase/schema.sql` to create tables
3. Run `supabase/rls_policies.sql` to set up Row Level Security

### 3. Create Admin User

After registering your first user:

1. Go to Supabase Dashboard → Table Editor → `profiles`
2. Find your user's profile
3. Update the `role` field to `'admin'`

Or use SQL:
```sql
UPDATE profiles 
SET role = 'admin' 
WHERE id = 'your-user-id-here';
```

### 4. Train ML Model

```bash
cd ml-api
pip install -r requirements.txt
python train_model.py
```

This will generate:
- `models/model.pkl` - Trained RandomForest model
- `models/label_encoders.pkl` - Feature encoders
- `models/feature_cols.pkl` - Feature column names

### 5. Run ML API Service

```bash
cd ml-api
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

### 6. Set Up Frontend

```bash
cd frontend
npm install
```

Create `.env` file:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_ML_API_URL=http://localhost:8000
```

Run frontend:
```bash
npm run dev
```

Frontend will be available at `http://localhost:3000`

## Usage Flow

1. **Register/Login**: Create an account or sign in
2. **Submit Claim**: Fill out the claim form with all required details
3. **AI Prediction**: System automatically:
   - Saves claim to database
   - Calls ML API for prediction
   - Updates claim with prediction results
4. **View History**: Check your claim history with predictions
5. **Admin Review**: Admin users can review all claims and update status

## Database Schema

### `profiles` Table
- `id` (uuid, PK) - References auth.users
- `full_name` (text)
- `role` (text) - 'user' or 'admin'
- `created_at` (timestamp)

### `claims` Table
- `id` (uuid, PK)
- `user_id` (uuid) - References auth.users
- Claim details (full_name, age, gender, policy_type, etc.)
- ML prediction fields (prediction_label, probability, risk_flags, agent_explanation)
- `status_actual` (text) - 'Pending', 'Approved', or 'Rejected'
- `created_at` (timestamp)

## Row Level Security (RLS)

- Users can only view their own claims
- Users can insert their own claims
- Admins can view and update all claims
- Profile data is protected based on ownership

## ML Prediction Features

The ML model considers:
- Age, gender, policy type
- Premium and claim amounts
- Claim reason
- Previous claims count
- Days since policy start

Risk flags are generated for:
- High claim amount compared to premium
- Multiple previous claims
- New policy (high risk)
- Young claimant with high claims

## API Endpoints

### ML API

- `POST /predict` - Predict claim approval/rejection
  ```json
  {
    "age": 35,
    "gender": "Male",
    "policy_type": "Health",
    "premium_amount": 5000,
    "claim_amount": 25000,
    "claim_reason": "Illness",
    "previous_claims_count": 1,
    "days_since_policy_start": 365
  }
  ```

## Environment Variables

### Frontend (.env)
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anon key
- `VITE_ML_API_URL` - ML API service URL (default: http://localhost:8000)

### ML API (optional)
- `MODEL_PATH` - Path to model file (default: models/model.pkl)

## Development

### Frontend
```bash
cd frontend
npm run dev      # Development server
npm run build    # Production build
```

### ML API
```bash
cd ml-api
uvicorn main:app --reload    # Development with auto-reload
```

## Troubleshooting

1. **Model not found**: Make sure to run `train_model.py` first
2. **CORS errors**: Ensure ML API is running and CORS is configured
3. **RLS errors**: Check that RLS policies are properly set up in Supabase
4. **Admin access denied**: Verify user role is set to 'admin' in profiles table

## License

MIT License
