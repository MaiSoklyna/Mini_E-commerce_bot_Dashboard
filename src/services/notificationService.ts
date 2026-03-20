const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

function getHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

/** List all notifications (via admin API, bypasses RLS) */
export async function listNotifications(params: { type?: string } = {}) {
  const qs = params.type ? `?type=${params.type}` : ''
  const res = await fetch(`${API_URL}/api/admin/notifications${qs}`, {
    headers: getHeaders(),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Failed to load notifications: ${res.status} ${text}`)
  }
  return res.json()
}

/** Send notification to a user or multiple users */
export async function sendNotification(payload: {
  user_id?: number
  user_ids?: number[]
  type: string
  title: string
  body: string
  ref_id?: number | null
}) {
  const res = await fetch(`${API_URL}/api/admin/notifications`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Failed to send notification: ${res.status} ${text}`)
  }
  return res.json()
}

/** Send notification to multiple users (convenience wrapper) */
export async function sendBulkNotification(
  user_ids: number[],
  payload: { type: string; title: string; body: string; ref_id?: number | null }
) {
  return sendNotification({ ...payload, user_ids })
}

/** Delete notification */
export async function deleteNotification(id: number) {
  const res = await fetch(`${API_URL}/api/admin/notifications/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Failed to delete notification: ${res.status} ${text}`)
  }
  return res.json()
}
