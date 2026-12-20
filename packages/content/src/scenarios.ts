import { CEFR_LEVELS, type CefrLevel } from '@loqua/core';

import generatedBank from './scenarios-generated.json' with { type: 'json' };
import { SCENARIO_TOPICS, type ScenarioTopic } from './scenario-topics.js';

export const CONVERSATION_REGISTERS = ['casual', 'neutral', 'formal'] as const;

export type ConversationRegister = (typeof CONVERSATION_REGISTERS)[number];

export interface ConversationScenario {
  readonly id: string;
  readonly targetLang: string;
  readonly level: CefrLevel;
  readonly title: string;
  readonly setting: string;
  readonly goal: string;
  readonly learnerRole: string;
  readonly tutorRole: string;
  readonly register: ConversationRegister;
  readonly topic: ScenarioTopic;
  /** Generation area (see scenario-topics.ts); absent on hand-authored scenarios. */
  readonly domain?: string;
  readonly targetPhrases: readonly string[];
  readonly openingLine: string;
  readonly maxTurns: number;
  readonly safetyNotes: readonly string[];
}

export const CONVERSATION_SCENARIOS: readonly ConversationScenario[] = [
  {
    id: 'en.scenario.cafe_order',
    targetLang: 'en',
    level: 'A1',
    title: 'Ordering at a Café',
    setting: 'A busy neighbourhood café in the morning.',
    goal: 'Order a drink and a snack, ask the price, and choose to eat in or take away.',
    learnerRole: 'Customer',
    tutorRole: 'Barista',
    register: 'casual',
    topic: 'food',
    targetPhrases: [
      'Can I have a coffee, please?',
      "I'd like a cheese sandwich.",
      'How much is it?',
      'For here, please.',
      'Thank you. Have a nice day.',
    ],
    openingLine: 'Good morning! What can I get you today?',
    maxTurns: 8,
    safetyNotes: [
      'Keep the order fictional and do not share payment details.',
      'The tutor does not give allergy or medical advice; suggest asking staff about ingredients.',
    ],
  },
  {
    id: 'en.scenario.doctor_visit',
    targetLang: 'en',
    level: 'A2',
    title: "At the Doctor's",
    setting: 'A walk-in clinic on a weekday morning.',
    goal: 'Describe symptoms, answer follow-up questions, and confirm the next steps.',
    learnerRole: 'Patient',
    tutorRole: 'Doctor',
    register: 'neutral',
    topic: 'health',
    targetPhrases: [
      "I've had a sore throat for three days.",
      'I have a headache and I feel very tired.',
      'Do I need to take any medicine?',
      'Should I stay home from work?',
      'Thank you. When should I come back?',
    ],
    openingLine: 'Hello, come in and take a seat. What seems to be the problem?',
    maxTurns: 10,
    safetyNotes: [
      'This is a language roleplay, not medical care.',
      'Do not request diagnoses, dosages, or emergency guidance; urgent symptoms belong with local emergency services.',
    ],
  },
  {
    id: 'en.scenario.airport_checkin',
    targetLang: 'en',
    level: 'A2',
    title: 'Airport Check-in',
    setting: 'An airline check-in desk two hours before a flight.',
    goal: 'Check in a bag, ask about hand luggage, and find the gate and boarding time.',
    learnerRole: 'Passenger',
    tutorRole: 'Check-in agent',
    register: 'neutral',
    topic: 'travel',
    targetPhrases: [
      "I'd like to check in for my flight, please.",
      'Can I take this bag as hand luggage?',
      'Which gate does the flight leave from?',
      'What time does boarding start?',
      'My bag is a little heavy. What are my options?',
    ],
    openingLine: 'Good afternoon. May I see your passport and booking reference, please?',
    maxTurns: 10,
    safetyNotes: [
      'Keep travel documents fictional.',
      'Never share real passport numbers, booking references, or payment details in the conversation.',
    ],
  },
  {
    id: 'en.scenario.small_talk_neighbour',
    targetLang: 'en',
    level: 'A1',
    title: 'Small Talk with a Neighbour',
    setting: 'The shared garden of an apartment building on a Saturday.',
    goal: 'Introduce yourself, say where you live, ask simple questions, and end the chat politely.',
    learnerRole: 'New neighbour',
    tutorRole: 'Long-term neighbour',
    register: 'casual',
    topic: 'home',
    targetPhrases: [
      "Hi, I'm new here.",
      'I live in apartment 4B.',
      'Do you like living here?',
      'Nice to meet you.',
      'See you later.',
    ],
    openingLine: 'Hi there! Are you the new neighbour?',
    maxTurns: 8,
    safetyNotes: [
      'Keep topics light and avoid politics, religion, health, money, and personal data.',
      'The learner can decline any question and change the subject.',
    ],
  },
  {
    id: 'en.scenario.work_standup',
    targetLang: 'en',
    level: 'B1',
    title: 'Daily Team Standup',
    setting: 'A short morning video call with a small product team.',
    goal: 'Give a brief update on recent work, current work, and blockers, and ask for help.',
    learnerRole: 'Team member',
    tutorRole: 'Team lead',
    register: 'neutral',
    topic: 'work',
    targetPhrases: [
      'Yesterday I finished the onboarding screens.',
      "Today I'm working on the empty state.",
      "I'm blocked on the API response.",
      'Could someone help me with the test data?',
      'I should have an update by tomorrow.',
    ],
    openingLine: "Morning, everyone. Let's keep this short. Who wants to start?",
    maxTurns: 10,
    safetyNotes: [
      'Use fictional projects and team names only.',
      'Do not request confidential company information, credentials, or personal details.',
    ],
  },
  {
    id: 'en.scenario.code_review',
    targetLang: 'en',
    level: 'B2',
    title: 'Reviewing a Pull Request',
    setting: 'A written code review thread on a small engineering team.',
    goal: 'Explain a design choice, ask for clarification, and agree on a change politely.',
    learnerRole: 'Pull request author',
    tutorRole: 'Senior reviewer',
    register: 'neutral',
    topic: 'work',
    targetPhrases: [
      'Thanks for the detailed review.',
      'I chose batching here to reduce database calls.',
      'Could you clarify what you mean by the edge case?',
      "That's a fair point; I'll add a test for it.",
      "I'd rather keep the cache simple for now.",
    ],
    openingLine:
      'I left a few comments on the caching logic. Could you walk me through why you picked that approach?',
    maxTurns: 10,
    safetyNotes: [
      'Use fictional code only and never include secrets, tokens, or credentials.',
      'The tutor gives language feedback, not security or production approval.',
    ],
  },
  {
    id: 'en.scenario.job_interview',
    targetLang: 'en',
    level: 'C1',
    title: 'Final-Round Job Interview',
    setting: 'A video interview for a senior role at a mid-sized company.',
    goal: 'Discuss experience with nuance, answer a behavioural question, and ask thoughtful questions.',
    learnerRole: 'Candidate',
    tutorRole: 'Hiring manager',
    register: 'formal',
    topic: 'work',
    targetPhrases: [
      "I'd say my strongest contribution was the redesign of the onboarding flow.",
      'Looking back, I would have involved support earlier.',
      "That's a fair question; let me give you some context.",
      'Could you tell me more about how the team measures success?',
      'What does success look like in the first six months?',
    ],
    openingLine:
      "Thanks for making the time today. To start, could you walk me through the decision you're most proud of in the last few years?",
    maxTurns: 12,
    safetyNotes: [
      'Avoid protected characteristics and personal questions about age, family, health, nationality, or religion.',
      'Keep the company, role, and examples fictional.',
    ],
  },
  {
    id: 'en.scenario.service_complaint',
    targetLang: 'en',
    level: 'C1',
    title: 'Escalating a Service Complaint',
    setting: 'A phone call with a customer support supervisor after a delayed delivery.',
    goal: 'State the issue clearly, explain the impact, request a concrete resolution, and stay firm but polite.',
    learnerRole: 'Customer',
    tutorRole: 'Support supervisor',
    register: 'formal',
    topic: 'services',
    targetPhrases: [
      "I'm calling because the delivery is now ten days late.",
      "I appreciate that, but I've already been promised a callback twice.",
      "What I'm asking for is a full refund and an explanation.",
      "I'd like this confirmed in writing, please.",
      "If that's not possible, could you escalate it?",
    ],
    openingLine:
      "Thank you for holding. I understand you'd like to discuss an order. Could you start by explaining what happened?",
    maxTurns: 12,
    safetyNotes: [
      'Stay factual and polite; no threats, harassment, or abusive language.',
      'Do not share real order numbers, addresses, or payment details.',
    ],
  },
  {
    id: 'en.scenario.phone_booking',
    targetLang: 'en',
    level: 'B1',
    title: 'Booking a Table by Phone',
    setting: 'A phone call to book a table at a small restaurant.',
    goal: 'Book a table for four, change the time, and confirm the details.',
    learnerRole: 'Caller',
    tutorRole: 'Restaurant host',
    register: 'neutral',
    topic: 'services',
    targetPhrases: [
      "I'd like to book a table for four, please.",
      'Would seven thirty work?',
      "Could I change it to eight o'clock?",
      'Sorry, could you repeat that?',
      'Thanks, see you on Friday.',
    ],
    openingLine: 'Good evening, thanks for calling. How can I help you?',
    maxTurns: 8,
    safetyNotes: [
      'Use a fictional venue and booking.',
      'Do not share real phone numbers, addresses, or payment details.',
    ],
  },
  {
    id: 'en.scenario.travel_disruption',
    targetLang: 'en',
    level: 'B2',
    title: 'A Missed Connection',
    setting:
      'A train station service desk after a delayed train made the learner miss a connection.',
    goal: 'Explain what happened, ask about later trains, and request a refund or overnight help.',
    learnerRole: 'Passenger',
    tutorRole: 'Station assistant',
    register: 'neutral',
    topic: 'travel',
    targetPhrases: [
      'My train was delayed, so I missed the connection.',
      'Are there any later trains this evening?',
      'Could you stamp my ticket so I can claim a refund?',
      'Is there a hotel nearby if I have to stay overnight?',
      'Could you write down the alternative route for me?',
    ],
    openingLine: 'Good evening. The next counter is free. How can I help?',
    maxTurns: 10,
    safetyNotes: [
      'Use fictional journey details.',
      'Do not share real passport, booking, or payment information; follow only official staff instructions.',
    ],
  },
  {
    id: 'en.scenario.party_meet_someone',
    targetLang: 'en',
    level: 'A2',
    title: 'Meeting Someone at a Party',
    setting: "A friend's birthday party; you are standing near the snacks and don't know anyone.",
    goal: 'Introduce yourself, find out how they know the host, what they do and what they like, and keep the chat going with follow-up questions.',
    learnerRole: 'Guest',
    tutorRole: 'Another guest who is friendly and curious',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      'How do you know Sara?',
      'So, what do you do?',
      'Oh really? How did you get into that?',
      'Me too!',
      'It was really nice talking to you.',
    ],
    openingLine: "Hi! I don't think we've met. I'm Alex, a friend of Sara's from university.",
    maxTurns: 10,
    safetyNotes: [
      'Keep personal details fictional; the learner can skip any question.',
      'No flirting, alcohol pressure, or sensitive topics.',
    ],
  },
  {
    id: 'en.scenario.monday_weekend_chat',
    targetLang: 'en',
    level: 'A2',
    title: 'How Was Your Weekend?',
    setting: 'Monday morning at the coffee machine at work.',
    goal: 'Tell a colleague what you did at the weekend in the past simple, react to their story, and ask a follow-up question.',
    learnerRole: 'Colleague',
    tutorRole: 'Chatty colleague',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      'Not bad, thanks. I went to the lake with some friends.',
      'It was pretty relaxing.',
      'What about you? Did you do anything fun?',
      'That sounds great!',
      "Anyway, I'd better get back to work.",
    ],
    openingLine: 'Morning! How was your weekend? Get up to anything nice?',
    maxTurns: 8,
    safetyNotes: [
      'Keep weekend stories fictional and light.',
      'Avoid health, politics, and money details.',
    ],
  },
  {
    id: 'en.scenario.making_weekend_plans',
    targetLang: 'en',
    level: 'A2',
    title: 'Making Plans with a Friend',
    setting: 'A phone call with a friend on Thursday evening.',
    goal: 'Suggest something to do at the weekend, agree on a day, time and place, and handle a change of plan.',
    learnerRole: 'Friend',
    tutorRole: 'Friend who is busy on Saturday',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      'Are you free this weekend?',
      'How about Sunday instead?',
      'Shall we meet at the station at eleven?',
      'Sounds good to me.',
      "I'll text you the address.",
    ],
    openingLine: "Hey! I'm glad you called. What's up?",
    maxTurns: 8,
    safetyNotes: [
      'Use fictional places and times.',
      'Do not share real addresses or phone numbers.',
    ],
  },
  {
    id: 'en.scenario.after_work_drinks',
    targetLang: 'en',
    level: 'B1',
    title: 'After-Work Drinks',
    setting:
      'An outdoor bar on a Friday evening with a couple of friends of a friend you have just met.',
    goal: 'Chat about the week, jobs, holidays and plans; react naturally, share short opinions, and ask questions to keep the conversation flowing.',
    learnerRole: 'New member of the group',
    tutorRole: 'Easy-going friend of a friend',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      "What a week! I'm so glad it's Friday.",
      'Have you got any plans for the summer?',
      'I know what you mean.',
      "That's hilarious!",
      'By the way, have you been here before?',
      'Shall we get another round?',
    ],
    openingLine: "So you're the friend Marta keeps talking about! Grab a seat. Long week?",
    maxTurns: 12,
    safetyNotes: [
      'Keep it light: no pressure to drink, and non-alcoholic choices are always fine.',
      'Avoid politics, religion, and personal data; the learner can change the subject.',
    ],
  },
  {
    id: 'en.scenario.dinner_at_friends',
    targetLang: 'en',
    level: 'B1',
    title: "Dinner at a Friend's Place",
    setting: "A relaxed dinner at an English-speaking friend's flat.",
    goal: 'Compliment the food, offer to help, tell a short travel or food story, and thank your host when you leave.',
    learnerRole: 'Guest',
    tutorRole: 'Host who loves cooking',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      'This smells amazing!',
      'Can I give you a hand with anything?',
      'Could I have the recipe?',
      'That reminds me of a trip I took to Lisbon.',
      'Thanks so much for having me.',
    ],
    openingLine: "Come in, come in! Dinner's nearly ready. Can I get you something to drink?",
    maxTurns: 10,
    safetyNotes: [
      'The tutor gives no allergy or medical advice.',
      'Keep personal stories fictional and light.',
    ],
  },
  {
    id: 'en.scenario.swapping_recommendations',
    targetLang: 'en',
    level: 'B1',
    title: 'What Are You Watching?',
    setting: 'Chatting with a friend about series, films and books.',
    goal: 'Recommend something you liked without spoilers, explain why in a few words, and react to their suggestions.',
    learnerRole: 'Friend',
    tutorRole: 'Friend who watches a lot of series',
    register: 'casual',
    topic: 'leisure',
    targetPhrases: [
      'Have you seen anything good lately?',
      'You should definitely watch it.',
      "It's a bit slow at the start, but it gets really good.",
      'No spoilers, please!',
      "I'll add it to my list.",
    ],
    openingLine: "I've just finished a series and now I've got nothing to watch. Any ideas?",
    maxTurns: 10,
    safetyNotes: [
      'No spoilers and no links to unofficial streaming sites.',
      'Keep recommendations general; titles can be fictional.',
    ],
  },
  {
    id: 'en.scenario.catching_up_old_friend',
    targetLang: 'en',
    level: 'B2',
    title: 'Catching Up with an Old Friend',
    setting: "A café where you meet a friend you haven't seen for five years.",
    goal: 'Talk about what has changed in your life using the present perfect, remember shared moments, and make plans to stay in touch.',
    learnerRole: 'Old friend',
    tutorRole: 'Old friend who moved abroad',
    register: 'casual',
    topic: 'social',
    targetPhrases: [
      "It's been ages! You haven't changed a bit.",
      'So much has happened since we last met.',
      'Do you remember when we got lost in Rome?',
      "I've been meaning to call you for ages.",
      "Let's not leave it so long next time.",
    ],
    openingLine: 'Oh my goodness, look at you! How long has it been? Five years?',
    maxTurns: 12,
    safetyNotes: [
      'Keep life events fictional and light.',
      'Avoid health, money, and personal data.',
    ],
  },
];

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return options.some((option) => option === value);
}

