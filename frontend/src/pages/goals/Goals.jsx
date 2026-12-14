import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Pencil, Archive, ArchiveRestore, Trash2, History, Target, CirclePlus, CircleMinus, Trophy } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date, money, today } from '../../utils/format'
import { PALETTE } from '../../utils/constants'
import { Badge, ColorPicker, EmptyState, ErrorState, PageHeader, ProgressBar, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field, MoneyField, toApiMoney, toCents } from '../../components/ui/Field'

function GoalForm({ open, goal, onClose, onSaved }) {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!open) return
    setForm(
      goal
        ? { name: goal.name, description: goal.description || '', target_amount: toCents(goal.target_amount), deadline: goal.deadline || '', color: goal.color, start_date: goal.start_date }
        : { name: '', description: '', target_amount: 0, deadline: '', color: PALETTE[1], start_date: today() }
    )
  }, [open, goal])

  const submit = async (e) => {
    e.preventDefault()
    if (form.target_amount <= 0) return toast.error('Informe o valor desejado.')
    setSaving(true)
    try {
      const payload = { ...form, target_amount: toApiMoney(form.target_amount), deadline: form.deadline || null }
      if (goal) await api.put(`/goals/${goal.id}`, payload)
      else await api.post('/goals', payload)
      toast.success(goal ? 'Meta atualizada.' : 'Meta criada. Bora juntar! 💪')
      onSaved()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Editar meta' : 'Nova meta'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="goal-form" loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} className="space-y-4">
        <Field label="Nome da meta" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Reserva de emergência" required autoFocus />
        <Field label="Descrição (opcional)" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Valor desejado" value={form.target_amount || 0} onChange={(v) => setForm({ ...form, target_amount: v })} />
          <Field label="Prazo (opcional)" type="date" value={form.deadline || ''} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        </div>
        <div>
          <span className="field-label">Cor</span>
          <ColorPicker colors={PALETTE} value={form.color} onChange={(color) => setForm({ ...form, color })} />
        </div>
      </form>
    </Modal>
  )
}

