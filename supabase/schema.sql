-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create claims table
CREATE TABLE IF NOT EXISTS claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL,
  policy_type TEXT NOT NULL CHECK (policy_type IN ('Health', 'Vehicle', 'Life')),
  premium_amount NUMERIC(10, 2) NOT NULL,
  claim_amount NUMERIC(10, 2) NOT NULL,
  claim_reason TEXT NOT NULL CHECK (claim_reason IN ('Accident', 'Illness', 'Repair', 'Other')),
  previous_claims_count INTEGER DEFAULT 0,
  hospital_or_garage_name TEXT,
  days_since_policy_start INTEGER NOT NULL,
  prediction_label TEXT CHECK (prediction_label IN ('Approved', 'Rejected')),
  probability NUMERIC(5, 4),
  risk_flags JSONB,
  agent_explanation TEXT,
  status_actual TEXT DEFAULT 'Pending' CHECK (status_actual IN ('Pending', 'Approved', 'Rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;

-- Create function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'user'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to call function on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_claims_user_id ON claims(user_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status_actual);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
