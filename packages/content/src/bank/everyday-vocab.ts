import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';

// Everyday-vocabulary pack: the high-frequency words for home, food, health, money, work,
// character, key verbs and collocations, each in a sentence that shows how it is used.
// Distractors are the words a learner most often confuses (borrow/lend, remind/remember).

export const EVERYDAY_VOCAB_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.vocab.daily.home',
    domain: 'vocabulary',
    level: 'A1',
    title: 'Home and chores',
    description: 'Rooms, furniture, appliances and household jobs.',
  },
  {
    id: 'en.vocab.daily.food',
    domain: 'vocabulary',
    level: 'A1',
    title: 'Food and cooking',
    description: 'Everyday food, cooking verbs and ordering.',
  },
  {
    id: 'en.vocab.daily.health',
    domain: 'vocabulary',
    level: 'A2',
    title: 'Body and health',
    description: 'Common symptoms, body parts and talking to a doctor or pharmacist.',
  },
  {
    id: 'en.vocab.daily.money',
    domain: 'vocabulary',
    level: 'A2',
    title: 'Money and shopping',
    description: 'Paying, prices, receipts, refunds and bills.',
  },
  {
    id: 'en.vocab.daily.work',
    domain: 'vocabulary',
    level: 'B1',
    title: 'Work and the office',
    description: 'Tasks, deadlines, colleagues, meetings and working conditions.',
  },
  {
    id: 'en.vocab.daily.character',
    domain: 'vocabulary',
    level: 'B1',
    title: 'Describing people',
    description: 'Adjectives for personality and behaviour.',
  },
  {
    id: 'en.vocab.daily.key_verbs',
    domain: 'vocabulary',
    level: 'B1',
    title: 'Key everyday verbs',
    description: 'borrow/lend, remind/remember, afford, miss, manage, bring/take, rent, fix.',
  },
  {
    id: 'en.vocab.daily.collocations',
    domain: 'vocabulary',
    level: 'B2',
    title: 'Everyday collocations',
    description: 'pay attention, keep in touch, take advantage, run a business, catch a cold.',
  },
];

const { concept, choices } = createPackBuilder({
  idPrefix: 'bank.daily',
  tag: 'everyday_vocab',
  register: 'neutral',
  concepts: EVERYDAY_VOCAB_CONCEPTS,
});

const home = concept('en.vocab.daily.home', 'home');
const food = concept('en.vocab.daily.food', 'food');
const health = concept('en.vocab.daily.health', 'health');
const money = concept('en.vocab.daily.money', 'money');
const work = concept('en.vocab.daily.work', 'work');
const character = concept('en.vocab.daily.character', 'character');
const verbs = concept('en.vocab.daily.key_verbs', 'verbs');
const collocations = concept('en.vocab.daily.collocations', 'collocations');

