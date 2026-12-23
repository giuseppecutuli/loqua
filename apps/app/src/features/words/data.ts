import { baseLanguage } from '@loqua/core';

/** The essential words, most used first: similar words make fair wrong options. */
const PATHS: Readonly<Record<string, () => Promise<readonly string[]>>> = {
  en: async () => (await import('@loqua/content/words/en.json')).default.path,
};

export async function loadWordPath(targetLang: string): Promise<readonly string[]> {
  return (await PATHS[baseLanguage(targetLang)]?.()) ?? [];
}
