import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProviders } from './providers/AppProviders'
import { ProtectedRoute } from './components/routing/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import { PreviewPage } from './pages/PreviewPage'
import { ExamplesPage } from './pages/ExamplesPage'
import { ManifestoPage } from './pages/ManifestoPage'
import { MyBuildsPage } from './pages/MyBuildsPage'
import { MyIdeasPage } from './pages/MyIdeasPage'
import { IdeaDetailPage } from './pages/IdeaDetailPage'
import { NewBuildPage } from './pages/NewBuildPage'
import { BuildWorkspacePage } from './pages/BuildWorkspacePage'
import { BuildStudioPage } from './pages/BuildStudioPage'
import { ProfilePage } from './pages/ProfilePage'
import { PlansPage } from './pages/PlansPage'
import { SignInPage } from './pages/SignInPage'
import { SignUpPage } from './pages/SignUpPage'
import { AuthCallbackPage } from './pages/AuthCallbackPage'
import { LegacyProjectRedirect } from './components/routing/LegacyProjectRedirect'
import { AdminRoute } from './components/admin/AdminRoute'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminBuildsPage } from './pages/admin/AdminBuildsPage'
import { AdminWaitlistPage } from './pages/admin/AdminWaitlistPage'
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage'
import { ThinkPage } from './pages/ThinkPage'
import { IdeaDetailPage } from './pages/IdeaDetailPage'
import { IdeaTurnIntoBuildPage } from './pages/IdeaTurnIntoBuildPage'
import { IdeasPage } from './pages/IdeasPage'
import { ExplorePage } from './pages/ExplorePage'
import { PublicBuildPage } from './pages/PublicBuildPage'
import { AdminPlansLimitsPage } from './pages/admin/AdminPlansLimitsPage'
import { AdminGuidePage } from './pages/admin/AdminGuidePage'
import { AdminIdeasPage } from './pages/admin/AdminIdeasPage'
import { AdminNetworkPage } from './pages/admin/AdminNetworkPage'
import { AdminLaunchesPage } from './pages/admin/AdminLaunchesPage'

function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/preview" element={<PreviewPage />} />
          <Route path="/examples" element={<ExamplesPage />} />
          <Route path="/manifesto" element={<ManifestoPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/pricing" element={<Navigate to="/plans" replace />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route path="/think" element={<ThinkPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/p/:slug" element={<PublicBuildPage />} />

          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="guide" element={<AdminGuidePage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="ideas" element={<AdminIdeasPage />} />
            <Route path="builds" element={<AdminBuildsPage />} />
            <Route path="network" element={<AdminNetworkPage />} />
            <Route path="launches" element={<AdminLaunchesPage />} />
            <Route path="waitlist" element={<AdminWaitlistPage />} />
            <Route path="feedback" element={<AdminFeedbackPage />} />
            <Route path="plans" element={<AdminPlansLimitsPage />} />
          </Route>

          <Route
            path="/ideas"
            element={
              <ProtectedRoute>
                <IdeasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ideas/:id"
            element={
              <ProtectedRoute>
                <IdeaDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ideas/:id/build"
            element={
              <ProtectedRoute>
                <IdeaTurnIntoBuildPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/app/builds"
            element={
              <ProtectedRoute>
                <MyBuildsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/builds/new"
            element={
              <ProtectedRoute>
                <NewBuildPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/ideas"
            element={
              <ProtectedRoute>
                <MyIdeasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/ideas/:id"
            element={
              <ProtectedRoute>
                <IdeaDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/builds/:id/studio"
            element={
              <ProtectedRoute>
                <BuildStudioPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/builds/:id"
            element={
              <ProtectedRoute>
                <BuildWorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Legacy redirects */}
          <Route path="/app/projects" element={<Navigate to="/app/builds" replace />} />
          <Route path="/app/new" element={<Navigate to="/app/builds/new" replace />} />
          <Route path="/app/project/:id" element={<LegacyProjectRedirect />} />
          <Route path="/app/build-packs" element={<Navigate to="/app/builds" replace />} />
          <Route path="/project" element={<Navigate to="/app/builds" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProviders>
    </BrowserRouter>
  )
}

export default App
