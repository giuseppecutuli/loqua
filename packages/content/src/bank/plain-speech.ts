import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';

// Plain-speech pack: saying things the short, direct way a proficient speaker would, instead of
// long word-for-word translations; the fixed chunks natives use daily; and the reduced forms of
// fast speech (gonna, lemme, didja) heard at natural speed.

export const PLAIN_SPEECH_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.prag.plain.concise',
    domain: 'pragmatics',
    level: 'B1',
    title: 'Say it simply',
    description: 'Replacing long, literal sentences with the short, direct version.',
  },
  {
    id: 'en.prag.plain.native_chunks',
    domain: 'pragmatics',
    level: 'A2',
    title: 'Everyday native chunks',
    description: 'Fixed short phrases such as it’s up to you, never mind, fair enough.',
  },
  {
    id: 'en.prag.plain.social_chat',
    domain: 'pragmatics',
    level: 'B1',
    title: 'Chatting at drinks and parties',
    description:
      'Reacting, showing interest and keeping small talk going: No way!, How come?, Tell me about it.',
  },
  {
    id: 'en.list.plain.social_chat',
    domain: 'listening',
    level: 'B1',
    title: 'Listening to casual chat',
    description:
      'Following friends chatting over drinks: stories, jokes, understatement and reactions.',
  },
  {
    id: 'en.list.plain.connected_speech',
    domain: 'listening',
    level: 'B1',
    title: 'Reduced forms in fast speech',
    description: 'gonna, wanna, gotta, lemme, gimme, didja, whaddya, kinda at natural speed.',
  },
];

const { concept, choices, rewrites, wordOrders, listening } = createPackBuilder({
  idPrefix: 'bank.plain',
  tag: 'plain_speech',
  register: 'casual',
  concepts: PLAIN_SPEECH_CONCEPTS,
});

const concise = concept('en.prag.plain.concise', 'concise');
const chunks = concept('en.prag.plain.native_chunks', 'chunks');
const connected = concept('en.list.plain.connected_speech', 'connected');
const social = concept('en.prag.plain.social_chat', 'social');
const socialListening = concept('en.list.plain.social_chat', 'social_listening');

const REPLY = 'What is the most natural reply?';

const SIMPLER = 'Say it more simply';

