import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProviders } from './providers/AppProviders'
import { ProtectedRoute } from './components/routing/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import { PreviewPage } from './pages/PreviewPage'
import { ExamplesPage } from './pages/ExamplesPage'
import { ManifestoPage } from './pages/ManifestoPage'
import { MyBuildsPage } from './pages/MyBuildsPage'
import { NewBuildPage } from './pages/NewBuildPage'
import { BuildWorkspacePage } from './pages/BuildWorkspacePage'
import { ProfilePage } from './pages/ProfilePage'
import { LegacyProjectRedirect } from './components/routing/LegacyProjectRedirect'

function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/preview" element={<PreviewPage />} />
          <Route path="/examples" element={<ExamplesPage />} />
          <Route path="/manifesto" element={<ManifestoPage />} />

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
