import { baseLanguage, theorySchema, type Glossary, type TheoryLesson } from '@loqua/core';

type Translations = Readonly<Record<string, string>>;

interface LanguagePairData {
  glossary(): Promise<Glossary>;
  translations(): Promise<Translations>;
  theory(): Promise<readonly TheoryLesson[]>;
}

/** Shipped with the app: looking a word up needs no network and costs nothing. */
const PAIRS: Readonly<Record<string, LanguagePairData>> = {
  'en-it': {
    glossary: async () => (await import('@loqua/content/glossary/en-it.json')).default,
    translations: async () => (await import('@loqua/content/translations/en-it.json')).default,
    theory: async () =>
      theorySchema.parse((await import('@loqua/content/theory/en-it.json')).default).lessons,
  },
};

function pairData(targetLang: string, nativeLang: string): LanguagePairData | undefined {
  return PAIRS[`${baseLanguage(targetLang)}-${baseLanguage(nativeLang)}`];
}

export async function loadGlossary(targetLang: string, nativeLang: string): Promise<Glossary> {
  return (await pairData(targetLang, nativeLang)?.glossary()) ?? { entries: {}, forms: {} };
}

export async function loadTheory(
  targetLang: string,
  nativeLang: string,
): Promise<readonly TheoryLesson[]> {
  return (await pairData(targetLang, nativeLang)?.theory()) ?? [];
}

/** Whole-task translation written with the item; items generated later have none. */
export async function loadItemTranslation(
  itemId: string,
  targetLang: string,
  nativeLang: string,
): Promise<string | null> {
  const translations = await pairData(targetLang, nativeLang)?.translations();
  return translations && Object.hasOwn(translations, itemId)
    ? (translations[itemId] ?? null)
    : null;
}
