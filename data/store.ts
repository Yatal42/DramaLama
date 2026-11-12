export type Product = {
  id: string;
  title: string;
  price: string;
  highlight?: boolean;
  bonus?: string;
  kind: 'coins' | 'vip' | 'points';
  coins?: number;
  bonusCoins?: number;
  points?: number;
  bonusPoints?: number;
  vipDays?: number;
};

export const firstPurchaseBonus = 50;

export const coinPacks: Product[] = [
  { id: 'c100', title: '100 coins', price: '$1.99', kind: 'coins', coins: 100 },
  {
    id: 'c300',
    title: '300 coins',
    bonus: '+30 bonus',
    price: '$4.99',
    highlight: true,
    kind: 'coins',
    coins: 300,
    bonusCoins: 30,
  },
  {
    id: 'c700',
    title: '700 coins',
    bonus: '+120 bonus',
    price: '$9.99',
    kind: 'coins',
    coins: 700,
    bonusCoins: 120,
  },
  {
    id: 'c1500',
    title: '1,500 coins',
    bonus: '+400 bonus',
    price: '$19.99',
    kind: 'coins',
    coins: 1500,
    bonusCoins: 400,
  },
];

export const vipPlans: Product[] = [
  { id: 'vw', title: 'Weekly VIP', price: '$4.99 / week', kind: 'vip', vipDays: 7 },
  {
    id: 'vm',
    title: 'Monthly VIP',
    bonus: 'Most popular',
    price: '$14.99 / month',
    highlight: true,
    kind: 'vip',
    vipDays: 30,
  },
  { id: 'vy', title: 'Yearly VIP', bonus: 'Save 45%', price: '$99.99 / year', kind: 'vip', vipDays: 365 },
];

export const pointPacks: Product[] = [
  { id: 'p200', title: '200 points', price: '$0.99', kind: 'points', points: 200 },
  {
    id: 'p1000',
    title: '1,000 points',
    bonus: '+100 bonus',
    price: '$3.99',
    kind: 'points',
    points: 1000,
    bonusPoints: 100,
  },
];

export const products = [...vipPlans, ...coinPacks, ...pointPacks];

export function getProduct(id: string) {
  return products.find((item) => item.id === id);
}
