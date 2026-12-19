import type { CefrLevel, SkillDomain } from '@loqua/core';

import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

// Everyday-conversation pack: the words, chunks and listening situations a learner needs to
// hold a normal conversation (small talk, feelings, opinions, plans, clarification). Several
// distractors target typical Italian-speaker transfer errors ("actually" = "attualmente",
// "Wait me", "When you want").

export const CONVERSATION_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.vocab.conv.small_talk',
    domain: 'vocabulary',
    level: 'A1',
    title: 'Small talk basics',
    description: 'Greetings, introductions, thanks and goodbyes in everyday conversation.',
  },
  {
    id: 'en.vocab.conv.feelings',
    domain: 'vocabulary',
    level: 'A2',
    title: 'Talking about feelings',
    description: 'Common adjectives for feelings, including -ed and -ing pairs.',
  },
  {
    id: 'en.vocab.conv.phrasal_everyday',
    domain: 'vocabulary',
    level: 'A2',
    title: 'Everyday phrasal verbs',
    description: 'get up, pick up, look for, run out of, turn off, give up, find out, hold on.',
  },
  {
    id: 'en.vocab.conv.opinions',
    domain: 'vocabulary',
    level: 'B1',
    title: 'Giving opinions',
    description: 'in my opinion, to be honest, it depends, I see your point, as far as I know.',
  },
  {
    id: 'en.vocab.conv.connectors',
    domain: 'vocabulary',
    level: 'B1',
    title: 'Spoken connectors',
    description: 'actually, by the way, anyway, though, otherwise, instead, although.',
  },
  {
    id: 'en.vocab.conv.phrasal_social',
    domain: 'vocabulary',
    level: 'B2',
    title: 'Social phrasal verbs',
    description: 'catch up, put up with, come across, bring up, figure out, hang out, call off.',
  },
  {
    id: 'en.vocab.conv.idioms_everyday',
    domain: 'vocabulary',
    level: 'B2',
    title: 'Everyday idioms',
    description: 'Frequent idioms such as a piece of cake, call it a day, break the ice.',
  },
  {
    id: 'en.vocab.conv.nuance',
    domain: 'vocabulary',
    level: 'C1',
    title: 'Nuanced conversational expressions',
    description:
      'a long shot, hit and miss, beside the point, in two minds, put someone on the spot.',
  },
  {
    id: 'en.prag.conv.clarification',
    domain: 'pragmatics',
    level: 'A2',
    title: 'Asking for clarification',
    description: 'Asking someone to repeat, slow down, explain a word or confirm meaning.',
  },
  {
    id: 'en.prag.conv.invitations',
    domain: 'pragmatics',
    level: 'A2',
    title: 'Invitations, offers and ordering',
    description: 'Inviting, accepting, declining politely and ordering in a café.',
  },
  {
    id: 'en.prag.conv.keeping_going',
    domain: 'pragmatics',
    level: 'B1',
    title: 'Keeping a conversation going',
    description: 'Reacting with interest, asking follow-up questions and changing topic politely.',
  },
  {
    id: 'en.list.conv.everyday',
    domain: 'listening',
    level: 'A2',
    title: 'Everyday exchanges',
    description: 'Short messages, announcements and service conversations.',
  },
  {
    id: 'en.list.conv.plans_stories',
    domain: 'listening',
    level: 'B1',
    title: 'Plans and short stories',
    description: 'Following plans, changes of plan and short personal stories.',
  },
  {
    id: 'en.list.conv.natural_speech',
    domain: 'listening',
    level: 'B2',
    title: 'Natural speech and implied meaning',
    description: 'Contractions, understatement and indirect opinions at natural speed.',
  },
];

const LEVEL_DIFFICULTY: Record<CefrLevel, number> = {
  A1: -2,
  A2: -1,
  B1: 0,
  B2: 1,
  C1: 2,
};

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e'] as const;

interface ConceptRef {
  readonly id: string;
  readonly skill: SkillDomain;
  readonly level: CefrLevel;
  readonly key: string;
}

function concept(id: string, key: string): ConceptRef {
  const found = CONVERSATION_CONCEPTS.find((entry) => entry.id === id);
  if (!found) throw new Error(`unknown conversation concept ${id}`);
  return { id, skill: found.domain, level: found.level, key };
}

// The correct answer rotates through positions so it is not always the first option.
function options(answers: readonly string[], index: number) {
  const position = index % answers.length;
  const ordered = [...answers.slice(1)];
  ordered.splice(position, 0, answers[0] ?? '');
  const mapped = ordered.map((text, i) => ({ id: OPTION_IDS[i] ?? `o${i}`, text }));
  return { options: mapped, correctOptionId: OPTION_IDS[position] ?? 'a' };
}

function base(ref: ConceptRef, index: number, offset: number, topic: string, tags: string[]) {
  return {
    id: `bank.conv.${ref.key}.${index + 1}`,
    conceptId: ref.id,
    skill: ref.skill,
    cefrLevel: ref.level,
    difficultyB: LEVEL_DIFFICULTY[ref.level] + offset,
    topic,
    register: 'casual' as const,
    tags: ['practice', 'conversation', ...tags],
  };
}

