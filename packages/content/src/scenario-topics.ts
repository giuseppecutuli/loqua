import type { CefrLevel } from '@loqua/core';

/**
 * Learner-facing scenario categories (filter chips). Labels live in the UI locale catalog under
 * `talk.topic.<id>`; this file only holds stable ids.
 */
export const SCENARIO_TOPICS = [
  'food',
  'travel',
  'home',
  'health',
  'shopping',
  'work',
  'study',
  'social',
  'services',
  'leisure',
  'tech',
  'society',
] as const;

export type ScenarioTopic = (typeof SCENARIO_TOPICS)[number];

/**
 * A generation area: a family of real-life situations inside one topic, valid for a CEFR range.
 * `hints` steer variety; the model invents the concrete situations.
 */
export interface ScenarioDomain {
  readonly id: string;
  readonly topic: ScenarioTopic;
  readonly label: string;
  readonly minLevel: CefrLevel;
  readonly maxLevel: CefrLevel;
  readonly hints: readonly string[];
}

const d = (
  id: string,
  topic: ScenarioTopic,
  label: string,
  minLevel: CefrLevel,
  maxLevel: CefrLevel,
  hints: readonly string[],
): ScenarioDomain => ({ id, topic, label, minLevel, maxLevel, hints });

export const SCENARIO_DOMAINS: readonly ScenarioDomain[] = [
  // food
  d('cafe_bar', 'food', 'Cafés and bars', 'A1', 'B1', [
    'ordering',
    'paying',
    'wrong order',
    'meeting a friend',
  ]),
  d('restaurant', 'food', 'Restaurants', 'A1', 'B2', [
    'booking',
    'dietary needs',
    'complaint',
    'splitting the bill',
  ]),
  d('takeaway_delivery', 'food', 'Takeaway and delivery', 'A1', 'B1', [
    'phone order',
    'late delivery',
    'missing item',
  ]),
  d('cooking_recipes', 'food', 'Cooking together', 'A2', 'B2', [
    'following a recipe',
    'planning a dinner',
    'substitutions',
  ]),
  d('food_culture', 'food', 'Food habits and culture', 'B1', 'C1', [
    'comparing cuisines',
    'food waste',
    'healthy eating debate',
  ]),
  // travel
  d('airport_flight', 'travel', 'Airports and flights', 'A1', 'B2', [
    'check-in',
    'security',
    'delayed flight',
    'lost luggage',
  ]),
  d('train_bus', 'travel', 'Trains, buses and the underground', 'A1', 'B1', [
    'buying a ticket',
    'wrong platform',
    'missed connection',
  ]),
  d('hotel_stay', 'travel', 'Hotels and short stays', 'A1', 'B2', [
    'check-in',
    'room problem',
    'late check-out',
    'noisy neighbours',
  ]),
  d('directions', 'travel', 'Asking for directions', 'A1', 'A2', [
    'finding a place',
    'getting lost',
    'landmarks',
  ]),
  d('car_taxi', 'travel', 'Taxis, car hire and driving', 'A2', 'B2', [
    'hiring a car',
    'breakdown',
    'parking fine',
    'ride share',
  ]),
  d('sightseeing', 'travel', 'Sightseeing and tours', 'A1', 'B1', [
    'museum tickets',
    'guided tour',
    'recommendations',
  ]),
  d('travel_planning', 'travel', 'Planning a trip', 'A2', 'C1', [
    'itinerary',
    'budget',
    'changing plans',
    'travel insurance',
  ]),
  // home
  d('renting_flat', 'home', 'Renting a flat', 'A2', 'C1', [
    'viewing',
    'contract terms',
    'deposit dispute',
    'landlord repairs',
  ]),
  d('flatmates', 'home', 'Living with flatmates', 'A2', 'B2', [
    'chores',
    'bills',
    'guests',
    'noise',
  ]),
  d('neighbours', 'home', 'Neighbours', 'A1', 'B2', [
    'introductions',
    'borrowing',
    'complaints',
    'parcels',
  ]),
  d('repairs_home', 'home', 'Repairs and tradespeople', 'A2', 'B2', [
    'plumber',
    'electrician',
    'quote',
    'appointment',
  ]),
  d('moving_house', 'home', 'Moving house', 'B1', 'C1', [
    'removal company',
    'utilities',
    'change of address',
  ]),
  d('family_routines', 'home', 'Family and daily routines', 'A1', 'B1', [
    'weekend plans',
    'school run',
    'dinner time',
  ]),
  // health
  d('doctor_gp', 'health', 'Doctor appointments', 'A2', 'B2', [
    'booking',
    'describing symptoms',
    'follow-up',
  ]),
  d('pharmacy', 'health', 'At the pharmacy', 'A1', 'B1', [
    'buying medicine',
    'asking advice',
    'prescription',
  ]),
  d('dentist_optician', 'health', 'Dentist and optician', 'A2', 'B1', [
    'check-up',
    'toothache',
    'new glasses',
  ]),
  d('fitness_gym', 'health', 'Gym and fitness', 'A1', 'B2', [
    'joining',
    'personal trainer',
    'injury',
    'classes',
  ]),
  d('wellbeing', 'health', 'Stress and wellbeing', 'B1', 'C1', [
    'work-life balance',
    'sleep',
    'talking to a friend',
  ]),
  // shopping
  d('clothes_shopping', 'shopping', 'Clothes shopping', 'A1', 'B1', [
    'sizes',
    'fitting room',
    'gift',
    'returns',
  ]),
  d('supermarket_market', 'shopping', 'Supermarkets and markets', 'A1', 'A2', [
    'finding items',
    'quantities',
    'self-checkout',
  ]),
  d('electronics_purchase', 'shopping', 'Buying electronics', 'A2', 'B2', [
    'comparing models',
    'warranty',
    'faulty product',
  ]),
  d('online_orders', 'shopping', 'Online orders and returns', 'A2', 'B2', [
    'wrong item',
    'refund',
    'customer chat',
  ]),
  d('second_hand', 'shopping', 'Second-hand and bargaining', 'B1', 'B2', [
    'selling online',
    'haggling',
    'meeting a buyer',
  ]),
  // work
  d('job_interview', 'work', 'Job interviews', 'A2', 'C1', [
    'first job',
    'career change',
    'salary questions',
    'panel interview',
  ]),
  d('first_day', 'work', 'First days at a job', 'A2', 'B1', [
    'introductions',
    'tour of the office',
    'asking how things work',
  ]),
  d('meetings', 'work', 'Meetings', 'B1', 'C1', [
    'status update',
    'disagreeing politely',
    'running a meeting',
  ]),
  d('colleagues', 'work', 'Colleagues and small talk', 'A2', 'B2', [
    'coffee break',
    'lunch plans',
    'office party',
  ]),
  d('manager_talks', 'work', 'Talking to your manager', 'B1', 'C1', [
    'asking for leave',
    'feedback',
    'pay rise',
    'workload',
  ]),
  d('clients_customers', 'work', 'Clients and customers', 'B1', 'C1', [
    'handling a complaint',
    'pitch',
    'follow-up call',
  ]),
  d('negotiation', 'work', 'Negotiations', 'B2', 'C1', [
    'contract terms',
    'deadlines',
    'supplier prices',
  ]),
  d('presentations', 'work', 'Presentations and Q&A', 'B2', 'C1', [
    'handling questions',
    'rehearsal',
    'feedback',
  ]),
  d('remote_work', 'work', 'Remote and hybrid work', 'B1', 'C1', [
    'video call issues',
    'async updates',
    'time zones',
  ]),
  // study
  d('language_school', 'study', 'Language classes', 'A1', 'B1', [
    'enrolling',
    'placement',
    'asking the teacher',
  ]),
  d('university', 'study', 'University life', 'B1', 'C1', [
    'tutor meeting',
    'group project',
    'extension request',
  ]),
  d('library_research', 'study', 'Libraries and research', 'A2', 'B2', [
    'membership',
    'finding sources',
    'study room',
  ]),
  d('exams', 'study', 'Exams and certificates', 'B1', 'C1', ['exam nerves', 'results', 'appeal']),
  // social
  d('meeting_people', 'social', 'Meeting new people', 'A1', 'B1', [
    'introductions',
    'hobbies',
    'where are you from',
  ]),
  d('making_plans', 'social', 'Making plans with friends', 'A1', 'B2', [
    'inviting',
    'rescheduling',
    'declining politely',
  ]),
  d('parties_events', 'social', 'Parties and celebrations', 'A2', 'B2', [
    'birthday',
    'wedding',
    'house-warming',
  ]),
  d('dating', 'social', 'Dating and relationships', 'B1', 'C1', [
    'first date',
    'misunderstanding',
    'meeting the family',
  ]),
  d('helping_friends', 'social', 'Supporting a friend', 'B1', 'C1', [
    'giving advice',
    'apologising',
    'bad news',
  ]),
  // services
  d('bank', 'services', 'Banks', 'A2', 'C1', [
    'opening an account',
    'blocked card',
    'mortgage advice',
  ]),
  d('post_office', 'services', 'Post office and parcels', 'A1', 'B1', [
    'sending a parcel',
    'missed delivery',
    'customs form',
  ]),
  d('phone_internet', 'services', 'Phone and internet providers', 'A2', 'B2', [
    'new contract',
    'outage',
    'cancelling',
  ]),
  d('public_offices', 'services', 'Public offices and paperwork', 'B1', 'C1', [
    'residence permit',
    'tax office',
    'registering',
  ]),
  d('hair_beauty', 'services', 'Hairdresser and beauty', 'A1', 'B1', [
    'booking',
    'describing a haircut',
    'not happy with result',
  ]),
  d('police_emergencies', 'services', 'Reporting a problem', 'A2', 'B2', [
    'lost wallet',
    'stolen bike',
    'minor accident',
  ]),
  // leisure
  d('cinema_theatre', 'leisure', 'Cinema, theatre and concerts', 'A1', 'B2', [
    'tickets',
    'choosing a film',
    'reviewing a show',
  ]),
  d('sports_clubs', 'leisure', 'Sports and clubs', 'A1', 'B2', [
    'joining a team',
    'watching a match',
    'rules',
  ]),
  d('hobbies', 'leisure', 'Hobbies and courses', 'A1', 'B2', [
    'photography',
    'painting class',
    'music lessons',
  ]),
  d('books_series', 'leisure', 'Books, series and games', 'A2', 'C1', [
    'recommendations',
    'book club',
    'no spoilers',
  ]),
  d('outdoors', 'leisure', 'Outdoors and nature', 'A2', 'B2', [
    'hiking',
    'camping',
    'weather problems',
  ]),
  // tech
  d('tech_support', 'tech', 'Tech support', 'A2', 'B2', [
    'password reset',
    'laptop repair',
    'app not working',
  ]),
  d('digital_life', 'tech', 'Digital life', 'B1', 'C1', [
    'privacy settings',
    'screen time',
    'online scams',
  ]),
  d('tech_at_work', 'tech', 'Software at work', 'B2', 'C1', [
    'new tool rollout',
    'bug report',
    'IT security',
  ]),
  // society
  d('environment', 'society', 'Environment and sustainability', 'B1', 'C1', [
    'recycling',
    'commuting choices',
    'energy bills',
  ]),
  d('community', 'society', 'Community and volunteering', 'B1', 'C1', [
    'volunteering',
    'local event',
    'neighbourhood meeting',
  ]),
  d('news_trends', 'society', 'Everyday news and trends', 'B2', 'C1', [
    'cost of living',
    'remote work trends',
    'technology in schools',
  ]),
  d('ethics_debates', 'society', 'Friendly debates', 'B2', 'C1', [
    'tipping culture',
    'four-day week',
    'city vs countryside',
  ]),
];
