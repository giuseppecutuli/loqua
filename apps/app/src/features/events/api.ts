import { request } from '../../lib/http';

export type EventProperties = Record<string, string | number | boolean | null>;

let allowed = false;

/** Nothing leaves the device without the analytics consent; the server checks it again. */
export function setAnalyticsAllowed(value: boolean): void {
  allowed = value;
}

export async function trackEvent(name: string, properties: EventProperties = {}): Promise<void> {
  if (!allowed) return;
  try {
    await request('/v1/events', {
      method: 'POST',
      body: JSON.stringify({
        events: [{ name, occurredAt: new Date().toISOString(), properties }],
      }),
    });
  } catch {
    // Product analytics must never break the learning loop.
  }
}
