import { chromium } from '@playwright/test';

/** Playwright's own browser, or the one installed on the computer. */
export async function launchBrowser() {
  const failures = [];
  for (const options of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try {
      return await chromium.launch(options);
    } catch (error) {
      failures.push(error.message.split('\n')[0]);
    }
  }
  throw new Error(`no browser: ${failures.join(' | ')}`);
}
