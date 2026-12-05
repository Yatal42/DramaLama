export const skinColors = [
  '#F8E0D2',
  '#F3D0B8',
  '#E8C39E',
  '#D9AE86',
  '#C98962',
  '#A56B45',
  '#7A4A2E',
  '#5C3420',
  '#3F2416',
  '#F3C6B4',
  '#C9897A',
  '#8F5A4A',
];
export const hairColors = [
  '#14110F',
  '#1A1A1A',
  '#2C211C',
  '#3A2A22',
  '#5A3A28',
  '#7A4B2E',
  '#A86B3C',
  '#C4522A',
  '#D9A066',
  '#F3E6C4',
  '#EFEFEF',
  '#E23B78',
  '#6B4CFF',
  '#2F6B5E',
];
export const eyeColors = ['#2A1C14', '#3D2A1E', '#5A4634', '#2F6B5E', '#3E6B8A', '#4A6FA5', '#6B4CFF', '#C4124F', '#E8A317'];
export const clothColors = ['#FF2D6F', '#5B3FA8', '#2F6B5E', '#1C1C25', '#FFC34D', '#3E6B8A', '#F4F4F4', '#C4124F', '#8B5A2B', '#243447'];
export const lipColors = ['#C45B6A', '#B84A5A', '#D47878', '#A03A4A', '#E8A0A8', '#8B3A3A', '#6B2E3A'];

export const genders = ['male', 'female'] as const;
export const hairStyles = ['none', 'short', 'bob', 'long', 'bun', 'ponytail', 'curly', 'wavy', 'undercut'] as const;
export const outfits = ['tee', 'hoodie', 'dress', 'jacket', 'formal'] as const;
export const accessories = ['none', 'glasses', 'sunglasses', 'bow', 'earrings', 'hat', 'necklace'] as const;
export const faceTypes = ['oval', 'round', 'square', 'heart', 'long', 'wide'] as const;
export const browStyles = ['soft', 'straight', 'arched', 'thick', 'angled', 'thin'] as const;
export const noseStyles = ['button', 'straight', 'narrow', 'wide', 'bold', 'upturned'] as const;
export const eyeStyles = ['round', 'almond', 'wide', 'narrow', 'doe', 'hooded'] as const;

export type AvatarGender = (typeof genders)[number];
export type HairStyle = (typeof hairStyles)[number];
export type Outfit = (typeof outfits)[number];
export type Accessory = (typeof accessories)[number];
export type FaceType = (typeof faceTypes)[number];
export type BrowStyle = (typeof browStyles)[number];
export type NoseStyle = (typeof noseStyles)[number];
export type EyeStyle = (typeof eyeStyles)[number];

export const morphKeys = [
  'height',
  'shoulders',
  'waist',
  'hips',
  'muscle',
  'abs',
  'bodyFat',
  'neck',
  'head',
  'faceWidth',
  'jaw',
  'chin',
  'cheeks',
  'brow',
  'eyeSize',
  'eyeGap',
  'nose',
  'lips',
  'smile',
  'ears',
] as const;

export type MorphKey = (typeof morphKeys)[number];

export const morphTargetNames: Record<MorphKey, string> = {
  height: 'height',
  shoulders: 'shoulders',
  waist: 'waist',
  hips: 'hips',
  muscle: 'muscle',
  abs: 'abs',
  bodyFat: 'bodyFat',
  neck: 'neck',
  head: 'head',
  faceWidth: 'faceWidth',
  jaw: 'jaw',
  chin: 'chin',
  cheeks: 'cheeks',
  brow: 'brow',
  eyeSize: 'eyeSize',
  eyeGap: 'eyeGap',
  nose: 'nose',
  lips: 'lips',
  smile: 'smile',
  ears: 'ears',
};

export type AvatarLook = {
  gender: AvatarGender;
  skin: string;
  hairColor: string;
  eye: string;
  cloth: string;
  lip: string;
  hair: HairStyle;
  outfit: Outfit;
  accessory: Accessory;
  faceType: FaceType;
  browStyle: BrowStyle;
  noseStyle: NoseStyle;
  eyeStyle: EyeStyle;
  height: number;
  head: number;
  neck: number;
  ears: number;
  faceWidth: number;
  jaw: number;
  chin: number;
  cheeks: number;
  brow: number;
  eyeSize: number;
  eyeGap: number;
  nose: number;
  lips: number;
  smile: number;
  shoulders: number;
  waist: number;
  hips: number;
  muscle: number;
  abs: number;
  bodyFat: number;
};

