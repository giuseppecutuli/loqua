import { router, type Href } from 'expo-router';

/** Goes back where the learner came from; a page opened from a link has no such place. */
export function leaveTo(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