function ContributionForm({ goal, type, onClose, onSaved }) {
  const [amount, setAmount] = useState(0)
  const [movementDate, setMovementDate] = useState(today())
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    setAmount(0)
    setDescription('')
    setMovementDate(today())
  }, [goal, type])

  const deposit = type === 'deposit'
  const submit = async (e) => {
    e.preventDefault()
    if (amount <= 0) return toast.error('Informe o valor.')
    setSaving(true)
    try {
      const { data } = await api.post(`/goals/${goal.id}/contributions`, { type, amount: toApiMoney(amount), movement_date: movementDate, description })
      toast.success(data.status === 'completed' && deposit ? `Meta "${data.name}" concluída! 🎉` : deposit ? 'Aporte registrado.' : 'Retirada registrada.')
      onSaved()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal
      open={Boolean(goal)}
      onClose={onClose}
      size="sm"
      title={deposit ? 'Registrar aporte' : 'Registrar retirada'}
      description={goal && `${goal.name} · acumulado ${money(goal.accumulated)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="contribution-form" loading={saving} variant={deposit ? 'success' : 'danger'}>
            {deposit ? 'Adicionar' : 'Retirar'}
          </Button>
        </>
      }
    >
      <form id="contribution-form" onSubmit={submit} className="space-y-4">
        <MoneyField label="Valor" value={amount} onChange={setAmount} autoFocus />
        <Field label="Data" type="date" value={movementDate} onChange={(e) => setMovementDate(e.target.value)} />
        <Field label="Descrição (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} />
      </form>
    </Modal>
  )
}

function HistoryModal({ goal, onClose }) {
  const { data, loading } = useApi(goal ? `/goals/${goal.id}/history` : null)
  return (
    <Modal open={Boolean(goal)} onClose={onClose} title={`Histórico · ${goal?.name || ''}`}>
      {loading ? (
        <Spinner />
      ) : !data?.history.length ? (
        <p className="py-6 text-center text-sm text-slate-500">Nenhum aporte ainda.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.history.map((h) => (
            <li key={h.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <p className="font-semibold">{h.description || (h.type === 'deposit' ? 'Aporte' : 'Retirada')}</p>
                <p className="text-xs text-slate-500">{date(h.movement_date)}</p>
              </div>
              <span className={`font-bold ${h.type === 'deposit' ? 'text-income' : 'text-expense'}`}>
                {h.type === 'deposit' ? '+' : '−'} {money(h.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

const STATUS_BADGE = { active: ['blue', 'Em andamento'], completed: ['green', 'Concluída'], archived: ['slate', 'Arquivada'] }

export default function Goals() {
  const [filter, setFilter] = useState('')
  const { data, loading, error, reload } = useApi('/goals', { status: filter || undefined })
  const [form, setForm] = useState(null)
  const [contribution, setContribution] = useState(null)
  const [history, setHistory] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const run = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Metas financeiras"
        description="Defina objetivos e acompanhe quanto falta para chegar lá."
        actions={
          <Button icon={Plus} onClick={() => setForm({})}>
            Nova meta
          </Button>
        }
      />
      <div className="mb-4">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: '', label: 'Todas' },
            { value: 'active', label: 'Em andamento' },
            { value: 'completed', label: 'Concluídas' },
            { value: 'archived', label: 'Arquivadas' },
          ]}
        />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : !data?.length ? (
        <div className="card">
          <EmptyState
            icon={Target}
            title="Nenhuma meta por aqui"
            description="Viagem, notebook novo, reserva de emergência... crie uma meta e registre seus aportes."
            action={
              <Button icon={Plus} onClick={() => setForm({})}>
                Criar meta
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((g) => {
            const [tone, label] = STATUS_BADGE[g.status]
            return (
              <div key={g.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ backgroundColor: g.color }}>
                      {g.status === 'completed' ? <Trophy className="h-5 w-5" /> : <Target className="h-5 w-5" />}
                    </span>
                    <div>
                      <p className="font-bold">{g.name}</p>
                      {g.deadline && <p className="text-xs text-slate-500">até {date(g.deadline)}</p>}
                    </div>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </div>
                {g.description && <p className="mt-3 text-sm text-slate-500">{g.description}</p>}
                <div className="mt-5 flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-extrabold">{money(g.accumulated)}</p>
                    <p className="text-xs text-slate-500">de {money(g.target_amount)}</p>
                  </div>
                  <p className="text-lg font-bold" style={{ color: g.color }}>
                    {g.percent}%
                  </p>
                </div>
                <div className="mt-2">
                  <ProgressBar percent={g.percent} color={g.color} />
                </div>
                {g.remaining > 0 && <p className="mt-2 text-xs text-slate-500">Faltam {money(g.remaining)}</p>}
                <div className="mt-4 flex flex-wrap gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {g.status !== 'archived' && (
                    <>
                      <Button size="sm" variant="ghost" icon={CirclePlus} className="text-income" onClick={() => setContribution({ goal: g, type: 'deposit' })}>
                        Aporte
                      </Button>
                      <Button size="sm" variant="ghost" icon={CircleMinus} onClick={() => setContribution({ goal: g, type: 'withdraw' })} disabled={g.accumulated <= 0}>
                        Retirar
                      </Button>
                    </>
                  )}
                  <div className="flex-1" />
                  <Button size="icon" variant="ghost" onClick={() => setHistory(g)} aria-label="Histórico" title="Histórico">
                    <History className="h-4 w-4" />
                  </Button>
                  {g.status !== 'archived' ? (
                    <>
                      <Button size="icon" variant="ghost" onClick={() => setForm(g)} aria-label="Editar" title="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => run(() => api.patch(`/goals/${g.id}/archive`), 'Meta arquivada.')} aria-label="Arquivar" title="Arquivar">
                        <Archive className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="icon" variant="ghost" onClick={() => run(() => api.patch(`/goals/${g.id}/unarchive`), 'Meta restaurada.')} aria-label="Desarquivar" title="Desarquivar">
                        <ArchiveRestore className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="hover:text-expense"
                        aria-label="Excluir"
                        title="Excluir"
                        onClick={() => setConfirm({ run: () => run(() => api.delete(`/goals/${g.id}`), 'Meta excluída.') })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <GoalForm open={Boolean(form)} goal={form?.id ? form : null} onClose={() => setForm(null)} onSaved={reload} />
      <ContributionForm goal={contribution?.goal} type={contribution?.type} onClose={() => setContribution(null)} onSaved={reload} />
      <HistoryModal goal={history} onClose={() => setHistory(null)} />
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Excluir meta?"
        message="A meta e todo o histórico de aportes serão apagados."
        confirmLabel="Excluir"
        onConfirm={() => confirm?.run()}
      />
    </>
  )
}
