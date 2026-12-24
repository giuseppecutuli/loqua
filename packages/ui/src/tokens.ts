const LIGHT = {
  background: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEAE0',
  text: '#1F2933',
  textMuted: '#52606D',
  primary: '#1F6F5C',
  primaryPressed: '#175846',
  primaryContrast: '#FFFFFF',
  accent: '#D97706',
  success: '#287350',
  warning: '#B45309',
  danger: '#B91C1C',
  border: '#D9D2C5',
  overlay: 'rgba(31, 41, 51, 0.45)',
} as const;

export type ColorToken = keyof typeof LIGHT;
export type Palette = Readonly<Record<ColorToken, string>>;

export const lightPalette: Palette = LIGHT;

export const darkPalette: Palette = {
  background: '#14191D',
  surface: '#1D2429',
  surfaceMuted: '#2A333A',
  text: '#EDF1F3',
  textMuted: '#A9B5BD',
  primary: '#5CC2A6',
  primaryPressed: '#7FD3BC',
  primaryContrast: '#0C211B',
  accent: '#F2A65A',
  success: '#6CCB95',
  warning: '#EDB063',
  danger: '#F59A92',
  border: '#39444C',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

const variable = (token: string) => `--loqua-${token}`;

/** On the web colours are CSS variables: they follow the system theme without a new render. */
export function webPalette(palette: Palette = lightPalette): Palette {
  const entries = Object.entries(palette).map(([token, value]) => [
    token,
    `var(${variable(token)}, ${value})`,
  ]);
  return { ...palette, ...Object.fromEntries(entries) };
}

export function themeStyleSheet(): string {
  const declare = (palette: Palette) =>
    Object.entries(palette)
      .map(([token, value]) => `${variable(token)}:${value};`)
      .join('');
  return [
    `:root{color-scheme:light;${declare(lightPalette)}}`,
    `@media (prefers-color-scheme:dark){:root{color-scheme:dark;${declare(darkPalette)}}}`,
    `body{background-color:var(${variable('background')})}`,
  ].join('');
}

/** Native apps stay light: their system bars and splash screen are set for it at build time. */
export const colors: Palette = 'document' in globalThis ? webPalette() : lightPalette;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  subtitle: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  button: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
} as const;

export const layout = {
  minTouchTarget: 44,
  maxContentWidth: 680,
  tabBarHeight: 56,
} as const;

export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radii;
export type TypographyToken = keyof typeof typography;
