GRANT SELECT, INSERT, UPDATE ON public.conversation_outcomes TO authenticated;

DROP POLICY IF EXISTS conversation_outcomes_read ON public.conversation_outcomes;
CREATE POLICY conversation_outcomes_read ON public.conversation_outcomes
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS conversation_outcomes_insert ON public.conversation_outcomes;
CREATE POLICY conversation_outcomes_insert ON public.conversation_outcomes
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS conversation_outcomes_update ON public.conversation_outcomes;
CREATE POLICY conversation_outcomes_update ON public.conversation_outcomes
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
