import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';
import { getRule } from '../rule-bank.js';

import { createPackBuilder } from './builder.js';

// Common-errors pack: one concept per rule-bank rule for frequent conversational mistakes, with
// the same id as the rule. The conversation report drills a corrected error by looking up items
// whose concept id equals the cited rule id, so every rule here needs practice items.

const RULE_IDS = [
  'en.gram.question.do_support',
  'en.gram.verb.be_have_age_states',
  'en.gram.verb.agree',
  'en.gram.noun.uncountable',
  'en.gram.noun.people_plural',
  'en.gram.article.definite_general',
  'en.gram.article.a_an_jobs',
  'en.gram.preposition.for_since',
  'en.gram.preposition.place',
  'en.gram.verb_pattern.gerund_infinitive',
  'en.gram.comparatives',
  'en.gram.negation.double',
  'en.gram.question.indirect',
  'en.gram.pronoun.possessive_gender',
  'en.lex.verb.say_tell',
  'en.lex.false_friend.common',
  'en.lex.collocation.have_take',
] as const;

export const COMMON_ERROR_CONCEPTS: readonly Concept[] = RULE_IDS.map((id) => {
  const rule = getRule(id);
  if (!rule) throw new Error(`common-errors: missing rule ${id}`);
  return {
    id,
    domain: rule.category === 'lexis' ? 'vocabulary' : 'grammar',
    level: rule.level,
    title: rule.title,
    description: rule.targetExplanation,
  };
});

const { concept, choices, rewrites, wordOrders } = createPackBuilder({
  idPrefix: 'bank.err',
  tag: 'common_errors',
  register: 'neutral',
  concepts: COMMON_ERROR_CONCEPTS,
});

const doSupport = concept('en.gram.question.do_support', 'do_support');
const beHave = concept('en.gram.verb.be_have_age_states', 'be_have');
const agree = concept('en.gram.verb.agree', 'agree');
const uncountable = concept('en.gram.noun.uncountable', 'uncountable');
const people = concept('en.gram.noun.people_plural', 'people_plural');
const generalThe = concept('en.gram.article.definite_general', 'general_the');
const jobs = concept('en.gram.article.a_an_jobs', 'a_an_jobs');
const forSince = concept('en.gram.preposition.for_since', 'for_since');
const place = concept('en.gram.preposition.place', 'place');
const verbPattern = concept('en.gram.verb_pattern.gerund_infinitive', 'gerund_infinitive');
const comparatives = concept('en.gram.comparatives', 'comparatives');
const doubleNegative = concept('en.gram.negation.double', 'double_negative');
const indirect = concept('en.gram.question.indirect', 'indirect_questions');
const hisHer = concept('en.gram.pronoun.possessive_gender', 'his_her');
const sayTell = concept('en.lex.verb.say_tell', 'say_tell');
const falseFriends = concept('en.lex.false_friend.common', 'false_friends');
const haveTake = concept('en.lex.collocation.have_take', 'have_take');

const WHICH = 'Which sentence is correct?';

