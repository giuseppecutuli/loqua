-- The migrator's bookkeeping table lives in public, which the Supabase Data API exposes.
-- Lock it to the server role: RLS on with no policies, and no grants for app roles.
ALTER TABLE IF EXISTS public._loqua_migrations ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF to_regclass('public._loqua_migrations') IS NOT NULL THEN
    REVOKE ALL ON public._loqua_migrations FROM anon, authenticated;
  END IF;
END;
$$;
