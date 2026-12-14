import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Lock, RotateCcw, Tags } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import api, { errorMessage } from '../../services/api'
import { CATEGORY_ICONS, PALETTE } from '../../utils/constants'
import { CategoryBadge, DynamicIcon } from '../../utils/icons'
import { Badge, ColorPicker, EmptyState, ErrorState, PageHeader, Segmented, Spinner } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Field } from '../../components/ui/Field'

function CategoryForm({ open, category, type, onClose, onSaved }) {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (open) setForm(category ? { ...category } : { name: '', type, color: PALETTE[3], icon: 'tag' })
  }, [open, category, type])

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { name: form.name, type: form.type, color: form.color, icon: form.icon, status: form.status }
      if (category) await api.put(`/categories/${category.id}`, payload)
      else await api.post('/categories', payload)
      toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.')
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
      title={category ? 'Editar categoria' : 'Nova categoria'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="category-form" loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3">
          <CategoryBadge category={form} />
          <Field className="flex-1" label="Nome" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
        </div>
        <Segmented
          value={form.type}
          onChange={(t) => setForm({ ...form, type: t })}
          options={[
            { value: 'expense', label: 'Despesa' },
            { value: 'income', label: 'Receita' },
          ]}
        />
        <div>
          <span className="field-label">Cor</span>
          <ColorPicker colors={PALETTE} value={form.color} onChange={(color) => setForm({ ...form, color })} />
        </div>
        <div>
          <span className="field-label">Ícone</span>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
            {CATEGORY_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                onClick={() => setForm({ ...form, icon })}
                className={`flex aspect-square items-center justify-center rounded-lg transition ${form.icon === icon ? 'text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                style={form.icon === icon ? { backgroundColor: form.color } : undefined}
                aria-label={icon}
              >
                <DynamicIcon name={icon} className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default function Categories() {
  const [type, setType] = useState('expense')
  const { data, loading, error, reload } = useApi('/categories')
  const [form, setForm] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const items = (data || []).filter((c) => c.type === type)

  const remove = async (c) => {
    try {
      const { data: r } = await api.delete(`/categories/${c.id}`)
      toast.success(r.mensagem)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const reactivate = async (c) => {
    try {
      await api.put(`/categories/${c.id}`, { name: c.name, type: c.type, color: c.color, icon: c.icon, status: 'active' })
      toast.success('Categoria reativada.')
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Categorias"
        description="Organize receitas e despesas. As categorias padrão não podem ser removidas."
        actions={
          <Button icon={Plus} onClick={() => setForm({})}>
            Nova categoria
          </Button>
        }
      />
      <div className="mb-4">
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: 'expense', label: 'Despesas' },
            { value: 'income', label: 'Receitas' },
          ]}
        />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : !items.length ? (
        <div className="card">
          <EmptyState
            icon={Tags}
            title={`Nenhuma categoria de ${type === 'income' ? 'receita' : 'despesa'}`}
            description="Crie categorias para organizar seus lançamentos do seu jeito."
            action={<Button icon={Plus} onClick={() => setForm({})}>Nova categoria</Button>}
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => (
            <div key={c.id} className={`card flex items-center gap-3 p-4 ${c.status !== 'active' ? 'opacity-60' : ''}`}>
              <CategoryBadge category={c} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.name}</p>
                <div className="mt-0.5 flex gap-1">
                  {c.is_default ? (
                    <Badge tone="blue">
                      <Lock className="mr-1 h-3 w-3" /> Padrão
                    </Badge>
                  ) : (
                    <Badge>Personalizada</Badge>
                  )}
                  {c.status !== 'active' && <Badge tone="amber">Desativada</Badge>}
                </div>
              </div>
              {!c.is_default &&
                (c.status === 'active' ? (
                  <>
                    <Button size="icon" variant="ghost" onClick={() => setForm(c)} aria-label="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="hover:text-expense"
                      aria-label="Excluir"
                      onClick={() =>
                        setConfirm({ message: 'Se a categoria já foi usada em lançamentos, ela será desativada em vez de excluída.', run: () => remove(c) })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => reactivate(c)}>
                    Reativar
                  </Button>
                ))}
            </div>
          ))}
        </div>
      )}
      <CategoryForm open={Boolean(form)} category={form?.id ? form : null} type={type} onClose={() => setForm(null)} onSaved={reload} />
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Excluir categoria?" message={confirm?.message} confirmLabel="Excluir" onConfirm={() => confirm?.run()} />
    </>
  )
}
