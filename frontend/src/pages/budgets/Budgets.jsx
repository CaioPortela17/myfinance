import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Pencil, ChartPie, Plus, Trash2, Copy } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { usePeriod } from '../../hooks/usePeriod'
import api, { errorMessage } from '../../services/api'
import { money, MONTHS_SHORT } from '../../utils/format'
import { CategoryBadge } from '../../utils/icons'
import { Badge, EmptyState, ErrorState, MonthPicker, PageHeader, ProgressBar, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { MoneyField, toApiMoney, toCents } from '../../components/ui/Field'

function BudgetEditor({ open, year, month, current, onClose, onSaved }) {
  const categories = useApi(open ? '/categories' : null, { type: 'expense', status: 'active' })
  const [limits, setLimits] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const map = {}
    for (const i of current?.items || []) map[i.category_id] = toCents(i.limit_amount)
    setLimits(map)
  }, [open, current])

  // Copia os limites do mês anterior
  const copyPrevious = async () => {
    const d = new Date(year, month - 2, 1)
    try {
      const { data } = await api.get('/budgets/current', { params: { year: d.getFullYear(), month: d.getMonth() + 1 } })
      if (!data.items.length) return toast.info('O mês anterior não tem orçamento.')
      const map = {}
      for (const i of data.items) map[i.category_id] = toCents(i.limit_amount)
      setLimits(map)
      toast.success('Limites copiados do mês anterior.')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const save = async () => {
    setSaving(true)
    try {
      const items = Object.entries(limits)
        .filter(([, cents]) => cents > 0)
        .map(([category_id, cents]) => ({ category_id: Number(category_id), limit_amount: toApiMoney(cents) }))
      await api.put('/budgets', { year, month, items })
      toast.success('Orçamento salvo.')
      onSaved()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const total = Object.values(limits).reduce((s, c) => s + (c || 0), 0)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Orçamento de ${MONTHS_SHORT[month - 1]}/${year}`}
      description="Defina um limite para as categorias que quer controlar. Deixe zerado para ignorar."
      footer={
        <>
          <span className="mr-auto self-center text-sm text-slate-500">
            Total: <strong>{money(total / 100)}</strong>
          </span>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <Button size="sm" variant="secondary" icon={Copy} onClick={copyPrevious} className="mb-4">
        Copiar do mês anterior
      </Button>
      {!categories.data ? (
        <Spinner />
      ) : (
        <div className="space-y-2">
          {categories.data.map((c) => (
            <div key={c.id} className="flex items-center gap-3">
              <CategoryBadge category={c} size="sm" />
              <span className="flex-1 truncate text-sm font-semibold">{c.name}</span>
              <MoneyField className="w-36 sm:w-40"value={limits[c.id] || 0} onChange={(v) => setLimits({ ...limits, [c.id]: v })} aria-label={`Limite para ${c.name}`} />
              <button
                type="button"
                className="p-1 text-slate-400 hover:text-expense disabled:opacity-0"
                disabled={!limits[c.id]}
                onClick={() => setLimits({ ...limits, [c.id]: 0 })}
                aria-label="Remover limite"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

export default function Budgets() {
  const { year, month, shift, setPeriod } = usePeriod()
  const current = useApi('/budgets/current', { year, month })
  const history = useApi('/budgets')
  const [editing, setEditing] = useState(false)

  const b = current.data
  const reload = () => {
    current.reload()
    history.reload()
  }

  return (
    <>
      <PageHeader
        title="Orçamentos"
        description="Limites de gastos por categoria. Só despesas pagas contam como realizado."
        actions={
          <>
            <MonthPicker year={year} month={month} onShift={shift} />
            <Button icon={b?.items.length ? Pencil : Plus} onClick={() => setEditing(true)}>
              {b?.items.length ? 'Editar limites' : 'Criar orçamento'}
            </Button>
          </>
        }
      />

      {current.error ? (
        <ErrorState message={current.error} onRetry={current.reload} />
      ) : current.loading && !b ? (
        <Spinner />
      ) : !b?.items.length ? (
        <div className="card">
          <EmptyState
            icon={ChartPie}
            title="Sem orçamento para este mês"
            description="Defina quanto quer gastar em cada categoria e o MyFinance avisa quando chegar perto do limite."
            action={
              <Button icon={Plus} onClick={() => setEditing(true)}>
                Criar orçamento
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="card mb-6 p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Gasto no mês</p>
                <p className="text-3xl font-extrabold tracking-tight tabular-nums">
                  {money(b.totals.spent)} <span className="text-base font-semibold text-slate-400">/ {money(b.totals.limit)}</span>
                </p>
              </div>
              <p className={`text-sm font-semibold ${b.totals.available < 0 ? 'text-expense' : 'text-income'}`}>
                {b.totals.available < 0 ? `Estourado em ${money(-b.totals.available)}` : `Disponível: ${money(b.totals.available)}`}
              </p>
            </div>
            <div className="mt-3">
              <ProgressBar percent={b.totals.percent} tone={b.totals.percent >= 100 ? 'exceeded' : b.totals.percent >= 80 ? 'warning' : undefined} />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {b.items.map((i) => (
              <div key={i.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <CategoryBadge category={i.category} />
                  <div className="flex-1">
                    <p className="font-bold">{i.category.name}</p>
                    <p className="text-xs text-slate-500">
                      {money(i.spent)} de {money(i.limit_amount)}
                    </p>
                  </div>
                  {i.alert === 'exceeded' && <Badge tone="red">Estourou</Badge>}
                  {i.alert === 'warning' && <Badge tone="amber">Atenção</Badge>}
                </div>
                <div className="mt-4">
                  <ProgressBar percent={i.percent} color={i.category.color} tone={i.alert} />
                </div>
                <div className="mt-2 flex justify-between text-xs">
                  <span className="text-slate-500">{i.percent}% usado</span>
                  <span className={i.available < 0 ? 'font-semibold text-expense' : 'text-slate-500'}>
                    {i.available < 0 ? `${money(-i.available)} acima` : `${money(i.available)} disponível`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {history.data?.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-bold text-slate-600 dark:text-slate-300">Histórico</h2>
          <div className="card divide-y divide-slate-100 dark:divide-slate-800">
            {history.data.map((h) => (
              <button key={h.id} onClick={() => setPeriod(h.year, h.month)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 text-left hover:bg-slate-50 sm:flex-nowrap dark:hover:bg-slate-800/50">
                <span className="w-16 text-sm font-semibold capitalize">
                  {MONTHS_SHORT[h.month - 1]}/{h.year}
                </span>
                <div className="order-last w-full sm:order-none sm:flex-1">
                  <ProgressBar percent={h.percent} tone={h.percent >= 100 ? 'exceeded' : h.percent >= 80 ? 'warning' : undefined} />
                </div>
                <span className="ml-auto text-right text-sm text-slate-500 tabular-nums sm:ml-0 sm:w-52">
                  {money(h.spent)} / {money(h.limit)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <BudgetEditor open={editing} year={year} month={month} current={b} onClose={() => setEditing(false)} onSaved={reload} />
    </>
  )
}
