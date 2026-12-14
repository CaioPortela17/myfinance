import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import AuthShell from './AuthShell'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { useAuth } from '../../contexts/AuthContext'
import { errorMessage } from '../../services/api'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Informe seu nome.'
    if (form.password.length < 8) next.password = 'A senha deve ter no mínimo 8 caracteres.'
    if (form.password !== form.confirm) next.confirm = 'As senhas não conferem.'
    setErrors(next)
    if (Object.keys(next).length) return

    setError('')
    setLoading(true)
    try {
      await register({ name: form.name, email: form.email, password: form.password })
      toast.success('Conta criada! Bem-vindo ao MyFinance.')
      navigate('/app', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Crie sua conta"
      subtitle="Leva menos de um minuto."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
        <Field label="Nome completo" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} placeholder="Seu nome" />
        <Field label="E-mail" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" />
        <Field label="Senha" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="Mínimo de 8 caracteres." />
        <Field label="Confirme a senha" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Criar conta
        </Button>
      </form>
    </AuthShell>
  )
}
