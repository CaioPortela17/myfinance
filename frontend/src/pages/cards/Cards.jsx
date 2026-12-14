import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, CreditCard, Pencil, Trash2, Receipt, ShoppingBag, Ban, Check, Undo2 } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date, money, today, MONTHS_SHORT } from '../../utils/format'
import { PALETTE } from '../../utils/constants'
import { CategoryBadge } from '../../utils/icons'
import { Link } from 'react-router-dom'
import { Badge, Callout, ColorPicker, EmptyState, ErrorState, PageHeader, ProgressBar, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field, MoneyField, toApiMoney, toCents } from '../../components/ui/Field'

const INVOICE_STATUS = { open: ['blue', 'Aberta'], closed: ['amber', 'Fechada'], overdue: ['red', 'Vencida'], paid: ['green', 'Paga'] }
const ref = (i) => `${MONTHS_SHORT[i.reference_month - 1]}/${i.reference_year}`

function CardForm({ open, card, accounts, onClose, onSaved }) {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!open) return
    setForm(
      card
        ? { ...card, credit_limit: toCents(card.credit_limit), account_id: String(card.account_id) }
        : { name: '', institution: '', credit_limit: 0, closing_day: 5, due_day: 15, account_id: String(accounts[0]?.id || ''), color: '#2563EB' }
    )
  }, [open, card, accounts])

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { name: form.name, institution: form.institution, credit_limit: toApiMoney(form.credit_limit), closing_day: Number(form.closing_day), due_day: Number(form.due_day), account_id: Number(form.account_id), color: form.color, status: card?.status }
      if (card) await api.put(`/credit-cards/${card.id}`, payload)
      else await api.post('/credit-cards', payload)
      toast.success(card ? 'Cartão atualizado.' : 'Cartão cadastrado.')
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
    <Modal open={open} onClose={onClose} title={card ? 'Editar cartão' : 'Novo cartão'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="card-form" loading={saving}>Salvar</Button></>}>
      <form id="card-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do cartão" value={form.name || ''} onChange={set('name')} required autoFocus placeholder="Ex.: Nubank Roxinho" />
          <Field label="Banco (opcional)" value={form.institution || ''} onChange={set('institution')} />
        </div>
        <MoneyField label="Limite total" value={form.credit_limit || 0} onChange={(v) => setForm({ ...form, credit_limit: v })} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Dia de fechamento" type="number" min={1} max={28} value={form.closing_day || ''} onChange={set('closing_day')} />
          <Field label="Dia de vencimento" type="number" min={1} max={28} value={form.due_day || ''} onChange={set('due_day')} />
        </div>
        <Field as="select" label="Conta que paga a fatura" value={form.account_id || ''} onChange={set('account_id')}>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Field>
        <div><span className="field-label">Cor</span><ColorPicker colors={['#2563EB', '#FF7A1A', '#7B2CBF', '#22D3EE', ...PALETTE.slice(1, 6)]} value={form.color} onChange={(color) => setForm({ ...form, color })} /></div>
      </form>
    </Modal>
  )
}

