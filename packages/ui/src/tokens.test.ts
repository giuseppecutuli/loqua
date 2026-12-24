import { describe, expect, it } from 'vitest';

import { darkPalette, lightPalette, themeStyleSheet, webPalette, type Palette } from './tokens.js';

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string): number {
  const [light = 0, dark = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe.each<[string, Palette]>([
  ['light', lightPalette],
  ['dark', darkPalette],
])('%s palette', (_name, palette) => {
  it('keeps text readable (WCAG AA)', () => {
    for (const background of [palette.background, palette.surface]) {
      for (const text of ['text', 'textMuted', 'primary', 'success', 'danger', 'warning'] as const) {
        expect(contrast(palette[text], background), text).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(palette.text, background)).toBeGreaterThanOrEqual(7);
    }
    for (const button of [palette.primary, palette.danger]) {
      expect(contrast(palette.primaryContrast, button)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('web theme', () => {
  it('declares every colour for both themes and falls back to the light one', () => {
    const css = themeStyleSheet();
    for (const token of Object.keys(lightPalette)) {
      expect(css.split(`--loqua-${token}:`)).toHaveLength(3);
    }
    expect(webPalette().text).toBe(`var(--loqua-text, ${lightPalette.text})`);
  });
});
