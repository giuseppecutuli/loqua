import type { TranslationKey } from '@loqua/ui';

/** Catalog keys for scenario topics; unknown topics fall back to the generic list title. */
const TOPIC_LABELS: Readonly<Record<string, TranslationKey>> = {
  food: 'talk.topic.food',
  travel: 'talk.topic.travel',
  home: 'talk.topic.home',
  health: 'talk.topic.health',
  shopping: 'talk.topic.shopping',
  work: 'talk.topic.work',
  study: 'talk.topic.study',
  social: 'talk.topic.social',
  services: 'talk.topic.services',
  leisure: 'talk.topic.leisure',
  tech: 'talk.topic.tech',
  society: 'talk.topic.society',
};

export function topicLabelKey(topic: string): TranslationKey {
  return TOPIC_LABELS[topic] ?? 'talk.scenarios';
}
