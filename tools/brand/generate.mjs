#!/usr/bin/env node
/**
 * Draws every image of the logo from one description: app icon, Android layers, notification icon,
 * splash screen and favicon. Run it after changing the mark; the in-app version is
 * `apps/app/src/components/Logo.tsx` and follows the same numbers.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { launchBrowser } from '../e2e/browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const assets = path.join(root, 'apps/app/assets');

const GREEN = '#1F6F5C';
const CREAM = '#F7F5F0';
const AMBER = '#D97706';
const LIGHT_AMBER = '#F2A65A';
const WHITE = '#FFFFFF';

/** On a 100 x 100 board: a stem and two leaves, each one a speech bubble. */
const mark = ({ main, accent }) => `
  <path d="M47 48H54V78.5A3.5 3.5 0 0 1 47 78.5Z" fill="${main}"/>
  <path d="M29 43H35A12 12 0 0 1 47 55V67H29A12 12 0 0 1 29 43Z" fill="${main}"/>
  <path d="M61 20H69A14 14 0 0 1 69 48H47V34A14 14 0 0 1 61 20Z" fill="${accent}"/>`;

const drawing = ({ colors, background, scale = 1 }) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  ${background ? `<rect width="100" height="100" fill="${background}"/>` : ''}
  <g transform="translate(50 50) scale(${scale}) translate(-50 -51)">${mark(colors)}</g>
</svg>`;

const onGreen = { main: CREAM, accent: LIGHT_AMBER };
const onCream = { main: GREEN, accent: AMBER };
const single = { main: WHITE, accent: WHITE };

// Android crops its layers to a circle two thirds wide: the mark stays inside the safe zone.
const SAFE = 0.72;

const IMAGES = [
  { file: 'icon.png', size: 1024, colors: onGreen, background: GREEN, scale: 1 },
  { file: 'adaptive-icon.png', size: 1024, colors: onGreen, scale: SAFE },
  { file: 'monochrome-icon.png', size: 1024, colors: single, scale: SAFE },
  { file: 'notification-icon.png', size: 96, colors: single, scale: 1.4 },
  { file: 'splash-icon.png', size: 1024, colors: onCream, scale: 1 },
  { file: 'favicon.png', size: 48, colors: onGreen, background: GREEN, scale: 1.25 },
];

const browser = await launchBrowser();
try {
  await writeFile(path.join(assets, 'logo.svg'), `${drawing({ colors: onCream }).trim()}\n`);
  for (const { file, size, ...options } of IMAGES) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawing(options)}`,
    );
    await page.screenshot({ path: path.join(assets, file), omitBackground: true });
    await page.close();
    console.log(`${file} ${size}px`);
  }
} finally {
  await browser.close();
}
