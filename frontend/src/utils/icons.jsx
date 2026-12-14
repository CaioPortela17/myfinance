import {
  Tag, Utensils, House, Car, HeartPulse, GraduationCap, Gamepad2, ShoppingBag, Receipt, Repeat, Plane, Briefcase,
  Laptop, Store, TrendingUp, PiggyBank, Gift, Dog, Baby, Shirt, Dumbbell, Fuel, Bus, Coffee, Pizza, Headphones, Film,
  BookOpen, Wrench, Smartphone, Wifi, Zap, Droplet, Coins, Landmark, Wallet, Banknote,
} from 'lucide-react'

// Só os ícones usados no app (importar o pacote inteiro deixaria o site pesado)
const ICONS = {
  tag: Tag, utensils: Utensils, home: House, car: Car, 'heart-pulse': HeartPulse, 'graduation-cap': GraduationCap,
  'gamepad-2': Gamepad2, 'shopping-bag': ShoppingBag, receipt: Receipt, repeat: Repeat, plane: Plane, briefcase: Briefcase,
  laptop: Laptop, store: Store, 'trending-up': TrendingUp, 'piggy-bank': PiggyBank, gift: Gift, dog: Dog, baby: Baby,
  shirt: Shirt, dumbbell: Dumbbell, fuel: Fuel, bus: Bus, coffee: Coffee, pizza: Pizza, headphones: Headphones, film: Film,
  'book-open': BookOpen, wrench: Wrench, smartphone: Smartphone, wifi: Wifi, zap: Zap, droplet: Droplet, coins: Coins,
  // ícones dos tipos de conta
  Landmark, PiggyBank, Smartphone, Wallet, Banknote, TrendingUp,
}

export function iconComponent(name) {
  return ICONS[name] || Tag
}

export function DynamicIcon({ name, ...props }) {
  const Icon = iconComponent(name)
  return <Icon {...props} />
}

export function CategoryBadge({ category, size = 'md' }) {
  if (!category) return null
  const box = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center rounded-xl`}
      style={{ backgroundColor: `${category.color}1f`, color: category.color }}
    >
      <DynamicIcon name={category.icon} className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </span>
  )
}
