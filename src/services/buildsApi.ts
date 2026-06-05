import type { Build } from '../types/build'
import type { User } from '../types/user'
import { apiUrl } from '../lib/api'

function headers(userId: string) {
  return {
    'Content-Type': 'application/json',
    'X-User-Id': userId,
  }
}

export async function checkApiDb(): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/health'))
    const data = await res.json()
    return Boolean(data.db)
  } catch {
    return false
  }
}

export async function syncUser(user: User): Promise<void> {
  const res = await fetch(apiUrl('/api/users/sync'), {
    method: 'POST',
    headers: headers(user.id),
    body: JSON.stringify(user),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to sync user')
  }
}

export async function fetchBuilds(userId: string): Promise<Build[]> {
  const res = await fetch(apiUrl('/api/builds'), { headers: headers(userId) })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to load builds')
  }
  return res.json()
}

export async function createBuildApi(userId: string, build: Build): Promise<Build> {
  const res = await fetch(apiUrl('/api/builds'), {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify(build),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to save build')
  }
  return res.json()
}

export async function updateBuildApi(userId: string, build: Build): Promise<Build> {
  const res = await fetch(apiUrl(`/api/builds/${build.id}`), {
    method: 'PUT',
    headers: headers(userId),
    body: JSON.stringify(build),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to update build')
  }
  return res.json()
}

export async function deleteUserBuildsApi(userId: string): Promise<void> {
  const res = await fetch(apiUrl('/api/builds'), {
    method: 'DELETE',
    headers: headers(userId),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to delete builds')
  }
}

export async function resetDatabaseApi(): Promise<void> {
  const res = await fetch(apiUrl('/api/admin/reset-db'), { method: 'POST' })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? 'Failed to reset database')
  }
}
