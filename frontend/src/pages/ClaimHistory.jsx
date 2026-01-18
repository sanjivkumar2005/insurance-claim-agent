import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function ClaimHistory() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchClaims()
  }, [])

  const fetchClaims = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('claims')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setClaims(data || [])
    } catch (error) {
      console.error('Error fetching claims:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const colors = {
      Pending: 'bg-yellow-100 text-yellow-800',
      Approved: 'bg-green-100 text-green-800',
      Rejected: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[status] || colors.Pending}`}>
        {status}
      </span>
    )
  }

  const getPredictionBadge = (prediction) => {
    if (!prediction) return null
    const colors = {
      Approved: 'bg-blue-100 text-blue-800',
      Rejected: 'bg-purple-100 text-purple-800',
    }
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${colors[prediction]}`}>
        ML: {prediction}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">My Claim History</h1>

        {claims.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-6 text-center">
            <p className="text-gray-500">No claims submitted yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {claims.map((claim) => (
              <div key={claim.id} className="bg-white shadow rounded-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{claim.full_name}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(claim.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    {getPredictionBadge(claim.prediction_label)}
                    {getStatusBadge(claim.status_actual)}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-500">Policy Type</p>
                    <p className="font-medium">{claim.policy_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Claim Amount</p>
                    <p className="font-medium">${parseFloat(claim.claim_amount).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Reason</p>
                    <p className="font-medium">{claim.claim_reason}</p>
                  </div>
                  {claim.probability && (
                    <div>
                      <p className="text-sm text-gray-500">ML Confidence</p>
                      <p className="font-medium">{(claim.probability * 100).toFixed(1)}%</p>
                    </div>
                  )}
                </div>

                {claim.risk_flags && claim.risk_flags.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Risk Flags:</p>
                    <div className="flex flex-wrap gap-2">
                      {claim.risk_flags.map((flag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {claim.agent_explanation && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-md">
                    <p className="text-sm font-medium text-gray-700 mb-1">AI Explanation:</p>
                    <p className="text-sm text-gray-600">{claim.agent_explanation}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
