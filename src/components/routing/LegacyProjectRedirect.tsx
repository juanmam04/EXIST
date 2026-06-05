import { Navigate, useParams } from 'react-router-dom'

export function LegacyProjectRedirect() {
  const { id } = useParams<{ id: string }>()
  return <Navigate to={`/app/builds/${id ?? ''}`} replace />
}
