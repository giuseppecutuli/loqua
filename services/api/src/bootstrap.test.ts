import { describe, expect, it } from 'vitest';

import { databaseNeedsTls } from './bootstrap.js';

describe('databaseNeedsTls', () => {
  it('skips TLS for local and container-network databases', () => {
    expect(databaseNeedsTls('postgresql://u:p@127.0.0.1:54322/postgres')).toBe(false);
    expect(databaseNeedsTls('postgresql://u:p@localhost:5432/postgres')).toBe(false);
    expect(databaseNeedsTls('postgresql://u:p@supabase_db_loqua:5432/postgres')).toBe(false);
    expect(databaseNeedsTls('postgresql://u:p@db.example.co:5432/postgres?sslmode=disable')).toBe(
      false,
    );
  });

  it('uses TLS for hosted databases', () => {
    expect(databaseNeedsTls('postgresql://u:p@db.abcd.supabase.co:5432/postgres')).toBe(true);
    expect(databaseNeedsTls('postgresql://u:p@aws-0-eu.pooler.supabase.com:6543/postgres')).toBe(
      true,
    );
  });
});
