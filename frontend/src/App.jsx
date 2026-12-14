import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './contexts/AuthContext'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import { PrivateRoute, PublicOnlyRoute } from './routes/PrivateRoute'
import AppLayout from './layouts/AppLayout'
import { Spinner } from './components/ui/Misc'
import Landing from './pages/Landing'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import NotFound from './pages/NotFound'

// Páginas internas carregadas sob demanda (bundle inicial menor)
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'))
const Transactions = lazy(() => import('./pages/transactions/Transactions'))
const Accounts = lazy(() => import('./pages/accounts/Accounts'))
const Categories = lazy(() => import('./pages/categories/Categories'))
const Transfers = lazy(() => import('./pages/transfers/Transfers'))
const Goals = lazy(() => import('./pages/goals/Goals'))
const Budgets = lazy(() => import('./pages/budgets/Budgets'))
const Reports = lazy(() => import('./pages/reports/Reports'))
const Profile = lazy(() => import('./pages/profile/Profile'))
const Cards = lazy(() => import('./pages/cards/Cards'))
const Recurrences = lazy(() => import('./pages/recurrences/Recurrences'))
const Admin = lazy(() => import('./pages/admin/Admin'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))

function ThemedToaster() {
  const { theme } = useTheme()
  return <Toaster richColors position="top-right" theme={theme} closeButton />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/cadastro" element={<Register />} />
                <Route path="/esqueci-senha" element={<ForgotPassword />} />
                <Route path="/redefinir-senha" element={<ResetPassword />} />
              </Route>
              <Route element={<PrivateRoute />}>
                <Route path="/app" element={<AppLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="receitas" element={<Transactions type="income" />} />
                  <Route path="despesas" element={<Transactions type="expense" />} />
                  <Route path="contas" element={<Accounts />} />
                  <Route path="transferencias" element={<Transfers />} />
                  <Route path="categorias" element={<Categories />} />
                  <Route path="orcamentos" element={<Budgets />} />
                  <Route path="metas" element={<Goals />} />
                  <Route path="relatorios" element={<Reports />} />
                  <Route path="perfil" element={<Profile />} />
                  <Route path="cartoes" element={<Cards />} />
                  <Route path="recorrencias" element={<Recurrences />} />
                  <Route path="admin" element={<Admin />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <ThemedToaster />
      </AuthProvider>
    </ThemeProvider>
  )
}
