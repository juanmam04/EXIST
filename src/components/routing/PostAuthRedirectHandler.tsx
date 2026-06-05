import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { consumePendingIdea } from '../../lib/pendingIdea'

/** After login, resume a pending idea on New Build. */
export function PostAuthRedirectHandler() {
  const navigate = useNavigate()
  const { isAuthenticated, loading } = useAuth()
  const handled = useRef(false)

  useEffect(() => {
    if (loading || !isAuthenticated || handled.current) return
    const pendingIdea = consumePendingIdea()
    if (!pendingIdea) return
    handled.current = true
    navigate('/app/builds/new', { replace: true, state: { pendingIdea } })
  }, [isAuthenticated, loading, navigate])

  return null
}
