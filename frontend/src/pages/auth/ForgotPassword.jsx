import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import AuthShell from './AuthShell'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import api, { errorMessage } from '../../services/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      setDone(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Esqueci minha senha"
      subtitle="Enviaremos um link para você criar uma nova senha."
      footer={
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          Voltar para o login
        </Link>
      }
    >
      {done ? (
        <div className="rounded-2xl bg-green-50 p-5 text-sm text-green-800 dark:bg-green-500/10 dark:text-green-300">
          <MailCheck className="mb-2 h-6 w-6" />
          <p className="font-semibold">{done.mensagem}</p>
          <p className="mt-1">Confira também a caixa de spam. O link vale por 1 hora.</p>
          {done.dev_link && (
            <a href={done.dev_link} className="mt-3 block font-semibold break-all underline">
              (modo desenvolvimento) Abrir link
            </a>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <Field label="E-mail da conta" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoFocus />
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Enviar link
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