const items: FoundationItem[] = [
  ...choices(concise, 'reading_mcq', [
    {
      prompt: `${SIMPLER}: "I wanted to ask you if it is possible for you to send me the file."`,
      answers: [
        'Could you send me the file?',
        'I want to ask if is possible that you send me the file.',
        'Is it possible for you the sending of the file?',
        'I wanted to ask you about the possibility to send the file.',
      ],
      explanation: 'A short polite question does the job: Could you + verb?',
      topic: 'email',
    },
    {
      prompt: `${SIMPLER}: "In this moment I am in the situation of not having time."`,
      answers: [
        "I don't have time right now.",
        'In this moment I have not time.',
        'I am in a situation without time now.',
        'At this moment the time is not for me.',
      ],
      explanation:
        'Subject + verb + object: I don’t have time. "Right now" replaces "in this moment".',
      topic: 'everyday',
    },
    {
      prompt: `${SIMPLER}: "The reason for which I am writing is to say thank you."`,
      answers: [
        "I'm writing to say thank you.",
        'The reason of my writing is for thanking you.',
        'I write you for the reason to say thanks.',
        'For which I am writing, it is to thank.',
      ],
      explanation: 'I’m writing to + verb is the standard short opening.',
      topic: 'email',
    },
    {
      prompt: `${SIMPLER}: "I am of the opinion that the price is a little bit too high."`,
      answers: [
        "I think it's a bit expensive.",
        'In my opinion the price is a little bit too much high.',
        'I am of opinion that it costs too much high.',
        'My opinion is that the price is of a high level.',
      ],
      explanation: 'I think + simple adjective. Expensive replaces "the price is high".',
      topic: 'shopping',
    },
    {
      prompt: `${SIMPLER}: "There is the possibility that I arrive late."`,
      answers: [
        'I might be late.',
        'There is possibility that I arrive late.',
        'It is possible my arriving late.',
        'Maybe it can happen that I arrive in late.',
      ],
      explanation: 'Might = forse; it replaces "there is the possibility that".',
      topic: 'plans',
    },
    {
      prompt: `${SIMPLER}: "Is it a problem for you if I open the window?"`,
      answers: [
        'Do you mind if I open the window?',
        'Is a problem for you if I open the window?',
        'It is problematic if I open the window?',
        'Do you have problems for my opening of the window?',
      ],
      explanation: 'Do you mind if I…? is the natural way to ask permission.',
      topic: 'home',
    },
    {
      prompt: `${SIMPLER}: "Thank you very much for the time that you have dedicated to me."`,
      answers: [
        'Thanks for your time.',
        'Thank you for the time you dedicated me.',
        'Thanks for dedicating me your time very much.',
        'Thank you for having given to me your time.',
      ],
      explanation: '"Thanks for your time" is complete and natural, especially at work.',
      topic: 'work',
    },
    {
      prompt: `${SIMPLER}: "I didn't understand very well what you said, can you repeat it another time?"`,
      answers: [
        'Sorry, could you say that again?',
        'I not understood well, can you repeat another time?',
        'Can you repeat another time what you said, please?',
        'Repeat me again, I did not understand very well.',
      ],
      explanation:
        'Sorry, could you say that again? is short and polite. "Another time" means on another day.',
      topic: 'conversation',
    },
    {
      prompt: `${SIMPLER}: "We arrived to the decision of moving the meeting to next week."`,
      answers: [
        "We've moved the meeting to next week.",
        'We arrived to decide to move the meeting next week.',
        'The decision we arrived is moving the meeting.',
        'We have arrived at the moving of the meeting.',
      ],
      explanation: 'Say what happened with one verb: we’ve moved the meeting.',
      topic: 'work',
    },
    {
      prompt: `${SIMPLER}: "It was a thing that made me very, very happy."`,
      answers: [
        'It made me really happy.',
        'It was a thing that made me so much happy.',
        'It was a very happy thing for me, very.',
        'This thing it made me happy very much.',
      ],
      explanation: 'Drop "it was a thing that": start with the verb. Really = very, very.',
      topic: 'feelings',
    },
    {
      prompt: `${SIMPLER}: "I have the intention of going to the gym more often."`,
      answers: [
        "I'm going to go to the gym more.",
        'I have intention to go more often to the gym.',
        'My intention is the going more to the gym.',
        'I intend going to gym more often of now.',
      ],
      explanation: 'Going to + verb expresses a plan; no need for "the intention of".',
      topic: 'health',
    },
    {
      prompt: `${SIMPLER}: "At this moment I am not able to give you an answer."`,
      answers: [
        "I can't say yet.",
        'In this moment I am not able to give an answer to you.',
        'At this moment is not possible for me answering.',
        'I am not in the condition of answering you now.',
      ],
      explanation: 'Can’t + yet says "not now, maybe later" in three words.',
      topic: 'work',
      offset: 0.3,
    },
    {
      prompt: `${SIMPLER}: "In my company we are in a phase of big changes."`,
      answers: [
        'My company is changing a lot right now.',
        'In my company we are in a phase of big changes now.',
        'My company is in phase of changing big.',
        'We are in my company in a big change phase.',
      ],
      explanation: 'Use a verb (is changing) instead of a noun phrase (a phase of changes).',
      topic: 'work',
      offset: 0.3,
    },
    {
      prompt: `${SIMPLER}: "Do you have the possibility to call me later?"`,
      answers: [
        'Can you call me later?',
        'Do you have possibility of calling me later?',
        'Is there possibility you call me later?',
        'Have you the possibility to call me after?',
      ],
      explanation: '"Have the possibility to" is a translation; Can you…? is the English question.',
      topic: 'phone',
    },
  ]),
  ...rewrites(concise, 14, [
    {
      prompt: 'Make it shorter: "I am in agreement with you."',
      accepted: ['I agree.', 'I agree with you.'],
      explanation: 'Agree is the verb: no need for "be in agreement".',
      topic: 'opinions',
    },
    {
      prompt: 'Make it shorter: "It is not a problem at all, don\'t worry."',
      accepted: ['No problem.', 'No worries.', "That's fine.", "Don't worry.", "It's fine."],
      explanation: 'Two words are enough: No problem / No worries.',
      topic: 'everyday',
    },
    {
      prompt: 'Make it shorter: "At the present moment I am working from home."',
      accepted: [
        "I'm working from home at the moment.",
        "I'm working from home right now.",
        "I'm working from home now.",
        "Right now I'm working from home.",
        "At the moment I'm working from home.",
      ],
      explanation: 'At the moment / right now replace "at the present moment".',
      topic: 'work',
    },
    {
      prompt: 'Make it shorter: "I have the necessity to go to the toilet."',
      accepted: [
        'I need to go to the toilet.',
        'I need the toilet.',
        'I need to go to the bathroom.',
        'I need to use the toilet.',
        'I need to use the bathroom.',
      ],
      explanation: 'Need is the verb: I need to…',
      topic: 'everyday',
    },
    {
      prompt: 'Make it shorter: "It is a thing that I do every day."',
      accepted: ['I do it every day.'],
      explanation: 'Start with the subject and verb: I do it…',
      topic: 'routine',
    },
    {
      prompt: 'Make it shorter: "I would like to make you a question."',
      accepted: [
        'Can I ask you something?',
        'Can I ask you a question?',
        'Could I ask you something?',
        'Could I ask you a question?',
      ],
      explanation: 'In English you ask a question; you don’t make one.',
      topic: 'conversation',
    },
  ]),
  ...wordOrders(concise, 20, [
    {
      sentence: "Sorry, I'm running late.",
      hint: 'a quick message to a friend',
      explanation: 'Running late = in ritardo, said in four words.',
      topic: 'plans',
    },
    {
      sentence: 'Let me think about it.',
      hint: 'not deciding yet',
      explanation: 'Let me + verb is short and polite.',
      topic: 'conversation',
    },
    {
      sentence: 'Can I get back to you tomorrow?',
      hint: 'answering later',
      explanation: 'Get back to you = risponderti più tardi.',
      topic: 'work',
    },
    {
      sentence: 'That makes sense to me.',
      hint: 'showing you understand',
      explanation: 'Make sense = avere senso.',
      topic: 'conversation',
    },
  ]),

  ...choices(chunks, 'cloze', [
    {
      prompt: 'A colleague apologises for a tiny mistake. You say: "Don’t ___ about it."',
      answers: ['worry', 'mind', 'care', 'think'],
      explanation: 'Don’t worry about it = non preoccuparti.',
      topic: 'work',
    },
    {
      prompt: 'Your friend can’t decide where to eat. You say: "It’s ___ to you."',
      answers: ['up', 'down', 'on', 'for'],
      explanation: 'It’s up to you = decidi tu.',
      topic: 'food',
    },
    {
      prompt: 'You must leave quickly. You say: "Sorry, I’m in a ___."',
      answers: ['hurry', 'fast', 'quick', 'run'],
      explanation: 'I’m in a hurry = ho fretta. Never "I have hurry".',
      topic: 'everyday',
    },
    {
      prompt: 'You asked something, then realise it’s not important. You say: "___ mind."',
      answers: ['Never', 'No', 'Not', 'Nothing'],
      explanation: 'Never mind = lascia stare.',
      topic: 'conversation',
    },
    {
      prompt: 'A friend proposes pizza at eight. You agree: "Sounds ___!"',
      answers: ['good', 'well', 'nicely', 'greatly'],
      explanation: 'Sounds good! After sound, use an adjective, not an adverb.',
      topic: 'plans',
    },
    {
      prompt: 'You are leaving the office. You say: "Right, I’m ___. See you tomorrow!"',
      answers: ['off', 'out', 'away', 'gone'],
      explanation: 'I’m off = I’m leaving now.',
      topic: 'work',
    },
    {
      prompt: 'On the phone, you need a moment. You say: "Hang ___ a second."',
      answers: ['on', 'up', 'out', 'off'],
      explanation: 'Hang on = wait. Hang up = end the call.',
      topic: 'phone',
    },
    {
      prompt: 'Someone makes a good point against you. You accept it: "Fair ___."',
      answers: ['enough', 'point', 'right', 'okay'],
      explanation: 'Fair enough = giusto, hai ragione.',
      topic: 'opinions',
    },
    {
      prompt: 'A guest arrives at your home. You say: "Come in, make yourself at ___."',
      answers: ['home', 'house', 'ease', 'comfort'],
      explanation: 'Make yourself at home = fai come se fossi a casa tua.',
      topic: 'home',
    },
    {
      prompt: 'Someone says "Have a nice weekend!" You answer: "Thanks, same ___ you!"',
      answers: ['to', 'for', 'at', 'with'],
      explanation: 'Same to you = altrettanto.',
      topic: 'greetings',
    },
    {
      prompt: 'You will tell your friend later. You say: "I’ll ___ you know."',
      answers: ['let', 'make', 'have', 'give'],
      explanation: 'I’ll let you know = ti faccio sapere.',
      topic: 'plans',
    },
    {
      prompt: 'You can’t come to the party. You say: "Sorry, I can’t make ___ tonight."',
      answers: ['it', 'this', 'that', 'there'],
      explanation: 'Make it = riuscire a venire.',
      topic: 'social',
    },
    {
      prompt: 'Someone thanks you a lot for a small favour. You say: "It’s no big ___."',
      answers: ['deal', 'thing', 'matter', 'problem'],
      explanation: 'No big deal = niente di che.',
      topic: 'everyday',
    },
    {
      prompt: 'You offer food at your home: "Help ___ to some cake!"',
      answers: ['yourself', 'you', 'yours', 'self'],
      explanation: 'Help yourself = serviti pure.',
      topic: 'food',
    },
    {
      prompt: 'You see an old friend after years: "Long time no ___!"',
      answers: ['see', 'look', 'meet', 'saw'],
      explanation: 'Long time no see = quanto tempo!',
      topic: 'greetings',
    },
    {
      prompt: 'Your plan didn’t work, but you’ll try again. You say: "Oh well, ___ and learn."',
      answers: ['live', 'try', 'fail', 'go'],
      explanation: 'Live and learn = sbagliando s’impara.',
      topic: 'conversation',
      offset: 0.4,
    },
  ]),

  ...listening(connected, [
    {
      audio: "I gotta go, I'm gonna miss my train.",
      question: 'Leaving a café: what does the speaker mean?',
      answers: [
        'I have to leave now or I will miss my train.',
        'I want to take a train later.',
        'I missed my train.',
        'I am going to drive.',
      ],
      explanation: 'Gotta = have got to; gonna = going to.',
      topic: 'travel',
    },
    {
      audio: "Lemme check and I'll get back to ya.",
      question: 'What will the speaker do?',
      answers: [
        'Check and reply later',
        'Call you right now',
        'Ask you to check',
        'Forget about it',
      ],
      explanation: 'Lemme = let me; ya = you.',
      topic: 'work',
    },
    {
      audio: 'Whaddya wanna do tonight?',
      question: 'What is the speaker asking?',
      answers: [
        'What do you want to do tonight?',
        'What did you do last night?',
        'Where do you want to go tomorrow?',
        'Why do you want to go out?',
      ],
      explanation: 'Whaddya = what do you; wanna = want to.',
      topic: 'plans',
    },
    {
      audio: 'Didja get my message this morning?',
      question: 'What is the speaker asking about the message?',
      answers: [
        'Did you receive my message?',
        'Did you send me a message?',
        'Can you send a message?',
        'Do you get many messages?',
      ],
      explanation: 'Didja = did you.',
      topic: 'phone',
    },
    {
      audio: "I kinda like it, but it's a bit pricey.",
      question: 'What does the speaker think?',
      answers: [
        'They quite like it, but it is a little expensive.',
        'They love it and it is cheap.',
        'They do not like it at all.',
        'They think it is too small.',
      ],
      explanation: 'Kinda = kind of, a bit; pricey = expensive.',
      topic: 'shopping',
    },
    {
      audio: "Gimme a sec, I'm nearly done.",
      question: 'At the desk: what does the speaker want?',
      answers: ['A moment to finish', 'Help with the work', 'Something to eat', 'To stop working'],
      explanation: 'Gimme = give me; a sec = a second.',
      topic: 'work',
    },
    {
      audio: 'We oughta leave now if we wanna get a seat.',
      question: 'Before a concert: what does the speaker suggest?',
      answers: [
        'Leaving now to get a seat',
        'Staying until the end',
        'Booking seats online',
        'Standing at the back',
      ],
      explanation: 'Oughta = ought to (should); wanna = want to.',
      topic: 'social',
    },
    {
      audio: "D'you know what I mean?",
      question: 'Why does the speaker say this?',
      answers: [
        'To check that you understand',
        'To ask you a new question',
        'To say goodbye',
        'To ask for directions',
      ],
      explanation: 'D’you = do you. A common check at the end of an explanation.',
      topic: 'conversation',
    },
    {
      audio: "It's gonna rain later, innit?",
      question: 'Looking at the sky: what is the speaker doing?',
      answers: [
        'Saying it will rain and asking you to agree',
        'Asking if it rained earlier',
        'Saying it will be sunny',
        'Inviting you out',
      ],
      explanation: 'Innit = isn’t it, a tag asking for agreement (British).',
      topic: 'weather',
      offset: 0.3,
    },
    {
      audio: "I dunno, I've gotta think about it.",
      question: 'What is the speaker’s answer?',
      answers: [
        'Not sure yet, they need time',
        'A clear yes',
        'A clear no',
        'They have already decided',
      ],
      explanation: 'Dunno = don’t know; gotta = have to.',
      topic: 'plans',
    },
  ]),
];

