import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

/** Legacy /plans URL → pricing section on the landing page. */
export function PricingRedirect() {
  useEffect(() => {
    if (window.location.hash !== '#pricing') {
      window.location.replace('/#pricing')
    }
  }, [])

  return <Navigate to="/" replace />
}
