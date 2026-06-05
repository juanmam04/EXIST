import { Outlet, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser } from '../../lib/adminAuth'
import { AdminProvider } from '../../context/AdminContext'
import { AdminAccessRequired } from './AdminAccessRequired'
import { AdminLayout } from './AdminLayout'
import { AuthLoadingScreen } from '../auth/AuthLoadingScreen'

export function AdminRoute() {
  const { user, profile, loading, isAuthenticated, refreshProfile } = useAuth()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (loading || !isAuthenticated) {
      setChecking(false)
      return
    }
    if (isAdminUser(user, profile)) {
      setChecking(false)
      return
    }
    void refreshProfile().finally(() => setChecking(false))
  }, [loading, isAuthenticated, user, profile, refreshProfile])

  if (loading || checking) return <AuthLoadingScreen message="Checking session…" />

  if (!isAuthenticated || !user) {
    return <Navigate to="/signin" state={{ from: '/admin' }} replace />
  }

  if (!isAdminUser(user, profile)) {
    return <AdminAccessRequired />
  }

  return (
    <AdminProvider adminUser={user}>
      <AdminLayout>
        <Outlet />
      </AdminLayout>
    </AdminProvider>
  )
}