function PurchaseForm({ open, cards, onClose, onSaved }) {
  const categories = useApi(open ? '/categories' : null, { type: 'expense', status: 'active' })
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (open) setForm({ credit_card_id: String(open.cardId || cards[0]?.id || ''), category_id: '', description: '', total_amount: 0, purchase_date: today(), installments_count: 1 })
  }, [open, cards])

  const n = Number(form.installments_count) || 1
  const submit = async (e) => {
    e.preventDefault()
    if (!form.category_id) return toast.error('Escolha a categoria.')
    setSaving(true)
    try {
      await api.post('/purchases', { ...form, credit_card_id: Number(form.credit_card_id), category_id: Number(form.category_id), total_amount: toApiMoney(form.total_amount), installments_count: n })
      toast.success(n > 1 ? `Compra lançada em ${n}x.` : 'Compra lançada.')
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
    <Modal open={Boolean(open)} onClose={onClose} title="Nova compra no cartão" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="purchase-form" loading={saving}>Lançar compra</Button></>}>
      <form id="purchase-form" onSubmit={submit} className="space-y-4">
        <Field label="Descrição" value={form.description || ''} onChange={set('description')} required autoFocus placeholder="Ex.: Tênis novo" />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyField label="Valor total" value={form.total_amount || 0} onChange={(v) => setForm({ ...form, total_amount: v })} />
          <Field as="select" label="Parcelas" value={form.installments_count || 1} onChange={set('installments_count')}>
            {Array.from({ length: 24 }, (_, i) => i + 1).map((x) => (
              <option key={x} value={x}>{x}x {form.total_amount ? `de ${money(Math.floor(form.total_amount / x) / 100)}` : ''}</option>
            ))}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field as="select" label="Cartão" value={form.credit_card_id || ''} onChange={set('credit_card_id')}>
            {cards.filter((c) => c.status === 'active').map((c) => <option key={c.id} value={c.id}>{c.name} (disp. {money(c.available_limit)})</option>)}
          </Field>
          <Field label="Data da compra" type="date" value={form.purchase_date || ''} onChange={set('purchase_date')} />
        </div>
        <Field as="select" label="Categoria" value={form.category_id || ''} onChange={set('category_id')}>
          <option value="">Selecione...</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Field>
        <p className="text-xs text-slate-500">Compras feitas depois do dia de fechamento entram na fatura do mês seguinte.</p>
      </form>
    </Modal>
  )
}

