import type Ionicons from '@expo/vector-icons/Ionicons';
import type { TranslationKey } from '@loqua/ui';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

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

const TOPIC_ICONS: Readonly<Record<string, IconName>> = {
  food: 'restaurant-outline',
  travel: 'airplane-outline',
  home: 'home-outline',
  health: 'medkit-outline',
  shopping: 'cart-outline',
  work: 'briefcase-outline',
  study: 'school-outline',
  social: 'people-outline',
  services: 'business-outline',
  leisure: 'football-outline',
  tech: 'laptop-outline',
  society: 'newspaper-outline',
};

export function topicIcon(topic: string): IconName {
  return TOPIC_ICONS[topic] ?? 'chatbubbles-outline';
}

export function topicLabelKey(topic: string): TranslationKey {
  return TOPIC_LABELS[topic] ?? 'talk.scenarios';
}
