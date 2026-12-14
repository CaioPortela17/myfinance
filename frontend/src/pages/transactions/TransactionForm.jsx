import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import Modal from '../../components/ui/Modal'
import Button from '../../components/ui/Button'
import { Field, MoneyField, toApiMoney, toCents } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Misc'
import api, { errorMessage } from '../../services/api'
import { useApi } from '../../hooks/useApi'
import { today } from '../../utils/format'

const empty = (type) => ({
  type,
  description: '',
  amount: 0,
  account_id: '',
  category_id: '',
  competence_date: today(),
  due_date: '',
  settled: false,
  payment_date: today(),
  notes: '',
})

// initial: { type } para criar, ou o lançamento completo para editar
export default function TransactionForm({ open, initial, onClose, onSaved }) {
  const editing = Boolean(initial?.id)
  const [form, setForm] = useState(empty('expense'))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const accounts = useApi(open ? '/accounts' : null)
  const categories = useApi(open ? '/categories' : null)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setForm({
        type: initial.type,
        description: initial.description,
        amount: toCents(initial.amount),
        account_id: String(initial.account_id),
        category_id: String(initial.category_id),
        competence_date: initial.competence_date,
        due_date: initial.due_date || '',
        settled: initial.status === 'completed',
        payment_date: initial.payment_date || today(),
        notes: initial.notes || '',
      })
    } else {
      setForm(empty(initial?.type || 'expense'))
    }
  }, [open, initial, editing])

  // Escolhe a primeira conta automaticamente para agilizar o cadastro
  useEffect(() => {
    if (!editing && open && !form.account_id && accounts.data?.length) {
      const first = accounts.data.find((a) => a.status === 'active')
      if (first) setForm((f) => ({ ...f, account_id: String(first.id) }))
    }
  }, [accounts.data, editing, open, form.account_id])

  const isIncome = form.type === 'income'
  const categoryOptions = useMemo(
    () => (categories.data || []).filter((c) => c.type === form.type && (c.status === 'active' || String(c.id) === form.category_id)),
    [categories.data, form.type, form.category_id]
  )
  const accountOptions = (accounts.data || []).filter((a) => a.status === 'active' || String(a.id) === form.account_id)

  const set = (key) => (e) => setForm({ ...form, [key]: e?.target ? e.target.value : e })

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.description.trim()) next.description = 'Informe uma descrição.'
    if (form.amount <= 0) next.amount = 'O valor deve ser maior que zero.'
    if (!form.account_id) next.account_id = 'Escolha a conta.'
    if (!form.category_id) next.category_id = 'Escolha a categoria.'
    if (!form.competence_date) next.competence_date = 'Informe a data.'
    setErrors(next)
    if (Object.keys(next).length) return

    const payload = {
      type: form.type,
      description: form.description,
      amount: toApiMoney(form.amount),
      account_id: Number(form.account_id),
      category_id: Number(form.category_id),
      competence_date: form.competence_date,
      due_date: isIncome ? null : form.due_date || null,
      payment_date: form.settled ? form.payment_date : null,
      notes: form.notes,
    }
    setSaving(true)
    try {
      if (editing) await api.put(`/transactions/${initial.id}`, payload)
      else await api.post('/transactions', payload)
      toast.success(editing ? 'Lançamento atualizado.' : `${isIncome ? 'Receita' : 'Despesa'} cadastrada.`)
      onSaved?.()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const noun = isIncome ? 'receita' : 'despesa'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Editar ${noun}` : `Nova ${noun}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="tx-form" loading={saving} variant={isIncome ? 'success' : 'primary'}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="tx-form" onSubmit={submit} className="space-y-4">
        {!editing && (
          <Segmented
            value={form.type}
            onChange={(type) => setForm({ ...form, type, category_id: '' })}
            options={[
              { value: 'expense', label: 'Despesa' },
              { value: 'income', label: 'Receita' },
            ]}
          />
        )}
        <Field label="Descrição" value={form.description} onChange={set('description')} error={errors.description} placeholder={isIncome ? 'Ex.: Salário de março' : 'Ex.: Conta de luz'} autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Valor" value={form.amount} onChange={set('amount')} error={errors.amount} />
          <Field label="Data de competência" type="date" value={form.competence_date} onChange={set('competence_date')} error={errors.competence_date} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field as="select" label="Categoria" value={form.category_id} onChange={set('category_id')} error={errors.category_id}>
            <option value="">Selecione...</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Field>
          <Field as="select" label="Conta" value={form.account_id} onChange={set('account_id')} error={errors.account_id}>
            <option value="">Selecione...</option>
            {accountOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Field>
        </div>
        {accounts.data?.length === 0 && <p className="text-sm text-amber-600">Cadastre uma conta em “Contas” antes de lançar.</p>}
        {!isIncome && <Field label="Vencimento (opcional)" type="date" value={form.due_date} onChange={set('due_date')} />}

        <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          {editing && initial.status === 'completed' ? (
            <Field label={isIncome ? 'Data do recebimento' : 'Data do pagamento'} type="date" value={form.payment_date} onChange={set('payment_date')} />
          ) : !editing ? (
            <>
              <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="h-4 w-4 accent-green-600" checked={form.settled} onChange={(e) => setForm({ ...form, settled: e.target.checked })} />
                {isIncome ? 'Já recebi este valor' : 'Já paguei esta despesa'}
              </label>
              {form.settled && <Field className="mt-3" label={isIncome ? 'Data do recebimento' : 'Data do pagamento'} type="date" value={form.payment_date} onChange={set('payment_date')} />}
              {!form.settled && <p className="mt-1 text-xs text-slate-500">Lançamentos pendentes não alteram o saldo da conta até serem {isIncome ? 'recebidos' : 'pagos'}.</p>}
            </>
          ) : (
            <p className="text-xs text-slate-500">Use o botão “{isIncome ? 'Receber' : 'Pagar'}” na lista para efetivar este lançamento.</p>
          )}
        </div>

        <Field as="textarea" rows={2} label="Observações (opcional)" value={form.notes} onChange={set('notes')} />
      </form>
    </Modal>
  )
}
