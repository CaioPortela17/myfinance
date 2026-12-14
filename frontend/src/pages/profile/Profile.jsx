import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Moon, Sun, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import api, { errorMessage } from '../../services/api'
import { date, initials } from '../../utils/format'
import { PageHeader, Segmented } from '../../components/ui/Misc'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { Field } from '../../components/ui/Field'

function Section({ title, description, children }) {
  return (
    <section className="card grid gap-6 p-5 md:grid-cols-3 md:p-6">
      <div>
        <h2 className="font-bold">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      <div className="md:col-span-2">{children}</div>
    </section>
  )
}

export default function Profile() {
  const { user, setUser, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const [profile, setProfile] = useState({ name: user.name, email: user.email, phone: user.phone || '', birth_date: user.birth_date || '' })
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm: '' })
  const [saving, setSaving] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving('profile')
    try {
      const { data } = await api.put('/users/profile', profile)
      setUser(data.user)
      toast.success('Perfil atualizado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving('')
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    if (passwords.new_password !== passwords.confirm) return toast.error('As senhas novas não conferem.')
    setSaving('password')
    try {
      await api.put('/users/password', { current_password: passwords.current_password, new_password: passwords.new_password })
      toast.success('Senha alterada.')
      setPasswords({ current_password: '', new_password: '', confirm: '' })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving('')
    }
  }

  const deleteAccount = async () => {
    setSaving('delete')
    try {
      await api.delete('/users/account', { data: { password: deletePassword } })
      logout()
      toast.success('Sua conta foi excluída.')
      navigate('/')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving('')
    }
  }

  return (
    <>
      <PageHeader title="Perfil e configurações" />
      <div className="card mb-6 flex items-center gap-4 p-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-lg font-bold text-white">{initials(user.name)}</span>
        <div>
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-sm text-slate-500">
            {user.email} · cliente desde {date(user.created_at)}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <Section title="Dados pessoais" description="Seu nome e e-mail de acesso.">
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
            <Field label="E-mail" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required />
            <Field label="Telefone (opcional)" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            <Field label="Data de nascimento (opcional)" type="date" value={profile.birth_date} onChange={(e) => setProfile({ ...profile, birth_date: e.target.value })} />
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving === 'profile'}>
                Salvar alterações
              </Button>
            </div>
          </form>
        </Section>

        <Section title="Senha" description="Use pelo menos 8 caracteres.">
          <form onSubmit={savePassword} className="grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2" label="Senha atual" type="password" autoComplete="current-password" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} required />
            <Field label="Nova senha" type="password" autoComplete="new-password" minLength={8} value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} required />
            <Field label="Confirme a nova senha" type="password" autoComplete="new-password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} required />
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving === 'password'}>
                Alterar senha
              </Button>
            </div>
          </form>
        </Section>

        <Section title="Aparência" description="Escolha o tema do app.">
          <Segmented
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: (<span className="flex items-center gap-1.5"><Sun className="h-4 w-4" /> Claro</span>) },
              { value: 'dark', label: (<span className="flex items-center gap-1.5"><Moon className="h-4 w-4" /> Escuro</span>) },
            ]}
          />
        </Section>

        <Section title="Excluir conta" description="Seus dados, seu controle (LGPD).">
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
            <p className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-400">
              <ShieldAlert className="h-4 w-4" /> Esta ação não pode ser desfeita
            </p>
            <p className="mt-1 text-sm text-red-700/80 dark:text-red-400/80">Todas as contas, lançamentos, metas e orçamentos serão apagados definitivamente.</p>
            <Button variant="danger" className="mt-4" onClick={() => setDeleteOpen(true)}>
              Excluir minha conta
            </Button>
          </div>
        </Section>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="sm"
        title="Excluir conta definitivamente?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Voltar
            </Button>
            <Button variant="danger" loading={saving === 'delete'} disabled={!deletePassword} onClick={deleteAccount}>
              Excluir tudo
            </Button>
          </>
        }
      >
        <Field label="Digite sua senha para confirmar" type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoFocus />
      </Modal>
    </>
  )
}
