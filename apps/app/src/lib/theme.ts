import { themeStyleSheet } from '@loqua/ui';
import { Platform } from 'react-native';

const STYLE_ID = 'loqua-theme';

/** Declares the colours of both themes; the browser picks the one of the system. */
export function installTheme(): void {
  if (Platform.OS !== 'web' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = themeStyleSheet();
  document.head.appendChild(style);
}
