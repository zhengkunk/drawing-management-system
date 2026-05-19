import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import LoginPage from './components/LoginPage'
import DashboardPage from './components/DashboardPage'
import DrawingList from './components/DrawingList'
import DrawingDetail from './components/DrawingDetail'
import UserManagement from './components/UserManagement'
import DrawingUploadForm from './components/DrawingUploadForm'
import MainLayout from './components/MainLayout'
import { ProtectedRoute, RoleProtectedRoute } from './components/ProtectedRoute'
import './App.css'

function DashboardRoute() {
  return (
    <MainLayout>
      <DashboardPage />
    </MainLayout>
  )
}

function DrawingsRoute() {
  return (
    <MainLayout>
      <DrawingList />
    </MainLayout>
  )
}

function DrawingDetailRoute() {
  return (
    <MainLayout>
      <DrawingDetail />
    </MainLayout>
  )
}

function UploadRoute() {
  return (
    <MainLayout>
      <DrawingUploadForm />
    </MainLayout>
  )
}

function UserManagementRoute() {
  return (
    <MainLayout>
      <UserManagement />
    </MainLayout>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardRoute />
          </ProtectedRoute>
        }
      />
      <Route
        path="/drawings"
        element={
          <ProtectedRoute>
            <DrawingsRoute />
          </ProtectedRoute>
        }
      />
      <Route
        path="/drawings/:id"
        element={
          <ProtectedRoute>
            <DrawingDetailRoute />
          </ProtectedRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <RoleProtectedRoute allowedRoles={['ENGINEER', 'ADMIN']}>
            <UploadRoute />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <RoleProtectedRoute allowedRoles={['ADMIN']}>
            <UserManagementRoute />
          </RoleProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