export const hairLabels: Record<HairStyle, string> = {
  none: 'Bald',
  short: 'Short',
  bob: 'Bob',
  long: 'Long',
  bun: 'Bun',
  ponytail: 'Ponytail',
  curly: 'Curly',
  wavy: 'Wavy',
  undercut: 'Undercut',
};

export const usableHairStyles = [
  'none',
  'short',
  'bob',
  'long',
  'bun',
  'ponytail',
  'curly',
  'wavy',
  'undercut',
] as const satisfies readonly HairStyle[];
export const visibleHairStyles: readonly HairStyle[] = ['short', 'none'];

export const outfitLabels: Record<Outfit, string> = {
  tee: 'Tee',
  hoodie: 'Hoodie',
  dress: 'Dress',
  jacket: 'Jacket',
  formal: 'Formal',
};

export const accessoryLabels: Record<Accessory, string> = {
  none: 'None',
  glasses: 'Glasses',
  sunglasses: 'Sunglasses',
  bow: 'Bow',
  earrings: 'Earrings',
  hat: 'Hat',
  necklace: 'Necklace',
};

export const genderLabels: Record<AvatarGender, string> = {
  male: 'Male',
  female: 'Female',
};

export const faceTypeLabels: Record<FaceType, string> = {
  oval: 'Oval',
  round: 'Round',
  square: 'Square',
  heart: 'Heart',
  long: 'Long',
  wide: 'Wide',
};

export const browStyleLabels: Record<BrowStyle, string> = {
  soft: 'Soft',
  straight: 'Straight',
  arched: 'Arched',
  thick: 'Thick',
  angled: 'Angled',
  thin: 'Thin',
};

export const noseStyleLabels: Record<NoseStyle, string> = {
  button: 'Button',
  straight: 'Straight',
  narrow: 'Narrow',
  wide: 'Wide',
  bold: 'Bold',
  upturned: 'Upturned',
};

export const eyeStyleLabels: Record<EyeStyle, string> = {
  round: 'Round',
  almond: 'Almond',
  wide: 'Wide',
  narrow: 'Narrow',
  doe: 'Doe',
  hooded: 'Hooded',
};

export const genderFaceDefaults: Record<AvatarGender, Partial<AvatarLook>> = {
  male: {
    faceType: 'square',
    browStyle: 'angled',
    noseStyle: 'straight',
    eyeStyle: 'almond',
    faceWidth: 0.58,
    jaw: 0.62,
    chin: 0.56,
    cheeks: 0.42,
    ears: 0.52,
    brow: 0.58,
    eyeSize: 0.46,
    eyeGap: 0.48,
    nose: 0.56,
    lips: 0.4,
    smile: 0.3,
    head: 0.48,
    neck: 0.54,
    shoulders: 0.64,
    waist: 0.46,
    hips: 0.44,
    muscle: 0.6,
    bodyFat: 0.38,
  },
  female: {
    faceType: 'heart',
    browStyle: 'arched',
    noseStyle: 'button',
    eyeStyle: 'almond',
    faceWidth: 0.46,
    jaw: 0.4,
    chin: 0.42,
    cheeks: 0.58,
    ears: 0.46,
    brow: 0.44,
    eyeSize: 0.54,
    eyeGap: 0.52,
    nose: 0.42,
    lips: 0.58,
    smile: 0.36,
    head: 0.5,
    neck: 0.46,
    shoulders: 0.4,
    waist: 0.46,
    hips: 0.64,
    muscle: 0.36,
    bodyFat: 0.5,
  },
};

const legacyHair: Record<string, HairStyle> = {
  fluff: 'short',
  mane: 'short',
  fringe: 'short',
  braids: 'short',
  mohawk: 'undercut',
};

const legacyOutfit: Record<string, Outfit> = {
  bandana: 'tee',
  scarf: 'tee',
  vest: 'tee',
  poncho: 'dress',
  sweater: 'hoodie',
};

const legacyAccessory: Record<string, Accessory> = {
  flower: 'earrings',
};

