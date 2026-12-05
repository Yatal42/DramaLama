import type { Accessory, AvatarLook, HairStyle } from '@/lib/avatar';

export type SkinSlot = 'skin' | 'hairColor' | 'hair' | 'cloth' | 'accessory';

export function isSkinSlot(value: string): value is SkinSlot {
  return value === 'skin' || value === 'hairColor' || value === 'hair' || value === 'cloth' || value === 'accessory';
}

export type SkinOffer = {
  id: string;
  slot: SkinSlot;
  name: string;
  patch: Partial<AvatarLook>;
};

const skinSlots: SkinSlot[] = ['skin', 'hairColor', 'hair', 'cloth', 'accessory'];

const hair = (id: string, name: string, style: HairStyle): SkinOffer => ({
  id,
  slot: 'hair',
  name,
  patch: { hair: style },
});

const glasses = (id: string, name: string, accessory: Accessory): SkinOffer => ({
  id,
  slot: 'accessory',
  name,
  patch: { accessory },
});

const skinCatalog: SkinOffer[] = [
  { id: 'skin-sand', slot: 'skin', name: 'Sand', patch: { skin: '#E8C39E' } },
  { id: 'skin-porcelain', slot: 'skin', name: 'Porcelain', patch: { skin: '#F8E0D2' } },
  { id: 'skin-bronze', slot: 'skin', name: 'Bronze', patch: { skin: '#C98962' } },
  { id: 'skin-umber', slot: 'skin', name: 'Umber', patch: { skin: '#7A4A2E' } },
  { id: 'skin-night', slot: 'skin', name: 'Night', patch: { skin: '#3F2416' } },
  { id: 'hair-ink', slot: 'hairColor', name: 'Ink hair', patch: { hairColor: '#14110F' } },
  { id: 'hair-copper', slot: 'hairColor', name: 'Copper hair', patch: { hairColor: '#C4522A' } },
  { id: 'hair-blonde', slot: 'hairColor', name: 'Blonde hair', patch: { hairColor: '#F3E6C4' } },
  { id: 'hair-rose', slot: 'hairColor', name: 'Rose hair', patch: { hairColor: '#E23B78' } },
  { id: 'hair-violet', slot: 'hairColor', name: 'Violet hair', patch: { hairColor: '#6B4CFF' } },
  hair('hair-short', 'Short hair', 'short'),
  hair('hair-bob', 'Bob', 'bob'),
  hair('hair-long', 'Long hair', 'long'),
  hair('hair-bun', 'Bun', 'bun'),
  hair('hair-ponytail', 'Ponytail', 'ponytail'),
  hair('hair-curly', 'Curly', 'curly'),
  hair('hair-wavy', 'Wavy', 'wavy'),
  hair('hair-undercut', 'Undercut', 'undercut'),
  hair('hair-bald', 'Bald', 'none'),
  { id: 'cloth-ink', slot: 'cloth', name: 'Ink outfit', patch: { cloth: '#1C1C25' } },
  { id: 'cloth-forest', slot: 'cloth', name: 'Forest outfit', patch: { cloth: '#2F6B5E' } },
  { id: 'cloth-gold', slot: 'cloth', name: 'Gold outfit', patch: { cloth: '#FFC34D' } },
  { id: 'cloth-white', slot: 'cloth', name: 'White outfit', patch: { cloth: '#F4F4F4' } },
  glasses('accessory-glasses', 'Glasses', 'glasses'),
  glasses('accessory-sunglasses', 'Sunglasses', 'sunglasses'),
];

export function skinById(id: string) {
  return skinCatalog.find((item) => item.id === id);
}

export function equippedNames(equipped: Partial<Record<SkinSlot, string>>) {
  const names: string[] = [];
  for (const slot of skinSlots) {
    const id = equipped[slot];
    const skin = id ? skinById(id) : undefined;
    if (skin) names.push(skin.name);
  }
  return names;
}
