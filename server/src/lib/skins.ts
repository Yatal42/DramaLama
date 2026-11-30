export type SkinSlot = 'skin' | 'hairColor' | 'hair' | 'cloth' | 'accessory';

export type ShopSkin = {
  id: string;
  slot: SkinSlot;
  name: string;
  price: number;
};

export const shopSkins: ShopSkin[] = [
  { id: 'skin-sand', slot: 'skin', name: 'Sand', price: 10 },
  { id: 'skin-porcelain', slot: 'skin', name: 'Porcelain', price: 15 },
  { id: 'skin-bronze', slot: 'skin', name: 'Bronze', price: 20 },
  { id: 'skin-umber', slot: 'skin', name: 'Umber', price: 25 },
  { id: 'skin-night', slot: 'skin', name: 'Night', price: 30 },
  { id: 'hair-ink', slot: 'hairColor', name: 'Ink hair', price: 15 },
  { id: 'hair-copper', slot: 'hairColor', name: 'Copper hair', price: 20 },
  { id: 'hair-blonde', slot: 'hairColor', name: 'Blonde hair', price: 20 },
  { id: 'hair-rose', slot: 'hairColor', name: 'Rose hair', price: 35 },
  { id: 'hair-violet', slot: 'hairColor', name: 'Violet hair', price: 35 },
  { id: 'hair-short', slot: 'hair', name: 'Short hair', price: 10 },
  { id: 'hair-bald', slot: 'hair', name: 'Bald', price: 15 },
  { id: 'cloth-ink', slot: 'cloth', name: 'Ink outfit', price: 15 },
  { id: 'cloth-forest', slot: 'cloth', name: 'Forest outfit', price: 20 },
  { id: 'cloth-gold', slot: 'cloth', name: 'Gold outfit', price: 25 },
  { id: 'cloth-white', slot: 'cloth', name: 'White outfit', price: 15 },
  { id: 'accessory-glasses', slot: 'accessory', name: 'Glasses', price: 25 },
  { id: 'accessory-sunglasses', slot: 'accessory', name: 'Sunglasses', price: 30 },
];

export function shopSkin(id: string) {
  return shopSkins.find((item) => item.id === id);
}
