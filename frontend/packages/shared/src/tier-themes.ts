export interface TierSemanticTokens {
  /** Main vibrant neon/accent color */
  primary: string;
  /** High-contrast, softer/brighter tint of the primary color for small text (11px) */
  textLight: string;
  /** Semi-transparent border color for card's outer stroke */
  border: string;
  /** Outer neon glow shadow color for card container and progress arc */
  borderGlow: string;
  /** Low-opacity (~15%) ambient glow color for blurred decorative circle */
  ambientBlob: string;
  /** Deep darkened recessed shade for unfilled background track of circular progress gauge */
  ringTrack: string;
  /** Very subtle translucent dark tint (~6% opacity) filling inner background of circle behind mascot */
  ringFill: string;
}

export interface TierTheme extends TierSemanticTokens {
  id: string;
  nameFa: string;
}

export const TIER_THEMES: Record<string, TierTheme> = {
  bronze_ember: {
    id: 'bronze_ember',
    nameFa: 'برنز (مسی درخشان)',
    primary: '#F06428',
    textLight: '#FF8552',
    border: 'rgba(240, 100, 40, 0.55)',
    borderGlow: '0 0 20px -3px rgba(240, 100, 40, 0.35)',
    ambientBlob: 'rgba(240, 100, 40, 0.15)',
    ringTrack: '#3B1D11',
    ringFill: 'rgba(240, 100, 40, 0.06)',
  },
  silver_cyber: {
    id: 'silver_cyber',
    nameFa: 'نقره‌ای (سایبر ملایم)',
    primary: '#94A3B8',
    textLight: '#CBD5E1',
    border: 'rgba(148, 163, 184, 0.55)',
    borderGlow: '0 0 20px -3px rgba(148, 163, 184, 0.30)',
    ambientBlob: 'rgba(148, 163, 184, 0.15)',
    ringTrack: '#1E293B',
    ringFill: 'rgba(148, 163, 184, 0.06)',
  },
  gold_aurelian: {
    id: 'gold_aurelian',
    nameFa: 'طلایی (درخشش پادشاهی)',
    primary: '#FACC15',
    textLight: '#FDE047',
    border: 'rgba(250, 204, 21, 0.55)',
    borderGlow: '0 0 20px -3px rgba(250, 204, 21, 0.35)',
    ambientBlob: 'rgba(250, 204, 21, 0.15)',
    ringTrack: '#3B300B',
    ringFill: 'rgba(250, 204, 21, 0.06)',
  },
  platinum_bioglaze: {
    id: 'platinum_bioglaze',
    nameFa: 'پلاتین (فیروزه‌ای هوشمند)',
    primary: '#2DD4BF',
    textLight: '#5EEAD4',
    border: 'rgba(45, 212, 191, 0.55)',
    borderGlow: '0 0 20px -3px rgba(45, 212, 191, 0.35)',
    ambientBlob: 'rgba(45, 212, 191, 0.15)',
    ringTrack: '#113835',
    ringFill: 'rgba(45, 212, 191, 0.06)',
  },
  diamond_aether: {
    id: 'diamond_aether',
    nameFa: 'الماس (نیلی آسمانی)',
    primary: '#38BDF8',
    textLight: '#7DD3FC',
    border: 'rgba(56, 189, 248, 0.60)',
    borderGlow: '0 0 22px -2px rgba(56, 189, 248, 0.40)',
    ambientBlob: 'rgba(56, 189, 248, 0.16)',
    ringTrack: '#0F2942',
    ringFill: 'rgba(56, 189, 248, 0.07)',
  },
  cosmic_orchid: {
    id: 'cosmic_orchid',
    nameFa: 'ارکیده کیهانی (بنفش حماسی)',
    primary: '#C084FC',
    textLight: '#D8B4FE',
    border: 'rgba(192, 132, 252, 0.55)',
    borderGlow: '0 0 20px -3px rgba(192, 132, 252, 0.35)',
    ambientBlob: 'rgba(192, 132, 252, 0.15)',
    ringTrack: '#2E1745',
    ringFill: 'rgba(192, 132, 252, 0.06)',
  },
  ruby_forge: {
    id: 'ruby_forge',
    nameFa: 'یاقوت سرخ (قرمز پیشتاز)',
    primary: '#FF3D00',
    textLight: '#FF6E40',
    border: 'rgba(255, 61, 0, 0.55)',
    borderGlow: '0 0 20px -3px rgba(255, 61, 0, 0.35)',
    ambientBlob: 'rgba(255, 61, 0, 0.15)',
    ringTrack: '#3D1410',
    ringFill: 'rgba(255, 61, 0, 0.06)',
  },
  emerald_oasis: {
    id: 'emerald_oasis',
    nameFa: 'زمرد (سبز شاهانه)',
    primary: '#34D399',
    textLight: '#6EE7B7',
    border: 'rgba(52, 211, 153, 0.55)',
    borderGlow: '0 0 20px -3px rgba(52, 211, 153, 0.35)',
    ambientBlob: 'rgba(52, 211, 153, 0.15)',
    ringTrack: '#0E3627',
    ringFill: 'rgba(52, 211, 153, 0.06)',
  },
  midnight_obsidian: {
    id: 'midnight_obsidian',
    nameFa: 'ابسیدین (طلای سایه)',
    primary: '#F59E0B',
    textLight: '#FBBF24',
    border: 'rgba(245, 158, 11, 0.55)',
    borderGlow: '0 0 20px -3px rgba(245, 158, 11, 0.35)',
    ambientBlob: 'rgba(245, 158, 11, 0.15)',
    ringTrack: '#362407',
    ringFill: 'rgba(245, 158, 11, 0.06)',
  },
  apex_nebula: {
    id: 'apex_nebula',
    nameFa: 'کهکشان نئون (بنفش الکتریک)',
    primary: '#F43F5E',
    textLight: '#FB7185',
    border: 'rgba(244, 63, 94, 0.60)',
    borderGlow: '0 0 22px -2px rgba(244, 63, 94, 0.40)',
    ambientBlob: 'rgba(244, 63, 94, 0.16)',
    ringTrack: '#3B1020',
    ringFill: 'rgba(244, 63, 94, 0.07)',
  },
};