items.push(
  ...choices(social, 'reading_mcq', [
    {
      prompt: `${REPLY} "I've just got back from three weeks in Japan."`,
      answers: [
        'No way! How was it?',
        'Yes, it is a country.',
        'I am agree.',
        'Very good for you.',
      ],
      explanation: 'React with interest, then ask a follow-up question.',
      topic: 'travel',
    },
    {
      prompt: `${REPLY} "I'm exhausted, this week has been crazy."`,
      answers: [
        'Tell me about it! Mine too.',
        'Tell me it, please.',
        'Why you are tired?',
        'It is not my problem.',
      ],
      explanation: '"Tell me about it" = I know exactly what you mean.',
      topic: 'work',
    },
    {
      prompt: `${REPLY} "I've decided to quit my job."`,
      answers: ['Really? How come?', 'Why you decided this?', 'OK. Good.', 'And so?'],
      explanation: 'How come? = why? It sounds curious, not judging.',
      topic: 'work',
    },
    {
      prompt: `${REPLY} "We got completely lost on the way here!"`,
      answers: [
        'Oh no! What happened?',
        'You are lost people.',
        'It is your fault.',
        'Where is here?',
      ],
      explanation: 'Show sympathy, then invite the story.',
      topic: 'social',
    },
    {
      prompt: `${REPLY} "I'm thinking of getting a dog."`,
      answers: [
        'Oh, nice! What kind of dog?',
        'Dogs are animals.',
        'I am thinking also.',
        'You must think well.',
      ],
      explanation: 'React positively and ask a specific follow-up.',
      topic: 'animals',
    },
    {
      prompt: 'At drinks, the conversation stops. What is a natural way to restart it?',
      answers: [
        'So, have you been up to anything fun lately?',
        'Now we must talk about something.',
        'Tell me your life.',
        'Why nobody speaks?',
      ],
      explanation: 'An open, light question: up to anything fun lately?',
      topic: 'social',
    },
    {
      prompt: 'You want to leave the party politely. What do you say?',
      answers: [
        "Right, I'd better head off. It was great to meet you!",
        'Now I go away from here.',
        'I finished, bye.',
        'The party is finished for me.',
      ],
      explanation: "I'd better head off = I should leave now (polite and natural).",
      topic: 'social',
    },
    {
      prompt: `${REPLY} "Sorry, I've forgotten your name already!"`,
      answers: [
        "Don't worry, it's Giulia!",
        'You have bad memory.',
        'My name is important.',
        'It is not good.',
      ],
      explanation: 'Keep it light and simply repeat your name.',
      topic: 'social',
    },
  ]),
  ...listening(socialListening, [
    {
      audio:
        'A: How was the wedding? B: Well, the food was great, but the speeches went on forever.',
      question: 'At drinks: what did B think of the wedding?',
      answers: [
        'Good food, but the speeches were too long.',
        'Everything was perfect.',
        'The food was bad.',
        'There were no speeches.',
      ],
      explanation: '"Went on forever" = were far too long.',
      topic: 'social',
    },
    {
      audio: "A: Fancy another one? B: Go on then, just a small one. I'm driving.",
      question: 'Does B want another drink?',
      answers: [
        'Yes, but only a small one.',
        'No, not at all.',
        'Yes, a big one.',
        'B is ordering food instead.',
      ],
      explanation: '"Go on then" accepts an offer; "just a small one" limits it.',
      topic: 'drinks',
    },
    {
      audio: 'A: Have you met Tom? B: Only briefly. He seems nice, if a bit quiet.',
      question: 'What does B think of Tom?',
      answers: ['Nice, but a little quiet', 'Loud and funny', 'Rude', 'B has never seen Tom'],
      explanation: '"If a bit quiet" adds a small reservation.',
      topic: 'people',
    },
    {
      audio:
        "A: I tried that new sushi place last night. B: And? A: Let's just say I won't be going back.",
      question: 'What did A think of the sushi place?',
      answers: ['A did not like it.', 'A loved it.', 'A did not go.', 'A will go back tomorrow.'],
      explanation: '"Let\'s just say I won\'t be going back" is a polite way to say it was bad.',
      topic: 'food',
    },
    {
      audio:
        "A: You'll never guess who I bumped into today. B: Go on, who? A: Our old maths teacher!",
      question: 'What happened to A today?',
      answers: [
        'A met their old teacher by chance.',
        'A had a maths lesson.',
        'A hit someone with their car.',
        'A called an old friend.',
      ],
      explanation: 'Bump into someone = meet them by chance.',
      topic: 'friends',
    },
    {
      audio:
        "A: Are you coming to Jess's on Saturday? B: I'd love to, but I've got family stuff. Next time for sure.",
      question: "Is B going to Jess's on Saturday?",
      answers: [
        'No, B has family plans.',
        'Yes, definitely.',
        'B has not decided.',
        'B is organising it.',
      ],
      explanation: '"I\'d love to, but…" is a polite no.',
      topic: 'plans',
    },
  ]),
);

export const PLAIN_SPEECH_BANK: FoundationItemPack = {
  id: 'bank.plain_speech.v1',
  items,
};
