import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-5 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <Link to="/" className="mt-2 font-semibold text-brand-600 hover:underline">
        Voltar para o início
      </Link>
    </div>
  )
}
