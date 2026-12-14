import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, History, Wallet, RotateCcw, Scale, TriangleAlert } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date, money } from '../../utils/format'
import { ACCOUNT_ICONS, ACCOUNT_TYPES, PALETTE } from '../../utils/constants'
import { DynamicIcon } from '../../utils/icons'
import { Badge, ColorPicker, EmptyState, ErrorState, PageHeader, Spinner, StatStrip } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field, MoneyField, toApiMoney, toCents } from '../../components/ui/Field'

function AccountForm({ open, account, onClose, onSaved }) {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    setForm(
      account
        ? { name: account.name, type: account.type, institution: account.institution || '', initial_balance: toCents(account.initial_balance), color: account.color }
        : { name: '', type: 'checking', institution: '', initial_balance: 0, color: PALETTE[0] }
    )
  }, [open, account])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return setError('Informe o nome da conta.')
    setSaving(true)
    try {
      const payload = { ...form, initial_balance: toApiMoney(form.initial_balance) }
      if (account) await api.put(`/accounts/${account.id}`, { ...payload, status: account.status })
      else await api.post('/accounts', payload)
      toast.success(account ? 'Conta atualizada.' : 'Conta cadastrada.')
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
      title={account ? 'Editar conta' : 'Nova conta'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="account-form" loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="account-form" onSubmit={submit} className="space-y-4">
        <Field label="Nome da conta" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} error={error} placeholder="Ex.: Nubank, Carteira" autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field as="select" label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {Object.entries(ACCOUNT_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Field>
          <Field label="Banco / instituição (opcional)" value={form.institution || ''} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
        </div>
        <MoneyField label="Saldo inicial" value={form.initial_balance || 0} onChange={(v) => setForm({ ...form, initial_balance: v })} allowNegative />
        <p className="-mt-2 text-xs text-slate-500">Quanto havia na conta quando você começou a usar o MyFinance.</p>
        <div>
          <span className="field-label">Cor</span>
          <ColorPicker colors={PALETTE} value={form.color} onChange={(color) => setForm({ ...form, color })} />
        </div>
      </form>
    </Modal>
  )
}

function Statement({ account, onClose }) {
  const { data, loading } = useApi(account ? `/accounts/${account.id}/statement` : null)
  return (
    <Modal open={Boolean(account)} onClose={onClose} title={`Extrato · ${account?.name || ''}`} description={data && `Saldo atual: ${money(data.account.balance)}`} size="lg">
      {loading ? (
        <Spinner />
      ) : !data?.movements.length ? (
        <EmptyState icon={History} title="Sem movimentações" description="Pagamentos, recebimentos e transferências desta conta aparecem aqui." />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.movements.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.description}</p>
                <p className="text-xs text-slate-500">
                  {date(m.movement_date)} · {m.origin === 'transfer' ? 'Transferência' : m.category?.name}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-bold ${m.type === 'in' ? 'text-income' : 'text-expense'}`}>
                  {m.type === 'in' ? '+' : '−'} {money(m.amount)}
                </p>
                <p className="text-xs text-slate-500">saldo {money(m.balance_after)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

export default function Accounts() {
  const { data, loading, error, reload } = useApi('/accounts')
  const [form, setForm] = useState(null)
  const [statement, setStatement] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const active = (data || []).filter((a) => a.status === 'active')
  const inactive = (data || []).filter((a) => a.status !== 'active')
  const total = active.reduce((s, a) => s + Math.round(a.balance * 100), 0) / 100

  const remove = async (a) => {
    try {
      const { data: r } = await api.delete(`/accounts/${a.id}`)
      toast.success(r.mensagem)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const reactivate = async (a) => {
    try {
      await api.put(`/accounts/${a.id}`, { name: a.name, type: a.type, institution: a.institution, initial_balance: a.initial_balance, color: a.color, status: 'active' })
      toast.success('Conta reativada.')
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const Card = ({ a }) => (
    <div className={`card flex flex-col p-5 ${a.status !== 'active' ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ backgroundColor: a.color }}>
          <DynamicIcon name={ACCOUNT_ICONS[a.type]} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{a.name}</p>
          <p className="truncate text-xs text-slate-500">
            {ACCOUNT_TYPES[a.type]}
            {a.institution && ` · ${a.institution}`}
          </p>
        </div>
        {a.status !== 'active' && <Badge>Desativada</Badge>}
      </div>
      <p className="mt-5 text-xs text-slate-500">Saldo atual</p>
      <p className={`text-2xl font-extrabold tracking-tight tabular-nums ${a.balance < 0 ? 'text-expense' : ''}`}>{money(a.balance)}</p>
      <p className="text-xs text-slate-500">Saldo inicial {money(a.initial_balance)}</p>
      <div className="mt-4 flex gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
        <Button size="sm" variant="ghost" icon={History} onClick={() => setStatement(a)}>
          Extrato
        </Button>
        <div className="flex-1" />
        {a.status === 'active' ? (
          <>
            <Button size="icon" variant="ghost" onClick={() => setForm(a)} aria-label="Editar">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="hover:text-expense"
              aria-label="Excluir"
              onClick={() =>
                setConfirm({
                  title: 'Excluir conta?',
                  message: 'Se a conta tiver lançamentos ou transferências, ela será apenas desativada para preservar o histórico.',
                  run: () => remove(a),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => reactivate(a)}>
            Reativar
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <>
      <PageHeader
        title="Contas"
        description="Onde seu dinheiro fica: contas, poupança e carteira."
        actions={
          <Button icon={Plus} onClick={() => setForm({})}>
            Nova conta
          </Button>
        }
      />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : !data?.length ? (
        <div className="card">
          <EmptyState
            icon={Wallet}
            title="Nenhuma conta cadastrada"
            description="Cadastre onde seu dinheiro fica: conta corrente, poupança, carteira..."
            action={
              <Button icon={Plus} onClick={() => setForm({})}>
                Cadastrar conta
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <StatStrip
            className="mb-6"
            items={[
              { label: 'Saldo total das contas ativas', value: money(total), icon: Scale, iconClass: 'text-brand-600', valueClass: total < 0 ? 'text-expense' : '' },
              { label: 'Contas ativas', value: active.length, icon: Wallet, iconClass: 'text-brand-600' },
              { label: 'Com saldo negativo', value: active.filter((a) => a.balance < 0).length, icon: TriangleAlert, iconClass: 'text-amber-500' },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {active.map((a) => (
              <Card key={a.id} a={a} />
            ))}
          </div>
          {inactive.length > 0 && (
            <>
              <h2 className="mt-10 mb-3 font-bold text-slate-600 dark:text-slate-300">Desativadas</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {inactive.map((a) => (
                  <Card key={a.id} a={a} />
                ))}
              </div>
            </>
          )}
        </>
      )}
      <AccountForm open={Boolean(form)} account={form?.id ? form : null} onClose={() => setForm(null)} onSaved={reload} />
      <Statement account={statement} onClose={() => setStatement(null)} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm?.title} message={confirm?.message} confirmLabel="Excluir" onConfirm={() => confirm?.run()} />
    </>
  )
}