export const defaultLook: AvatarLook = {
  gender: 'male',
  skin: skinColors[1],
  hairColor: hairColors[3],
  eye: eyeColors[4],
  cloth: clothColors[0],
  lip: lipColors[0],
  hair: 'short',
  outfit: 'tee',
  accessory: 'none',
  faceType: 'oval',
  browStyle: 'straight',
  noseStyle: 'straight',
  eyeStyle: 'round',
  height: 0.55,
  head: 0.5,
  neck: 0.55,
  ears: 0.5,
  faceWidth: 0.5,
  jaw: 0.5,
  chin: 0.5,
  cheeks: 0.5,
  brow: 0.5,
  eyeSize: 0.5,
  eyeGap: 0.5,
  nose: 0.5,
  lips: 0.5,
  smile: 0.35,
  shoulders: 0.62,
  waist: 0.55,
  hips: 0.55,
  muscle: 0.48,
  abs: 0.45,
  bodyFat: 0.45,
};

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function jitter(center: number, spread = 0.035) {
  const min = Math.max(0.16, center - spread);
  const max = Math.min(0.84, center + spread);
  return Math.round((min + Math.random() * (max - min)) * 100) / 100;
}

const humanHairPicks = ['short', 'none'] as const satisfies readonly HairStyle[];
const humanAccessoryPicks = ['none', 'glasses', 'sunglasses'] as const;

const bodyBuilds: Record<
  AvatarGender,
  { height: number; shoulders: number; waist: number; hips: number; muscle: number; abs: number; bodyFat: number; neck: number; head: number }[]
> = {
  male: [
    { height: 0.52, shoulders: 0.58, waist: 0.5, hips: 0.48, muscle: 0.5, abs: 0.44, bodyFat: 0.46, neck: 0.52, head: 0.5 },
    { height: 0.62, shoulders: 0.68, waist: 0.4, hips: 0.46, muscle: 0.66, abs: 0.6, bodyFat: 0.32, neck: 0.5, head: 0.48 },
    { height: 0.46, shoulders: 0.6, waist: 0.58, hips: 0.56, muscle: 0.42, abs: 0.3, bodyFat: 0.6, neck: 0.56, head: 0.52 },
    { height: 0.58, shoulders: 0.5, waist: 0.4, hips: 0.44, muscle: 0.48, abs: 0.58, bodyFat: 0.34, neck: 0.48, head: 0.5 },
  ],
  female: [
    { height: 0.48, shoulders: 0.4, waist: 0.46, hips: 0.64, muscle: 0.36, abs: 0.32, bodyFat: 0.5, neck: 0.46, head: 0.5 },
    { height: 0.56, shoulders: 0.46, waist: 0.4, hips: 0.58, muscle: 0.46, abs: 0.48, bodyFat: 0.4, neck: 0.44, head: 0.48 },
    { height: 0.42, shoulders: 0.38, waist: 0.52, hips: 0.66, muscle: 0.32, abs: 0.26, bodyFat: 0.58, neck: 0.48, head: 0.52 },
    { height: 0.52, shoulders: 0.44, waist: 0.56, hips: 0.62, muscle: 0.34, abs: 0.28, bodyFat: 0.58, neck: 0.5, head: 0.5 },
  ],
};

const faceBuilds: {
  faceType: FaceType;
  head: number;
  faceWidth: number;
  jaw: number;
  chin: number;
  cheeks: number;
  ears: number;
  noseStyle: NoseStyle;
  nose: number;
  lips: number;
  smile: number;
}[] = [
  { faceType: 'oval', head: 0.5, faceWidth: 0.5, jaw: 0.48, chin: 0.5, cheeks: 0.48, ears: 0.5, noseStyle: 'straight', nose: 0.5, lips: 0.5, smile: 0.32 },
  { faceType: 'round', head: 0.54, faceWidth: 0.62, jaw: 0.36, chin: 0.38, cheeks: 0.64, ears: 0.54, noseStyle: 'button', nose: 0.42, lips: 0.56, smile: 0.4 },
  { faceType: 'square', head: 0.5, faceWidth: 0.6, jaw: 0.66, chin: 0.58, cheeks: 0.4, ears: 0.52, noseStyle: 'straight', nose: 0.56, lips: 0.44, smile: 0.28 },
  { faceType: 'heart', head: 0.52, faceWidth: 0.54, jaw: 0.34, chin: 0.38, cheeks: 0.56, ears: 0.46, noseStyle: 'button', nose: 0.42, lips: 0.58, smile: 0.36 },
  { faceType: 'long', head: 0.58, faceWidth: 0.4, jaw: 0.5, chin: 0.64, cheeks: 0.4, ears: 0.46, noseStyle: 'narrow', nose: 0.56, lips: 0.46, smile: 0.3 },
  { faceType: 'wide', head: 0.46, faceWidth: 0.66, jaw: 0.58, chin: 0.42, cheeks: 0.58, ears: 0.56, noseStyle: 'wide', nose: 0.6, lips: 0.5, smile: 0.34 },
];

