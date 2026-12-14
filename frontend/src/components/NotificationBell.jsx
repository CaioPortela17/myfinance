import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, CircleAlert, TriangleAlert, Info } from 'lucide-react'
import { useApi } from '../hooks/useApi'

const ICON = { danger: [CircleAlert, 'text-expense'], warning: [TriangleAlert, 'text-amber-500'], info: [Info, 'text-sunset-cyan'] }

// Sino com as notificações (contas vencendo, faturas, orçamento e metas)
export default function NotificationBell({ light = false }) {
  const location = useLocation()
  const { data, reload } = useApi('/notifications')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => { reload() }, [location.pathname, reload])
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  const count = data?.length || 0

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className={`relative rounded-xl p-2 ${light ? 'text-white hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`} aria-label={`Notificações (${count})`}>
        <Bell className="h-5 w-5" />
        {count > 0 && <span className="bg-sunset absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white">{count > 9 ? '9+' : count}</span>}
      </button>
      {open && (
        <div className="animate-pop-in absolute right-0 z-40 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
          <p className="border-b border-slate-100 px-4 py-3 font-bold dark:border-slate-800">Notificações</p>
          <ul className="max-h-96 overflow-y-auto">
            {!count && <li className="px-4 py-8 text-center text-sm text-slate-500">Tudo em dia por aqui. 🌴</li>}
            {data?.map((n) => {
              const [Icon, color] = ICON[n.severity]
              return (
                <li key={n.id}>
                  <Link to={n.link} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} />
                    <span className="text-sm"><strong className="block">{n.title}</strong><span className="text-slate-500">{n.message}</span></span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