interface ChoiceSpec {
  readonly prompt: string;
  /** First entry is the correct answer. */
  readonly answers: readonly string[];
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

function choices(
  ref: ConceptRef,
  type: 'cloze' | 'reading_mcq',
  specs: readonly ChoiceSpec[],
): FoundationItem[] {
  return specs.map((spec, index) => ({
    ...base(ref, index, spec.offset ?? 0, spec.topic, [type]),
    type,
    prompt: spec.prompt,
    ...options(spec.answers, index),
    explanation: spec.explanation,
  }));
}

interface ListenSpec {
  readonly audio: string;
  readonly question: string;
  readonly answers: readonly string[];
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

function listening(ref: ConceptRef, specs: readonly ListenSpec[]): FoundationItem[] {
  return specs.map((spec, index) => ({
    ...base(ref, index, spec.offset ?? 0, spec.topic, ['listening_mcq']),
    type: 'listening_mcq',
    prompt: spec.question,
    audioText: spec.audio,
    ...options(spec.answers, index),
    explanation: spec.explanation,
  }));
}

interface TextSpec {
  readonly sentence: string;
  /** Short context shown in the prompt; also keeps prompts unique. */
  readonly hint: string;
  readonly explanation: string;
  readonly topic: string;
  readonly offset?: number;
}

function dictations(ref: ConceptRef, start: number, specs: readonly TextSpec[]): FoundationItem[] {
  return specs.map((spec, index) => ({
    ...base(ref, start + index, spec.offset ?? 0.3, spec.topic, ['dictation']),
    type: 'dictation',
    prompt: `Listen and write what you hear: ${spec.hint}.`,
    audioText: spec.sentence,
    answerMode: 'text',
    options: [{ id: 'a', text: spec.sentence }],
    correctOptionId: 'a',
    explanation: spec.explanation,
  }));
}

// Deterministic scramble: reverse, then rotate by one, so the bank never shows the answer order.
function scramble(words: readonly string[]): string[] {
  const reversed = [...words].reverse();
  return [...reversed.slice(1), reversed[0] ?? ''];
}

function wordOrders(ref: ConceptRef, start: number, specs: readonly TextSpec[]): FoundationItem[] {
  return specs.map((spec, index) => {
    const words = spec.sentence.replace(/[.?!]$/, '').split(' ');
    return {
      ...base(ref, start + index, spec.offset ?? 0.2, spec.topic, ['word_order']),
      type: 'word_order',
      prompt: `Put the words in order: ${spec.hint}.`,
      answerMode: 'order',
      wordBank: scramble(words),
      options: [{ id: 'a', text: spec.sentence }],
      correctOptionId: 'a',
      explanation: spec.explanation,
    };
  });
}

const smallTalk = concept('en.vocab.conv.small_talk', 'small_talk');
const feelings = concept('en.vocab.conv.feelings', 'feelings');
const phrasalEveryday = concept('en.vocab.conv.phrasal_everyday', 'phrasal_everyday');
const opinions = concept('en.vocab.conv.opinions', 'opinions');
const connectors = concept('en.vocab.conv.connectors', 'connectors');
const phrasalSocial = concept('en.vocab.conv.phrasal_social', 'phrasal_social');
const idioms = concept('en.vocab.conv.idioms_everyday', 'idioms');
const nuance = concept('en.vocab.conv.nuance', 'nuance');
const clarification = concept('en.prag.conv.clarification', 'clarification');
const invitations = concept('en.prag.conv.invitations', 'invitations');
const keepingGoing = concept('en.prag.conv.keeping_going', 'keeping_going');
const everyday = concept('en.list.conv.everyday', 'listen_everyday');
const plans = concept('en.list.conv.plans_stories', 'listen_plans');
const naturalSpeech = concept('en.list.conv.natural_speech', 'listen_natural');

const items: FoundationItem[] = [
  ...choices(smallTalk, 'cloze', [
    {
      prompt: 'A: How are you? B: I’m ___, thanks. And you?',
      answers: ['fine', 'welcome', 'please', 'sorry'],
      explanation: 'The usual short answer to "How are you?" is "I’m fine, thanks" or "I’m good".',
      topic: 'greetings',
    },
    {
      prompt: 'Hi, I’m Marco. Nice to ___ you.',
      answers: ['meet', 'know', 'look', 'find'],
      explanation: 'Say "Nice to meet you" the first time you meet someone.',
      topic: 'greetings',
    },
    {
      prompt: 'A: Thank you so much for your help! B: You’re ___.',
      answers: ['welcome', 'nice', 'right', 'good'],
      explanation: '"You’re welcome" is the normal reply to "Thank you".',
      topic: 'greetings',
    },
    {
      prompt: 'A: Bye, see you ___! B: Bye, have a good day.',
      answers: ['later', 'after', 'then', 'next'],
      explanation: '"See you later" is a friendly goodbye when you will see the person again.',
      topic: 'greetings',
    },
    {
      prompt: 'A: It’s so cold today! B: I know, the ___ is terrible this week.',
      answers: ['weather', 'time', 'climate', 'season'],
      explanation:
        'Weather is the rain, sun and temperature now. Climate is the usual weather of a place.',
      topic: 'weather',
      offset: 0.3,
    },
    {
      prompt: 'A: How was your weekend? B: It was ___, thanks. We went to the beach.',
      answers: ['great', 'hungry', 'late', 'expensive'],
      explanation: 'Great describes a good experience, like a nice weekend.',
      topic: 'weekend',
    },
    {
      prompt: 'A: What do you do? B: I’m a ___. I work at the hospital.',
      answers: ['nurse', 'teacher', 'lawyer', 'chef'],
      explanation: '"What do you do?" asks about your job. A nurse works at a hospital.',
      topic: 'work',
      offset: 0.2,
    },
    {
      prompt: 'Excuse me, ___ is the nearest supermarket?',
      answers: ['where', 'what', 'who', 'when'],
      explanation: 'Use where to ask about a place.',
      topic: 'directions',
      offset: -0.2,
    },
  ]),
  ...wordOrders(smallTalk, 8, [
    {
      sentence: 'Where are you from?',
      hint: 'asking about origin',
      explanation: 'Question word + are + subject + from.',
      topic: 'greetings',
    },
    {
      sentence: 'Nice to meet you too.',
      hint: 'replying to an introduction',
      explanation: 'Add "too" at the end when you answer "Nice to meet you".',
      topic: 'greetings',
    },
  ]),

  ...choices(feelings, 'cloze', [
    {
      prompt: 'I didn’t sleep well last night, so I’m really ___ today.',
      answers: ['tired', 'bored', 'proud', 'angry'],
      explanation: 'When you don’t sleep enough, you feel tired.',
      topic: 'daily',
    },
    {
      prompt: 'This film is so long and slow. I’m really ___.',
      answers: ['bored', 'boring', 'excited', 'scared'],
      explanation:
        'Use -ed for how a person feels (bored) and -ing for the thing that causes it (a boring film).',
      topic: 'film',
      offset: 0.3,
    },
    {
      prompt: 'I’m a bit ___ about my exam tomorrow. I hope it goes well.',
      answers: ['nervous', 'relaxed', 'lazy', 'hungry'],
      explanation: 'Nervous means a little worried about something that will happen.',
      topic: 'study',
    },
    {
      prompt: 'We’re going to Japan next week! I’m so ___!',
      answers: ['excited', 'exciting', 'upset', 'worried'],
      explanation: 'A person feels excited. The trip is exciting.',
      topic: 'travel',
      offset: 0.2,
    },
    {
      prompt: 'She was really ___ when she lost her phone.',
      answers: ['upset', 'pleased', 'calm', 'glad'],
      explanation: 'Upset means unhappy because something bad happened.',
      topic: 'daily',
    },
    {
      prompt: 'Don’t ___! It’s only a small mistake.',
      answers: ['worry', 'angry', 'sorry', 'care'],
      explanation: '"Don’t worry" is a common way to make someone feel better.',
      topic: 'daily',
      offset: -0.2,
    },
    {
      prompt: 'My little brother is ___ of the dark.',
      answers: ['scared', 'nervous', 'worried', 'upset'],
      explanation: 'We say "scared of" something: scared of the dark, scared of spiders.',
      topic: 'family',
    },
  ]),

  ...choices(phrasalEveryday, 'cloze', [
    {
      prompt: 'I usually ___ up at seven, but on Sundays I sleep late.',
      answers: ['get', 'put', 'give', 'take'],
      explanation: 'Get up means leave your bed in the morning.',
      topic: 'routine',
    },
    {
      prompt: 'Can you ___ me up from the station at six?',
      answers: ['pick', 'take', 'bring', 'get'],
      explanation: 'Pick someone up means go and collect them, usually by car.',
      topic: 'travel',
    },
    {
      prompt: 'I’m ___ for my keys. Have you seen them?',
      answers: ['looking', 'watching', 'seeing', 'finding'],
      explanation: 'Look for means try to find something.',
      topic: 'home',
    },
    {
      prompt: 'We’ve ___ out of milk. Can you buy some on the way home?',
      answers: ['run', 'gone', 'come', 'taken'],
      explanation: 'Run out of something means you have no more of it.',
      topic: 'food',
    },
    {
      prompt: 'Please ___ off the lights when you leave the room.',
      answers: ['turn', 'close', 'open', 'make'],
      explanation: 'Turn off (or switch off) the lights. In English we don’t "close" the lights.',
      topic: 'home',
    },
    {
      prompt: 'I tried to learn the guitar, but I ___ up after a month.',
      answers: ['gave', 'took', 'put', 'got'],
      explanation: 'Give up means stop trying.',
      topic: 'hobbies',
    },
    {
      prompt: 'Can you find ___ what time the film starts?',
      answers: ['out', 'up', 'off', 'on'],
      explanation: 'Find out means discover information.',
      topic: 'film',
    },
    {
      prompt: 'Hold ___, I’ll be ready in a minute.',
      answers: ['on', 'up', 'in', 'off'],
      explanation: 'Hold on means wait a moment.',
      topic: 'daily',
      offset: 0.2,
    },
  ]),

  ...choices(opinions, 'cloze', [
    {
      prompt: '___ my opinion, the second hotel is better.',
      answers: ['In', 'For', 'On', 'At'],
      explanation: 'The fixed phrase is "In my opinion".',
      topic: 'travel',
    },
    {
      prompt: 'To be ___, I didn’t really like the film.',
      answers: ['honest', 'true', 'sincere', 'real'],
      explanation: '"To be honest" introduces what you really think.',
      topic: 'film',
    },
    {
      prompt: 'A: Are you coming tonight? B: It ___ on how I feel after work.',
      answers: ['depends', 'decides', 'relies', 'counts'],
      explanation: '"It depends on..." means the answer changes with something else.',
      topic: 'plans',
    },
    {
      prompt: 'I see your ___, but I still think it’s too expensive.',
      answers: ['point', 'idea', 'reason', 'meaning'],
      explanation: '"I see your point" shows you understand, before you disagree a little.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      prompt: 'I totally ___ with you. It’s a great idea.',
      answers: ['agree', 'accept', 'think', 'approve'],
      explanation: 'Agree with someone. Don’t say "I am agree".',
      topic: 'work',
      offset: -0.3,
    },
    {
      prompt: 'I’m not ___ about that. Let me check.',
      answers: ['sure', 'true', 'real', 'exact'],
      explanation: '"I’m not sure" means you don’t know for certain.',
      topic: 'work',
      offset: -0.2,
    },
    {
      prompt: 'As ___ as I know, the shop closes at eight.',
      answers: ['far', 'long', 'much', 'well'],
      explanation: '"As far as I know" means this is true, but you are not completely sure.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      prompt: 'A: Let’s take the train, it’s cheaper. B: Fair ___. Let’s do that.',
      answers: ['enough', 'much', 'many', 'plenty'],
      explanation: '"Fair enough" means "OK, that is reasonable".',
      topic: 'travel',
      offset: 0.4,
    },
  ]),

  ...choices(connectors, 'cloze', [
    {
      prompt: 'I thought the test was today. ___, it’s tomorrow.',
      answers: ['Actually', 'Currently', 'Eventually', 'Really'],
      explanation:
        'Actually means "in fact" or "in reality", not "at the moment". For now, say currently.',
      topic: 'study',
      offset: 0.2,
    },
    {
      prompt: 'By the ___, did you call your mum?',
      answers: ['way', 'road', 'time', 'side'],
      explanation: '"By the way" introduces a new topic in conversation.',
      topic: 'family',
    },
    {
      prompt: '___, as I was saying, the meeting is at ten.',
      answers: ['Anyway', 'However', 'Although', 'Despite'],
      explanation: 'Anyway brings the conversation back to the main topic.',
      topic: 'work',
    },
    {
      prompt: 'It was raining. We went for a walk, ___.',
      answers: ['though', 'although', 'despite', 'unless'],
      explanation: 'In speech, "though" at the end of a sentence means "but".',
      topic: 'weekend',
      offset: 0.4,
    },
    {
      prompt: 'Hurry up, ___ we’ll miss the train.',
      answers: ['otherwise', 'unless', 'instead', 'although'],
      explanation: 'Otherwise means "if not".',
      topic: 'travel',
    },
    {
      prompt: 'I was really tired, ___ I went to bed early.',
      answers: ['so', 'but', 'because', 'although'],
      explanation: 'So introduces a result.',
      topic: 'routine',
      offset: -0.4,
    },
    {
      prompt: 'I don’t really like coffee. I’ll have tea ___.',
      answers: ['instead', 'otherwise', 'rather', 'either'],
      explanation: 'Instead means "in place of something else".',
      topic: 'food',
    },
    {
      prompt: '___ it was late, we decided to finish the film.',
      answers: ['Although', 'Despite', 'However', 'Even'],
      explanation: 'Although + subject + verb. Despite needs a noun: despite the time.',
      topic: 'film',
      offset: 0.3,
    },
  ]),

  ...choices(phrasalSocial, 'cloze', [
    {
      prompt: 'We haven’t seen each other for ages. Let’s meet for a coffee and ___ up!',
      answers: ['catch', 'keep', 'make', 'take'],
      explanation: 'Catch up means talk about what happened since you last met.',
      topic: 'friends',
    },
    {
      prompt: 'I can’t ___ up with this noise any longer.',
      answers: ['put', 'get', 'keep', 'give'],
      explanation: 'Put up with means accept something unpleasant.',
      topic: 'home',
    },
    {
      prompt: 'I ___ across an old photo of us while I was cleaning.',
      answers: ['came', 'looked', 'went', 'got'],
      explanation: 'Come across means find something by chance.',
      topic: 'home',
    },
    {
      prompt: 'Please don’t ___ up politics at dinner. It always ends in an argument.',
      answers: ['bring', 'take', 'put', 'set'],
      explanation: 'Bring up a topic means start talking about it.',
      topic: 'family',
    },
    {
      prompt: 'I can’t ___ out how this app works.',
      answers: ['figure', 'carry', 'give', 'turn'],
      explanation: 'Figure out means understand after thinking about it.',
      topic: 'technology',
    },
    {
      prompt: 'On Saturdays we usually just ___ out at a friend’s place.',
      answers: ['hang', 'go', 'stay', 'sit'],
      explanation: 'Hang out means spend relaxed time with friends.',
      topic: 'friends',
      offset: -0.2,
    },
    {
      prompt: 'The match was ___ off because of the storm.',
      answers: ['called', 'turned', 'set', 'taken'],
      explanation: 'Call off means cancel.',
      topic: 'sport',
    },
    {
      prompt: 'We ran ___ of time, so we’ll finish the presentation tomorrow.',
      answers: ['out', 'off', 'over', 'away'],
      explanation: 'Run out of time means have no more time.',
      topic: 'work',
      offset: -0.3,
    },
  ]),

  ...choices(idioms, 'cloze', [
    {
      prompt: 'The exam was a piece of ___. I finished in twenty minutes.',
      answers: ['cake', 'bread', 'pie', 'candy'],
      explanation: '"A piece of cake" means very easy.',
      topic: 'study',
      offset: -0.3,
    },
    {
      prompt: 'Before we start, let’s make sure we’re all on the same ___.',
      answers: ['page', 'line', 'side', 'level'],
      explanation: '"On the same page" means you all understand and agree.',
      topic: 'work',
    },
    {
      prompt: 'Nobody was talking, so I told a funny story to break the ___.',
      answers: ['ice', 'door', 'glass', 'wall'],
      explanation: '"Break the ice" means make people feel relaxed at the start.',
      topic: 'friends',
    },
    {
      prompt: 'It’s late and we’re all tired. Let’s call it a ___.',
      answers: ['day', 'hour', 'time', 'end'],
      explanation: '"Call it a day" means stop working for today.',
      topic: 'work',
    },
    {
      prompt: 'I’m feeling a bit under the ___ today, so I’ll stay at home.',
      answers: ['weather', 'rain', 'cloud', 'sky'],
      explanation: '"Under the weather" means a little ill.',
      topic: 'health',
    },
    {
      prompt: 'This jacket was cheap. It didn’t cost an ___ and a leg.',
      answers: ['arm', 'hand', 'eye', 'ear'],
      explanation: '"Cost an arm and a leg" means be very expensive.',
      topic: 'shopping',
    },
    {
      prompt: 'Good luck with the interview! I’ll keep my ___ crossed.',
      answers: ['fingers', 'hands', 'arms', 'legs'],
      explanation: '"Keep your fingers crossed" means hope for good luck.',
      topic: 'work',
      offset: -0.2,
    },
    {
      prompt: 'Can you give me a ___? This box is really heavy.',
      answers: ['hand', 'arm', 'help', 'finger'],
      explanation: '"Give someone a hand" means help them.',
      topic: 'home',
      offset: -0.3,
    },
  ]),

  ...choices(nuance, 'cloze', [
    {
      prompt: 'Getting tickets this late is a long ___, but it’s worth trying.',
      answers: ['shot', 'way', 'chance', 'road'],
      explanation: '"A long shot" is something that probably won’t work.',
      topic: 'entertainment',
    },
    {
      prompt: 'That restaurant is a bit hit and ___: sometimes great, sometimes awful.',
      answers: ['miss', 'run', 'lose', 'fail'],
      explanation: '"Hit and miss" means the quality is not consistent.',
      topic: 'food',
    },
    {
      prompt: 'Whether he apologised is beside the ___. He shouldn’t have said it.',
      answers: ['point', 'issue', 'matter', 'fact'],
      explanation: '"Beside the point" means not relevant to the main question.',
      topic: 'opinions',
    },
    {
      prompt: 'I’m in two ___ about accepting the job. The pay is good, but it’s far.',
      answers: ['minds', 'thoughts', 'heads', 'ideas'],
      explanation: '"In two minds" means you can’t decide.',
      topic: 'work',
    },
    {
      prompt: 'Let’s not beat around the ___. Is the project cancelled or not?',
      answers: ['bush', 'tree', 'house', 'garden'],
      explanation: '"Beat around the bush" means avoid saying something directly.',
      topic: 'work',
    },
    {
      prompt: 'I take online reviews with a pinch of ___. Many of them are fake.',
      answers: ['salt', 'sugar', 'pepper', 'lemon'],
      explanation: '"With a pinch of salt" means you don’t completely believe something.',
      topic: 'shopping',
    },
    {
      prompt: 'I don’t want to put you on the ___, but do you know the answer?',
      answers: ['spot', 'place', 'point', 'line'],
      explanation: '"Put someone on the spot" means make them answer a difficult question now.',
      topic: 'work',
      offset: 0.2,
    },
  ]),

  ...choices(clarification, 'reading_mcq', [
    {
      prompt: 'You didn’t hear what the waiter said. What do you say?',
      answers: [
        'Sorry, could you say that again?',
        'What? Repeat.',
        'I don’t care.',
        'Speak again now.',
      ],
      explanation: '"Sorry, could you say that again?" is polite and natural.',
      topic: 'restaurant',
    },
    {
      prompt: 'You don’t understand the word "deadline". What do you ask?',
      answers: [
        'Sorry, what does "deadline" mean?',
        'What means "deadline"?',
        'Deadline is wrong.',
        'Explain me "deadline".',
      ],
      explanation: 'Ask "What does X mean?". "What means X?" and "Explain me" are common mistakes.',
      topic: 'work',
      offset: 0.3,
    },
    {
      prompt: 'The other person is speaking too fast for you. What do you say?',
      answers: [
        'Could you speak a bit more slowly, please?',
        'You speak too fast, stop.',
        'Slowly!',
        'Speak more slow.',
      ],
      explanation: 'Could you + verb + please is a polite request. Use the adverb slowly.',
      topic: 'daily',
    },
    {
      prompt: 'You want to check that you understood the time correctly. What do you say?',
      answers: [
        'So we’re meeting at six, right?',
        'Six is wrong.',
        'I understand nothing.',
        'Why six?',
      ],
      explanation: 'Repeat the key information and add "right?" to check.',
      topic: 'plans',
    },
    {
      prompt: 'Someone asks you a question and you need a moment to think. What do you say?',
      answers: ['Let me think...', 'Wait me.', 'Stop, please.', 'No questions.'],
      explanation: '"Let me think" buys time. "Wait me" is not correct English: say "Wait for me".',
      topic: 'daily',
    },
    {
      prompt: 'A friend says something you didn’t quite catch on the phone. What do you say?',
      answers: [
        'Sorry, you’re breaking up. Can you repeat that?',
        'Your phone is bad.',
        'Repeat, I said.',
        'I hear nothing, goodbye.',
      ],
      explanation: '"You’re breaking up" means the phone signal is bad.',
      topic: 'phone',
      offset: 0.4,
    },
  ]),

  ...choices(invitations, 'reading_mcq', [
    {
      prompt: 'You want to invite a friend to the cinema. What do you say?',
      answers: [
        'Do you fancy going to the cinema tonight?',
        'You come to the cinema.',
        'Go to the cinema with me.',
        'Cinema tonight, yes?',
      ],
      explanation: '"Do you fancy...?" (or "Would you like to...?") is a friendly invitation.',
      topic: 'plans',
    },
    {
      prompt: 'You can’t accept an invitation. How do you say no politely?',
      answers: [
        'I’d love to, but I’m busy tonight.',
        'No, I don’t want.',
        'Never.',
        'Not possible for me, no.',
      ],
      explanation: 'Start with "I’d love to, but..." and give a short reason.',
      topic: 'plans',
    },
    {
      prompt: 'A friend invites you to dinner. How do you accept?',
      answers: [
        'Sounds great! What time?',
        'OK, I accept your proposal.',
        'Yes, it is possible.',
        'Why not, if you want.',
      ],
      explanation: '"Sounds great!" is a natural, friendly way to say yes.',
      topic: 'plans',
    },
    {
      prompt: 'You want to suggest a day to meet. What do you say?',
      answers: [
        'How about Saturday evening?',
        'When you want.',
        'Saturday is the day.',
        'You decide always.',
      ],
      explanation: '"How about...?" makes a suggestion. "When you want" is a translation error.',
      topic: 'plans',
    },
    {
      prompt: 'You are in a café. What do you say to the barista?',
      answers: [
        'Could I have a cappuccino, please?',
        'I want a cappuccino.',
        'Give me cappuccino.',
        'Cappuccino for me, now.',
      ],
      explanation: '"Could I have..., please?" is polite. "I want" can sound rude.',
      topic: 'food',
      offset: -0.3,
    },
    {
      prompt: 'The waiter asks: "Are you ready to order?" What do you say?',
      answers: [
        'Yes, I’ll have the chicken salad, please.',
        'Yes, I take the salad.',
        'I want eat salad.',
        'Bring the salad.',
      ],
      explanation: 'Use "I’ll have..." to order food.',
      topic: 'restaurant',
    },
  ]),
  ...wordOrders(invitations, 6, [
    {
      sentence: 'Would you like to come with us?',
      hint: 'inviting a friend',
      explanation: 'Would you like + to + verb is a polite invitation.',
      topic: 'plans',
    },
  ]),

  ...choices(keepingGoing, 'reading_mcq', [
    {
      prompt: 'Your friend says: "I got the job!" What is a natural reply?',
      answers: [
        'That’s brilliant! Congratulations!',
        'Good for the job.',
        'It’s normal.',
        'I know.',
      ],
      explanation: 'React with enthusiasm and congratulate the person.',
      topic: 'work',
    },
    {
      prompt: 'Your friend says: "I missed my flight this morning." What do you say?',
      answers: ['Oh no! What happened?', 'Fantastic!', 'Why not?', 'Very well.'],
      explanation: 'Show sympathy, then ask a follow-up question.',
      topic: 'travel',
    },
    {
      prompt: 'You want your friend to continue the story. What do you say?',
      answers: ['And then what happened?', 'Finish now.', 'It’s boring.', 'Next.'],
      explanation: 'A follow-up question shows you are interested.',
      topic: 'friends',
    },
    {
      prompt: 'Your colleague says: "I’m moving to Canada next month." What do you say?',
      answers: ['Really? That’s a big change!', 'Who cares?', 'Same.', 'OK, bye.'],
      explanation: '"Really?" shows surprise and invites the person to say more.',
      topic: 'work',
    },
    {
      prompt: 'You agree only partly with someone. What do you say?',
      answers: [
        'I see what you mean, but...',
        'You are wrong.',
        'No way, never.',
        'Exactly, totally.',
      ],
      explanation: '"I see what you mean, but..." disagrees politely.',
      topic: 'opinions',
      offset: 0.3,
    },
    {
      prompt: 'You want to change the topic politely. What do you say?',
      answers: [
        'Anyway, changing the subject...',
        'Stop this topic.',
        'Boring topic.',
        'Different topic now.',
      ],
      explanation: '"Anyway, changing the subject..." moves on without being rude.',
      topic: 'friends',
    },
    {
      prompt: 'Someone thanks you for your help. What do you say?',
      answers: ['No problem, any time!', 'Yes, it’s true.', 'Of course I helped.', 'You must.'],
      explanation: '"No problem" and "Any time" are friendly replies to thanks.',
      topic: 'daily',
      offset: -0.3,
    },
  ]),

  ...listening(everyday, [
    {
      audio:
        'Hi, it’s Sara. I’m running a bit late. The bus didn’t come, so I’ll be there in about twenty minutes.',
      question: 'Why is Sara late?',
      answers: [
        'The bus didn’t come.',
        'She woke up late.',
        'She lost her phone.',
        'She had a meeting.',
      ],
      explanation: 'Sara says: "The bus didn’t come".',
      topic: 'travel',
    },
    {
      audio:
        'Can I get a large latte and a blueberry muffin? Oh, and can I have the latte with oat milk, please?',
      question: 'What kind of milk does the customer want?',
      answers: ['Oat milk', 'Normal milk', 'Soy milk', 'No milk'],
      explanation: 'The customer asks for the latte "with oat milk".',
      topic: 'food',
    },
    {
      audio:
        'The pharmacy is on Green Street, next to the bank. If you get to the post office, you’ve gone too far.',
      question: 'Where is the pharmacy?',
      answers: [
        'Next to the bank',
        'Next to the post office',
        'Opposite the bank',
        'Behind the station',
      ],
      explanation: 'The speaker says it is "next to the bank".',
      topic: 'directions',
    },
    {
      audio:
        'Attention please. The train to Manchester will now leave from platform four, not platform two.',
      question: 'Which platform does the train leave from now?',
      answers: ['Four', 'Two', 'Fourteen', 'Twelve'],
      explanation: 'The platform changed from two to four.',
      topic: 'travel',
    },
    {
      audio: 'Hello, I’d like to book a table for four people on Friday at half past seven.',
      question: 'When does the caller want the table?',
      answers: ['Friday at 7:30', 'Friday at 4:00', 'Thursday at 7:30', 'Friday at 6:30'],
      explanation: '"Half past seven" means 7:30. "Four" is the number of people.',
      topic: 'restaurant',
      offset: 0.3,
    },
    {
      audio: 'Sorry, we don’t have this T-shirt in medium. We’ve only got small and extra large.',
      question: 'Which sizes does the shop have?',
      answers: ['Small and extra large', 'Medium and large', 'Only medium', 'Small and medium'],
      explanation: 'They only have small and extra large.',
      topic: 'shopping',
    },
    {
      audio: 'My sister is a nurse. She works nights, so she usually sleeps during the day.',
      question: 'When does the sister usually sleep?',
      answers: ['During the day', 'At night', 'In the evening', 'After dinner'],
      explanation: 'She works at night, so she sleeps during the day.',
      topic: 'family',
    },
    {
      audio: 'Don’t forget to bring your passport. You can’t get on the plane without it.',
      question: 'What must the listener bring?',
      answers: ['Their passport', 'Their ticket', 'Their phone', 'Their wallet'],
      explanation: 'The speaker says not to forget the passport.',
      topic: 'travel',
      offset: -0.3,
    },
  ]),
  ...dictations(everyday, 8, [
    {
      sentence: 'See you at the station at nine.',
      hint: 'arranging to meet',
      explanation: 'See you + at + place + at + time.',
      topic: 'travel',
    },
    {
      sentence: 'Could you say that again, please?',
      hint: 'asking someone to repeat',
      explanation: 'A polite way to ask someone to repeat.',
      topic: 'daily',
    },
    {
      sentence: 'I’m running a bit late.',
      hint: 'a quick message to a friend',
      explanation: '"Running late" means you will arrive later than planned.',
      topic: 'daily',
    },
  ]),

  ...listening(plans, [
    {
      audio:
        'So, the plan is: we meet at the station at nine, grab some breakfast, and then take the ten o’clock train to the coast.',
      question: 'What will they do first after they meet?',
      answers: ['Have breakfast', 'Take the train', 'Go to the beach', 'Buy tickets'],
      explanation: 'First they "grab some breakfast", then they take the train.',
      topic: 'travel',
    },
    {
      audio:
        'I was going to go running this morning, but it was pouring with rain, so I went to the gym instead.',
      question: 'What did the speaker do this morning?',
      answers: ['Went to the gym', 'Went running in the rain', 'Stayed at home', 'Went swimming'],
      explanation: '"I went to the gym instead" because of the rain.',
      topic: 'sport',
    },
    {
      audio:
        'Honestly, the hotel was fine, but the location wasn’t great. It took us forty minutes to get to the centre.',
      question: 'What was the problem with the hotel?',
      answers: ['The location', 'The room', 'The staff', 'The price'],
      explanation: 'The speaker says "the location wasn’t great".',
      topic: 'travel',
    },
    {
      audio:
        'We were supposed to have a meeting at three, but it’s been moved to tomorrow morning.',
      question: 'When is the meeting now?',
      answers: ['Tomorrow morning', 'Today at three', 'Tomorrow at three', 'This evening'],
      explanation: '"It’s been moved to tomorrow morning".',
      topic: 'work',
    },
    {
      audio: 'I’m thinking of changing jobs. The money’s good, but I hardly ever see my kids.',
      question: 'Why does the speaker want to change jobs?',
      answers: [
        'To spend more time with the kids',
        'To earn more money',
        'Because of a bad boss',
        'To work abroad',
      ],
      explanation: 'The money is good, but they "hardly ever see" their children.',
      topic: 'work',
      offset: 0.3,
    },
    {
      audio:
        'Could you do me a favour? Could you water my plants while I’m away? I’ll leave the key with my neighbour.',
      question: 'Where will the key be?',
      answers: ['With the neighbour', 'Under the mat', 'At the office', 'In the letterbox'],
      explanation: '"I’ll leave the key with my neighbour".',
      topic: 'home',
    },
    {
      audio:
        'If it’s sunny tomorrow, let’s have a barbecue. If not, we can just order pizza and watch a film.',
      question: 'What will they do if the weather is bad?',
      answers: [
        'Order pizza and watch a film',
        'Have a barbecue',
        'Go to the cinema',
        'Cook pasta',
      ],
      explanation: '"If not" means if it is not sunny.',
      topic: 'plans',
    },
    {
      audio: 'I used to hate mushrooms when I was a kid, but now I love them.',
      question: 'How does the speaker feel about mushrooms now?',
      answers: [
        'They love them',
        'They hate them',
        'They have never tried them',
        'They are allergic',
      ],
      explanation: '"Used to hate" is the past. Now they love them.',
      topic: 'food',
    },
  ]),
  ...dictations(plans, 8, [
    {
      sentence: 'I’ll let you know as soon as I can.',
      hint: 'promising an answer',
      explanation: '"Let you know" means tell you later.',
      topic: 'plans',
    },
    {
      sentence: 'It depends on the weather.',
      hint: 'talking about weekend plans',
      explanation: 'Depend on + noun.',
      topic: 'plans',
    },
    {
      sentence: 'I’d rather stay in tonight.',
      hint: 'saying what you prefer',
      explanation: '"I’d rather" means I would prefer. "Stay in" means stay at home.',
      topic: 'plans',
    },
  ]),

  ...listening(naturalSpeech, [
    {
      audio: 'I’m gonna grab a coffee before the meeting. D’you want anything?',
      question: 'What is the speaker going to do?',
      answers: ['Get a coffee', 'Start the meeting', 'Cancel the meeting', 'Make lunch'],
      explanation: '"Gonna" = going to. "Grab a coffee" = get a coffee quickly.',
      topic: 'work',
    },
    {
      audio: 'I wouldn’t worry about it if I were you. These things happen to everyone.',
      question: 'What is the speaker doing?',
      answers: ['Reassuring someone', 'Complaining', 'Giving directions', 'Apologising'],
      explanation: 'The speaker tells the other person not to worry.',
      topic: 'friends',
    },
    {
      audio: 'It’s not that I don’t like him. It’s just that we don’t have much in common.',
      question: 'What does the speaker mean?',
      answers: [
        'They have different interests',
        'They really dislike him',
        'They are close friends',
        'They have just met',
      ],
      explanation: '"Not much in common" means few shared interests.',
      topic: 'friends',
    },
    {
      audio: 'Let’s put it this way: I won’t be going back to that restaurant anytime soon.',
      question: 'What does the speaker think of the restaurant?',
      answers: ['It was bad', 'It was excellent', 'It was closed', 'It was too far'],
      explanation: 'Not going back "anytime soon" is an indirect way to say it was bad.',
      topic: 'food',
      offset: 0.3,
    },
    {
      audio: 'Had I known it was your birthday, I’d have bought you something.',
      question: 'Did the speaker know it was the birthday?',
      answers: ['No', 'Yes', 'They aren’t sure', 'They forgot to buy a present'],
      explanation: '"Had I known" = if I had known. The speaker did not know.',
      topic: 'friends',
      offset: 0.5,
    },
    {
      audio: 'She’s not exactly the most punctual person in the world.',
      question: 'What does the speaker say about her?',
      answers: [
        'She is often late',
        'She is always on time',
        'She is very busy',
        'She lives far away',
      ],
      explanation: '"Not exactly the most punctual" is a polite way to say she is often late.',
      topic: 'work',
      offset: 0.3,
    },
  ]),
  ...dictations(naturalSpeech, 6, [
    {
      sentence: 'We should have left earlier.',
      hint: 'regretting a decision',
      explanation: 'Should have + past participle talks about a past mistake.',
      topic: 'travel',
    },
    {
      sentence: 'It’s not worth the trouble.',
      hint: 'giving an opinion',
      explanation: '"Not worth the trouble" means the effort is too big for the result.',
      topic: 'daily',
    },
    {
      sentence: 'I couldn’t agree more.',
      hint: 'agreeing strongly',
      explanation: '"I couldn’t agree more" means I agree completely.',
      topic: 'opinions',
    },
  ]),
];

export const CONVERSATION_BANK: FoundationItemPack = {
  id: 'bank.conversation.v1',
  items,
};
