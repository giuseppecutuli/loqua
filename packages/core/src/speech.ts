/** A voice installed on the learner's device, as the platform describes it. */
export interface DeviceVoice {
  readonly identifier: string;
  readonly name: string;
  readonly language: string;
  readonly quality?: string;
}

/** Accents tried first when a language has several; any other accent still beats another language. */
const PREFERRED_REGIONS: Readonly<Record<string, readonly string[]>> = { en: ['US', 'GB'] };

/** Browsers do not report quality, but their better voices say so in the name. */
const NATURAL_NAME = /natural|neural|premium|enhanced|google/i;

function subtags(tag: string): readonly string[] {
  return tag.trim().replaceAll('_', '-').split('-');
}

/** Language without region: Android rejects `en-US` here and reads with the phone's own language. */
export function baseLanguage(tag: string): string {
  return (subtags(tag)[0] ?? '').toLowerCase();
}

function regionRank(voice: DeviceVoice, language: string): number {
  const preferred = PREFERRED_REGIONS[language] ?? [];
  const index = preferred.indexOf((subtags(voice.language)[1] ?? '').toUpperCase());
  return index === -1 ? preferred.length : index;
}

function isRegion(voice: DeviceVoice, region: string | null): boolean {
  return region !== null && (subtags(voice.language)[1] ?? '').toUpperCase() === region;
}

function qualityRank(voice: DeviceVoice): number {
  return voice.quality === 'Enhanced' || NATURAL_NAME.test(voice.name) ? 0 : 1;
}

/** Best installed voice for the language and accent, or null when the device has none. */
export function pickDeviceVoice(
  voices: readonly DeviceVoice[],
  targetLang: string,
  accent: string | null = null,
): DeviceVoice | null {
  const language = baseLanguage(targetLang);
  const [best] = voices
    .filter((voice) => baseLanguage(voice.language) === language)
    .sort(
      (a, b) =>
        Number(isRegion(b, accent)) - Number(isRegion(a, accent)) ||
        qualityRank(a) - qualityRank(b) || regionRank(a, language) - regionRank(b, language),
    );
  return best ?? null;
}
