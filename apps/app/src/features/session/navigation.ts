import { router } from 'expo-router';

export function openErrorPractice(): void {
  router.push({ pathname: '/session', params: { practice: 'errors' } });
}
