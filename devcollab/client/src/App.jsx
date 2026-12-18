import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { WorkspaceProvider } from './context/WorkspaceContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import RoleRoute from './routes/RoleRoute.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import AcceptInvite from './pages/AcceptInvite.jsx';
import { FullPageSpinner } from './components/Spinner.jsx';
import CreateWorkspace from './pages/CreateWorkspace.jsx';
import Members from './pages/Members.jsx';
import Projects from './pages/Projects.jsx';
import ProjectBoard from './pages/ProjectBoard.jsx';
import NotFound from './pages/NotFound.jsx';
import { ROLES } from './utils/constants.js';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <AuthProvider>
            <SocketProvider>
              <WorkspaceProvider>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/invite/:token" element={<AcceptInvite />} />

                  <Route path="/app" element={<ProtectedRoute />}>
                    <Route element={<AppLayout />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route
                        path="dashboard"
                        element={
                          <Suspense fallback={<FullPageSpinner />}>
                            <Dashboard />
                          </Suspense>
                        }
                      />
                      <Route path="projects" element={<Projects />} />
                      <Route
                        path="projects/:projectId/board"
                        element={<ProjectBoard />}
                      />
                      <Route path="workspaces/new" element={<CreateWorkspace />} />
                      <Route element={<RoleRoute roles={[ROLES.ADMIN]} />}>
                        <Route path="members" element={<Members />} />
                      </Route>
                    </Route>
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
                <Toaster position="top-right" />
              </WorkspaceProvider>
            </SocketProvider>
          </AuthProvider>
        </ErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  );
}
