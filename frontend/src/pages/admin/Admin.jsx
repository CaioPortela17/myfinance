import { useState } from 'react'
import { toast } from 'sonner'
import { Users, UserCheck, UserPlus, Activity, Plus, Search, Lock } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { date } from '../../utils/format'
import { CategoryBadge } from '../../utils/icons'
import { Badge, PageHeader, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { Field } from '../../components/ui/Field'

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card p-5">
      <span className="bg-sunset mb-3 flex h-9 w-9 items-center justify-center rounded-xl text-white"><Icon className="h-4 w-4" /></span>
      <p className="text-xs font-semibold text-slate-500 uppercase">{label}</p>
      <p className="text-2xl font-extrabold">{value ?? '—'}</p>
    </div>
  )
}

export default function Admin() {
  const [tab, setTab] = useState('overview')
  const [search, setSearch] = useState('')
  const stats = useApi('/admin/stats')
  const users = useApi(tab === 'users' ? '/admin/users' : null, { search: search || undefined })
  const categories = useApi(tab === 'categories' ? '/admin/categories' : null)
  const [newCat, setNewCat] = useState(null)

  const toggleUser = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u.id}/status`, { status: u.status === 'active' ? 'inactive' : 'active' })
      toast.success(data.mensagem)
      users.reload()
    } catch (err) { toast.error(errorMessage(err)) }
  }
  const toggleCategory = async (c) => {
    try {
      await api.put(`/admin/categories/${c.id}`, { name: c.name, type: c.type, color: c.color, icon: c.icon, status: c.status === 'active' ? 'inactive' : 'active' })
      categories.reload()
    } catch (err) { toast.error(errorMessage(err)) }
  }
  const saveCategory = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/categories', newCat)
      toast.success('Categoria padrão criada para todos os usuários.')
      setNewCat(null)
      categories.reload()
    } catch (err) { toast.error(errorMessage(err)) }
  }
  const s = stats.data

  return (
    <>
      <PageHeader title="Administração" description="Indicadores da plataforma. Os lançamentos financeiros dos usuários não ficam visíveis aqui." />
      <div className="mb-5"><Segmented value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Visão geral' }, { value: 'users', label: 'Usuários' }, { value: 'categories', label: 'Categorias padrão' }]} /></div>

      {tab === 'overview' && (!s ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat icon={Users} label="Usuários" value={s.users.total} />
            <Stat icon={UserCheck} label="Ativos" value={s.users.active} />
            <Stat icon={UserPlus} label="Novos (30 dias)" value={s.users.new_30d} />
            <Stat icon={Activity} label="Entraram (7 dias)" value={s.users.active_7d} />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-4 font-bold">Uso da plataforma</h2>
              <ul className="grid grid-cols-2 gap-3 text-sm">
                {[['Contas', s.usage.accounts], ['Lançamentos', s.usage.transactions], ['Cartões', s.usage.cards], ['Metas', s.usage.goals], ['Orçamentos', s.usage.budgets], ['Recorrências', s.usage.recurrences]].map(([l, v]) => (
                  <li key={l} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><span className="text-slate-500">{l}</span><p className="text-xl font-extrabold">{v}</p></li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="mb-4 font-bold">Cadastros por mês</h2>
              <ul className="space-y-2">
                {s.signups.map((m) => {
                  const max = Math.max(...s.signups.map((x) => x.total), 1)
                  return (
                    <li key={m.key} className="flex items-center gap-3 text-sm">
                      <span className="w-16 text-slate-500">{m.key.split('-').reverse().join('/')}</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="bg-sunset h-full rounded-full" style={{ width: `${(m.total / max) * 100}%` }} /></div>
                      <span className="w-8 text-right font-bold">{m.total}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>
        </>
      ))}

      {tab === 'users' && (
        <>
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="field pl-9" placeholder="Buscar por nome ou e-mail" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {!users.data ? <Spinner /> : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead><tr className="border-b border-slate-100 text-left text-xs text-slate-500 uppercase dark:border-slate-800"><th className="px-4 py-3">Usuário</th><th className="px-4 py-3">Cadastro</th><th className="px-4 py-3">Último acesso</th><th className="px-4 py-3">Uso</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.data.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3"><p className="font-semibold">{u.name} {u.role === 'admin' && <Badge tone="blue">admin</Badge>}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                      <td className="px-4 py-3">{date(u.created_at?.slice(0, 10))}</td>
                      <td className="px-4 py-3">{u.last_login_at ? date(u.last_login_at.slice(0, 10)) : '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{u.accounts_count} contas · {u.transactions_count} lançamentos</td>
                      <td className="px-4 py-3"><Badge tone={u.status === 'active' ? 'green' : 'slate'}>{u.status === 'active' ? 'Ativo' : 'Desativado'}</Badge></td>
                      <td className="px-4 py-3 text-right">{u.role !== 'admin' && <Button size="sm" variant={u.status === 'active' ? 'secondary' : 'success'} onClick={() => toggleUser(u)}>{u.status === 'active' ? 'Desativar' : 'Ativar'}</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'categories' && (
        <>
          <Button icon={Plus} className="mb-4" onClick={() => setNewCat({ name: '', type: 'expense', color: '#FF2D95', icon: 'tag' })}>Nova categoria padrão</Button>
          {!categories.data ? <Spinner /> : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {categories.data.map((c) => (
                <div key={c.id} className={`card flex items-center gap-3 p-4 ${c.status !== 'active' ? 'opacity-50' : ''}`}>
                  <CategoryBadge category={c} />
                  <div className="flex-1"><p className="font-semibold">{c.name}</p><p className="text-xs text-slate-500"><Lock className="mr-1 inline h-3 w-3" />{c.type === 'income' ? 'Receita' : 'Despesa'}</p></div>
                  <Button size="sm" variant="ghost" onClick={() => toggleCategory(c)}>{c.status === 'active' ? 'Desativar' : 'Ativar'}</Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={Boolean(newCat)} onClose={() => setNewCat(null)} size="sm" title="Nova categoria padrão" footer={<><Button variant="secondary" onClick={() => setNewCat(null)}>Cancelar</Button><Button type="submit" form="admin-cat">Criar</Button></>}>
        {newCat && (
          <form id="admin-cat" onSubmit={saveCategory} className="space-y-4">
            <Field label="Nome" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} required autoFocus />
            <Field as="select" label="Tipo" value={newCat.type} onChange={(e) => setNewCat({ ...newCat, type: e.target.value })}><option value="expense">Despesa</option><option value="income">Receita</option></Field>
          </form>
        )}
      </Modal>
    </>
  )
}