const items: FoundationItem[] = [
  ...choices(home, 'cloze', [
    {
      prompt: 'Can you put the milk back in the ___? It goes off quickly.',
      answers: ['fridge', 'oven', 'sink', 'cupboard'],
      explanation: 'Fridge = frigorifero. "Goes off" = va a male.',
      topic: 'kitchen',
    },
    {
      prompt: 'It’s your turn to do the ___ tonight; I cooked.',
      answers: ['washing-up', 'washing machine', 'cleaning up of plates', 'dishwasher'],
      explanation: 'Do the washing-up = lavare i piatti (British).',
      topic: 'chores',
    },
    {
      prompt: 'I need to ___ the floor, there are crumbs everywhere.',
      answers: ['sweep', 'brush up', 'wash up', 'dust'],
      explanation: 'Sweep = spazzare (with a broom). Wipe = pulire con un panno.',
      topic: 'chores',
    },
    {
      prompt: 'The towels are in the ___ next to the shower.',
      answers: ['bathroom', 'living room', 'hall', 'garage'],
      explanation: 'Bathroom = bagno.',
      topic: 'rooms',
    },
    {
      prompt: 'Please ___ the lights when you leave the room.',
      answers: ['turn off', 'close', 'shut down', 'put out of'],
      explanation: 'Turn off (or switch off) the lights; you don’t "close" them.',
      topic: 'home',
    },
    {
      prompt: 'I always ___ my bed as soon as I get up.',
      answers: ['make', 'do', 'fix', 'prepare'],
      explanation: 'Make the bed = rifare il letto.',
      topic: 'chores',
    },
    {
      prompt: 'Our flat has two bedrooms and a small ___ where we eat.',
      answers: ['dining room', 'eating room', 'food room', 'dinner hall'],
      explanation: 'Dining room = sala da pranzo.',
      topic: 'rooms',
    },
    {
      prompt: 'Could you take the ___ out? The bin is full.',
      answers: ['rubbish', 'dirty', 'garbages', 'trashes'],
      explanation: 'Rubbish (UK) / trash (US) is uncountable.',
      topic: 'chores',
    },
  ]),

  ...choices(food, 'cloze', [
    {
      prompt: 'First ___ the onions, then fry them in a little oil.',
      answers: ['chop', 'cut off', 'break', 'tear'],
      explanation: 'Chop = tagliare a pezzetti.',
      topic: 'cooking',
    },
    {
      prompt: 'Could I have the ___, please? We’d like to pay.',
      answers: ['bill', 'count', 'account', 'ticket'],
      explanation: 'The bill (UK) / the check (US) = il conto.',
      topic: 'restaurant',
    },
    {
      prompt: 'Is this dish ___? It looks very hot.',
      answers: ['spicy', 'piquant', 'sharp', 'burning'],
      explanation: 'Spicy = piccante.',
      topic: 'restaurant',
    },
    {
      prompt: 'Let the water ___ before you add the pasta.',
      answers: ['boil', 'cook', 'heat up of', 'burn'],
      explanation: 'Boil = bollire.',
      topic: 'cooking',
    },
    {
      prompt: 'I’m vegetarian, so I don’t eat ___ or fish.',
      answers: ['meat', 'beef only', 'meats food', 'flesh food'],
      explanation: 'Meat = carne.',
      topic: 'diet',
    },
    {
      prompt: 'Would you like your steak rare or well ___?',
      answers: ['done', 'made', 'cooked up', 'finished'],
      explanation: 'Well done = ben cotta.',
      topic: 'restaurant',
    },
    {
      prompt: 'This bread is ___, it’s from last week.',
      answers: ['stale', 'old-fashioned', 'expired', 'tired'],
      explanation: 'Stale = raffermo (bread, cake).',
      topic: 'kitchen',
    },
    {
      prompt: 'Can I have a ___ of water, please?',
      answers: ['glass', 'cup', 'bowl', 'mug'],
      explanation: 'A glass of water; a cup/mug of tea or coffee.',
      topic: 'restaurant',
    },
  ]),

  ...choices(health, 'cloze', [
    {
      prompt: 'I’ve got a ___ throat and I can’t stop coughing.',
      answers: ['sore', 'hurt', 'pain', 'ache'],
      explanation: 'A sore throat = mal di gola.',
      topic: 'symptoms',
    },
    {
      prompt: 'My back ___ after sitting at the desk all day.',
      answers: ['hurts', 'pains', 'is pain', 'makes ill'],
      explanation: 'Hurt is the verb: my back hurts.',
      topic: 'symptoms',
    },
    {
      prompt: 'You should see a doctor if your ___ goes above 39 degrees.',
      answers: ['temperature', 'heat', 'warmness', 'fever degree'],
      explanation: 'Have a temperature / a fever = avere la febbre.',
      topic: 'symptoms',
    },
    {
      prompt: 'The pharmacist told me to take two ___ a day after meals.',
      answers: ['tablets', 'pastilles of', 'receipts', 'recipes'],
      explanation: 'Tablets/pills = compresse. A recipe is for cooking.',
      topic: 'pharmacy',
    },
    {
      prompt: 'The doctor gave me a ___ for antibiotics.',
      answers: ['prescription', 'recipe', 'receipt', 'description'],
      explanation: 'Prescription = ricetta medica. Recipe = ricetta di cucina.',
      topic: 'doctor',
    },
    {
      prompt: 'I ___ my ankle playing football and now I can’t walk.',
      answers: ['twisted', 'turned', 'broke down', 'folded'],
      explanation: 'Twist your ankle = prendere una storta.',
      topic: 'injuries',
    },
    {
      prompt: 'I feel a bit ___; I think I ate something bad.',
      answers: ['sick', 'bad-tempered', 'tired out', 'unhappy'],
      explanation: 'Feel sick = avere la nausea.',
      topic: 'symptoms',
    },
    {
      prompt: 'I’d like to ___ an appointment with Dr Patel, please.',
      answers: ['make', 'do', 'take out', 'fix up'],
      explanation: 'Make (or book) an appointment.',
      topic: 'doctor',
    },
  ]),

  ...choices(money, 'cloze', [
    {
      prompt: 'Keep the ___ in case you need to return the jacket.',
      answers: ['receipt', 'recipe', 'ticket', 'prescription'],
      explanation: 'Receipt = scontrino, ricevuta.',
      topic: 'shopping',
    },
    {
      prompt: 'This jumper doesn’t fit. Can I get a ___?',
      answers: ['refund', 'payback', 'return money', 'reimburse'],
      explanation: 'A refund = un rimborso.',
      topic: 'shopping',
    },
    {
      prompt: 'Sorry, I haven’t got any ___. Can I pay by card?',
      answers: ['cash', 'coins money', 'currency', 'bank'],
      explanation: 'Cash = contanti.',
      topic: 'paying',
    },
    {
      prompt: 'Is service ___ in the price, or should I leave a tip?',
      answers: ['included', 'inclusive of', 'contained', 'comprised'],
      explanation: 'Service included = servizio compreso.',
      topic: 'restaurant',
    },
    {
      prompt: 'The electricity ___ was really high this month.',
      answers: ['bill', 'count', 'invoice of light', 'receipt'],
      explanation: 'A bill = una bolletta.',
      topic: 'home',
    },
    {
      prompt: 'These boots were on ___, 40% off!',
      answers: ['sale', 'offer of', 'discount day', 'sell'],
      explanation: 'On sale = in saldo.',
      topic: 'shopping',
    },
    {
      prompt: 'I’m trying to ___ money for a holiday.',
      answers: ['save', 'keep up', 'spare up', 'collect up'],
      explanation: 'Save money = risparmiare.',
      topic: 'budget',
    },
    {
      prompt: 'Do you have ___ for a twenty-pound note?',
      answers: ['change', 'exchange', 'coins back', 'rest'],
      explanation: 'Change = resto / spiccioli.',
      topic: 'paying',
    },
  ]),

  ...choices(work, 'cloze', [
    {
      prompt: 'We need to finish the report before the ___ on Friday.',
      answers: ['deadline', 'expiry', 'last line', 'final date of'],
      explanation: 'Deadline = scadenza.',
      topic: 'deadlines',
    },
    {
      prompt: 'I’m working from home today, so I’ll ___ the meeting online.',
      answers: ['join', 'assist', 'enter in', 'participate'],
      explanation: 'Join a meeting/call. Participate needs "in".',
      topic: 'meetings',
    },
    {
      prompt: 'She got a ___ and now she manages a team of ten.',
      answers: ['promotion', 'promotion up', 'raise of level', 'career'],
      explanation: 'Get a promotion = essere promosso.',
      topic: 'career',
    },
    {
      prompt: 'Could you ___ me in on the email to the client?',
      answers: ['copy', 'put', 'add up', 'send'],
      explanation: 'Copy someone in = mettere in copia.',
      topic: 'email',
    },
    {
      prompt: 'I’m sorry, I’m really ___ this week. Can we talk on Monday?',
      answers: ['busy', 'occupied', 'engaged', 'full'],
      explanation: 'Busy = impegnato. Occupied is for rooms and toilets.',
      topic: 'schedule',
    },
    {
      prompt: 'Our new ___ started on Monday; she sits next to me.',
      answers: ['colleague', 'collaborator', 'college', 'companion'],
      explanation: 'Colleague = collega. College is a school.',
      topic: 'office',
    },
    {
      prompt: 'I asked my boss for a ___ because I’ve been here three years.',
      answers: ['pay rise', 'salary up', 'raising', 'more pay rise'],
      explanation: 'A pay rise (UK) / a raise (US) = un aumento.',
      topic: 'career',
    },
    {
      prompt: 'He’s on ___ leave until next month after the birth of his daughter.',
      answers: ['paternity', 'father', 'parent of', 'maternity'],
      explanation: 'Paternity leave = congedo di paternità.',
      topic: 'conditions',
      offset: 0.3,
    },
  ]),

  ...choices(character, 'cloze', [
    {
      prompt: 'My boss is very ___: she listens to everyone before deciding.',
      answers: ['open-minded', 'opened', 'open-handed', 'minded'],
      explanation: 'Open-minded = di mentalità aperta.',
      topic: 'personality',
    },
    {
      prompt: 'He never shares anything; he’s really ___.',
      answers: ['selfish', 'self', 'egoist', 'shy'],
      explanation: 'Selfish = egoista.',
      topic: 'personality',
    },
    {
      prompt: 'She doesn’t talk much at parties because she’s a bit ___.',
      answers: ['shy', 'timid of', 'quiet-minded', 'closed'],
      explanation: 'Shy = timido.',
      topic: 'personality',
    },
    {
      prompt: 'You can always count on Luca; he’s very ___.',
      answers: ['reliable', 'trusting', 'responsive', 'confident'],
      explanation: 'Reliable = affidabile.',
      topic: 'personality',
    },
    {
      prompt: 'My grandmother is very ___; she always says what she thinks.',
      answers: ['outspoken', 'outgoing', 'out of mind', 'spoken'],
      explanation: 'Outspoken = schietto. Outgoing = estroverso.',
      topic: 'personality',
    },
    {
      prompt: 'He gets angry very easily; he’s quite ___.',
      answers: ['short-tempered', 'short-minded', 'bad-humoured', 'nervous'],
      explanation: 'Short-tempered = irascibile.',
      topic: 'personality',
    },
    {
      prompt: 'Don’t be so ___! It was only a joke.',
      answers: ['touchy', 'sensible', 'touching', 'feeling'],
      explanation: 'Touchy = permaloso.',
      topic: 'personality',
    },
    {
      prompt: 'She’s very ___ and is always the first to try new things.',
      answers: ['adventurous', 'adventured', 'risky', 'venturing'],
      explanation: 'Adventurous = avventuroso, intraprendente.',
      topic: 'personality',
    },
  ]),

  ...choices(verbs, 'cloze', [
    {
      prompt: 'Can I ___ your pen for a second?',
      answers: ['borrow', 'lend', 'loan of', 'give'],
      explanation: 'Borrow = prendere in prestito. Lend = prestare.',
      topic: 'everyday',
    },
    {
      prompt: 'Could you ___ me some money until Friday?',
      answers: ['lend', 'borrow', 'loan from', 'take'],
      explanation: 'Lend someone something = prestare.',
      topic: 'money',
    },
    {
      prompt: 'Please ___ me to call the dentist tomorrow.',
      answers: ['remind', 'remember', 'recall', 'memorise'],
      explanation: 'Remind someone = ricordare a qualcuno.',
      topic: 'everyday',
    },
    {
      prompt: 'I can’t ___ a new car right now; they’re too expensive.',
      answers: ['afford', 'permit', 'allow me', 'pay up'],
      explanation: 'Can’t afford = non potersi permettere.',
      topic: 'money',
    },
    {
      prompt: 'I really ___ my family since I moved abroad.',
      answers: ['miss', 'lack', 'lose', 'want'],
      explanation: 'Miss someone = sentire la mancanza di qualcuno.',
      topic: 'feelings',
    },
    {
      prompt: 'It was hard, but I ___ to finish the race.',
      answers: ['managed', 'succeeded', 'arrived', 'reached'],
      explanation: 'Manage to + verb = riuscire a.',
      topic: 'sport',
    },
    {
      prompt: 'Don’t forget to ___ an umbrella when you come tonight.',
      answers: ['bring', 'take', 'carry on', 'get'],
      explanation: 'Bring = portare qui (verso chi parla). Take = portare via.',
      topic: 'plans',
    },
    {
      prompt: 'We ___ a flat near the centre; we don’t own it.',
      answers: ['rent', 'hire', 'loan', 'lease out'],
      explanation: 'Rent a flat = prendere in affitto.',
      topic: 'home',
    },
  ]),

  ...choices(collocations, 'cloze', [
    {
      prompt: 'Please ___ attention to the safety instructions.',
      answers: ['pay', 'make', 'give', 'do'],
      explanation: 'Pay attention = fare attenzione.',
      topic: 'travel',
    },
    {
      prompt: 'It was great meeting you. Let’s keep in ___!',
      answers: ['touch', 'contact of', 'connection', 'call'],
      explanation: 'Keep in touch = rimanere in contatto.',
      topic: 'social',
    },
    {
      prompt: 'We should ___ advantage of the good weather and go to the beach.',
      answers: ['take', 'make', 'get', 'have'],
      explanation: 'Take advantage of = approfittare di.',
      topic: 'free time',
    },
    {
      prompt: 'My parents ___ a small restaurant by the sea.',
      answers: ['run', 'lead', 'drive', 'conduct'],
      explanation: 'Run a business = gestire un’attività.',
      topic: 'work',
    },
    {
      prompt: 'Wear a coat or you’ll ___ a cold.',
      answers: ['catch', 'take', 'get on', 'hold'],
      explanation: 'Catch a cold = prendere il raffreddore.',
      topic: 'health',
    },
    {
      prompt: 'I can’t ___ up my mind between the two jobs.',
      answers: ['make', 'take', 'do', 'set'],
      explanation: 'Make up your mind = decidersi.',
      topic: 'career',
    },
    {
      prompt: 'Could you ___ an eye on my bag while I go to the toilet?',
      answers: ['keep', 'hold', 'put', 'take'],
      explanation: 'Keep an eye on = tenere d’occhio.',
      topic: 'travel',
    },
    {
      prompt: 'The meeting ___ place every Monday at nine.',
      answers: ['takes', 'has', 'makes', 'does'],
      explanation: 'Take place = avere luogo.',
      topic: 'work',
    },
  ]),
];

export const EVERYDAY_VOCAB_BANK: FoundationItemPack = {
  id: 'bank.everyday_vocab.v1',
  items,
};
