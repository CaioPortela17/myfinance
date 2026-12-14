import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import AuthShell from './AuthShell'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import api, { errorMessage } from '../../services/api'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setError('A senha deve ter no mínimo 8 caracteres.')
    if (form.password !== form.confirm) return setError('As senhas não conferem.')
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/reset-password', { token, password: form.password })
      toast.success(data.mensagem)
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Criar nova senha"
      subtitle="Escolha uma senha com pelo menos 8 caracteres."
      footer={
        <Link to="/esqueci-senha" className="font-semibold text-brand-600 hover:underline">
          Pedir um novo link
        </Link>
      }
    >
      {!token ? (
        <p className="text-sm text-expense">Link inválido. Peça um novo link de recuperação.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <Field label="Nova senha" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoFocus />
          <Field label="Confirme a nova senha" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Salvar nova senha
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