const eyeBuilds: { eyeStyle: EyeStyle; eyeSize: number; eyeGap: number; browStyle: BrowStyle; brow: number }[] = [
  { eyeStyle: 'almond', eyeSize: 0.46, eyeGap: 0.5, browStyle: 'straight', brow: 0.52 },
  { eyeStyle: 'round', eyeSize: 0.52, eyeGap: 0.48, browStyle: 'soft', brow: 0.46 },
  { eyeStyle: 'hooded', eyeSize: 0.44, eyeGap: 0.5, browStyle: 'thick', brow: 0.6 },
  { eyeStyle: 'narrow', eyeSize: 0.4, eyeGap: 0.46, browStyle: 'angled', brow: 0.58 },
  { eyeStyle: 'doe', eyeSize: 0.54, eyeGap: 0.52, browStyle: 'arched', brow: 0.42 },
  { eyeStyle: 'wide', eyeSize: 0.52, eyeGap: 0.56, browStyle: 'thin', brow: 0.4 },
];

export function randomLook(): AvatarLook {
  const gender = pick(genders);
  const build = pick(bodyBuilds[gender]);
  const facePool =
    gender === 'male'
      ? faceBuilds.filter((face) => face.faceType === 'square' || face.faceType === 'oval' || face.faceType === 'long' || face.faceType === 'wide')
      : faceBuilds.filter((face) => face.faceType === 'heart' || face.faceType === 'oval' || face.faceType === 'round' || face.faceType === 'long');
  const face = pick(Math.random() < 0.8 ? facePool : faceBuilds);
  const eyePool =
    gender === 'male' ? eyeBuilds.filter((eye) => eye.eyeStyle !== 'doe') : eyeBuilds.filter((eye) => eye.eyeStyle !== 'narrow');
  const eye = pick(Math.random() < 0.8 ? eyePool : eyeBuilds);
  const head = jitter((build.head + face.head) / 2, 0.025);
  const shoulders = jitter(build.shoulders, 0.03);
  const hips = jitter(build.hips, 0.03);
  let waist = jitter(build.waist, 0.03);
  waist = Math.min(waist, Math.max(shoulders, hips) + 0.08);
  waist = Math.max(waist, Math.min(shoulders, hips) - 0.16);
  return {
    gender,
    skin: pick(skinColors),
    hairColor: pick(hairColors),
    eye: pick(eyeColors),
    cloth: pick(clothColors),
    lip: pick(lipColors),
    hair: pick(humanHairPicks),
    outfit: 'tee',
    accessory: pick(humanAccessoryPicks),
    faceType: face.faceType,
    browStyle: eye.browStyle,
    noseStyle: face.noseStyle,
    eyeStyle: eye.eyeStyle,
    height: jitter(build.height, 0.03),
    head,
    neck: jitter(build.neck, 0.03),
    ears: jitter(face.ears, 0.03),
    faceWidth: jitter(face.faceWidth, 0.03),
    jaw: jitter(face.jaw, 0.03),
    chin: jitter(face.chin, 0.03),
    cheeks: jitter(face.cheeks, 0.03),
    brow: jitter(eye.brow, 0.03),
    eyeSize: jitter(eye.eyeSize, 0.025),
    eyeGap: jitter(eye.eyeGap, 0.025),
    nose: jitter(face.nose, 0.03),
    lips: jitter(face.lips, 0.03),
    smile: jitter(face.smile, 0.03),
    shoulders,
    waist: Math.round(waist * 100) / 100,
    hips,
    muscle: jitter(build.muscle, 0.03),
    abs: jitter(build.abs, 0.03),
    bodyFat: jitter(build.bodyFat, 0.03),
  };
}

export type LookPart = 'body' | 'face' | 'eyes' | 'skin' | 'hair' | 'outfit' | 'extra';

