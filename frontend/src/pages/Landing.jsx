import { Link } from 'react-router-dom'
import { ArrowRight, ChartPie, ShieldCheck, Target, Wallet, ArrowLeftRight, FileText, CircleCheck } from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'

const FEATURES = [
  { icon: Wallet, title: 'Todas as contas juntas', text: 'Conta corrente, poupança, carteira e dinheiro, cada uma com o saldo calculado a partir das movimentações.' },
  { icon: CircleCheck, title: 'Contas a pagar sob controle', text: 'Lance despesas com vencimento, marque como pagas e veja na hora o que está pendente ou vencido.' },
  { icon: ChartPie, title: 'Orçamento por categoria', text: 'Defina limites mensais e receba alerta quando chegar a 80% ou estourar.' },
  { icon: Target, title: 'Metas financeiras', text: 'Viagem, reserva de emergência, notebook novo: registre aportes e acompanhe o progresso.' },
  { icon: ArrowLeftRight, title: 'Transferências entre contas', text: 'Mova dinheiro entre suas contas sem bagunçar o relatório de receitas e despesas.' },
  { icon: FileText, title: 'Relatórios e CSV', text: 'Fluxo de caixa, gastos por categoria e exportação para planilha com os filtros que você escolher.' },
]

export default function Landing() {
  const { user } = useAuth()
  return (
    <div className="min-h-dvh bg-white dark:bg-slate-950">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to="/app" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
              Ir para o app
            </Link>
          ) : (
            <>
              <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
                Entrar
              </Link>
              <Link to="/cadastro" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 lg:grid-cols-2 lg:pt-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Gratuito e seus dados só seus
          </span>
          <h1 className="mt-5 text-4xl leading-[1.1] font-extrabold tracking-tight text-navy-900 sm:text-5xl dark:text-white">
            Sua vida financeira organizada em um só lugar.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-slate-600 dark:text-slate-400">
            Tenha controle do seu dinheiro, acompanhe seus gastos e alcance seus objetivos financeiros com o MyFinance.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={user ? '/app' : '/cadastro'} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
              Começar agora <ArrowRight className="h-4 w-4" />
            </Link>
            {!user && (
              <Link to="/login" className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900">
                Já tenho conta
              </Link>
            )}
          </div>
        </div>

        {/* Prévia ilustrativa do dashboard */}
        <div className="relative" aria-hidden="true">
          <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-100 via-white to-green-100 blur-2xl dark:from-brand-600/20 dark:via-slate-950 dark:to-green-500/10" />
          <div className="relative rounded-3xl bg-navy-900 p-5 shadow-2xl">
            <p className="text-xs font-medium text-blue-200/70">Saldo total</p>
            <p className="mt-1 text-3xl font-extrabold text-white">R$ 12.480,90</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/8 p-3">
                <p className="text-xs text-blue-200/70">Receitas do mês</p>
                <p className="mt-1 font-bold text-green-400">+ R$ 6.200,00</p>
              </div>
              <div className="rounded-2xl bg-white/8 p-3">
                <p className="text-xs text-blue-200/70">Despesas do mês</p>
                <p className="mt-1 font-bold text-red-400">− R$ 3.845,30</p>
              </div>
            </div>
            <div className="mt-5 flex h-28 items-end gap-2">
              {[40, 62, 48, 75, 58, 88].map((h, i) => (
                <div key={i} className="flex flex-1 items-end gap-1">
                  <div className="flex-1 rounded-t-md bg-green-500/80" style={{ height: `${h}%` }} />
                  <div className="flex-1 rounded-t-md bg-red-500/70" style={{ height: `${h * 0.6}%` }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-20 dark:border-slate-900 dark:bg-slate-900/40">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Tudo o que você precisa para cuidar do seu dinheiro</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-600/15">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-500">
        MyFinance · Projeto Full Stack · Digital College FS37
      </footer>
    </div>
  )
}
