import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, ArrowRight, ArrowLeftRight, Ban } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date, money, today } from '../../utils/format'
import { Link } from 'react-router-dom'
import { Badge, Callout, EmptyState, ErrorState, PageHeader, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field, MoneyField, toApiMoney } from '../../components/ui/Field'

const blank = () => ({ source_account_id: '', destination_account_id: '', amount: 0, transfer_date: today(), description: '' })

export default function Transfers() {
  const list = useApi('/transfers')
  const accounts = useApi('/accounts', { status: 'active' })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(blank())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)

  const start = () => {
    setForm(blank())
    setError('')
    setOpen(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.source_account_id || !form.destination_account_id) return setError('Escolha as duas contas.')
    if (form.source_account_id === form.destination_account_id) return setError('A conta de origem deve ser diferente da conta de destino.')
    if (form.amount <= 0) return setError('O valor deve ser maior que zero.')
    setSaving(true)
    try {
      await api.post('/transfers', {
        ...form,
        source_account_id: Number(form.source_account_id),
        destination_account_id: Number(form.destination_account_id),
        amount: toApiMoney(form.amount),
      })
      toast.success('Transferência realizada.')
      setOpen(false)
      list.reload()
      accounts.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const cancel = async (t) => {
    try {
      await api.delete(`/transfers/${t.id}`)
      toast.success('Transferência cancelada e saldos estornados.')
      list.reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const options = accounts.data || []

  return (
    <>
      <PageHeader
        title="Transferências"
        description="Movimente dinheiro entre suas contas. Não conta como receita nem despesa."
        actions={
          <Button icon={Plus} onClick={start} disabled={options.length < 2}>
            Nova transferência
          </Button>
        }
      />
      {options.length < 2 && accounts.data && (
        <Callout action={<Link to="/app/contas"><Button size="sm" variant="secondary" icon={Plus}>Cadastrar conta</Button></Link>}>
          Você precisa de pelo menos duas contas ativas para transferir.
        </Callout>
      )}

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : list.loading && !list.data ? (
        <Spinner />
      ) : !list.data?.length ? (
        <div className="card">
          <EmptyState icon={ArrowLeftRight} title="Nenhuma transferência" description="Ex.: guardar dinheiro da conta corrente na poupança." />
        </div>
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {list.data.map((t) => (
            <div key={t.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${t.status === 'canceled' ? 'opacity-60' : ''}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-600/15">
                <ArrowLeftRight className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-semibold">
                  {t.source?.name} <ArrowRight className="h-3.5 w-3.5 text-slate-400" /> {t.destination?.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {date(t.transfer_date)} · {t.description}
                </p>
              </div>
              {t.status === 'canceled' && <Badge>Cancelada</Badge>}
              <p className="font-bold tabular-nums">{money(t.amount)}</p>
              {t.status !== 'canceled' && (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Cancelar transferência"
                  title="Cancelar transferência"
                  onClick={() => setConfirm({ run: () => cancel(t) })}
                >
                  <Ban className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nova transferência"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="transfer-form" loading={saving}>
              Transferir
            </Button>
          </>
        }
      >
        <form id="transfer-form" onSubmit={submit} className="space-y-4">
          {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field as="select" label="De (origem)" value={form.source_account_id} onChange={(e) => setForm({ ...form, source_account_id: e.target.value })}>
              <option value="">Selecione...</option>
              {options.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({money(a.balance)})
                </option>
              ))}
            </Field>
            <Field as="select" label="Para (destino)" value={form.destination_account_id} onChange={(e) => setForm({ ...form, destination_account_id: e.target.value })}>
              <option value="">Selecione...</option>
              {options
                .filter((a) => String(a.id) !== form.source_account_id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField label="Valor" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} />
            <Field label="Data" type="date" value={form.transfer_date} onChange={(e) => setForm({ ...form, transfer_date: e.target.value })} />
          </div>
          <Field label="Descrição (opcional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ex.: Guardar para a reserva" />
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Cancelar transferência?"
        message="Os valores voltam para as contas de origem e destino."
        confirmLabel="Cancelar transferência"
        onConfirm={() => confirm?.run()}
      />
    </>
  )
}
