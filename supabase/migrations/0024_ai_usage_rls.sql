-- AI usage is written by the API (server role) only. Learners may read their own rows;
-- the global scope and other users' rows stay invisible.
REVOKE ALL ON public.ai_calls FROM anon, authenticated;
REVOKE ALL ON public.ai_usage_daily FROM anon, authenticated;
GRANT SELECT ON public.ai_calls TO authenticated;
GRANT SELECT ON public.ai_usage_daily TO authenticated;

DROP POLICY IF EXISTS ai_calls_read ON public.ai_calls;
CREATE POLICY ai_calls_read ON public.ai_calls
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS ai_usage_daily_read ON public.ai_usage_daily;
CREATE POLICY ai_usage_daily_read ON public.ai_usage_daily
  FOR SELECT TO authenticated
  USING (scope = auth.uid()::text);