export const bodyPresets: { id: string; label: string; patch: Partial<AvatarLook> }[] = [
  {
    id: 'lead',
    label: 'Lead',
    patch: { height: 0.8, shoulders: 0.8, waist: 0.3, hips: 0.38, muscle: 0.66, abs: 0.62, bodyFat: 0.32, neck: 0.48 },
  },
  {
    id: 'soft',
    label: 'Soft',
    patch: { height: 0.34, shoulders: 0.3, waist: 0.74, hips: 0.78, muscle: 0.32, abs: 0.26, bodyFat: 0.64, neck: 0.52 },
  },
  {
    id: 'petite',
    label: 'Petite',
    patch: { height: 0.2, shoulders: 0.38, waist: 0.42, hips: 0.44, muscle: 0.36, abs: 0.34, bodyFat: 0.4, neck: 0.44 },
  },
  {
    id: 'broad',
    label: 'Broad',
    patch: { height: 0.58, shoulders: 0.84, waist: 0.72, hips: 0.8, muscle: 0.56, abs: 0.36, bodyFat: 0.6, neck: 0.58 },
  },
  {
    id: 'lean',
    label: 'Lean',
    patch: { height: 0.74, shoulders: 0.4, waist: 0.26, hips: 0.34, muscle: 0.52, abs: 0.66, bodyFat: 0.3, neck: 0.46 },
  },
];

export const facePresets: { id: string; label: string; patch: Partial<AvatarLook> }[] = [
  {
    id: 'oval',
    label: 'Oval',
    patch: { faceType: 'oval', head: 0.5, faceWidth: 0.5, jaw: 0.48, chin: 0.5, cheeks: 0.5, ears: 0.5 },
  },
  {
    id: 'round',
    label: 'Round',
    patch: { faceType: 'round', head: 0.58, faceWidth: 0.7, jaw: 0.32, chin: 0.34, cheeks: 0.72, ears: 0.56 },
  },
  {
    id: 'square',
    label: 'Square',
    patch: { faceType: 'square', head: 0.5, faceWidth: 0.66, jaw: 0.74, chin: 0.64, cheeks: 0.34, ears: 0.54 },
  },
  {
    id: 'heart',
    label: 'Heart',
    patch: { faceType: 'heart', head: 0.56, faceWidth: 0.56, jaw: 0.28, chin: 0.32, cheeks: 0.6, ears: 0.44 },
  },
  {
    id: 'long',
    label: 'Long',
    patch: { faceType: 'long', head: 0.68, faceWidth: 0.3, jaw: 0.52, chin: 0.72, cheeks: 0.36, ears: 0.42 },
  },
  {
    id: 'wide',
    label: 'Wide',
    patch: { faceType: 'wide', head: 0.42, faceWidth: 0.76, jaw: 0.64, chin: 0.4, cheeks: 0.62, ears: 0.6 },
  },
];

export function mixPart(look: AvatarLook, part: LookPart): Partial<AvatarLook> {
  const random = randomLook();
  if (part === 'skin') return { skin: random.skin };
  if (part === 'hair') return { hair: random.hair, hairColor: random.hairColor };
  if (part === 'outfit') return { cloth: random.cloth, accessory: random.accessory };
  if (part === 'extra') return { accessory: random.accessory };
  if (part === 'eyes' || part === 'face') {
    return {
      faceType: random.faceType,
      noseStyle: random.noseStyle,
      head: random.head,
      faceWidth: random.faceWidth,
      jaw: random.jaw,
      chin: random.chin,
      cheeks: random.cheeks,
      ears: random.ears,
      nose: random.nose,
      lips: random.lips,
      smile: random.smile,
      eyeStyle: random.eyeStyle,
      browStyle: random.browStyle,
      eyeSize: random.eyeSize,
      eyeGap: random.eyeGap,
      brow: random.brow,
      eye: random.eye,
    };
  }
  const build = pick(bodyPresets);
  return { gender: look.gender, ...build.patch };
}

