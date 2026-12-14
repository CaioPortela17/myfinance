import { Link } from 'react-router-dom'
import Logo from '../../components/Logo'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="bg-night hidden flex-col justify-between p-12 text-white lg:flex">
        <Link to="/">
          <Logo light />
        </Link>
        <div>
          <p className="font-display text-5xl leading-[1.05]">Tenha controle do seu dinheiro e alcance seus <span className="text-sunset">objetivos</span>.</p>
          <p className="mt-4 text-purple-200/80">Receitas, despesas, contas, metas e orçamentos em um só lugar.</p>
        </div>
        <p className="text-sm text-purple-200/60">© {new Date().getFullYear()} MyFinance</p>
      </div>
      <div className="flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <h1 className="font-display text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </div>
    </div>
  )
}
