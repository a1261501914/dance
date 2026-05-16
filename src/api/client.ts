import type { SessionRecord } from '@/types/session'

async function parseResponse<T>(response: Response) {
  if (!response.ok) {
    throw new Error(`API ${response.status}`)
  }
  return response.json() as Promise<T>
}

export async function createSession(payload: Omit<SessionRecord, 'createdAt'>) {
  const response = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseResponse<SessionRecord>(response)
}

export async function updatePoster(id: string, posterImage: string) {
  const response = await fetch(`/api/sessions/${id}/poster`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ posterImage }),
  })
  return parseResponse<SessionRecord>(response)
}

export async function fetchSession(id: string) {
  const response = await fetch(`/api/sessions/${id}`)
  return parseResponse<SessionRecord>(response)
}
