import { useState } from 'react'
import { toast } from 'sonner'
import { Download, Printer, FileText } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { compactMoney, date, money, monthRange, shortDate } from '../../utils/format'
import { STATUS } from '../../utils/constants'
import { CategoryBadge } from '../../utils/icons'
import { Badge, EmptyState, ErrorState, PageHeader, ProgressBar, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'

const now = new Date()
const defaultRange = monthRange(now.getFullYear(), now.getMonth() + 1)

function Summary({ label, value, tone }) {
  const color = { green: 'text-income', red: 'text-expense', amber: 'text-amber-600', blue: 'text-brand-600' }[tone] || ''
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold text-slate-500 uppercase">{label}</p>
      <p className={`mt-1 text-lg font-extrabold ${color}`}>{money(value)}</p>
    </div>
  )
}

function TransactionsReport({ filters }) {
  const { data, loading, error, reload } = useApi('/reports/transactions', filters)
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading && !data) return <Spinner />
  if (!data) return null
  const t = data.totals
  return (
    <div className={loading ? 'opacity-60' : ''}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Receitas recebidas" value={t.income_realized} tone="green" />
        <Summary label="Receitas previstas" value={t.income_pending} tone="amber" />
        <Summary label="Despesas pagas" value={t.expense_realized} tone="red" />
        <Summary label="Despesas previstas" value={t.expense_pending} tone="amber" />
        <Summary label="Resultado realizado" value={t.result_realized} tone={t.result_realized < 0 ? 'red' : 'green'} />
        <Summary label="Resultado previsto" value={t.result_expected} tone="blue" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="mb-4 font-bold">Por categoria</h3>
          {data.by_category.length ? (
            <ul className="space-y-3">
              {data.by_category.map((c) => {
                const max = data.by_category[0].total || 1
                return (
                  <li key={`${c.type}-${c.category_id}`}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold">
                        {c.name} <span className="text-xs font-normal text-slate-400">({c.type === 'income' ? 'receita' : 'despesa'})</span>
                      </span>
                      <span className="font-bold">{money(c.total)}</span>
                    </div>
                    <ProgressBar percent={(c.total / max) * 100} color={c.color} />
                    {c.pending > 0 && <p className="mt-0.5 text-xs text-slate-500">{money(c.realized)} realizado · {money(c.pending)} previsto</p>}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Sem dados no período.</p>
          )}
        </section>
        <section className="card p-5">
          <h3 className="mb-4 font-bold">Maiores despesas</h3>
          {data.largest_expenses.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.largest_expenses.map((tx) => (
                <li key={tx.id} className="flex items-center gap-3 py-2.5">
                  <CategoryBadge category={tx.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{tx.description}</p>
                    <p className="text-xs text-slate-500">{date(tx.competence_date)}</p>
                  </div>
                  <span className="font-bold text-expense">{money(tx.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Sem despesas no período.</p>
          )}
        </section>
      </div>

      <section className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs text-slate-500 uppercase dark:border-slate-800">
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Conta</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.rows.map((r) => {
              const st = STATUS[r.type][r.display_status]
              return (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap">{date(r.competence_date)}</td>
                  <td className="px-4 py-2.5">{r.description}</td>
                  <td className="px-4 py-2.5">{r.category?.name}</td>
                  <td className="px-4 py-2.5">{r.account?.name}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </td>
                  <td className={`px-4 py-2.5 text-right font-semibold whitespace-nowrap ${r.type === 'income' ? 'text-income' : 'text-expense'}`}>
                    {r.type === 'income' ? '+' : '−'} {money(r.amount)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!data.rows.length && <EmptyState icon={FileText} title="Nenhum lançamento" description="Ajuste os filtros para ver resultados." />}
      </section>
    </div>
  )
}

function CashFlowReport({ filters }) {
  const params = { start: filters.start, end: filters.end, account_id: filters.account_id }
  const { data, loading, error, reload } = useApi('/reports/cash-flow', params)
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading && !data) return <Spinner />
  if (!data) return null
  return (
    <div className={loading ? 'opacity-60' : ''}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Saldo inicial" value={data.opening_balance} tone="blue" />
        <Summary label="Entradas" value={data.entries} tone="green" />
        <Summary label="Saídas" value={data.exits} tone="red" />
        <Summary label="Saldo final" value={data.closing_balance} tone="blue" />
      </div>
      <section className="card mt-6 p-5">
        <h3 className="mb-4 font-bold">Saldo no período</h3>
        {data.series.length ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.series} margin={{ left: -8, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="date" tickFormatter={shortDate} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={compactMoney} width={70} stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => money(v)} labelFormatter={date} />
              <Area type="stepAfter" dataKey="balance" name="Saldo" stroke="#22D3EE" fill="#22D3EE" fillOpacity={0.15} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-slate-500">Nenhuma movimentação efetivada no período.</p>
        )}
        <p className="mt-3 text-xs text-slate-500">Considera só movimentações efetivadas (pagas/recebidas). Na visão de todas as contas, transferências internas não aparecem.</p>
      </section>
    </div>
  )
}

function GoalsReport() {
  const { data, loading } = useApi('/goals')
  if (loading && !data) return <Spinner />
  const groups = [
    ['active', 'Em andamento'],
    ['completed', 'Concluídas'],
  ]
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {groups.map(([status, label]) => {
        const goals = (data || []).filter((g) => g.status === status)
        return (
          <section key={status} className="card p-5">
            <h3 className="mb-4 font-bold">
              {label} ({goals.length})
            </h3>
            {goals.length ? (
              <ul className="space-y-4">
                {goals.map((g) => (
                  <li key={g.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold">{g.name}</span>
                      <span>
                        {money(g.accumulated)} / {money(g.target_amount)} · <strong>{g.percent}%</strong>
                      </span>
                    </div>
                    <ProgressBar percent={g.percent} color={g.color} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Nenhuma meta.</p>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default function Reports() {
  const [tab, setTab] = useState('transactions')
  const [filters, setFilters] = useState({ start: defaultRange.start, end: defaultRange.end, type: '', status: '', category_id: '', account_id: '' })
  const categories = useApi('/categories')
  const accounts = useApi('/accounts')
  const [exporting, setExporting] = useState(false)

  // Remove filtros vazios — RN078: a exportação usa exatamente estes filtros
  const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value })

  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await api.get('/reports/export/csv', { params: clean, responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `myfinance-${filters.start || 'inicio'}-a-${filters.end || 'hoje'}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível exportar.'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Relatórios"
        description="Analise suas finanças por período, categoria e conta."
        actions={
          <div className="flex gap-2 print:hidden">
            {tab === 'transactions' && (
              <Button variant="secondary" icon={Download} onClick={exportCsv} loading={exporting}>
                CSV
              </Button>
            )}
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
              PDF / Imprimir
            </Button>
          </div>
        }
      />

      <div className="mb-4 print:hidden">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'transactions', label: 'Receitas e despesas' },
            { value: 'cash-flow', label: 'Fluxo de caixa' },
            { value: 'goals', label: 'Metas' },
          ]}
        />
      </div>

      {tab !== 'goals' && (
        <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6 print:hidden">
          <label className="text-xs font-semibold text-slate-500">
            De
            <input type="date" className="field mt-1" value={filters.start} onChange={set('start')} />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Até
            <input type="date" className="field mt-1" value={filters.end} onChange={set('end')} />
          </label>
          {tab === 'transactions' && (
            <>
              <label className="text-xs font-semibold text-slate-500">
                Tipo
                <select className="field mt-1" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value, category_id: '' })}>
                  <option value="">Receitas e despesas</option>
                  <option value="income">Só receitas</option>
                  <option value="expense">Só despesas</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Status
                <select className="field mt-1" value={filters.status} onChange={set('status')}>
                  <option value="">Todos</option>
                  <option value="completed">Realizados</option>
                  <option value="pending">Pendentes</option>
                  <option value="overdue">Vencidos</option>
                  <option value="canceled">Cancelados</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Categoria
                <select className="field mt-1" value={filters.category_id} onChange={set('category_id')}>
                  <option value="">Todas</option>
                  {categories.data
                    ?.filter((c) => !filters.type || c.type === filters.type)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type === 'income' ? 'R' : 'D'})
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
          <label className="text-xs font-semibold text-slate-500">
            Conta
            <select className="field mt-1" value={filters.account_id} onChange={set('account_id')}>
              <option value="">Todas</option>
              {accounts.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {tab === 'transactions' && <TransactionsReport filters={clean} />}
      {tab === 'cash-flow' && (filters.start && filters.end ? <CashFlowReport filters={clean} /> : <p className="text-sm text-slate-500">Escolha o período.</p>)}
      {tab === 'goals' && <GoalsReport />}
    </>
  )
}
