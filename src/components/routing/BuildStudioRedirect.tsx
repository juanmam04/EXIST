import { Navigate, useParams } from 'react-router-dom'

/** Build Studio is not v1 — send any legacy /studio URLs to the build plan. */
export function BuildStudioRedirect() {
  const { id } = useParams<{ id: string }>()
  return <Navigate to={id ? `/app/builds/${id}` : '/app/builds'} replace />
}
