import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  CircleArrowUp, CircleArrowDown, Scale, Clock, CircleCheck, Hash, TriangleAlert, Plus, Check, Target,
} from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { usePeriod } from '../../hooks/usePeriod'
import api, { errorMessage } from '../../services/api'
import { money, shortDate, today } from '../../utils/format'
import { CategoryBadge } from '../../utils/icons'
import { EmptyState, MonthPicker, PageHeader, ProgressBar, Skeleton } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Logo from '../../components/Logo'
import { useAuth } from '../../contexts/AuthContext'
import TransactionForm from '../transactions/TransactionForm'
import { BalanceChart, CategoryDonut, IncomeExpenseChart, MonthlyExpensesChart } from './Charts'

function greeting() {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }).format(new Date()))
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function FlowCard({ label, icon: Icon, tone, total, done, doneLabel, loading }) {
  const [txt, bar] = tone === 'income' ? ['text-income', 'bg-income'] : ['text-expense', 'bg-expense']
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
        <Icon className={`h-4 w-4 ${txt}`} aria-hidden="true" /> {label}
      </div>
      {loading ? <Skeleton className="mt-2 h-8 w-36" /> : <p className="mt-1 text-2xl font-extrabold tabular-nums">{money(total)}</p>}
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={`h-full rounded-full ${bar} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{money(done)} {doneLabel} · {pct}%</p>
    </div>
  )
}

function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const { year, month, shift } = usePeriod()
  const params = { year, month }
  const summary = useApi('/dashboard/summary', params)
  const cashFlow = useApi('/dashboard/cash-flow', params)
  const byCategory = useApi('/dashboard/expenses-by-category', params)
  const monthly = useApi('/dashboard/monthly-comparison', params)
  const recent = useApi('/dashboard/recent-transactions')
  const upcoming = useApi('/dashboard/upcoming')
  const goals = useApi('/goals', { status: 'active' })
  const budget = useApi('/budgets/current', params)
  const accounts = useApi('/accounts', { status: 'active' })
  const [form, setForm] = useState(null)
  const { user } = useAuth()

  const reloadAll = () => [summary, cashFlow, byCategory, monthly, recent, upcoming, budget, accounts].forEach((r) => r.reload())

  const pay = async (tx) => {
    try {
      await api.patch(`/transactions/${tx.id}/pay`, { payment_date: today() })
      toast.success('Despesa marcada como paga.')
      reloadAll()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const s = summary.data
  const alerts = (budget.data?.items || []).filter((i) => i.alert !== 'ok')
  const noAccounts = accounts.data && accounts.data.length === 0

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Visão geral das suas finanças no mês."
        actions={
          <>
            <MonthPicker year={year} month={month} onShift={shift} />
            <Button icon={Plus} onClick={() => setForm({ type: 'expense' })} disabled={noAccounts}>
              Novo lançamento
            </Button>
          </>
        }
      />

      {noAccounts && (
        <div className="card mb-6 flex flex-col gap-3 border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-brand-600/30 dark:bg-brand-600/10">
          <div>
            <p className="font-bold">Comece cadastrando sua primeira conta</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">Ex.: conta corrente, carteira ou poupança, com o saldo que ela tem hoje.</p>
          </div>
          <Link to="/app/contas">
            <Button icon={Plus}>Cadastrar conta</Button>
          </Link>
        </div>
      )}

      {s?.overdue_count > 0 && (
        <Link to="/app/despesas?status=overdue" className="mb-6 flex items-center gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400">
          <TriangleAlert className="h-5 w-5 shrink-0" />
          Você tem {s.overdue_count} {s.overdue_count === 1 ? 'despesa vencida' : 'despesas vencidas'} somando {money(s.overdue_amount)}.
        </Link>
      )}

      <section className="grid gap-4 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl bg-navy-900 p-6 ring-1 ring-white/5 dark:bg-[#14234a] text-white shadow-[0_18px_40px_-24px_rgb(15_23_42/0.8)] sm:p-7 lg:col-span-3">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-brand-600/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-blue-100/80">{greeting()}, {user?.name?.split(' ')[0]}! Este é o seu saldo hoje.</p>
              {summary.loading && !s ? <Skeleton className="mt-3 h-11 w-56 bg-white/10" /> : (
                <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{money(s?.total_balance)}</p>
              )}
              <p className="mt-1 text-xs text-blue-100/70">Soma de todas as contas ativas</p>
            </div>
            <Logo mark className="hidden sm:inline-flex" />
          </div>
          <div className="relative mt-6 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${s?.result_month < 0 ? 'bg-red-500/15 text-red-200' : 'bg-emerald-500/15 text-emerald-200'}`}>
              <Scale className="h-4 w-4" /> Resultado do mês {money(s?.result_month)}
            </span>
            <span className="text-xs text-blue-100/70">recebido menos pago</span>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
          <FlowCard label="Receitas do mês" icon={CircleArrowUp} tone="income" total={s?.income_month} done={s?.income_received} doneLabel="recebidas" loading={summary.loading && !s} />
          <FlowCard label="Despesas do mês" icon={CircleArrowDown} tone="expense" total={s?.expense_month} done={s?.expense_paid} doneLabel="pagas" loading={summary.loading && !s} />
        </div>
      </section>

      <dl className="card mt-4 grid grid-cols-2 divide-slate-100 sm:grid-cols-4 sm:divide-x dark:divide-slate-800">
        {[
          ['Despesas pendentes', money(s?.expense_pending), Clock, 'text-amber-500'],
          ['Despesas pagas', money(s?.expense_paid), CircleCheck, 'text-expense'],
          ['Receitas recebidas', money(s?.income_received), CircleCheck, 'text-income'],
          ['Lançamentos no mês', s?.count_month ?? 0, Hash, 'text-slate-400'],
        ].map(([label, value, Icon, color]) => (
          <div key={label} className="flex items-center gap-3 px-5 py-4">
            <Icon className={`h-5 w-5 shrink-0 ${color}`} aria-hidden="true" />
            <div className="min-w-0">
              <dt className="truncate text-xs text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="font-bold tabular-nums">{summary.loading && !s ? '—' : value}</dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Receitas x Despesas">{cashFlow.data ? <IncomeExpenseChart data={cashFlow.data} /> : <Skeleton className="h-64" />}</Panel>
        <Panel title="Despesas por categoria">
          {byCategory.loading ? (
            <Skeleton className="h-52" />
          ) : byCategory.data?.length ? (
            <CategoryDonut data={byCategory.data} />
          ) : (
            <EmptyState title="Nenhuma despesa paga neste mês" description="Quando você pagar despesas, elas aparecem aqui por categoria." />
          )}
        </Panel>
        <Panel title="Evolução do saldo">{cashFlow.data ? <BalanceChart data={cashFlow.data} /> : <Skeleton className="h-64" />}</Panel>
        <Panel title="Despesas mensais">{monthly.data ? <MonthlyExpensesChart data={monthly.data} /> : <Skeleton className="h-64" />}</Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Próximas contas a vencer" action={<Link to="/app/despesas?status=pending" className="text-sm font-semibold text-brand-600 hover:underline">Ver todas</Link>}>
          {upcoming.data?.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcoming.data.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <CategoryBadge category={t.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.description}</p>
                    <p className={`text-xs ${t.display_status === 'overdue' ? 'font-semibold text-expense' : 'text-slate-500'}`}>
                      {t.display_status === 'overdue' ? 'Venceu' : 'Vence'} {shortDate(t.due_date)}
                    </p>
                  </div>
                  <span className="text-sm font-bold">{money(t.amount)}</span>
                  <button onClick={() => pay(t)} className="rounded-lg p-1.5 text-income hover:bg-green-50 dark:hover:bg-green-500/10" title="Marcar como paga" aria-label="Marcar como paga">
                    <Check className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Nenhuma conta para os próximos 15 dias. 🎉</p>
          )}
        </Panel>

        <Panel title="Últimas movimentações">
          {recent.data?.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recent.data.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <CategoryBadge category={t.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.description}</p>
                    <p className="text-xs text-slate-500">
                      {t.category?.name} · {shortDate(t.payment_date || t.competence_date)}
                    </p>
                  </div>
                  <span className={`text-sm font-bold ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
                    {t.type === 'income' ? '+' : '−'} {money(t.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Nenhum lançamento ainda.</p>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Alertas de orçamento" action={<Link to="/app/orcamentos" className="text-sm font-semibold text-brand-600 hover:underline">Orçamentos</Link>}>
            {alerts.length ? (
              <ul className="space-y-3">
                {alerts.map((i) => (
                  <li key={i.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold">{i.category.name}</span>
                      <span className={i.alert === 'exceeded' ? 'font-bold text-expense' : 'font-semibold text-amber-600'}>{i.percent}%</span>
                    </div>
                    <ProgressBar percent={i.percent} tone={i.alert} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">{budget.data?.items?.length ? 'Tudo dentro do orçamento. 👏' : 'Nenhum orçamento definido para este mês.'}</p>
            )}
          </Panel>
          <Panel title="Metas em andamento" action={<Link to="/app/metas" className="text-sm font-semibold text-brand-600 hover:underline">Metas</Link>}>
            {goals.data?.length ? (
              <ul className="space-y-3">
                {goals.data.slice(0, 3).map((g) => (
                  <li key={g.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold">{g.name}</span>
                      <span className="text-slate-500">{g.percent}%</span>
                    </div>
                    <ProgressBar percent={g.percent} color={g.color} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <Target className="h-4 w-4" /> Nenhuma meta ativa.
              </p>
            )}
          </Panel>
        </div>
      </div>

      <TransactionForm open={Boolean(form)} initial={form} onClose={() => setForm(null)} onSaved={reloadAll} />
    </>
  )
}
