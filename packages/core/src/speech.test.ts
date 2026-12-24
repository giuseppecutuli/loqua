import { describe, expect, it } from 'vitest';

import { baseLanguage, pickDeviceVoice, type DeviceVoice } from './speech.js';

function voice(language: string, name: string, quality = 'Default'): DeviceVoice {
  return { identifier: name, name, language, quality };
}

describe('baseLanguage', () => {
  it.each([
    ['en', 'en'],
    ['en-US', 'en'],
    ['en_GB', 'en'],
    ['IT-it', 'it'],
  ])('reduces %s to %s', (tag, expected) => {
    expect(baseLanguage(tag)).toBe(expected);
  });
});

describe('pickDeviceVoice', () => {
  it('never picks a voice of another language', () => {
    expect(pickDeviceVoice([voice('it-IT', 'Elsa', 'Enhanced')], 'en')).toBeNull();
    expect(pickDeviceVoice([], 'en')).toBeNull();
  });

  it('prefers the better voice, then the preferred accent', () => {
    const voices = [
      voice('it-IT', 'it', 'Enhanced'),
      voice('en-AU', 'au', 'Enhanced'),
      voice('en-US', 'us-basic'),
      voice('en-GB', 'gb', 'Enhanced'),
      voice('en-US', 'us', 'Enhanced'),
    ];
    expect(pickDeviceVoice(voices, 'en')?.name).toBe('us');
    expect(pickDeviceVoice(voices.slice(0, 4), 'en')?.name).toBe('gb');
    expect(pickDeviceVoice(voices.slice(0, 3), 'en')?.name).toBe('au');
  });

  it('recognises natural browser voices by name', () => {
    const voices = [
      voice('en-US', 'Microsoft David'),
      voice('en-US', 'Microsoft Aria Online (Natural)'),
    ];
    expect(pickDeviceVoice(voices, 'en-US')?.name).toContain('Natural');
  });

  it('keeps the platform order between equal voices and accepts Android tags', () => {
    const voices = [voice('en_US', 'first'), voice('en_US', 'second')];
    expect(pickDeviceVoice(voices, 'en')?.name).toBe('first');
  });
});

describe('pickDeviceVoice with an accent', () => {
  const voices = [
    { identifier: 'us', name: 'Natural US', language: 'en-US', quality: 'Enhanced' },
    { identifier: 'gb', name: 'Plain GB', language: 'en-GB' },
  ];

  it('prefers the accent over the quality, and any accent over silence', () => {
    expect(pickDeviceVoice(voices, 'en', 'GB')?.identifier).toBe('gb');
    expect(pickDeviceVoice(voices, 'en', 'AU')?.identifier).toBe('us');
  });
});
