const ML_API_URL = import.meta.env.VITE_ML_API_URL || 'http://localhost:8000'

export const predictClaim = async (claimData) => {
  try {
    const response = await fetch(`${ML_API_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(claimData),
    })

    if (!response.ok) {
      throw new Error(`Prediction API error: ${response.statusText}`)
    }

    return await response.json()
  } catch (error) {
    console.error('Error calling ML API:', error)
    throw error
  }
}
