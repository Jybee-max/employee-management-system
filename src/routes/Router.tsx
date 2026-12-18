import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import ProtectedLayout from '@/components/Layout/ProtectedLayout'
import AdminRoute from '@/components/Layout/AdminRoute'
import Login from '@/pages/Authentication/Login'
import Dashboard from '@/pages/Protected/Dashboard'
import Employees from '@/pages/Protected/Employees'
import Users from '@/pages/Protected/Users'

export default function Router() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path='/' element={<Navigate to='/dashboard' replace />} />
                    <Route path='/login' element={<Login />} />
                    <Route element={<ProtectedLayout />}>
                        <Route path='/dashboard' element={<Dashboard />} />
                        <Route path='/employees' element={<Employees />} />
                        <Route element={<AdminRoute />}>
                            <Route path='/users' element={<Users />} />
                        </Route>
                    </Route>
                    <Route path='*' element={<Navigate to='/dashboard' replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}