function clamp01(value: unknown, fallback: number) {
  return typeof value === 'number' && value >= 0 && value <= 1 ? value : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function color(value: unknown, options: readonly string[], fallback: string) {
  return typeof value === 'string' && options.includes(value) ? value : fallback;
}

function skinOf(raw: Partial<AvatarLook> & { fur?: string }) {
  if (typeof raw.skin === 'string' && skinColors.includes(raw.skin)) return raw.skin;
  if (typeof raw.fur === 'string' && skinColors.includes(raw.fur)) return raw.fur;
  return defaultLook.skin;
}

function hairOf(value: unknown): HairStyle {
  const mapped = typeof value === 'string' && legacyHair[value] ? legacyHair[value] : value;
  const next = oneOf(mapped, hairStyles, defaultLook.hair);
  if (next === 'short' || next === 'none') return next;
  return 'short';
}

function outfitOf(value: unknown): Outfit {
  if (value === 'none') return defaultLook.outfit;
  if (typeof value === 'string' && legacyOutfit[value]) return legacyOutfit[value];
  return oneOf(value, outfits, defaultLook.outfit);
}

function accessoryOf(value: unknown): Accessory {
  if (typeof value === 'string' && legacyAccessory[value]) return 'none';
  const next = oneOf(value, accessories, defaultLook.accessory);
  if (next === 'glasses' || next === 'sunglasses' || next === 'none') return next;
  return 'none';
}

export function morphValues(look: AvatarLook): Record<MorphKey, number> {
  return {
    height: look.height,
    shoulders: look.shoulders,
    waist: look.waist,
    hips: look.hips,
    muscle: look.muscle,
    abs: look.abs,
    bodyFat: look.bodyFat,
    neck: look.neck,
    head: look.head,
    faceWidth: look.faceWidth,
    jaw: look.jaw,
    chin: look.chin,
    cheeks: look.cheeks,
    brow: look.brow,
    eyeSize: look.eyeSize,
    eyeGap: look.eyeGap,
    nose: look.nose,
    lips: look.lips,
    smile: look.smile,
    ears: look.ears,
  };
}

export function sanitizeLook(value: unknown): AvatarLook {
  const raw =
    value && typeof value === 'object'
      ? (value as Partial<AvatarLook> & { fur?: string; snout?: number; body?: number })
      : {};
  return {
    gender: oneOf(raw.gender, genders, defaultLook.gender),
    skin: skinOf(raw),
    hairColor: color(raw.hairColor, hairColors, defaultLook.hairColor),
    eye: color(raw.eye, eyeColors, defaultLook.eye),
    cloth: color(raw.cloth, clothColors, defaultLook.cloth),
    lip: color(raw.lip, lipColors, defaultLook.lip),
    hair: hairOf(raw.hair),
    outfit: outfitOf(raw.outfit),
    accessory: accessoryOf(raw.accessory),
    faceType: oneOf(raw.faceType, faceTypes, defaultLook.faceType),
    browStyle: oneOf(raw.browStyle, browStyles, defaultLook.browStyle),
    noseStyle: oneOf(raw.noseStyle, noseStyles, defaultLook.noseStyle),
    eyeStyle: oneOf(raw.eyeStyle, eyeStyles, defaultLook.eyeStyle),
    height: clamp01(raw.height ?? raw.body, defaultLook.height),
    head: clamp01(raw.head, defaultLook.head),
    neck: clamp01(raw.neck, defaultLook.neck),
    ears: clamp01(raw.ears, defaultLook.ears),
    faceWidth: clamp01(raw.faceWidth, defaultLook.faceWidth),
    jaw: clamp01(raw.jaw, defaultLook.jaw),
    chin: clamp01(raw.chin, defaultLook.chin),
    cheeks: clamp01(raw.cheeks, defaultLook.cheeks),
    brow: clamp01(raw.brow, defaultLook.brow),
    eyeSize: clamp01(raw.eyeSize, defaultLook.eyeSize),
    eyeGap: clamp01(raw.eyeGap, defaultLook.eyeGap),
    nose: clamp01(raw.nose ?? raw.snout, defaultLook.nose),
    lips: clamp01(raw.lips, defaultLook.lips),
    smile: clamp01(raw.smile, defaultLook.smile),
    shoulders: clamp01(raw.shoulders, defaultLook.shoulders),
    waist: clamp01(raw.waist, defaultLook.waist),
    hips: clamp01(raw.hips, defaultLook.hips),
    muscle: clamp01(raw.muscle, defaultLook.muscle),
    abs: clamp01(raw.abs, defaultLook.abs),
    bodyFat: clamp01(raw.bodyFat, defaultLook.bodyFat),
  };
}
