import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Repeat, Pencil, Pause, Play, Square } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date, money, shortDate, today } from '../../utils/format'
import { CategoryBadge } from '../../utils/icons'
import { Badge, EmptyState, ErrorState, PageHeader, Spinner, StatStrip } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field, MoneyField, toApiMoney, toCents } from '../../components/ui/Field'

export const FREQUENCIES = { weekly: 'Semanal', monthly: 'Mensal', bimonthly: 'Bimestral', quarterly: 'Trimestral', semiannual: 'Semestral', annual: 'Anual' }
const STATUS = { active: ['green', 'Ativa'], paused: ['amber', 'Pausada'], ended: ['slate', 'Encerrada'] }

function RecurrenceForm({ open, rec, onClose, onSaved }) {
  const accounts = useApi(open ? '/accounts' : null, { status: 'active' })
  const categories = useApi(open ? '/categories' : null, { type: 'expense', status: 'active' })
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!open) return
    setForm(rec
      ? { ...rec, amount: toCents(rec.amount), account_id: String(rec.account_id), category_id: String(rec.category_id), end_date: rec.end_date || '', apply_to_pending: true }
      : { description: '', amount: 0, account_id: '', category_id: '', frequency: 'monthly', start_date: today(), end_date: '' })
  }, [open, rec])
  useEffect(() => {
    if (open && !form.account_id && accounts.data?.length) setForm((f) => ({ ...f, account_id: String(accounts.data[0].id) }))
  }, [open, accounts.data, form.account_id])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.category_id) return toast.error('Escolha a categoria.')
    setSaving(true)
    try {
      const payload = { ...form, amount: toApiMoney(form.amount), account_id: Number(form.account_id), category_id: Number(form.category_id), end_date: form.end_date || null }
      delete payload.account; delete payload.category; delete payload.upcoming; delete payload.id; delete payload.status; delete payload.next_occurrence; delete payload.generated_count
      if (rec) await api.put(`/recurrences/${rec.id}`, payload)
      else await api.post('/recurrences', payload)
      toast.success(rec ? 'Recorrência atualizada.' : 'Recorrência criada! As próximas despesas já foram lançadas.')
      onSaved()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <Modal open={open} onClose={onClose} title={rec ? 'Editar recorrência' : 'Nova despesa recorrente'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="rec-form" loading={saving}>Salvar</Button></>}>
      <form id="rec-form" onSubmit={submit} className="space-y-4">
        <Field label="Descrição" value={form.description || ''} onChange={set('description')} required autoFocus placeholder="Ex.: Aluguel, Internet, Academia" />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Valor" value={form.amount || 0} onChange={(v) => setForm({ ...form, amount: v })} />
          <Field as="select" label="Frequência" value={form.frequency} onChange={set('frequency')}>
            {Object.entries(FREQUENCIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Primeiro vencimento" type="date" value={form.start_date || ''} onChange={set('start_date')} />
          <Field label="Data final (opcional)" type="date" value={form.end_date || ''} onChange={set('end_date')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field as="select" label="Categoria" value={form.category_id || ''} onChange={set('category_id')}>
            <option value="">Selecione...</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Field>
          <Field as="select" label="Conta" value={form.account_id || ''} onChange={set('account_id')}>
            {accounts.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Field>
        </div>
        {rec && (
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-600" checked={Boolean(form.apply_to_pending)} onChange={(e) => setForm({ ...form, apply_to_pending: e.target.checked })} />
            <span><strong>Aplicar também nas despesas já geradas e não pagas</strong><br /><span className="text-slate-500">Desmarcado, a mudança vale só para as próximas ocorrências.</span></span>
          </label>
        )}
      </form>
    </Modal>
  )
}

export default function Recurrences() {
  const { data, loading, error, reload } = useApi('/recurrences')
  const [form, setForm] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const run = async (fn, msg) => {
    try { await fn(); toast.success(msg); reload() } catch (err) { toast.error(errorMessage(err)) }
  }
  const monthly = (data || []).filter((r) => r.status === 'active').reduce((s, r) => {
    const factor = { weekly: 52 / 12, monthly: 1, bimonthly: 1 / 2, quarterly: 1 / 3, semiannual: 1 / 6, annual: 1 / 12 }[r.frequency]
    return s + r.amount * factor
  }, 0)

  return (
    <>
      <PageHeader title="Despesas recorrentes" description="Contas que se repetem e são lançadas automaticamente." actions={<Button icon={Plus} onClick={() => setForm({})}>Nova recorrência</Button>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <Spinner /> : !data?.length ? (
        <div className="card"><EmptyState icon={Repeat} title="Nenhuma despesa recorrente" description="Cadastre aluguel, internet, streaming... O MyFinance lança cada vencimento automaticamente nas suas despesas." action={<Button icon={Plus} onClick={() => setForm({})}>Criar recorrência</Button>} /></div>
      ) : (
        <>
        <StatStrip
          className="mb-6"
          items={[
            { label: 'Custo fixo estimado por mês', value: money(monthly), icon: Repeat, iconClass: 'text-expense' },
            { label: 'Ativas', value: data.filter((r) => r.status === 'active').length, icon: Play, iconClass: 'text-income' },
            { label: 'Pausadas', value: data.filter((r) => r.status === 'paused').length, icon: Pause, iconClass: 'text-amber-500' },
          ]}
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((r) => {
            const [tone, label] = STATUS[r.status]
            return (
              <div key={r.id} className={`card flex flex-col p-5 ${r.status === 'ended' ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-3">
                  <CategoryBadge category={r.category} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{r.description}</p>
                    <p className="text-xs text-slate-500">{FREQUENCIES[r.frequency]} · {r.account?.name}</p>
                  </div>
                  <Badge tone={tone}>{label}</Badge>
                </div>
                <p className="mt-4 text-2xl font-extrabold">{money(r.amount)}</p>
                <p className="text-xs text-slate-500">desde {date(r.start_date)}{r.end_date && ` até ${date(r.end_date)}`} · {r.generated_count ?? 0} lançamentos gerados</p>
                {r.upcoming.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.upcoming.map((d) => <span key={d} className="rounded-lg bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-600/15 dark:text-brand-200">{shortDate(d)}</span>)}
                  </div>
                )}
                {r.status !== 'ended' && (
                  <div className="mt-4 flex gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {r.status === 'active'
                      ? <Button size="sm" variant="ghost" icon={Pause} onClick={() => run(() => api.patch(`/recurrences/${r.id}/pause`), 'Recorrência pausada.')}>Pausar</Button>
                      : <Button size="sm" variant="ghost" icon={Play} onClick={() => run(() => api.patch(`/recurrences/${r.id}/resume`), 'Recorrência retomada.')}>Retomar</Button>}
                    <div className="flex-1" />
                    <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setForm(r)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" aria-label="Encerrar" title="Encerrar" className="hover:text-expense" onClick={() => setConfirm({ run: () => run(() => api.delete(`/recurrences/${r.id}`), 'Recorrência encerrada.') })}><Square className="h-4 w-4" /></Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
        </>
      )}
      <RecurrenceForm open={Boolean(form)} rec={form?.id ? form : null} onClose={() => setForm(null)} onSaved={reload} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Encerrar recorrência?" message="Nenhuma nova despesa será gerada. As já lançadas continuam nas suas despesas." confirmLabel="Encerrar" onConfirm={() => confirm?.run()} />
    </>
  )
}
