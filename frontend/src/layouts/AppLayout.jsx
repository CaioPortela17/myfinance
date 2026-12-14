import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, CircleArrowUp, CircleArrowDown, Wallet, Tags, ArrowLeftRight, Target, ChartPie,
  FileText, User, LogOut, Moon, Sun, Menu, X, CreditCard, Repeat, ShieldCheck,
} from 'lucide-react'
import Logo from '../components/Logo'
import NotificationBell from '../components/NotificationBell'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { initials } from '../utils/format'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/receitas', label: 'Receitas', icon: CircleArrowUp },
  { to: '/app/despesas', label: 'Despesas', icon: CircleArrowDown },
  { to: '/app/contas', label: 'Contas', icon: Wallet },
  { to: '/app/cartoes', label: 'Cartões', icon: CreditCard },
  { to: '/app/recorrencias', label: 'Recorrências', icon: Repeat },
  { to: '/app/transferencias', label: 'Transferências', icon: ArrowLeftRight },
  { to: '/app/categorias', label: 'Categorias', icon: Tags },
  { to: '/app/orcamentos', label: 'Orçamentos', icon: ChartPie },
  { to: '/app/metas', label: 'Metas', icon: Target },
  { to: '/app/relatorios', label: 'Relatórios', icon: FileText },
]

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
      isActive ? "bg-sunset text-white shadow-lg shadow-pink-600/30" : 'text-purple-100/70 hover:bg-white/6 hover:text-white'
    }`

  return (
    <div className="bg-night flex h-full flex-col px-3 py-5">
      <div className="flex items-center justify-between px-3 pb-6">
        <Logo light />
        <span className="hidden lg:block"><NotificationBell light /></span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={link} onClick={onNavigate}>
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
        {user?.role === 'admin' && (
          <NavLink to="/app/admin" className={link} onClick={onNavigate}>
            <ShieldCheck className="h-[18px] w-[18px]" />
            Administração
          </NavLink>
        )}
      </nav>
      <div className="mt-4 space-y-1 border-t border-white/10 pt-4">
        <button onClick={toggle} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-purple-100/70 hover:bg-white/6 hover:text-white">
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
        </button>
        <NavLink to="/app/perfil" className={link} onClick={onNavigate}>
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-income text-[10px] font-bold text-white">
            {initials(user?.name) || <User className="h-3 w-3" />}
          </span>
          <span className="truncate">{user?.name?.split(' ')[0] || 'Perfil'}</span>
        </NavLink>
        <button
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-purple-100/70 hover:bg-white/6 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sair
        </button>
      </div>
    </div>
  )
}

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Menu lateral fixo (desktop) */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Barra superior + gaveta (celular/tablet) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden dark:bg-navy-950">
        <Logo light />
        <div className="flex items-center gap-1">
        <NotificationBell light />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Abrir menu">
          <Menu className="h-6 w-6" />
        </button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="animate-fade-in absolute inset-0 bg-slate-950/50" onClick={() => setOpen(false)} />
          <div className="animate-pop-in absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            <Sidebar onNavigate={() => setOpen(false)} />
            <button onClick={() => setOpen(false)} className="absolute top-5 right-3 rounded-lg p-1.5 text-white/70 hover:bg-white/10" aria-label="Fechar menu">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
    </div>
  )
}
