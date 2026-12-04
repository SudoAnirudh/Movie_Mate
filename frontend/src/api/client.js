const API_BASE = '/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') {
        detail = body.detail
      } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
        detail = body.detail[0].msg
      }
    } catch {
      // keep default detail
    }
    throw new Error(detail)
  }

  if (response.status === 204) {
    return null
  }
  return response.json()
}

export function fetchItems(filters = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim())
    }
  }
  const qs = params.toString()
  return request(`/items${qs ? `?${qs}` : ''}`)
}

export function fetchItem(id) {
  return request(`/items/${id}`)
}

export function createItem(payload) {
  return request('/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateItem(id, patch) {
  return request(`/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function deleteItem(id) {
  return request(`/items/${id}`, {
    method: 'DELETE',
  })
}

export function searchTmdb(query) {
  const params = new URLSearchParams({ q: query || '' })
  return request(`/tmdb/search?${params.toString()}`)
}

export function fetchAnalytics() {
  return request('/analytics')
}

export function getRecommendations() {
  return request('/ai/recommend', {
    method: 'POST',
  })
}

export function draftAiReview(payload) {
  return request('/ai/review', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
