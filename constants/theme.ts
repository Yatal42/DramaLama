export const colors = {
  bg: '#0E070A',
  bgRaised: '#1A0E13',
  card: '#27141C',
  line: '#3E2832',
  text: '#FFF4F0',
  muted: '#C9A8B2',
  faint: '#8A6672',
  accent: '#FF3B78',
  accentDeep: '#C2185B',
  accentSoft: 'rgba(255,59,120,0.18)',
  blush: '#FF9BB4',
  ember: '#FF7A52',
  gold: '#F6C56B',
  onAccent: '#FFFFFF',
  scrim: 'rgba(18,4,10,0.66)',
  glow: 'rgba(255,59,120,0.5)',
};

export const gradients = {
  accent: ['#FF6B93', '#E11D5C'] as const,
  velvet: ['#3A1826', '#160910'] as const,
  posterFade: ['rgba(14,7,10,0)', 'rgba(14,7,10,0.48)', 'rgba(14,7,10,0.96)'] as const,
  topFade: ['rgba(14,7,10,0.55)', 'rgba(14,7,10,0)'] as const,
  bottomFade: ['rgba(14,7,10,0)', 'rgba(40,8,18,0.45)', 'rgba(14,7,10,0.92)'] as const,
  heroFade: ['rgba(14,7,10,0)', 'rgba(14,7,10,0.94)'] as const,
  wash: ['rgba(255,70,120,0.32)', 'rgba(255,122,82,0.08)', 'rgba(14,7,10,0)'] as const,
};

export const spacing = {
  screen: 16,
  gap: 10,
};

export const shadow = {
  glow: {
    shadowColor: '#FF3B78',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  gold: {
    shadowColor: '#F6C56B',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
};
