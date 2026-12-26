import { router } from 'expo-router';

export function openTheoryLesson(id: string, readOnly = false): void {
  router.push({ pathname: '/topic', params: { id, ...(readOnly ? { readOnly: '1' } : {}) } });
}