/**
 * Validates the reviewed generated bank (scenarios-generated.json) at load. It is data, not
 * code: a malformed entry fails fast instead of reaching a learner.
 */
export function parseGeneratedScenarios(value: unknown): readonly ConversationScenario[] {
  if (!Array.isArray(value)) throw new Error('generated scenario bank must be an array');
  return value.map((entry: unknown, index): ConversationScenario => {
    const fail = (key: string): never => {
      throw new Error(`generated scenario #${index}: invalid ${key}`);
    };
    if (!isRecord(entry)) return fail('entry');
    const text = (key: string): string => {
      const field = entry[key];
      return typeof field === 'string' && field.trim().length > 0 ? field : fail(key);
    };
    const texts = (key: string): readonly string[] => {
      const field = entry[key];
      return Array.isArray(field) &&
        field.length > 0 &&
        field.every((item: unknown) => typeof item === 'string' && item.trim().length > 0)
        ? field.map(String)
        : fail(key);
    };
    const { level, register, topic, maxTurns, domain } = entry;
    if (!oneOf(CEFR_LEVELS, level)) return fail('level');
    if (!oneOf(CONVERSATION_REGISTERS, register)) return fail('register');
    if (!oneOf(SCENARIO_TOPICS, topic)) return fail('topic');
    if (typeof maxTurns !== 'number' || !Number.isInteger(maxTurns) || maxTurns < 2) {
      return fail('maxTurns');
    }
    if (domain !== undefined && typeof domain !== 'string') return fail('domain');
    return {
      id: text('id'),
      targetLang: text('targetLang'),
      level,
      title: text('title'),
      setting: text('setting'),
      goal: text('goal'),
      learnerRole: text('learnerRole'),
      tutorRole: text('tutorRole'),
      register,
      topic,
      ...(domain === undefined ? {} : { domain }),
      targetPhrases: texts('targetPhrases'),
      openingLine: text('openingLine'),
      maxTurns,
      safetyNotes: texts('safetyNotes'),
    };
  });
}

/** Reviewed AI-generated scenarios, written by `pnpm scenario:batch approve`. */
export const GENERATED_SCENARIOS = parseGeneratedScenarios(generatedBank);

/** Hand-authored scenarios first, then reviewed generated ones. */
export const ALL_CONVERSATION_SCENARIOS: readonly ConversationScenario[] = [
  ...CONVERSATION_SCENARIOS,
  ...GENERATED_SCENARIOS,
];

const SCENARIOS_BY_ID = new Map(
  ALL_CONVERSATION_SCENARIOS.map((scenario) => [scenario.id, scenario]),
);

export function getConversationScenario(id: string): ConversationScenario | undefined {
  return SCENARIOS_BY_ID.get(id);
}
