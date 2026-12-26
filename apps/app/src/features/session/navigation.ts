import { router } from 'expo-router';

export function openErrorPractice(): void {
  router.push({ pathname: '/session', params: { practice: 'errors' } });
}

/** Exercises on a theory lesson, whether or not the learner got them wrong. */
export function openTopicPractice(topics: readonly string[]): void {
  router.push({ pathname: '/session', params: { practice: 'topic', topics: topics.join(',') } });
}