function InvoiceModal({ invoiceId, onClose, onChanged }) {
  const { data, loading, reload } = useApi(invoiceId ? `/invoices/${invoiceId}` : null)
  const [busy, setBusy] = useState(false)
  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(msg)
      reload()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const st = data && INVOICE_STATUS[data.display_status]
  return (
    <Modal
      open={Boolean(invoiceId)}
      onClose={onClose}
      size="lg"
      title={data ? `Fatura ${data.card.name} · ${ref(data)}` : 'Fatura'}
      description={data && `Fecha em ${date(data.closing_date)} · vence em ${date(data.due_date)}`}
      footer={
        data && (
          <>
            <span className="mr-auto self-center text-lg font-extrabold">{money(data.total)}</span>
            {data.status === 'paid' ? (
              <Button variant="secondary" icon={Undo2} loading={busy} onClick={() => run(() => api.patch(`/invoices/${data.id}/unpay`), 'Pagamento estornado.')}>Estornar pagamento</Button>
            ) : (
              <Button variant="success" icon={Check} loading={busy} disabled={!data.total} onClick={() => run(() => api.patch(`/invoices/${data.id}/pay`, { payment_date: today() }), 'Fatura paga! Saldo da conta atualizado.')}>Pagar fatura</Button>
            )}
          </>
        )
      }
    >
      {loading && !data ? <Spinner /> : data && (
        <>
          <div className="mb-3"><Badge tone={st[0]}>{st[1]}</Badge>{data.paid_at && <span className="ml-2 text-xs text-slate-500">paga em {date(data.paid_at)}</span>}</div>
          {data.items.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.items.map((i) => (
                <li key={i.id} className={`flex items-center gap-3 py-2.5 ${i.status === 'canceled' ? 'opacity-50' : ''}`}>
                  <CategoryBadge category={i.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${i.status === 'canceled' ? 'line-through' : ''}`}>{i.description}</p>
                    <p className="text-xs text-slate-500">{date(i.purchase_date)} · parcela {i.installment_number}/{i.installments_count}</p>
                  </div>
                  <span className="text-sm font-bold">{money(i.amount)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="py-6 text-center text-sm text-slate-500">Nenhuma compra nesta fatura.</p>}
        </>
      )}
    </Modal>
  )
}

function InvoicesList({ card, onOpen }) {
  const { data, loading } = useApi(card ? `/credit-cards/${card.id}/invoices` : null)
  if (loading && !data) return <Spinner />
  if (!data?.length) return <p className="py-6 text-center text-sm text-slate-500">Nenhuma fatura ainda.</p>
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {data.map((i) => {
        const [tone, label] = INVOICE_STATUS[i.display_status]
        return (
          <li key={i.id}>
            <button onClick={() => onOpen(i.id)} className="flex w-full items-center gap-3 py-3 text-left hover:opacity-80">
              <span className="w-20 font-bold capitalize">{ref(i)}</span>
              <span className="flex-1 text-xs text-slate-500">vence {date(i.due_date)} · {i.installments_count} itens</span>
              <Badge tone={tone}>{label}</Badge>
              <span className="w-28 text-right font-bold">{money(i.total)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default function Cards() {
  const cards = useApi('/credit-cards')
  const accounts = useApi('/accounts', { status: 'active' })
  const purchases = useApi('/purchases')
  const [tab, setTab] = useState('cards')
  const [form, setForm] = useState(null)
  const [purchase, setPurchase] = useState(null)
  const [invoicesOf, setInvoicesOf] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const reload = () => { cards.reload(); purchases.reload() }
  const run = async (fn) => {
    try {
      const { data } = await fn()
      toast.success(data.mensagem || 'Feito!')
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const list = cards.data || []
  const noAccounts = accounts.data && !accounts.data.length

  return (
    <>
      <PageHeader
        title="Cartões de crédito"
        description="Limite, faturas e compras parceladas."
        actions={
          <>
            <Button variant="secondary" icon={ShoppingBag} onClick={() => setPurchase({})} disabled={!list.some((c) => c.status === 'active')}>Nova compra</Button>
            <Button icon={Plus} onClick={() => setForm({})} disabled={noAccounts}>Novo cartão</Button>
          </>
        }
      />
      {noAccounts && (
        <Callout action={<Link to="/app/contas"><Button size="sm" variant="secondary" icon={Plus}>Cadastrar conta</Button></Link>}>
          Cadastre uma conta antes: ela será usada para pagar a fatura.
        </Callout>
      )}
      <div className="mb-4"><Segmented value={tab} onChange={setTab} options={[{ value: 'cards', label: 'Cartões' }, { value: 'purchases', label: 'Compras parceladas' }]} /></div>

      {tab === 'cards' && (cards.error ? <ErrorState message={cards.error} onRetry={cards.reload} /> : cards.loading && !cards.data ? <Spinner /> : !list.length ? (
        <div className="card"><EmptyState icon={CreditCard} title="Nenhum cartão" description="Cadastre seu cartão para acompanhar limite, faturas e parcelas." action={<Button icon={Plus} onClick={() => setForm({})} disabled={noAccounts}>Cadastrar cartão</Button>} /></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => (
            <div key={c.id} className={`card overflow-hidden ${c.status !== 'active' ? 'opacity-60' : ''}`}>
              <div className="relative p-5 text-white" style={{ background: `linear-gradient(135deg, ${c.color}, #0f172a)` }}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-2xl">{c.name}</p>
                    <p className="text-xs text-white/70">{c.institution || 'Cartão de crédito'} · fecha dia {c.closing_day} · vence dia {c.due_day}</p>
                  </div>
                  <CreditCard className="h-7 w-7 opacity-80" />
                </div>
                <p className="mt-6 text-xs text-white/70">Disponível</p>
                <p className="text-2xl font-extrabold">{money(c.available_limit)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, c.used_percent)}%` }} /></div>
                <p className="mt-1 text-xs text-white/70">{money(c.used_limit)} usados de {money(c.credit_limit)}</p>
                {c.status !== 'active' && <span className="absolute top-3 right-3"><Badge>Desativado</Badge></span>}
              </div>
              <div className="p-4">
                {c.current_invoice ? (
                  <button onClick={() => setInvoice(c.current_invoice.id)} className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-left hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800">
                    <span className="text-sm">Fatura de <strong className="capitalize">{ref(c.current_invoice)}</strong><br /><span className="text-xs text-slate-500">vence {date(c.current_invoice.due_date)}</span></span>
                    <span className="font-extrabold">{money(c.current_invoice.total)}</span>
                  </button>
                ) : <p className="text-sm text-slate-500">Nenhuma fatura em aberto.</p>}
                {c.overdue_invoices > 0 && <p className="mt-2 text-xs font-semibold text-expense">{c.overdue_invoices} {c.overdue_invoices === 1 ? "fatura vencida" : "faturas vencidas"}</p>}
                <div className="mt-3 flex gap-1">
                  {c.status === 'active' && <Button size="sm" variant="ghost" icon={ShoppingBag} onClick={() => setPurchase({ cardId: c.id })}>Compra</Button>}
                  <Button size="sm" variant="ghost" icon={Receipt} onClick={() => setInvoicesOf(c)}>Faturas</Button>
                  <div className="flex-1" />
                  <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setForm(c)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Excluir" className="hover:text-expense" onClick={() => setConfirm({ title: 'Excluir cartão?', message: 'Se o cartão tiver compras, ele será apenas desativado.', run: () => run(() => api.delete(`/credit-cards/${c.id}`)) })}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}

      {tab === 'purchases' && (purchases.loading && !purchases.data ? <Spinner /> : !purchases.data?.length ? (
        <div className="card"><EmptyState icon={ShoppingBag} title="Nenhuma compra no cartão" /></div>
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {purchases.data.map((p) => (
            <div key={p.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${p.status === 'canceled' ? 'opacity-60' : ''}`}>
              <CategoryBadge category={p.category} />
              <div className="min-w-0 flex-1">
                <p className={`truncate font-semibold ${p.status === 'canceled' ? 'line-through' : ''}`}>{p.description}</p>
                <p className="text-xs text-slate-500">{p.card?.name} · {date(p.purchase_date)} · {p.installments_count}x de {money(p.installments[p.installments.length - 1]?.amount)} · {p.paid_installments}/{p.installments_count} pagas</p>
                <div className="mt-1.5 max-w-xs"><ProgressBar percent={(p.paid_installments / p.installments_count) * 100} color={p.card?.color} /></div>
              </div>
              {p.status === 'canceled' && <Badge>Cancelada</Badge>}
              <span className="font-bold">{money(p.total_amount)}</span>
              {p.status !== 'canceled' && <Button size="icon" variant="ghost" aria-label="Cancelar compra" title="Cancelar compra" onClick={() => setConfirm({ title: 'Cancelar compra?', message: 'As parcelas ainda não pagas serão canceladas e o limite liberado. Parcelas de faturas pagas continuam no histórico.', run: () => run(() => api.delete(`/purchases/${p.id}`)) })}><Ban className="h-4 w-4" /></Button>}
            </div>
          ))}
        </div>
      ))}

      <CardForm open={Boolean(form)} card={form?.id ? form : null} accounts={accounts.data || []} onClose={() => setForm(null)} onSaved={reload} />
      <PurchaseForm open={purchase} cards={list} onClose={() => setPurchase(null)} onSaved={reload} />
      <Modal open={Boolean(invoicesOf)} onClose={() => setInvoicesOf(null)} title={`Faturas · ${invoicesOf?.name || ''}`}>
        <InvoicesList card={invoicesOf} onOpen={(id) => { setInvoicesOf(null); setInvoice(id) }} />
      </Modal>
      <InvoiceModal invoiceId={invoice} onClose={() => setInvoice(null)} onChanged={reload} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm?.title} message={confirm?.message} confirmLabel="Confirmar" onConfirm={() => confirm?.run()} />
    </>
  )
}