export type TierThemeMode = 'dark' | 'light';

export const TIER_THEMES_LIGHT: Record<string, TierTheme> = {
  bronze_ember: {
    id: 'bronze_ember',
    nameFa: 'برنز (مسی درخشان)',
    primary: '#EA580C',
    textLight: '#C2410C',
    border: 'rgba(234, 88, 12, 0.40)',
    borderGlow: '0 10px 26px -8px rgba(234, 88, 12, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(234, 88, 12, 0.10)',
    ringTrack: '#FFEDD5',
    ringFill: 'rgba(234, 88, 12, 0.06)',
  },
  silver_cyber: {
    id: 'silver_cyber',
    nameFa: 'نقره‌ای (سایبر ملایم)',
    primary: '#64748B',
    textLight: '#475569',
    border: 'rgba(100, 116, 139, 0.42)',
    borderGlow: '0 10px 26px -8px rgba(100, 116, 139, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(100, 116, 139, 0.11)',
    ringTrack: '#E2E8F0',
    ringFill: 'rgba(100, 116, 139, 0.07)',
  },
  gold_aurelian: {
    id: 'gold_aurelian',
    nameFa: 'طلایی (درخشش پادشاهی)',
    primary: '#D97706',
    textLight: '#92400E',
    border: 'rgba(217, 119, 6, 0.45)',
    borderGlow: '0 10px 26px -8px rgba(217, 119, 6, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(245, 158, 11, 0.12)',
    ringTrack: '#FEF3C7',
    ringFill: 'rgba(245, 158, 11, 0.08)',
  },
  platinum_bioglaze: {
    id: 'platinum_bioglaze',
    nameFa: 'پلاتین (فیروزه‌ای هوشمند)',
    primary: '#0D9488',
    textLight: '#0F766E',
    border: 'rgba(13, 148, 136, 0.42)',
    borderGlow: '0 10px 26px -8px rgba(13, 148, 136, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(20, 184, 166, 0.11)',
    ringTrack: '#CCFBF1',
    ringFill: 'rgba(13, 148, 136, 0.07)',
  },
  diamond_aether: {
    id: 'diamond_aether',
    nameFa: 'الماس (نیلی آسمانی)',
    primary: '#0284C7',
    textLight: '#0369A1',
    border: 'rgba(2, 132, 199, 0.44)',
    borderGlow: '0 10px 26px -8px rgba(2, 132, 199, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(14, 165, 233, 0.12)',
    ringTrack: '#E0F2FE',
    ringFill: 'rgba(2, 132, 199, 0.07)',
  },
  cosmic_orchid: {
    id: 'cosmic_orchid',
    nameFa: 'ارکیده کیهانی (بنفش حماسی)',
    primary: '#7E22CE',
    textLight: '#6B21A8',
    border: 'rgba(126, 34, 206, 0.40)',
    borderGlow: '0 10px 26px -8px rgba(126, 34, 206, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(147, 51, 234, 0.11)',
    ringTrack: '#F3E8FF',
    ringFill: 'rgba(126, 34, 206, 0.07)',
  },
  ruby_forge: {
    id: 'ruby_forge',
    nameFa: 'یاقوت سرخ (قرمز پیشتاز)',
    primary: '#DC2626',
    textLight: '#C82800',
    border: 'rgba(220, 38, 38, 0.40)',
    borderGlow: '0 10px 26px -8px rgba(220, 38, 38, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(239, 68, 68, 0.10)',
    ringTrack: '#FEE2E2',
    ringFill: 'rgba(220, 38, 38, 0.06)',
  },
  emerald_oasis: {
    id: 'emerald_oasis',
    nameFa: 'زمرد (سبز شاهانه)',
    primary: '#059669',
    textLight: '#047857',
    border: 'rgba(5, 150, 105, 0.42)',
    borderGlow: '0 10px 26px -8px rgba(5, 150, 105, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(16, 185, 129, 0.11)',
    ringTrack: '#D1FAE5',
    ringFill: 'rgba(5, 150, 105, 0.07)',
  },
  midnight_obsidian: {
    id: 'midnight_obsidian',
    nameFa: 'ابسیدین (طلای سایه)',
    primary: '#B45309',
    textLight: '#92400E',
    border: 'rgba(180, 83, 9, 0.44)',
    borderGlow: '0 10px 26px -8px rgba(180, 83, 9, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(217, 119, 6, 0.11)',
    ringTrack: '#FEF3C7',
    ringFill: 'rgba(180, 83, 9, 0.08)',
  },
  apex_nebula: {
    id: 'apex_nebula',
    nameFa: 'کهکشان نئون (بنفش الکتریک)',
    primary: '#E11D48',
    textLight: '#BE123C',
    border: 'rgba(225, 29, 72, 0.42)',
    borderGlow: '0 10px 26px -8px rgba(225, 29, 72, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
    ambientBlob: 'rgba(244, 63, 94, 0.11)',
    ringTrack: '#FFE4E6',
    ringFill: 'rgba(225, 29, 72, 0.07)',
  },
};

export const TIER_THEME_LIST: TierTheme[] = Object.values(TIER_THEMES);

export const DEFAULT_TIER_THEMES_BY_LEVEL: Record<number, string> = {
  1: 'bronze_ember',
  2: 'silver_cyber',
  3: 'gold_aurelian',
  4: 'platinum_bioglaze',
  5: 'diamond_aether',
};

export function getDefaultThemeId(tierNumber: number): string {
  return DEFAULT_TIER_THEMES_BY_LEVEL[tierNumber] || 'bronze_ember';
}

export function getTierTheme(
  themeId?: string | null,
  tierNumber?: number,
  mode: TierThemeMode = 'dark',
): TierTheme {
  const palette = mode === 'light' ? TIER_THEMES_LIGHT : TIER_THEMES;
  if (themeId && palette[themeId]) {
    return palette[themeId];
  }
  if (tierNumber && DEFAULT_TIER_THEMES_BY_LEVEL[tierNumber]) {
    return palette[DEFAULT_TIER_THEMES_BY_LEVEL[tierNumber]];
  }
  return palette.bronze_ember;
}
