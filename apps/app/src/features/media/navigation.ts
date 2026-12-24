import { router } from 'expo-router';

export function openTitle(mediaId: string): void {
  router.push({ pathname: '/title', params: { id: mediaId } });
}
