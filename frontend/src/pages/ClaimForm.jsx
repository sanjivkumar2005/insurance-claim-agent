import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { predictClaim } from '../api/mlApi'

export default function ClaimForm() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    full_name: '',
    age: '',
    gender: 'Male',
    policy_type: 'Health',
    premium_amount: '',
    claim_amount: '',
    claim_reason: 'Accident',
    previous_claims_count: '0',
    hospital_or_garage_name: '',
    days_since_policy_start: '',
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Convert form data to appropriate types
      const claimData = {
        user_id: user.id,
        full_name: formData.full_name,
        age: parseInt(formData.age),
        gender: formData.gender,
        policy_type: formData.policy_type,
        premium_amount: parseFloat(formData.premium_amount),
        claim_amount: parseFloat(formData.claim_amount),
        claim_reason: formData.claim_reason,
        previous_claims_count: parseInt(formData.previous_claims_count),
        hospital_or_garage_name: formData.hospital_or_garage_name,
        days_since_policy_start: parseInt(formData.days_since_policy_start),
        status_actual: 'Pending',
      }

      // Step 1: Insert claim into Supabase
      const { data: insertedClaim, error: insertError } = await supabase
        .from('claims')
        .insert([claimData])
        .select()
        .single()

      if (insertError) throw insertError

      // Step 2: Call ML API for prediction
      const prediction = await predictClaim({
        age: claimData.age,
        gender: claimData.gender,
        policy_type: claimData.policy_type,
        premium_amount: claimData.premium_amount,
        claim_amount: claimData.claim_amount,
        claim_reason: claimData.claim_reason,
        previous_claims_count: claimData.previous_claims_count,
        days_since_policy_start: claimData.days_since_policy_start,
      })

      // Step 3: Update claim with prediction results
      const { error: updateError } = await supabase
        .from('claims')
        .update({
          prediction_label: prediction.prediction,
          probability: prediction.probability,
          risk_flags: prediction.risk_flags,
          agent_explanation: prediction.agent_message,
        })
        .eq('id', insertedClaim.id)

      if (updateError) throw updateError

      navigate('/claim-history')
    } catch (err) {
      setError(err.message || 'Failed to submit claim')
      console.error('Claim submission error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Submit New Claim</h1>

        <div className="bg-white shadow rounded-lg p-6">
          {error && (
            <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <input
                  type="text"
                  name="full_name"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.full_name}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Age</label>
                <input
                  type="number"
                  name="age"
                  required
                  min="18"
                  max="100"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.age}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Gender</label>
                <select
                  name="gender"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Policy Type</label>
                <select
                  name="policy_type"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.policy_type}
                  onChange={handleChange}
                >
                  <option value="Health">Health</option>
                  <option value="Vehicle">Vehicle</option>
                  <option value="Life">Life</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Premium Amount</label>
                <input
                  type="number"
                  name="premium_amount"
                  required
                  min="0"
                  step="0.01"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.premium_amount}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Claim Amount</label>
                <input
                  type="number"
                  name="claim_amount"
                  required
                  min="0"
                  step="0.01"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.claim_amount}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Claim Reason</label>
                <select
                  name="claim_reason"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.claim_reason}
                  onChange={handleChange}
                >
                  <option value="Accident">Accident</option>
                  <option value="Illness">Illness</option>
                  <option value="Repair">Repair</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Previous Claims Count</label>
                <input
                  type="number"
                  name="previous_claims_count"
                  required
                  min="0"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.previous_claims_count}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Hospital/Garage Name</label>
                <input
                  type="text"
                  name="hospital_or_garage_name"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.hospital_or_garage_name}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Days Since Policy Start</label>
                <input
                  type="number"
                  name="days_since_policy_start"
                  required
                  min="0"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.days_since_policy_start}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Claim'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
