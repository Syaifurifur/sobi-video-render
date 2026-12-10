import { ThemeId } from '../types';

export interface ThemeTokens {
  id: ThemeId;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  primarySoftBorder: string;
  accent: string;
  accentInk: string;
  darkBg: string;
  darkGlowA: string;
  darkGlowB: string;
  lightBg: string;
  warmBg: string;
  warmGlowA: string;
  warmGlowB: string;
  iceBg: string;
  studioBg: string;
  serifLight: string;
  serifDark: string;
  figmaLight: string;
  figmaDark: string;
  cardGradients: [string, string, string];
  barPalette: [string, string, string];
}

const THEMES: Record<ThemeId, ThemeTokens> = {
  'cobalt-pro': {
    id: 'cobalt-pro',
    primary: '#2563EB',
    primaryDark: '#1E3A8A',
    primarySoft: '#EFF6FF',
    primarySoftBorder: '#BFDBFE',
    accent: '#CCFF00',
    accentInk: '#0F172A',
    darkBg: '#0B1226',
    darkGlowA: 'rgba(37, 99, 235, 0.34)',
    darkGlowB: 'rgba(6, 182, 212, 0.24)',
    lightBg: '#F7FAFF',
    warmBg: '#FBF9F5',
    warmGlowA: 'rgba(251, 191, 36, 0.14)',
    warmGlowB: 'rgba(59, 130, 246, 0.12)',
    iceBg: 'linear-gradient(155deg, #EDF4FF 0%, #F7FAFF 52%, #E2EEFF 100%)',
    studioBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #EAF2FF 48%, #D6E6FF 100%)',
    serifLight: '#C26D43',
    serifDark: '#FDE68A',
    figmaLight: '#3B82F6',
    figmaDark: '#93C5FD',
    cardGradients: [
      'linear-gradient(145deg, #1E3A8A 0%, #2563EB 100%)',
      'linear-gradient(145deg, #0F172A 0%, #0284C7 100%)',
      'linear-gradient(145deg, #065F46 0%, #0D9488 100%)',
    ],
    barPalette: ['#06B6D4', '#3B82F6', '#10B981'],
  },
  'emerald-growth': {
    id: 'emerald-growth',
    primary: '#059669',
    primaryDark: '#064E3B',
    primarySoft: '#ECFDF5',
    primarySoftBorder: '#A7F3D0',
    accent: '#FDE047',
    accentInk: '#0F172A',
    darkBg: '#061A14',
    darkGlowA: 'rgba(16, 185, 129, 0.34)',
    darkGlowB: 'rgba(20, 184, 166, 0.24)',
    lightBg: '#F2FBF7',
    warmBg: '#F8FBF6',
    warmGlowA: 'rgba(16, 185, 129, 0.14)',
    warmGlowB: 'rgba(250, 204, 21, 0.14)',
    iceBg: 'linear-gradient(155deg, #E8FBF3 0%, #F4FCF8 52%, #D7F5E8 100%)',
    studioBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #E7FAF1 48%, #CEF3E1 100%)',
    serifLight: '#B45309',
    serifDark: '#FDE047',
    figmaLight: '#059669',
    figmaDark: '#6EE7B7',
    cardGradients: [
      'linear-gradient(145deg, #064E3B 0%, #059669 100%)',
      'linear-gradient(145deg, #0F172A 0%, #0D9488 100%)',
      'linear-gradient(145deg, #1E3A8A 0%, #10B981 100%)',
    ],
    barPalette: ['#10B981', '#14B8A6', '#F59E0B'],
  },
  'sunset-creator': {
    id: 'sunset-creator',
    primary: '#EA580C',
    primaryDark: '#7C2D12',
    primarySoft: '#FFF7ED',
    primarySoftBorder: '#FED7AA',
    accent: '#FEF08A',
    accentInk: '#0F172A',
    darkBg: '#1C100B',
    darkGlowA: 'rgba(234, 88, 12, 0.34)',
    darkGlowB: 'rgba(244, 63, 94, 0.24)',
    lightBg: '#FFF8F1',
    warmBg: '#FFF9F3',
    warmGlowA: 'rgba(249, 115, 22, 0.16)',
    warmGlowB: 'rgba(244, 63, 94, 0.11)',
    iceBg: 'linear-gradient(155deg, #FFF1E6 0%, #FFF8F2 52%, #FFE4D1 100%)',
    studioBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #FFF0E5 48%, #FFDCC4 100%)',
    serifLight: '#C2410C',
    serifDark: '#FDBA74',
    figmaLight: '#EA580C',
    figmaDark: '#FDBA74',
    cardGradients: [
      'linear-gradient(145deg, #7C2D12 0%, #EA580C 100%)',
      'linear-gradient(145deg, #881337 0%, #E11D48 100%)',
      'linear-gradient(145deg, #78350F 0%, #D97706 100%)',
    ],
    barPalette: ['#F97316', '#F43F5E', '#F59E0B'],
  },
  'violet-ai': {
    id: 'violet-ai',
    primary: '#7C3AED',
    primaryDark: '#3B0764',
    primarySoft: '#F5F3FF',
    primarySoftBorder: '#DDD6FE',
    accent: '#22D3EE',
    accentInk: '#0F172A',
    darkBg: '#110B24',
    darkGlowA: 'rgba(124, 58, 237, 0.36)',
    darkGlowB: 'rgba(34, 211, 238, 0.24)',
    lightBg: '#F7F5FF',
    warmBg: '#FAF7FF',
    warmGlowA: 'rgba(139, 92, 246, 0.15)',
    warmGlowB: 'rgba(6, 182, 212, 0.13)',
    iceBg: 'linear-gradient(155deg, #F0EBFF 0%, #F8F5FF 52%, #E5DCFF 100%)',
    studioBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #EFEAFF 48%, #DDD2FF 100%)',
    serifLight: '#9333EA',
    serifDark: '#67E8F9',
    figmaLight: '#7C3AED',
    figmaDark: '#C4B5FD',
    cardGradients: [
      'linear-gradient(145deg, #3B0764 0%, #7C3AED 100%)',
      'linear-gradient(145deg, #1E1B4B 0%, #4F46E5 100%)',
      'linear-gradient(145deg, #701A75 0%, #C026D3 100%)',
    ],
    barPalette: ['#22D3EE', '#8B5CF6', '#EC4899'],
  },
  'editorial-paper': {
    id: 'editorial-paper',
    primary: '#DC2626',
    primaryDark: '#18181B',
    primarySoft: '#FEF2F2',
    primarySoftBorder: '#FECACA',
    accent: '#FACC15',
    accentInk: '#0F172A',
    darkBg: '#141416',
    darkGlowA: 'rgba(220, 38, 38, 0.28)',
    darkGlowB: 'rgba(250, 204, 21, 0.18)',
    lightBg: '#FAF7F0',
    warmBg: '#FAF7F0',
    warmGlowA: 'rgba(220, 38, 38, 0.10)',
    warmGlowB: 'rgba(24, 24, 27, 0.08)',
    iceBg: 'linear-gradient(155deg, #F5F1E8 0%, #FAF7F0 52%, #EDE6D8 100%)',
    studioBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #F6F1E6 48%, #EAE1D0 100%)',
    serifLight: '#B91C1C',
    serifDark: '#FDE047',
    figmaLight: '#DC2626',
    figmaDark: '#FCA5A5',
    cardGradients: [
      'linear-gradient(145deg, #18181B 0%, #3F3F46 100%)',
      'linear-gradient(145deg, #7F1D1D 0%, #DC2626 100%)',
      'linear-gradient(145deg, #0F172A 0%, #334155 100%)',
    ],
    barPalette: ['#EF4444', '#F59E0B', '#10B981'],
  },
};

export function getTheme(id?: ThemeId): ThemeTokens {
  return (id && THEMES[id]) || THEMES['cobalt-pro'];
}
