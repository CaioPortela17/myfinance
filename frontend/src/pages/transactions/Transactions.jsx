import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Plus, Search, Check, Undo2, Pencil, Ban, Trash2, CircleArrowUp, CircleArrowDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { usePeriod } from '../../hooks/usePeriod'
import api, { errorMessage } from '../../services/api'
import { date, money, monthRange, today } from '../../utils/format'
import { STATUS } from '../../utils/constants'
import { CategoryBadge } from '../../utils/icons'
import { Badge, EmptyState, ErrorState, MonthPicker, PageHeader, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import TransactionForm from './TransactionForm'

const LIMIT = 30

export default function Transactions({ type }) {
  const isIncome = type === 'income'
  const { year, month, shift } = usePeriod()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null)
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350)
    return () => clearTimeout(t)
  }, [search])
  useEffect(() => setPage(1), [type, year, month, status, categoryId, accountId, debounced])
  useEffect(() => setStatus(searchParams.get('status') || ''), [type, searchParams])

  const range = monthRange(year, month)
  // Vencidas: mostra todas, independente do mês
  const params = {
    type,
    ...(status === 'overdue' ? {} : range),
    status: status || undefined,
    category_id: categoryId || undefined,
    account_id: accountId || undefined,
    search: debounced || undefined,
    page,
    limit: LIMIT,
  }
  const list = useApi('/transactions', params)
  const categories = useApi('/categories', { type })
  const accounts = useApi('/accounts')

  const act = async (fn, success) => {
    try {
      await fn()
      toast.success(success)
      list.reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const settle = (t) => act(() => api.patch(`/transactions/${t.id}/${isIncome ? 'receive' : 'pay'}`, { payment_date: today() }), isIncome ? 'Receita recebida! Saldo atualizado.' : 'Despesa paga! Saldo atualizado.')
  const unsettle = (t) => act(() => api.patch(`/transactions/${t.id}/unsettle`), 'Lançamento voltou para pendente.')

  const noun = isIncome ? 'receita' : 'despesa'
  const statusOptions = [
    { value: '', label: 'Todas' },
    { value: 'pending', label: 'Pendentes' },
    { value: 'completed', label: isIncome ? 'Recebidas' : 'Pagas' },
    ...(isIncome ? [] : [{ value: 'overdue', label: 'Vencidas' }]),
    { value: 'canceled', label: 'Canceladas' },
  ]
  const totals = list.data?.totals
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / LIMIT)) : 1

  return (
    <>
      <PageHeader
        title={isIncome ? 'Receitas' : 'Despesas'}
        description={isIncome ? 'Tudo o que entra no seu bolso.' : 'Seus gastos e contas a pagar.'}
        actions={
          <>
            {status !== 'overdue' && <MonthPicker year={year} month={month} onShift={shift} />}
            <Button icon={Plus} variant={isIncome ? 'success' : 'primary'} onClick={() => setForm({ type })}>
              Nova {noun}
            </Button>
          </>
        }
      />

      {totals && (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">Total</p>
            <p className="mt-1 text-lg font-extrabold">{money(totals[`${type}_total`])}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">{isIncome ? 'Recebido' : 'Pago'}</p>
            <p className={`mt-1 text-lg font-extrabold ${isIncome ? 'text-income' : 'text-expense'}`}>{money(totals[`${type}_realized`])}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">Pendente</p>
            <p className="mt-1 text-lg font-extrabold text-amber-600">{money(totals[`${type}_pending`])}</p>
          </div>
        </div>
      )}

      <div className="card mb-4 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="overflow-x-auto">
          <Segmented options={statusOptions} value={status} onChange={setStatus} />
        </div>
        <div className="grid flex-1 gap-2 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="field pl-9" placeholder="Buscar descrição" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">Todas as contas</option>
            {accounts.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : list.loading && !list.data ? (
        <Spinner />
      ) : !list.data?.data.length ? (
        <div className="card">
          <EmptyState
            icon={isIncome ? CircleArrowUp : CircleArrowDown}
            title={`Nenhuma ${noun} encontrada`}
            description="Mude o mês ou os filtros, ou cadastre um novo lançamento."
            action={
              <Button icon={Plus} variant={isIncome ? 'success' : 'primary'} onClick={() => setForm({ type })}>
                Nova {noun}
              </Button>
            }
          />
        </div>
      ) : (
        <div className={`card overflow-hidden transition-opacity ${list.loading ? 'opacity-60' : ''}`}>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.data.data.map((t) => {
              const st = STATUS[t.type][t.display_status]
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap">
                  <CategoryBadge category={t.category} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${t.status === 'canceled' ? 'text-slate-400 line-through' : ''}`}>{t.description}</p>
                    <p className="truncate text-xs text-slate-500">
                      {t.category?.name} · {t.account?.name} · {date(t.competence_date)}
                      {t.due_date && !isIncome && ` · vence ${date(t.due_date)}`}
                      {t.payment_date && ` · ${isIncome ? 'recebida' : 'paga'} ${date(t.payment_date)}`}
                    </p>
                  </div>
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <p className={`w-28 text-right font-bold ${isIncome ? 'text-income' : 'text-expense'}`}>{money(t.amount)}</p>
                  <div className="ml-auto flex items-center gap-0.5 sm:ml-0">
                    {t.status === 'pending' && (
                      <Button size="sm" variant="success" icon={Check} onClick={() => settle(t)}>
                        {isIncome ? 'Receber' : 'Pagar'}
                      </Button>
                    )}
                    {t.status === 'completed' && (
                      <Button size="icon" variant="ghost" title="Desfazer pagamento" aria-label="Desfazer pagamento" onClick={() => unsettle(t)}>
                        <Undo2 className="h-4 w-4" />
                      </Button>
                    )}
                    {t.status !== 'canceled' && (
                      <>
                        <Button size="icon" variant="ghost" title="Editar" aria-label="Editar" onClick={() => setForm(t)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Cancelar"
                          aria-label="Cancelar"
                          onClick={() =>
                            setConfirm({
                              title: `Cancelar ${noun}?`,
                              message: t.status === 'completed' ? 'O valor será estornado do saldo da conta. O lançamento fica no histórico como cancelado.' : 'O lançamento fica no histórico como cancelado.',
                              label: 'Cancelar lançamento',
                              run: () => act(() => api.patch(`/transactions/${t.id}/cancel`), 'Lançamento cancelado.'),
                            })
                          }
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Excluir"
                      aria-label="Excluir"
                      className="hover:text-expense"
                      onClick={() =>
                        setConfirm({
                          title: `Excluir ${noun}?`,
                          message: 'O lançamento será apagado definitivamente e, se estiver pago, o saldo será corrigido.',
                          label: 'Excluir',
                          run: () => act(() => api.delete(`/transactions/${t.id}`), 'Lançamento excluído.'),
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm dark:border-slate-800">
              <span className="text-slate-500">
                {list.data.total} lançamentos · página {page} de {pages}
              </span>
              <div className="flex gap-1">
                <Button size="icon" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Página anterior">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Próxima página">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <TransactionForm open={Boolean(form)} initial={form} onClose={() => setForm(null)} onSaved={list.reload} />
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.label}
        onConfirm={() => confirm?.run()}
      />
    </>
  )
}
