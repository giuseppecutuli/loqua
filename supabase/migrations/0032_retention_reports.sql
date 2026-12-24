-- Conversation reports quote the learner, so they follow the transcripts: 90 days. The rest of
-- run_retention is unchanged from 0025; the hourly job keeps calling it.

CREATE OR REPLACE FUNCTION public.run_retention(apply boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  audio_count integer;
  transcript_count integer;
  recommendation_count integer;
  item_count integer;
  ai_call_count integer;
  report_count integer;
BEGIN
  IF apply THEN
    UPDATE public.session_turns SET audio_ref = NULL
      WHERE created_at < now() - interval '48 hours' AND audio_ref IS NOT NULL;
    GET DIAGNOSTICS audio_count = ROW_COUNT;

    DELETE FROM public.session_turns WHERE created_at < now() - interval '90 days';
    GET DIAGNOSTICS transcript_count = ROW_COUNT;

    UPDATE public.recommendations SET status = 'expired'
      WHERE status = 'shown' AND created_at < now() - interval '14 days';
    GET DIAGNOSTICS recommendation_count = ROW_COUNT;

    UPDATE public.items SET review_status = 'retired', retired_at = now()
      WHERE owner_user_id IS NOT NULL AND review_status <> 'retired'
        AND expires_at IS NOT NULL AND expires_at < now();
    GET DIAGNOSTICS item_count = ROW_COUNT;

    DELETE FROM public.ai_calls WHERE created_at < now() - interval '90 days';
    GET DIAGNOSTICS ai_call_count = ROW_COUNT;

    UPDATE public.conversation_outcomes SET report_json = NULL
      WHERE created_at < now() - interval '90 days' AND report_json IS NOT NULL;
    GET DIAGNOSTICS report_count = ROW_COUNT;
  ELSE
    SELECT count(*) INTO audio_count FROM public.session_turns
      WHERE created_at < now() - interval '48 hours' AND audio_ref IS NOT NULL;
    SELECT count(*) INTO transcript_count FROM public.session_turns
      WHERE created_at < now() - interval '90 days';
    SELECT count(*) INTO recommendation_count FROM public.recommendations
      WHERE status = 'shown' AND created_at < now() - interval '14 days';
    SELECT count(*) INTO item_count FROM public.items
      WHERE owner_user_id IS NOT NULL AND review_status <> 'retired'
        AND expires_at IS NOT NULL AND expires_at < now();
    SELECT count(*) INTO ai_call_count FROM public.ai_calls
      WHERE created_at < now() - interval '90 days';
    SELECT count(*) INTO report_count FROM public.conversation_outcomes
      WHERE created_at < now() - interval '90 days' AND report_json IS NOT NULL;
  END IF;

  RETURN jsonb_build_object(
    'audio', audio_count,
    'transcripts', transcript_count,
    'recommendations', recommendation_count,
    'items', item_count,
    'aiCalls', ai_call_count,
    'reports', report_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.run_retention(boolean) FROM PUBLIC, anon, authenticated;
