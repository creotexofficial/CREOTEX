/**
 * Storefront Theme Color Presets
 * Primary Default: Crimson Carbon Red (Theme 8)
 * Plus 4 WCAG-safe accent palettes (1 Orange + 3 high-contrast safe colors)
 * selectable directly from the Super Admin Panel.
 */

export const DEFAULT_STOREFRONT_ACCENT = 'crimson';
export const ACCENT_THEME_STORAGE_KEY = 'creotex_accent_theme_v1';

export const STOREFRONT_THEME_PRESETS = [
  {
    id: 'crimson',
    name: 'Crimson Carbon Red',
    badge: 'Primary Default',
    description: 'Racing Crimson stealth look with high-contrast carbon-fiber accents.',
    primary: '#EF4444',
    primaryHover: '#DC2626',
    primaryDark: '#B91C1C',
    primarySoft: 'rgba(239, 68, 68, 0.14)',
    primaryBorder: 'rgba(239, 68, 68, 0.45)',
    primaryGlow: 'rgba(239, 68, 68, 0.36)',
    primaryRgb: '239, 68, 68',
    gradient: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    buttonText: '#FFFFFF'
  },
  {
    id: 'orange',
    name: 'Flame Racing Orange',
    badge: 'Safe Color 1',
    description: 'High-visibility industrial flame orange on stealth carbon surfaces.',
    primary: '#F97316',
    primaryHover: '#EA580C',
    primaryDark: '#C2410C',
    primarySoft: 'rgba(249, 115, 22, 0.14)',
    primaryBorder: 'rgba(249, 115, 22, 0.45)',
    primaryGlow: 'rgba(249, 115, 22, 0.36)',
    primaryRgb: '249, 115, 22',
    gradient: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
    buttonText: '#FFFFFF'
  },
  {
    id: 'cobalt',
    name: 'Electric Cobalt Blue',
    badge: 'Safe Color 2',
    description: 'Precision engineering cobalt blue with crisp contrast across all browsers.',
    primary: '#3B82F6',
    primaryHover: '#2563EB',
    primaryDark: '#1D4ED8',
    primarySoft: 'rgba(59, 130, 246, 0.14)',
    primaryBorder: 'rgba(59, 130, 246, 0.45)',
    primaryGlow: 'rgba(59, 130, 246, 0.36)',
    primaryRgb: '59, 130, 246',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    buttonText: '#FFFFFF'
  },
  {
    id: 'emerald',
    name: 'Aerospace Emerald',
    badge: 'Safe Color 3',
    description: 'Clean high-contrast emerald green tailored for 3D hardware & robotics.',
    primary: '#10B981',
    primaryHover: '#059669',
    primaryDark: '#047857',
    primarySoft: 'rgba(16, 185, 129, 0.14)',
    primaryBorder: 'rgba(16, 185, 129, 0.45)',
    primaryGlow: 'rgba(16, 185, 129, 0.36)',
    primaryRgb: '16, 185, 129',
    gradient: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    buttonText: '#FFFFFF'
  },
  {
    id: 'gold',
    name: 'Championship Amber Gold',
    badge: 'Safe Color 4',
    description: 'Refined amber-gold metallic accent with high dark-mode readability.',
    primary: '#F59E0B',
    primaryHover: '#D97706',
    primaryDark: '#B45309',
    primarySoft: 'rgba(245, 158, 11, 0.14)',
    primaryBorder: 'rgba(245, 158, 11, 0.45)',
    primaryGlow: 'rgba(245, 158, 11, 0.36)',
    primaryRgb: '245, 158, 11',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    buttonText: '#09090B'
  }
];

export const getStorefrontThemePreset = (themeId) =>
  STOREFRONT_THEME_PRESETS.find((p) => p.id === themeId) || STOREFRONT_THEME_PRESETS[0];

export const applyStorefrontAccentTheme = (themeId) => {
  const preset = getStorefrontThemePreset(themeId);
  if (typeof document !== 'undefined' && document.documentElement) {
    const root = document.documentElement;
    root.setAttribute('data-accent-theme', preset.id);
    root.style.setProperty('--primary', preset.primary);
    root.style.setProperty('--primary-hover', preset.primaryHover);
    root.style.setProperty('--primary-dark', preset.primaryDark);
    root.style.setProperty('--primary-soft', preset.primarySoft);
    root.style.setProperty('--primary-border', preset.primaryBorder);
    root.style.setProperty('--primary-glow', preset.primaryGlow);
    root.style.setProperty('--primary-rgb', preset.primaryRgb);
    root.style.setProperty('--accent-gradient', preset.gradient);
    root.style.setProperty('--primary-btn-text', preset.buttonText);
    root.style.setProperty('--border-focus', preset.primary);
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(ACCENT_THEME_STORAGE_KEY, preset.id);
    } catch {
      // ignore storage restrictions
    }
  }
  return preset;
};
