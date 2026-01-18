// frontend/src/pages/AdminDashboard.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function AdminDashboard() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [filterStatus, setFilterStatus] = useState('All')

  useEffect(() => {
    fetchAllClaims()
  }, [])

  const fetchAllClaims = async () => {
    try {
      const { data, error } = await supabase
        .from('claims')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setClaims(data || [])
    } catch (error) {
      console.error('Error fetching claims:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (claimId, newStatus) => {
    setUpdating(claimId)
    try {
      const { error } = await supabase
        .from('claims')
        .update({ status_actual: newStatus })
        .eq('id', claimId)

      if (error) throw error

      await fetchAllClaims()
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Failed to update status')
    } finally {
      setUpdating(null)
    }
  }

  const getStatusBadge = (status) => {
    const colors = {
      Pending: 'bg-yellow-100 text-yellow-800',
      Approved: 'bg-green-100 text-green-800',
      Rejected: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`px-3 py-1 text-sm font-semibold rounded-full ${colors[status] || colors.Pending}`}>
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

  const stats = {
    total: claims.length,
    pending: claims.filter(c => c.status_actual === 'Pending').length,
    approved: claims.filter(c => c.status_actual === 'Approved').length,
    rejected: claims.filter(c => c.status_actual === 'Rejected').length,
  }

  const filteredClaims = filterStatus === 'All' 
    ? claims 
    : claims.filter(c => c.status_actual === filterStatus)

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Review and manage all insurance claims</p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-4 mb-6">
          <div className="bg-white overflow-hidden shadow rounded-lg p-5 border-l-4 border-gray-500">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-500">Total Claims</div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg p-5 border-l-4 border-yellow-500">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-gray-500">Pending Review</div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg p-5 border-l-4 border-green-500">
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
            <div className="text-sm text-gray-500">Approved</div>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg p-5 border-l-4 border-red-500">
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
            <div className="text-sm text-gray-500">Rejected</div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold">All Claims Review</h2>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="px-4 py-5 sm:p-6">
            {filteredClaims.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No claims found.</p>
            ) : (
              <div className="space-y-6">
                {filteredClaims.map((claim) => (
                  <div key={claim.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{claim.full_name}</h3>
                        <p className="text-sm text-gray-500">
                          Submitted: {new Date(claim.created_at).toLocaleString()} | 
                          User ID: {claim.user_id.slice(0, 8)}...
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
                        <p className="text-sm text-gray-500">Premium Amount</p>
                        <p className="font-medium">${parseFloat(claim.premium_amount).toLocaleString()}</p>
                      </div>
                      {claim.probability && (
                        <div>
                          <p className="text-sm text-gray-500">ML Confidence</p>
                          <p className="font-medium">{(claim.probability * 100).toFixed(1)}%</p>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500">Reason</p>
                        <p className="font-medium">{claim.claim_reason}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Age</p>
                        <p className="font-medium">{claim.age} years</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Previous Claims</p>
                        <p className="font-medium">{claim.previous_claims_count}</p>
                      </div>
                    </div>

                    {claim.risk_flags && claim.risk_flags.length > 0 && (
                      <div className="mb-4 p-3 bg-red-50 rounded-md">
                        <p className="text-sm font-medium text-red-800 mb-2">⚠️ Risk Flags:</p>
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
                      <div className="mb-4 p-3 bg-blue-50 rounded-md">
                        <p className="text-sm font-medium text-gray-700 mb-1">AI Explanation:</p>
                        <p className="text-sm text-gray-600">{claim.agent_explanation}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div>
                        <label className="text-sm font-medium text-gray-700 mr-3">Decision:</label>
                        <select
                          value={claim.status_actual}
                          onChange={(e) => handleStatusUpdate(claim.id, e.target.value)}
                          disabled={updating === claim.id}
                          className="border border-gray-300 rounded-md px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                        >
                          <option value="Pending">⏳ Pending</option>
                          <option value="Approved">✅ Approved</option>
                          <option value="Rejected">❌ Rejected</option>
                        </select>
                        {updating === claim.id && (
                          <span className="ml-3 text-sm text-gray-500">Updating...</span>
                        )}
                      </div>
                      {claim.status_actual !== 'Pending' && (
                        <span className="text-xs text-gray-500">
                          Last updated: {new Date(claim.updated_at || claim.created_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}