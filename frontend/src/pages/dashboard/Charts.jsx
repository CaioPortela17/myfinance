import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { compactMoney, money, MONTHS_SHORT } from '../../utils/format'

const axis = { stroke: '#94a3b8', fontSize: 12, tickLine: false, axisLine: false }
const monthTick = (key) => {
  const [y, m] = key.split('-')
  return `${MONTHS_SHORT[Number(m) - 1]}/${y.slice(2)}`
}

export function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label !== undefined && <p className="mb-1 font-semibold">{labelFormatter ? labelFormatter(label) : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey ?? p.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color || p.payload?.color }} />
          <span className="text-slate-500">{p.name}:</span>
          <span className="font-semibold">{money(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

export function IncomeExpenseChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barGap={4} margin={{ left: -8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
        <XAxis dataKey="key" tickFormatter={monthTick} {...axis} />
        <YAxis tickFormatter={compactMoney} width={70} {...axis} />
        <Tooltip content={<ChartTooltip labelFormatter={monthTick} />} cursor={{ fill: '#94a3b8', fillOpacity: 0.08 }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="income" name="Receitas" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expense" name="Despesas" fill="#dc2626" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function BalanceChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: -8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
        <XAxis dataKey="key" tickFormatter={monthTick} {...axis} />
        <YAxis tickFormatter={compactMoney} width={70} {...axis} />
        <Tooltip content={<ChartTooltip labelFormatter={monthTick} />} />
        <Area type="monotone" dataKey="balance" name="Saldo" stroke="#2563eb" strokeWidth={2.5} fill="url(#balanceFill)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function MonthlyExpensesChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: -8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
        <XAxis dataKey="key" tickFormatter={monthTick} {...axis} />
        <YAxis tickFormatter={compactMoney} width={70} {...axis} />
        <Tooltip content={<ChartTooltip labelFormatter={monthTick} />} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="expected" name="Previsto" stroke="#F59E0B" strokeWidth={2} strokeDasharray="5 4" dot={false} />
        <Line type="monotone" dataKey="realized" name="Pago" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function CategoryDonut({ data }) {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="total" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="none">
              {data.map((d) => (
                <Cell key={d.category_id} fill={d.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-2">
        {data.slice(0, 6).map((d) => (
          <li key={d.category_id} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="flex-1 truncate">{d.name}</span>
            <span className="text-slate-500">{d.percent}%</span>
            <span className="w-24 text-right font-semibold">{money(d.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
