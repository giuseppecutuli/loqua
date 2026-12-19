/**
 * Issues short-lived credentials so the client streams microphone audio straight to the STT
 * provider. The API never relays audio, which keeps it stateless (Edge Functions friendly).
 */
export interface StreamingTokenIssuer {
  issueToken(options: {
    readonly expiresInSeconds: number;
    readonly maxSessionSeconds: number;
  }): Promise<string>;
  url(input: {
    readonly token: string;
    readonly sampleRate: number;
    readonly languageCode: string;
  }): string;
}
