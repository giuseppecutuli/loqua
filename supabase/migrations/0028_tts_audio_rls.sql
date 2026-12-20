-- Synthesized speech cache: written and read by the API (server role) only. It holds no user
-- data; learners never touch it directly, so no grants and no policies for client roles.
REVOKE ALL ON public.tts_audio FROM anon, authenticated;
