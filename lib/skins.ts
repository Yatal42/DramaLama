import { defaultLook, type Accessory, type AvatarLook, type HairStyle } from '@/lib/avatar';

export type SkinSlot = 'skin' | 'hairColor' | 'hair' | 'cloth' | 'accessory';

export function isSkinSlot(value: string): value is SkinSlot {
  return value === 'skin' || value === 'hairColor' || value === 'hair' || value === 'cloth' || value === 'accessory';
}

export type SkinOffer = {
  id: string;
  slot: SkinSlot;
  name: string;
  price: number;
  swatch?: string;
  patch: Partial<AvatarLook>;
};

export const skinSlots: { id: SkinSlot; title: string }[] = [
  { id: 'skin', title: 'Skin' },
  { id: 'hairColor', title: 'Hair color' },
  { id: 'hair', title: 'Hair' },
  { id: 'cloth', title: 'Clothes' },
  { id: 'accessory', title: 'Glasses' },
];

const hair = (id: string, name: string, price: number, style: HairStyle): SkinOffer => ({
  id,
  slot: 'hair',
  name,
  price,
  patch: { hair: style },
});

const glasses = (id: string, name: string, price: number, accessory: Accessory): SkinOffer => ({
  id,
  slot: 'accessory',
  name,
  price,
  patch: { accessory },
});

export const skinCatalog: SkinOffer[] = [
  { id: 'skin-sand', slot: 'skin', name: 'Sand', price: 10, swatch: '#E8C39E', patch: { skin: '#E8C39E' } },
  { id: 'skin-porcelain', slot: 'skin', name: 'Porcelain', price: 15, swatch: '#F8E0D2', patch: { skin: '#F8E0D2' } },
  { id: 'skin-bronze', slot: 'skin', name: 'Bronze', price: 20, swatch: '#C98962', patch: { skin: '#C98962' } },
  { id: 'skin-umber', slot: 'skin', name: 'Umber', price: 25, swatch: '#7A4A2E', patch: { skin: '#7A4A2E' } },
  { id: 'skin-night', slot: 'skin', name: 'Night', price: 30, swatch: '#3F2416', patch: { skin: '#3F2416' } },
  { id: 'hair-ink', slot: 'hairColor', name: 'Ink hair', price: 15, swatch: '#14110F', patch: { hairColor: '#14110F' } },
  { id: 'hair-copper', slot: 'hairColor', name: 'Copper hair', price: 20, swatch: '#C4522A', patch: { hairColor: '#C4522A' } },
  { id: 'hair-blonde', slot: 'hairColor', name: 'Blonde hair', price: 20, swatch: '#F3E6C4', patch: { hairColor: '#F3E6C4' } },
  { id: 'hair-rose', slot: 'hairColor', name: 'Rose hair', price: 35, swatch: '#E23B78', patch: { hairColor: '#E23B78' } },
  { id: 'hair-violet', slot: 'hairColor', name: 'Violet hair', price: 35, swatch: '#6B4CFF', patch: { hairColor: '#6B4CFF' } },
  hair('hair-short', 'Short hair', 10, 'short'),
  hair('hair-bob', 'Bob', 20, 'bob'),
  hair('hair-long', 'Long hair', 25, 'long'),
  hair('hair-bun', 'Bun', 25, 'bun'),
  hair('hair-ponytail', 'Ponytail', 25, 'ponytail'),
  hair('hair-curly', 'Curly', 30, 'curly'),
  hair('hair-wavy', 'Wavy', 30, 'wavy'),
  hair('hair-undercut', 'Undercut', 20, 'undercut'),
  hair('hair-bald', 'Bald', 15, 'none'),
  { id: 'cloth-ink', slot: 'cloth', name: 'Ink outfit', price: 15, swatch: '#1C1C25', patch: { cloth: '#1C1C25' } },
  { id: 'cloth-forest', slot: 'cloth', name: 'Forest outfit', price: 20, swatch: '#2F6B5E', patch: { cloth: '#2F6B5E' } },
  { id: 'cloth-gold', slot: 'cloth', name: 'Gold outfit', price: 25, swatch: '#FFC34D', patch: { cloth: '#FFC34D' } },
  { id: 'cloth-white', slot: 'cloth', name: 'White outfit', price: 15, swatch: '#F4F4F4', patch: { cloth: '#F4F4F4' } },
  glasses('accessory-glasses', 'Glasses', 25, 'glasses'),
  glasses('accessory-sunglasses', 'Sunglasses', 30, 'sunglasses'),
];

export function skinById(id: string) {
  return skinCatalog.find((item) => item.id === id);
}

export function skinsInSlot(slot: SkinSlot) {
  return skinCatalog.filter((item) => item.slot === slot);
}

export function equippedNames(equipped: Partial<Record<SkinSlot, string>>) {
  const names: string[] = [];
  for (const slot of skinSlots) {
    const id = equipped[slot.id];
    const skin = id ? skinById(id) : undefined;
    if (skin) names.push(skin.name);
  }
  return names;
}

export function equippedLabel(equipped: Partial<Record<SkinSlot, string>>) {
  const names = equippedNames(equipped);
  return names.length > 0 ? names.join(' · ') : 'Nothing equipped';
}

export function unequipPatch(skin: SkinOffer): Partial<AvatarLook> {
  const patch: Partial<AvatarLook> = {};
  for (const key of Object.keys(skin.patch) as (keyof AvatarLook)[]) {
    const value = defaultLook[key];
    (patch as Record<string, AvatarLook[keyof AvatarLook]>)[key] = value;
  }
  return patch;
}