const items: FoundationItem[] = [
  // Questions with do / does / did
  ...choices(doSupport, 'cloze', [
    {
      prompt: 'How much ___ this jacket cost?',
      answers: ['does', 'is', 'do', '(nothing)'],
      explanation: 'Present simple question with it/this: does + subject + base verb.',
      topic: 'shopping',
    },
    {
      prompt: 'Where ___ you live?',
      answers: ['do', 'are', 'does', 'is'],
      explanation: 'With you, the present simple question uses do: Where do you live?',
      topic: 'introductions',
    },
    {
      prompt: '___ you see the match last night?',
      answers: ['Did', 'Do', 'Were', 'Have'],
      explanation: 'Finished past time (last night): Did + subject + base verb.',
      topic: 'sport',
      offset: 0.3,
    },
  ]),
  ...choices(
    doSupport,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (asking about work)`,
        answers: [
          'What time does your shift start?',
          'What time your shift starts?',
          'What time starts your shift?',
          'What time does your shift starts?',
        ],
        explanation: 'does + subject + base verb, with no -s on the verb.',
        topic: 'work',
      },
    ],
    3,
  ),
  ...rewrites(doSupport, 4, [
    {
      prompt: 'Correct the question: "How much it cost?"',
      accepted: ['How much does it cost?', 'How much is it?'],
      explanation: 'Add does before the subject: How much does it cost?',
      topic: 'shopping',
    },
    {
      prompt: 'Correct the question: "Did you went to the party?"',
      accepted: ['Did you go to the party?'],
      explanation: 'After did, the verb goes back to the base form: go, not went.',
      topic: 'social',
    },
  ]),
  ...wordOrders(doSupport, 6, [
    {
      sentence: 'What do you usually do at the weekend?',
      hint: 'asking about free time',
      explanation: 'Question word + do + subject + adverb + base verb.',
      topic: 'free time',
    },
  ]),

  // Be for age, hunger, feelings
  ...choices(beHave, 'cloze', [
    {
      prompt: 'My sister ___ twenty-five years old.',
      answers: ['is', 'has', 'have', 'does'],
      explanation: 'English uses be for age: she is 25 (years old).',
      topic: 'family',
    },
    {
      prompt: 'Can we stop for lunch? I ___ really hungry.',
      answers: ['am', 'have', 'do', 'feel to'],
      explanation: 'Hungry is an adjective, so use be: I am hungry.',
      topic: 'food',
    },
    {
      prompt: 'You ___ right, the shop closes at six.',
      answers: ['are', 'have', 'do', 'make'],
      explanation: 'Italian "hai ragione" is "you are right" in English.',
      topic: 'everyday',
    },
  ]),
  ...choices(
    beHave,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (it is winter)`,
        answers: ["I'm cold, can you close the window?", 'I have cold, can you close the window?'],
        explanation: 'Use be + cold for how you feel. "Have a cold" means you are ill.',
        topic: 'home',
      },
    ],
    3,
  ),
  ...rewrites(beHave, 4, [
    {
      prompt: 'Correct the sentence: "I have 30 years."',
      accepted: ['I am 30.', 'I am 30 years old.', 'I am thirty.', 'I am thirty years old.'],
      explanation: 'Age uses be: I am 30 (years old).',
      topic: 'introductions',
    },
    {
      prompt: 'Correct the sentence: "We have thirsty after the run."',
      accepted: ['We are thirsty after the run.'],
      explanation: 'Thirsty is an adjective, so use be.',
      topic: 'sport',
    },
  ]),
  ...wordOrders(beHave, 6, [
    {
      sentence: 'Are you afraid of flying?',
      hint: 'a question about fear',
      explanation: 'Afraid is an adjective: be + afraid of.',
      topic: 'travel',
    },
  ]),

  // Agree is a verb
  ...choices(agree, 'cloze', [
    {
      prompt: 'I ___ with you, it’s a great idea.',
      answers: ['agree', 'am agree', 'am agreed', 'agreeing'],
      explanation: 'Agree is a verb: I agree with you.',
      topic: 'opinions',
    },
    {
      prompt: 'She ___ agree with the new rules.',
      answers: ["doesn't", "isn't", 'not', "don't"],
      explanation: 'Negative of a normal verb in the present: does not agree.',
      topic: 'work',
    },
    {
      prompt: '___ you agree with me?',
      answers: ['Do', 'Are', 'Is', 'Have'],
      explanation: 'Questions with agree use do: Do you agree?',
      topic: 'opinions',
    },
  ]),
  ...choices(
    agree,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (in a meeting)`,
        answers: [
          "We all agree that it's too expensive.",
          "We are all agree that it's too expensive.",
          "We all are agree that it's too expensive.",
        ],
        explanation: 'No be before agree.',
        topic: 'work',
      },
    ],
    3,
  ),
  ...rewrites(agree, 4, [
    {
      prompt: 'Correct the sentence: "I am agree with the price."',
      accepted: ['I agree with the price.'],
      explanation: 'Remove am: agree is already the verb.',
      topic: 'shopping',
    },
    {
      prompt: 'Correct the sentence: "My boss is not agree."',
      accepted: ["My boss doesn't agree.", 'My boss does not agree.'],
      explanation: 'Make the negative with does not: My boss doesn’t agree.',
      topic: 'work',
    },
  ]),
  ...wordOrders(agree, 6, [
    {
      sentence: "I don't completely agree with that.",
      hint: 'partly disagreeing',
      explanation: 'The adverb completely goes before agree.',
      topic: 'opinions',
    },
  ]),

  // Uncountable nouns
  ...choices(uncountable, 'cloze', [
    {
      prompt: 'Could you give me some ___ about the tour?',
      answers: ['information', 'informations', 'an information', 'info pieces'],
      explanation: 'Information is uncountable: no -s and no an.',
      topic: 'travel',
    },
    {
      prompt: 'Let me give you ___ advice: book early.',
      answers: ['a piece of', 'an', 'one', 'a'],
      explanation: 'Advice is uncountable: a piece of advice or some advice.',
      topic: 'travel',
    },
    {
      prompt: 'How much ___ do you have? Just one small bag.',
      answers: ['luggage', 'luggages', 'baggages', 'many luggage'],
      explanation: 'Luggage is uncountable, so it has no plural.',
      topic: 'travel',
      offset: 0.2,
    },
  ]),
  ...choices(
    uncountable,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (talking about the news)`,
        answers: ['The news is really good today.', 'The news are really good today.'],
        explanation: 'News looks plural but is uncountable: the news is.',
        topic: 'news',
      },
    ],
    3,
  ),
  ...rewrites(uncountable, 4, [
    {
      prompt: 'Correct the sentence: "We bought some new furnitures."',
      accepted: ['We bought some new furniture.'],
      explanation: 'Furniture is uncountable: no -s.',
      topic: 'home',
    },
    {
      prompt: 'Correct the sentence: "I have a lot of homeworks tonight."',
      accepted: ['I have a lot of homework tonight.'],
      explanation: 'Homework is uncountable: a lot of homework.',
      topic: 'school',
    },
  ]),
  ...wordOrders(uncountable, 6, [
    {
      sentence: "I don't have much money left.",
      hint: 'running out of money',
      explanation: 'Money is uncountable, so use much, not many.',
      topic: 'shopping',
    },
  ]),

  // People is plural
  ...choices(people, 'cloze', [
    {
      prompt: 'People here ___ very friendly.',
      answers: ['are', 'is', 'was', 'has'],
      explanation: 'People is plural: people are.',
      topic: 'travel',
    },
    {
      prompt: 'How many people ___ coming to dinner?',
      answers: ['are', 'is', 'does', 'was'],
      explanation: 'People takes a plural verb.',
      topic: 'social',
    },
    {
      prompt: 'The police ___ looking for the driver.',
      answers: ['are', 'is', 'has', 'does'],
      explanation: 'Police is a plural noun in English: the police are.',
      topic: 'news',
      offset: 0.3,
    },
  ]),
  ...choices(
    people,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (about a concert)`,
        answers: [
          'A lot of people were waiting outside.',
          'A lot of people was waiting outside.',
          'A lot of peoples were waiting outside.',
        ],
        explanation: 'People is already plural: no -s, and use were.',
        topic: 'music',
      },
    ],
    3,
  ),
  ...rewrites(people, 4, [
    {
      prompt: 'Correct the sentence: "The people is nice in this town."',
      accepted: ['The people are nice in this town.', 'People are nice in this town.'],
      explanation: 'People is plural: are, not is.',
      topic: 'travel',
    },
    {
      prompt: 'Correct the sentence: "Many people thinks it is too late."',
      accepted: ['Many people think it is too late.', "Many people think it's too late."],
      explanation: 'Plural subject, so no -s on think.',
      topic: 'opinions',
    },
  ]),
  ...wordOrders(people, 6, [
    {
      sentence: 'Most people in my office work from home.',
      hint: 'describing colleagues',
      explanation: 'People + plural verb (work, not works).',
      topic: 'work',
    },
  ]),

  // No "the" for things in general
  ...choices(generalThe, 'cloze', [
    {
      prompt: 'I love ___ music, especially jazz.',
      answers: ['(no article)', 'the', 'a', 'some'],
      explanation: 'Music in general takes no article.',
      topic: 'music',
    },
    {
      prompt: '___ cats are more independent than dogs.',
      answers: ['(no article)', 'The', 'A', 'Some of'],
      explanation: 'Plural nouns in general: no the.',
      topic: 'animals',
    },
    {
      prompt: 'Can you pass me ___ salt, please?',
      answers: ['the', '(no article)', 'a', 'an'],
      explanation: 'Here you mean the specific salt on the table, so use the.',
      topic: 'food',
      offset: 0.4,
    },
  ]),
  ...choices(
    generalThe,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (a general opinion)`,
        answers: ['Life is too short to worry.', 'The life is too short to worry.'],
        explanation: 'Life in general: no article.',
        topic: 'opinions',
      },
    ],
    3,
  ),
  ...rewrites(generalThe, 4, [
    {
      prompt: 'Correct the sentence: "The children need the sleep."',
      accepted: ['Children need sleep.'],
      explanation: 'Both nouns are general, so drop both articles.',
      topic: 'family',
    },
    {
      prompt: 'Correct the sentence: "I don\'t like the coffee, I prefer the tea."',
      accepted: ["I don't like coffee, I prefer tea.", "I don't like coffee; I prefer tea."],
      explanation: 'General likes and dislikes: no the.',
      topic: 'food',
    },
  ]),
  ...wordOrders(generalThe, 6, [
    {
      sentence: 'Money does not buy happiness.',
      hint: 'a proverb',
      explanation: 'Money and happiness are general ideas: no article.',
      topic: 'opinions',
    },
  ]),

  // A / an with jobs
  ...choices(jobs, 'cloze', [
    {
      prompt: 'My brother is ___ engineer.',
      answers: ['an', 'a', '(no article)', 'the'],
      explanation: 'Jobs take a/an; engineer starts with a vowel sound, so an.',
      topic: 'work',
    },
    {
      prompt: 'She works as ___ nurse in a big hospital.',
      answers: ['a', '(no article)', 'an', 'the'],
      explanation: 'Work as + a/an + job.',
      topic: 'work',
    },
    {
      prompt: 'I want to be ___ actor when I grow up.',
      answers: ['an', '(no article)', 'a', 'the'],
      explanation: 'Actor begins with a vowel sound: an actor.',
      topic: 'work',
    },
  ]),
  ...choices(
    jobs,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (introducing yourself)`,
        answers: ["I'm a software developer.", "I'm software developer."],
        explanation: 'Keep a before a job.',
        topic: 'introductions',
      },
    ],
    3,
  ),
  ...rewrites(jobs, 4, [
    {
      prompt: 'Correct the sentence: "My father is doctor."',
      accepted: ['My father is a doctor.'],
      explanation: 'Add a before the job.',
      topic: 'family',
    },
    {
      prompt: 'Correct the sentence: "She is architect in Milan."',
      accepted: ['She is an architect in Milan.'],
      explanation: 'Architect starts with a vowel sound: an.',
      topic: 'work',
    },
  ]),
  ...wordOrders(jobs, 6, [
    {
      sentence: 'He has been a teacher for ten years.',
      hint: 'talking about a career',
      explanation: 'a + job, even after has been.',
      topic: 'work',
    },
  ]),

  // For / since with present perfect
  ...choices(forSince, 'cloze', [
    {
      prompt: 'I have lived in this flat ___ 2019.',
      answers: ['since', 'for', 'from', 'by'],
      explanation: 'Since + a starting point (2019).',
      topic: 'home',
    },
    {
      prompt: 'We have known each other ___ ten years.',
      answers: ['for', 'since', 'from', 'during'],
      explanation: 'For + a period of time.',
      topic: 'friends',
    },
    {
      prompt: 'How long ___ English?',
      answers: ['have you studied', 'do you study', 'are you studying', 'you study'],
      explanation:
        'How long + present perfect for something that started in the past and continues.',
      topic: 'school',
      offset: 0.3,
    },
  ]),
  ...choices(
    forSince,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (about your job)`,
        answers: [
          "I've worked here since March.",
          'I work here since March.',
          "I'm working here from March.",
        ],
        explanation: 'Started in March and still true: present perfect + since.',
        topic: 'work',
      },
    ],
    3,
  ),
  ...rewrites(forSince, 4, [
    {
      prompt: 'Correct the sentence: "I live in London since 2020."',
      accepted: ['I have lived in London since 2020.', 'I have been living in London since 2020.'],
      explanation: 'Present perfect with since, not the present simple.',
      topic: 'home',
    },
    {
      prompt: 'Correct the sentence: "She is married from five years."',
      accepted: ['She has been married for five years.'],
      explanation: 'Present perfect of be + for a period.',
      topic: 'family',
    },
  ]),
  ...wordOrders(forSince, 6, [
    {
      sentence: "I haven't seen him since last summer.",
      hint: 'losing touch with a friend',
      explanation: 'since + a point in time (last summer).',
      topic: 'friends',
    },
  ]),

  // In / on / at for places
  ...choices(place, 'cloze', [
    {
      prompt: "I'm ___ home tonight, come over!",
      answers: ['at', 'in', 'to', 'on'],
      explanation: 'At home is a fixed phrase.',
      topic: 'home',
    },
    {
      prompt: 'The keys are ___ the table.',
      answers: ['on', 'in', 'at', 'over'],
      explanation: 'On for a surface.',
      topic: 'home',
    },
    {
      prompt: 'I’ll meet you ___ the station at eight.',
      answers: ['at', 'in', 'on', 'to'],
      explanation: 'At for a meeting point.',
      topic: 'travel',
    },
  ]),
  ...choices(
    place,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (making plans)`,
        answers: ['See you at the party!', 'See you in the party!', 'See you on the party!'],
        explanation: 'At for events: at the party, at a concert.',
        topic: 'social',
      },
    ],
    3,
  ),
  ...rewrites(place, 4, [
    {
      prompt: 'Correct the sentence: "She lives at London."',
      accepted: ['She lives in London.'],
      explanation: 'In for cities and countries.',
      topic: 'travel',
    },
    {
      prompt: 'Correct the sentence: "I\'m in work until five."',
      accepted: ["I'm at work until five."],
      explanation: 'At work, like at home and at school.',
      topic: 'work',
    },
  ]),
  ...wordOrders(place, 6, [
    {
      sentence: 'The café is on the corner of the street.',
      hint: 'giving directions',
      explanation: 'On the corner of a street.',
      topic: 'directions',
    },
  ]),

  // Verb + -ing or to + verb
  ...choices(verbPattern, 'cloze', [
    {
      prompt: 'I really enjoy ___ new places.',
      answers: ['visiting', 'to visit', 'visit', 'visited'],
      explanation: 'Enjoy + -ing.',
      topic: 'travel',
    },
    {
      prompt: 'We decided ___ a taxi because it was late.',
      answers: ['to take', 'taking', 'take', 'took'],
      explanation: 'Decide + to + verb.',
      topic: 'travel',
    },
    {
      prompt: 'Would you mind ___ the window?',
      answers: ['opening', 'to open', 'open', 'opened'],
      explanation: 'Mind + -ing.',
      topic: 'requests',
    },
  ]),
  ...choices(
    verbPattern,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (ending an email)`,
        answers: [
          'I look forward to hearing from you.',
          'I look forward to hear from you.',
          'I look forward hearing from you.',
        ],
        explanation: 'In look forward to, to is a preposition, so it takes -ing.',
        topic: 'email',
      },
    ],
    3,
  ),
  ...rewrites(verbPattern, 4, [
    {
      prompt: 'Correct the sentence: "She suggested to go to the cinema."',
      accepted: ['She suggested going to the cinema.', 'She suggested that we go to the cinema.'],
      explanation: 'Suggest + -ing (or suggest that + clause).',
      topic: 'free time',
    },
    {
      prompt: 'Correct the sentence: "I want learning to cook."',
      accepted: ['I want to learn to cook.', 'I want to learn how to cook.'],
      explanation: 'Want + to + verb.',
      topic: 'food',
    },
  ]),
  ...wordOrders(verbPattern, 6, [
    {
      sentence: 'Have you finished reading that book?',
      hint: 'asking about a book',
      explanation: 'Finish + -ing.',
      topic: 'books',
    },
  ]),

  // Comparatives
  ...choices(comparatives, 'cloze', [
    {
      prompt: 'The train is ___ than the bus.',
      answers: ['faster', 'more fast', 'more faster', 'fast'],
      explanation: 'Short adjective: add -er.',
      topic: 'travel',
    },
    {
      prompt: 'This hotel is more expensive ___ the other one.',
      answers: ['than', 'of', 'that', 'then'],
      explanation: 'Comparatives use than.',
      topic: 'travel',
    },
    {
      prompt: 'My new job is ___ than my old one.',
      answers: ['better', 'more good', 'gooder', 'best'],
      explanation: 'Good is irregular: better.',
      topic: 'work',
    },
  ]),
  ...choices(
    comparatives,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (comparing two flats)`,
        answers: [
          'The second flat is bigger and cheaper.',
          'The second flat is more bigger and more cheaper.',
          'The second flat is bigger and more cheap.',
        ],
        explanation: 'Big and cheap are short: bigger, cheaper. Never more + -er.',
        topic: 'home',
      },
    ],
    3,
  ),
  ...rewrites(comparatives, 4, [
    {
      prompt: 'Correct the sentence: "My sister is taller of me."',
      accepted: ['My sister is taller than me.', 'My sister is taller than I am.'],
      explanation: 'Use than, not of.',
      topic: 'family',
    },
    {
      prompt: 'Correct the sentence: "Today is more hotter than yesterday."',
      accepted: ['Today is hotter than yesterday.', "Today it's hotter than yesterday."],
      explanation: 'Hot is short: hotter, without more.',
      topic: 'weather',
    },
  ]),
  ...wordOrders(comparatives, 6, [
    {
      sentence: 'Could you speak a bit more slowly?',
      hint: 'asking someone to slow down',
      explanation: 'Long adverbs use more: more slowly.',
      topic: 'conversation',
    },
  ]),

  // One negative per clause
  ...choices(doubleNegative, 'cloze', [
    {
      prompt: "I didn't buy ___ at the market.",
      answers: ['anything', 'nothing', 'something', 'none'],
      explanation: 'After not, use any-: anything.',
      topic: 'shopping',
    },
    {
      prompt: 'There was ___ at the office when I arrived.',
      answers: ['nobody', 'anybody', 'not nobody', 'no one not'],
      explanation: 'Nobody alone is already negative.',
      topic: 'work',
    },
    {
      prompt: "She doesn't ___ go out on weekdays.",
      answers: ['ever', 'never', 'not', 'no'],
      explanation: 'With doesn’t, use ever, not never.',
      topic: 'free time',
    },
  ]),
  ...choices(
    doubleNegative,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (admitting you don't know)`,
        answers: [
          "I don't know anything about it.",
          "I don't know nothing about it.",
          'I not know anything about it.',
        ],
        explanation: 'One negative only: don’t + anything.',
        topic: 'conversation',
      },
    ],
    3,
  ),
  ...rewrites(doubleNegative, 4, [
    {
      prompt: 'Correct the sentence: "I can\'t see nothing."',
      accepted: ["I can't see anything.", 'I can see nothing.'],
      explanation: 'Keep one negative: can’t + anything.',
      topic: 'everyday',
    },
    {
      prompt: 'Correct the sentence: "Nobody never calls me."',
      accepted: ['Nobody ever calls me.'],
      explanation: 'Nobody is negative, so use ever.',
      topic: 'friends',
    },
  ]),
  ...wordOrders(doubleNegative, 6, [
    {
      sentence: "We didn't have any problems at the airport.",
      hint: 'a smooth journey',
      explanation: 'didn’t + any.',
      topic: 'travel',
    },
  ]),

  // Indirect questions
  ...choices(indirect, 'cloze', [
    {
      prompt: 'Can you tell me where the station ___?',
      answers: ['is', 'it is', 'is it', 'does'],
      explanation: 'Indirect question: subject + verb (the station is).',
      topic: 'directions',
    },
    {
      prompt: 'Do you know what time the museum ___?',
      answers: ['opens', 'does open', 'does it open', 'open'],
      explanation: 'No does in an indirect question: the museum opens.',
      topic: 'travel',
    },
    {
      prompt: 'I wonder why she ___ so early.',
      answers: ['left', 'did leave', 'did she leave', 'leave'],
      explanation: 'After I wonder, normal word order and no did.',
      topic: 'social',
      offset: 0.3,
    },
  ]),
  ...choices(
    indirect,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (asking politely)`,
        answers: [
          'Could you tell me how much the ticket costs?',
          'Could you tell me how much does the ticket cost?',
          'Could you tell me how much costs the ticket?',
        ],
        explanation: 'Subject + verb after Could you tell me.',
        topic: 'travel',
      },
    ],
    3,
  ),
  ...rewrites(indirect, 4, [
    {
      prompt: 'Make it polite: "Where is the toilet?" → "Excuse me, do you know …"',
      accepted: ['Excuse me, do you know where the toilet is?', 'Do you know where the toilet is?'],
      explanation: 'Indirect question: where the toilet is.',
      topic: 'directions',
    },
    {
      prompt: 'Correct the sentence: "Can you tell me what time does the bus leave?"',
      accepted: ['Can you tell me what time the bus leaves?'],
      explanation: 'Remove does and add -s: the bus leaves.',
      topic: 'travel',
    },
  ]),
  ...wordOrders(indirect, 6, [
    {
      sentence: "I don't know where I left my phone.",
      hint: 'looking for something',
      explanation: 'Statement order inside: where I left.',
      topic: 'everyday',
    },
  ]),

  // His / her
  ...choices(hisHer, 'cloze', [
    {
      prompt: 'Anna is visiting ___ brother in Dublin.',
      answers: ['her', 'his', 'its', 'their'],
      explanation: 'Anna is the owner, so her.',
      topic: 'family',
    },
    {
      prompt: 'Marco called ___ mother on Sunday.',
      answers: ['his', 'her', 'its', 'him'],
      explanation: 'Marco is the owner, so his, even with mother.',
      topic: 'family',
    },
    {
      prompt: 'The company changed ___ logo last year.',
      answers: ['its', "it's", 'his', 'her'],
      explanation: 'For things and companies, use its (no apostrophe).',
      topic: 'work',
      offset: 0.4,
    },
  ]),
  ...choices(
    hisHer,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (talking about Luca)`,
        answers: ['Luca lent me his car.', 'Luca lent me her car.', 'Luca lent me its car.'],
        explanation: 'Luca is a man: his.',
        topic: 'friends',
      },
    ],
    3,
  ),
  ...rewrites(hisHer, 4, [
    {
      prompt: 'Correct the sentence: "Sara forgot his keys."',
      accepted: ['Sara forgot her keys.'],
      explanation: 'Sara is the owner: her keys.',
      topic: 'everyday',
    },
    {
      prompt: 'Correct the sentence: "My dad loves her new bike."',
      accepted: ['My dad loves his new bike.'],
      explanation: 'The owner is my dad: his.',
      topic: 'family',
    },
  ]),
  ...wordOrders(hisHer, 6, [
    {
      sentence: 'Giulia is moving in with her boyfriend.',
      hint: 'news about a friend',
      explanation: 'Giulia → her.',
      topic: 'friends',
    },
  ]),

  // Say / tell
  ...choices(sayTell, 'cloze', [
    {
      prompt: 'Can you ___ me the way to the beach?',
      answers: ['tell', 'say', 'speak', 'talk'],
      explanation: 'Tell + person.',
      topic: 'directions',
    },
    {
      prompt: 'What did she ___ about the trip?',
      answers: ['say', 'tell', 'speak', 'talk'],
      explanation: 'Say something, without a person after it.',
      topic: 'travel',
    },
    {
      prompt: "Don't ___ anyone, it's a surprise!",
      answers: ['tell', 'say', 'speak', 'talk to'],
      explanation: 'Tell + person (anyone).',
      topic: 'social',
    },
  ]),
  ...choices(
    sayTell,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (reporting a conversation)`,
        answers: ['He told me he was tired.', 'He said me he was tired.', 'He told he was tired.'],
        explanation: 'tell + me; say has no person after it.',
        topic: 'conversation',
      },
    ],
    3,
  ),
  ...rewrites(sayTell, 4, [
    {
      prompt: 'Correct the sentence: "She said me the truth."',
      accepted: ['She told me the truth.'],
      explanation: 'With a person, use tell.',
      topic: 'friends',
    },
    {
      prompt: 'Correct the sentence: "Can you say me your email address?"',
      accepted: ['Can you tell me your email address?', 'Could you tell me your email address?'],
      explanation: 'tell me, not say me.',
      topic: 'work',
    },
  ]),
  ...wordOrders(sayTell, 6, [
    {
      sentence: 'Could you tell me a bit about yourself?',
      hint: 'a job interview question',
      explanation: 'tell + me + about.',
      topic: 'work',
    },
  ]),

  // Common false friends
  ...choices(falseFriends, 'cloze', [
    {
      prompt: 'I bought this novel at a ___ near the station.',
      answers: ['bookshop', 'library', 'librery', 'bookcase'],
      explanation: 'You buy books in a bookshop; a library lends them.',
      topic: 'books',
    },
    {
      prompt: "She cries at every film, she's very ___.",
      answers: ['sensitive', 'sensible', 'sensational', 'sensorial'],
      explanation: 'Sensitive = sensibile. Sensible = reasonable.',
      topic: 'feelings',
    },
    {
      prompt: 'The train was late, but ___ we arrived home.',
      answers: ['eventually', 'possibly', 'eventual', 'occasionally'],
      explanation: 'Eventually means "in the end", not "eventualmente".',
      topic: 'travel',
    },
  ]),
  ...choices(
    falseFriends,
    'reading_mcq',
    [
      {
        prompt: 'What does "He pretended to be asleep" mean?',
        answers: [
          'He acted as if he was asleep.',
          'He demanded to sleep.',
          'He expected to fall asleep.',
        ],
        explanation: 'Pretend = fingere, not pretendere (to demand).',
        topic: 'everyday',
      },
    ],
    3,
  ),
  ...rewrites(falseFriends, 4, [
    {
      prompt: 'Fix the word: "I assisted to a great concert last night."',
      accepted: ['I attended a great concert last night.', 'I went to a great concert last night.'],
      explanation: 'Assistere a = attend. Assist means to help.',
      topic: 'music',
    },
    {
      prompt: 'Fix the word: "Actually I live in Turin, but I grew up in Rome."',
      accepted: [
        'Currently I live in Turin, but I grew up in Rome.',
        'At the moment I live in Turin, but I grew up in Rome.',
        'Now I live in Turin, but I grew up in Rome.',
      ],
      explanation: 'Attualmente = currently. Actually means "in fact".',
      topic: 'introductions',
    },
  ]),
  ...wordOrders(falseFriends, 6, [
    {
      sentence: "That's a sensible plan for the weekend.",
      hint: 'approving a reasonable idea',
      explanation: 'Sensible = reasonable, practical.',
      topic: 'free time',
    },
  ]),

  // Have / take with everyday actions
  ...choices(haveTake, 'cloze', [
    {
      prompt: 'We usually ___ breakfast at half past seven.',
      answers: ['have', 'do', 'make', 'take'],
      explanation: 'Have + meals: have breakfast, have lunch.',
      topic: 'routine',
    },
    {
      prompt: 'Excuse me, could you ___ a photo of us?',
      answers: ['take', 'make', 'do', 'have'],
      explanation: 'Take a photo (fare una foto).',
      topic: 'travel',
    },
    {
      prompt: "I'm tired, let's ___ a break.",
      answers: ['take', 'make', 'do', 'give'],
      explanation: 'Take a break.',
      topic: 'work',
    },
  ]),
  ...choices(
    haveTake,
    'reading_mcq',
    [
      {
        prompt: `${WHICH} (after the gym)`,
        answers: ["I'll have a shower and then call you.", "I'll do a shower and then call you."],
        explanation: 'Have (or take) a shower, never do a shower.',
        topic: 'routine',
      },
    ],
    3,
  ),
  ...rewrites(haveTake, 4, [
    {
      prompt: 'Fix the verb: "Did you make a good time at the party?"',
      accepted: ['Did you have a good time at the party?'],
      explanation: 'Have a good time = divertirsi.',
      topic: 'social',
    },
    {
      prompt: 'Fix the verb: "I do a coffee every morning at the bar."',
      accepted: [
        'I have a coffee every morning at the bar.',
        'I have a coffee every morning at the café.',
      ],
      explanation: 'Have a coffee (prendere un caffè).',
      topic: 'food',
    },
  ]),
  ...wordOrders(haveTake, 6, [
    {
      sentence: 'You should take the number 12 bus.',
      hint: 'public transport advice',
      explanation: 'Take a bus, a train, a taxi.',
      topic: 'travel',
    },
  ]),
];

export const COMMON_ERRORS_BANK: FoundationItemPack = {
  id: 'bank.common_errors.v1',
  items,
};
