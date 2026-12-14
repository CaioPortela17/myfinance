export const ACCOUNT_TYPES = {
  checking: 'Conta corrente',
  savings: 'Poupança',
  digital: 'Conta digital',
  wallet: 'Carteira',
  cash: 'Dinheiro em espécie',
  investment: 'Investimentos',
}

export const ACCOUNT_ICONS = {
  checking: 'Landmark',
  savings: 'PiggyBank',
  digital: 'Smartphone',
  wallet: 'Wallet',
  cash: 'Banknote',
  investment: 'TrendingUp',
}

export const STATUS = {
  income: {
    pending: { label: 'Pendente', tone: 'amber' },
    completed: { label: 'Recebida', tone: 'green' },
    canceled: { label: 'Cancelada', tone: 'slate' },
    overdue: { label: 'Vencida', tone: 'red' },
  },
  expense: {
    pending: { label: 'Pendente', tone: 'amber' },
    completed: { label: 'Paga', tone: 'green' },
    canceled: { label: 'Cancelada', tone: 'slate' },
    overdue: { label: 'Vencida', tone: 'red' },
  },
}

export const PALETTE = ['#2563EB', '#16A34A', '#DC2626', '#F97316', '#F59E0B', '#8B5CF6', '#EC4899', '#0EA5E9', '#14B8A6', '#6366F1', '#84CC16', '#64748B']

export const CATEGORY_ICONS = [
  'tag', 'utensils', 'home', 'car', 'heart-pulse', 'graduation-cap', 'gamepad-2', 'shopping-bag', 'receipt', 'repeat',
  'plane', 'briefcase', 'laptop', 'store', 'trending-up', 'piggy-bank', 'gift', 'dog', 'baby', 'shirt', 'dumbbell',
  'fuel', 'bus', 'coffee', 'pizza', 'headphones', 'film', 'book-open', 'wrench', 'smartphone', 'wifi', 'zap', 'droplet', 'coins',
]
