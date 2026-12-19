import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';

// Real-life listening pack: short audio (TTS) for the situations a learner meets first when
// using the language: prices and times, transport, voice messages, meetings, opinions, radio,
// and fast connected speech. Dictations avoid numbers so typed digits and words never clash.

export const LISTENING_LIFE_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.list.life.numbers_times',
    domain: 'listening',
    level: 'A1',
    title: 'Prices, times and numbers',
    description: 'Catching prices, opening times, dates and quantities in short exchanges.',
  },
  {
    id: 'en.list.life.transport',
    domain: 'listening',
    level: 'A2',
    title: 'Transport and directions',
    description: 'Station announcements, delays, platform changes and simple directions.',
  },
  {
    id: 'en.list.life.messages',
    domain: 'listening',
    level: 'A2',
    title: 'Voice messages',
    description: 'Understanding the purpose and key details of a short voice message.',
  },
  {
    id: 'en.list.life.work',
    domain: 'listening',
    level: 'B1',
    title: 'Work conversations',
    description: 'Meetings, deadlines, requests and changes of plan at work.',
  },
  {
    id: 'en.list.life.opinions',
    domain: 'listening',
    level: 'B1',
    title: 'Opinions and reviews',
    description: 'Telling whether a speaker liked something and why.',
  },
  {
    id: 'en.list.life.radio',
    domain: 'listening',
    level: 'B2',
    title: 'Radio and podcasts',
    description: 'The main point and the speaker’s attitude in short broadcast segments.',
  },
  {
    id: 'en.list.life.fast_speech',
    domain: 'listening',
    level: 'C1',
    title: 'Fast connected speech',
    description: 'Reduced forms, dropped words and implied meaning in fast informal speech.',
  },
];

const { concept, listening, dictations } = createPackBuilder({
  idPrefix: 'bank.listen',
  tag: 'listening_life',
  register: 'neutral',
  concepts: LISTENING_LIFE_CONCEPTS,
});

const numbers = concept('en.list.life.numbers_times', 'numbers');
const transport = concept('en.list.life.transport', 'transport');
const messages = concept('en.list.life.messages', 'messages');
const work = concept('en.list.life.work', 'work');
const opinions = concept('en.list.life.opinions', 'opinions');
const radio = concept('en.list.life.radio', 'radio');
const fastSpeech = concept('en.list.life.fast_speech', 'fast');

const items: FoundationItem[] = [
  ...listening(numbers, [
    {
      audio: 'That’s two coffees and a muffin. That comes to seven fifty, please.',
      question: 'At the café: how much does the customer pay?',
      answers: ['£7.50', '£2.50', '£17.50', '£7.15'],
      explanation: '"Seven fifty" means seven pounds fifty.',
      topic: 'café',
    },
    {
      audio: 'The museum is open from nine thirty to five, but it’s closed on Mondays.',
      question: 'When is the museum closed?',
      answers: ['On Mondays', 'At nine thirty', 'On Fridays', 'After three'],
      explanation: 'The speaker says it is closed on Mondays.',
      topic: 'travel',
    },
    {
      audio: 'Your table is booked for Saturday the fourteenth at eight o’clock, for four people.',
      question: 'How many people is the restaurant booking for?',
      answers: ['Four', 'Eight', 'Fourteen', 'Two'],
      explanation: 'Eight is the time, fourteenth is the date, four is the number of people.',
      topic: 'restaurant',
    },
    {
      audio: 'These shoes were eighty pounds, but today they’re half price.',
      question: 'How much are the shoes today?',
      answers: ['£40', '£80', '£18', '£60'],
      explanation: 'Half of eighty is forty.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      audio: 'My number is oh seven seven, double four, five one, nine eight two.',
      question: 'Which phone number do you hear?',
      answers: ['077 44 51 982', '077 4 51 982', '070 44 51 982', '077 44 15 982'],
      explanation: '"Oh" is zero and "double four" is 44.',
      topic: 'phone',
      offset: 0.4,
    },
    {
      audio: 'The next tour starts at a quarter past eleven, so you have about twenty minutes.',
      question: 'What time does the next tour start?',
      answers: ['11:15', '11:45', '10:45', '11:20'],
      explanation: '"A quarter past eleven" is 11:15.',
      topic: 'travel',
      offset: 0.3,
    },
    {
      audio: 'Could I have three apples and half a kilo of tomatoes, please?',
      question: 'What does the customer ask for?',
      answers: [
        'Three apples and half a kilo of tomatoes',
        'Half a kilo of apples and three tomatoes',
        'Three kilos of tomatoes',
        'Two apples and some tomatoes',
      ],
      explanation: 'Three apples; half a kilo of tomatoes.',
      topic: 'shopping',
    },
    {
      audio: 'Check-out is at eleven, and breakfast is served until ten thirty.',
      question: 'Until what time can you have breakfast?',
      answers: ['10:30', '11:00', '10:00', '11:30'],
      explanation: 'Breakfast until ten thirty; check-out at eleven.',
      topic: 'hotel',
    },
  ]),
  ...dictations(numbers, 8, [
    {
      sentence: 'Can I pay by card?',
      hint: 'paying in a shop',
      explanation: 'Pay by card, pay in cash.',
      topic: 'shopping',
    },
    {
      sentence: 'How much is a return ticket?',
      hint: 'at the ticket office',
      explanation: 'A return ticket goes there and back.',
      topic: 'travel',
    },
    {
      sentence: 'What time do you close today?',
      hint: 'asking a shop assistant',
      explanation: 'Question with do: What time do you close?',
      topic: 'shopping',
    },
  ]),

  ...listening(transport, [
    {
      audio:
        'The train to Manchester is now leaving from platform six, not platform two. Platform six.',
      question: 'Which platform does the Manchester train leave from?',
      answers: ['Platform six', 'Platform two', 'Platform eight', 'Platform sixteen'],
      explanation: 'The announcement corrects the platform: six, not two.',
      topic: 'train',
    },
    {
      audio:
        'We’re sorry to announce that the 10:20 to Brighton is delayed by approximately fifteen minutes.',
      question: 'What is the problem with the Brighton train?',
      answers: [
        'It is about fifteen minutes late.',
        'It is cancelled.',
        'It leaves earlier.',
        'It is full.',
      ],
      explanation: '"Delayed by approximately fifteen minutes" means about fifteen minutes late.',
      topic: 'train',
    },
    {
      audio: 'Go straight on, take the second left, and the pharmacy is opposite the bank.',
      question: 'Following the directions, where is the pharmacy?',
      answers: ['Opposite the bank', 'Next to the bank', 'Behind the bank', 'On the first left'],
      explanation: 'Opposite = di fronte.',
      topic: 'directions',
    },
    {
      audio:
        'This bus doesn’t stop at the airport. You need the number forty-two from the next stop.',
      question: 'What should the passenger do?',
      answers: [
        'Take the number 42 from the next stop',
        'Stay on this bus to the airport',
        'Walk to the airport',
        'Take a taxi from here',
      ],
      explanation: 'This bus does not go to the airport; the 42 does.',
      topic: 'bus',
    },
    {
      audio:
        'Passengers for flight BA two-one-seven, please go to gate twelve. Boarding will start in ten minutes.',
      question: 'When does boarding start?',
      answers: ['In ten minutes', 'In twelve minutes', 'Now', 'In twenty minutes'],
      explanation: 'Gate twelve; boarding in ten minutes.',
      topic: 'airport',
    },
    {
      audio: 'It’s about a ten-minute walk, or you can take the tram. It’s just two stops.',
      question: 'How far is it by tram?',
      answers: ['Two stops', 'Ten stops', 'Ten minutes by tram', 'It is not possible by tram'],
      explanation: 'Ten minutes is the walk; the tram is two stops.',
      topic: 'directions',
    },
    {
      audio: 'Please mind the gap between the train and the platform.',
      question: 'What is the announcement asking passengers to do?',
      answers: [
        'Be careful of the space when getting off',
        'Wait behind the yellow line',
        'Keep their bags with them',
        'Show their tickets',
      ],
      explanation: '"Mind the gap" means be careful of the space between train and platform.',
      topic: 'train',
      offset: 0.3,
    },
    {
      audio: 'Turn left at the traffic lights, then keep going until you see the roundabout.',
      question: 'What do you do at the traffic lights?',
      answers: ['Turn left', 'Turn right', 'Go straight on', 'Stop and wait'],
      explanation: 'Left at the traffic lights, then on to the roundabout.',
      topic: 'directions',
    },
  ]),
  ...dictations(transport, 8, [
    {
      sentence: 'Does this train stop at the airport?',
      hint: 'checking on the platform',
      explanation: 'Question with does: Does this train stop…?',
      topic: 'train',
    },
    {
      sentence: 'Excuse me, how do I get to the city centre?',
      hint: 'asking for directions',
      explanation: 'How do I get to… is the most common way to ask the way.',
      topic: 'directions',
    },
    {
      sentence: 'The last bus leaves at midnight.',
      hint: 'planning a night out',
      explanation: 'The last bus = l’ultimo autobus.',
      topic: 'bus',
    },
  ]),

  ...listening(messages, [
    {
      audio:
        'Hi, it’s Laura. I’m running a bit late, the traffic is terrible. Can you order for me? Just a salad. Thanks!',
      question: 'Why is Laura calling?',
      answers: [
        'She will be late and wants you to order for her.',
        'She wants to cancel lunch.',
        'She wants to change the restaurant.',
        'She has already ordered.',
      ],
      explanation: '"Running late" and "can you order for me".',
      topic: 'friends',
    },
    {
      audio:
        'Hello, this is the dental clinic. We need to move your appointment from Tuesday to Thursday at the same time. Please call us back.',
      question: 'What has changed?',
      answers: [
        'The day of the appointment',
        'The time of the appointment',
        'The dentist',
        'The address',
      ],
      explanation: 'Tuesday becomes Thursday, at the same time.',
      topic: 'health',
    },
    {
      audio:
        'Hey, it’s me. I’ve left my keys at home and I’m stuck outside. Are you back soon? Call me.',
      question: 'What is the speaker’s problem?',
      answers: [
        'They can’t get into the house.',
        'They lost their phone.',
        'They missed the bus.',
        'They are stuck in traffic.',
      ],
      explanation: 'Keys at home + stuck outside = cannot get in.',
      topic: 'home',
    },
    {
      audio:
        'Hi Marco, it’s Sam from work. Tomorrow’s meeting is cancelled, so you can start later if you want.',
      question: 'What can Marco do tomorrow?',
      answers: ['Start work later', 'Leave early', 'Work from home', 'Skip work'],
      explanation: 'The meeting is cancelled, so he can start later.',
      topic: 'work',
    },
    {
      audio:
        'Hello, your parcel couldn’t be delivered today because nobody was home. We’ll try again tomorrow between nine and one.',
      question: 'When will they try to deliver again?',
      answers: ['Tomorrow morning', 'This evening', 'Next week', 'Tomorrow evening'],
      explanation: 'Between nine and one tomorrow is the morning.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      audio:
        'Hi, it’s Mum. Nothing urgent, I just wanted to know if you’re coming for dinner on Sunday. Let me know.',
      question: 'Does the caller need an answer immediately?',
      answers: [
        'No, it is not urgent.',
        'Yes, it is an emergency.',
        'Yes, before dinner today.',
        'No, she has already decided.',
      ],
      explanation: '"Nothing urgent" and "let me know".',
      topic: 'family',
    },
  ]),
  ...dictations(messages, 6, [
    {
      sentence: 'Sorry I missed your call, I was driving.',
      hint: 'returning a call',
      explanation: 'Missed your call = non ho risposto alla tua chiamata.',
      topic: 'phone',
    },
    {
      sentence: 'Can you call me back when you get this?',
      hint: 'end of a voice message',
      explanation: 'Call back = richiamare.',
      topic: 'phone',
    },
    {
      sentence: 'I just wanted to check that everything is fine.',
      hint: 'a friendly message',
      explanation: 'I just wanted to… softens the reason for calling.',
      topic: 'friends',
    },
  ]),

  ...listening(work, [
    {
      audio:
        'Can we push the deadline to Friday? The client sent the final data only this morning.',
      question: 'What does the speaker want?',
      answers: ['More time for the project', 'A new client', 'An earlier meeting', 'More data'],
      explanation: 'Push the deadline = postpone it.',
      topic: 'deadlines',
    },
    {
      audio:
        'Let’s keep this short. I just need a quick update from each of you, and then you can get back to work.',
      question: 'What kind of meeting is it?',
      answers: [
        'A short update meeting',
        'A long training day',
        'A job interview',
        'A client presentation',
      ],
      explanation: '"Keep this short" and "a quick update".',
      topic: 'meetings',
    },
    {
      audio: 'I’m afraid I can’t make it to the call at three. Could we do half past four instead?',
      question: 'What does the speaker suggest?',
      answers: [
        'Moving the call to 4:30',
        'Cancelling the call',
        'Starting at 3:00',
        'Meeting in person',
      ],
      explanation: '"Can’t make it" = cannot come; "instead" introduces the new time.',
      topic: 'meetings',
    },
    {
      audio:
        'Sales went up in the spring, but they dropped again over the summer, so overall the year is flat.',
      question: 'How were sales for the whole year?',
      answers: ['About the same as before', 'Much higher', 'Much lower', 'Not measured yet'],
      explanation: 'Flat = no real change overall.',
      topic: 'results',
      offset: 0.4,
    },
    {
      audio:
        'Could you send me the slides before the meeting? I’d like to have a look at them first.',
      question: 'What does the speaker ask for?',
      answers: [
        'The slides before the meeting',
        'A summary after the meeting',
        'A new meeting room',
        'Help with the slides',
      ],
      explanation: 'Before the meeting, to look at them first.',
      topic: 'meetings',
    },
    {
      audio:
        'The new system is great in theory, but half the team still doesn’t know how to use it.',
      question: 'What is the problem with the new system?',
      answers: [
        'Many people need training to use it.',
        'It is too expensive.',
        'It does not work at all.',
        'Nobody likes the design.',
      ],
      explanation: '"Doesn’t know how to use it" means the team needs training.',
      topic: 'tools',
    },
  ]),
  ...dictations(work, 6, [
    {
      sentence: 'I will get back to you by the end of the day.',
      hint: 'promising a reply by email',
      explanation: 'Get back to someone = rispondere più tardi.',
      topic: 'email',
    },
    {
      sentence: 'Could you share your screen, please?',
      hint: 'during a video call',
      explanation: 'Share your screen = condividere lo schermo.',
      topic: 'meetings',
    },
    {
      sentence: 'Let me know if you have any questions.',
      hint: 'closing a meeting',
      explanation: 'Let me know = fammi sapere.',
      topic: 'meetings',
    },
  ]),

  ...listening(opinions, [
    {
      audio: 'The food was amazing, but honestly the service was so slow that we nearly left.',
      question: 'What did the speaker think of the restaurant?',
      answers: [
        'Great food, poor service',
        'Poor food, great service',
        'Everything was perfect',
        'They left before eating',
      ],
      explanation: '"But" introduces the negative point: slow service.',
      topic: 'restaurant',
    },
    {
      audio: 'I expected to hate the film, to be honest, but it really grew on me.',
      question: 'How did the speaker feel about the film in the end?',
      answers: [
        'They liked it more and more.',
        'They hated it.',
        'They left early.',
        'They found it boring.',
      ],
      explanation: '"It grew on me" means I started to like it.',
      topic: 'films',
    },
    {
      audio: 'The hotel was fine. Nothing special, but clean and close to everything.',
      question: 'What is the speaker’s opinion of the hotel?',
      answers: [
        'It was OK and well located.',
        'It was excellent.',
        'It was dirty.',
        'It was far from the centre.',
      ],
      explanation: '"Fine, nothing special" = OK; "close to everything" = good location.',
      topic: 'hotel',
    },
    {
      audio: 'For the price, I wouldn’t buy it again. It broke after a month.',
      question: 'Would the speaker recommend the product?',
      answers: [
        'No, it broke too soon.',
        'Yes, it is cheap.',
        'Yes, it is very strong.',
        'They have not used it.',
      ],
      explanation: '"I wouldn’t buy it again" is a clear no.',
      topic: 'shopping',
    },
    {
      audio: 'It’s not my cup of tea, but I can see why people love it.',
      question: 'Does the speaker personally like it?',
      answers: [
        'No, but they understand why others do.',
        'Yes, very much.',
        'Yes, it is their favourite drink.',
        'No, and they think nobody likes it.',
      ],
      explanation: '"Not my cup of tea" = not something I like.',
      topic: 'music',
      offset: 0.4,
    },
    {
      audio: 'The book starts slowly, but stick with it, the last hundred pages are brilliant.',
      question: 'What advice does the speaker give?',
      answers: [
        'Keep reading even if the start is slow.',
        'Read only the last hundred pages.',
        'Don’t read it.',
        'Read it quickly.',
      ],
      explanation: '"Stick with it" = don’t give up.',
      topic: 'books',
    },
  ]),
  ...dictations(opinions, 6, [
    {
      sentence: 'It was much better than I expected.',
      hint: 'a positive surprise',
      explanation: 'Better than I expected = meglio del previsto.',
      topic: 'films',
    },
    {
      sentence: 'To be honest, I found it a bit boring.',
      hint: 'a polite negative opinion',
      explanation: 'To be honest softens a negative opinion.',
      topic: 'books',
    },
    {
      sentence: 'I would definitely go back there.',
      hint: 'recommending a place',
      explanation: 'Definitely = sicuramente.',
      topic: 'restaurant',
    },
  ]),

  ...listening(radio, [
    {
      audio:
        'More and more people are working four days a week. Supporters say it improves wellbeing; critics worry about costs for small businesses.',
      question: 'What is the segment mainly about?',
      answers: [
        'The debate about a four-day working week',
        'Small businesses closing',
        'How to improve your wellbeing at home',
        'A new law banning overtime',
      ],
      explanation: 'It presents supporters and critics of the four-day week.',
      topic: 'work',
    },
    {
      audio:
        'Tonight’s storm is expected to ease by the morning, although some trains may still run late during rush hour.',
      question: 'What may still happen tomorrow morning?',
      answers: ['Some train delays', 'A stronger storm', 'Schools closing', 'No trains at all'],
      explanation: '"Although some trains may still run late."',
      topic: 'weather',
    },
    {
      audio:
        'Our guest today spent a year living without a smartphone. She says the first month was hard, but now she can’t imagine going back.',
      question: 'How does the guest feel about life without a smartphone now?',
      answers: [
        'She prefers it.',
        'She regrets it.',
        'She found it hard all year.',
        'She has bought a new phone.',
      ],
      explanation: '"Can’t imagine going back" means she prefers her new life.',
      topic: 'technology',
    },
    {
      audio:
        'The city has finally approved the new cycle lanes, a plan that was first proposed nearly ten years ago.',
      question: 'What does “finally” suggest?',
      answers: [
        'The decision took a long time.',
        'The plan was rejected.',
        'The lanes are already built.',
        'Nobody wanted the plan.',
      ],
      explanation: 'Finally + "nearly ten years ago" shows a long wait.',
      topic: 'city',
      offset: 0.3,
    },
    {
      audio:
        'Critics have called the album safe and predictable, yet it’s already the most streamed record of the year.',
      question: 'What contrast does the presenter point out?',
      answers: [
        'Critics are unimpressed, but listeners love it.',
        'Critics love it, but nobody listens.',
        'It is both new and risky.',
        'It was released last year.',
      ],
      explanation: '"Yet" introduces the contrast with its popularity.',
      topic: 'music',
      offset: 0.4,
    },
    {
      audio:
        'Experts say that if you want to remember new words, short daily practice works far better than one long session a week.',
      question: 'What do the experts recommend?',
      answers: [
        'A little practice every day',
        'One long session a week',
        'Studying only before exams',
        'Learning lists by heart',
      ],
      explanation: '"Short daily practice works far better."',
      topic: 'learning',
    },
  ]),
  ...dictations(radio, 6, [
    {
      sentence: 'The government has announced new measures to reduce traffic.',
      hint: 'a news headline',
      explanation: 'Measures = misure, provvedimenti.',
      topic: 'news',
    },
    {
      sentence: 'Joining us in the studio today is a well-known chef.',
      hint: 'introducing a guest',
      explanation: 'Inversion for style: Joining us… is…',
      topic: 'radio',
    },
    {
      sentence: 'After the break, we will look at the weather for the weekend.',
      hint: 'before an ad break',
      explanation: 'After the break = dopo la pubblicità.',
      topic: 'radio',
    },
  ]),

  ...listening(fastSpeech, [
    {
      audio: 'I’m gonna grab a coffee. D’you want one?',
      question: 'What is the speaker offering?',
      answers: ['To get you a coffee', 'To pay for lunch', 'To go home', 'To make dinner'],
      explanation: '"Gonna" = going to; "D’you want one?" = Do you want one?',
      topic: 'office',
    },
    {
      audio: 'Dunno, mate. Could be ages before they fix it.',
      question: 'What does the speaker think about the repair?',
      answers: [
        'They are not sure, and it may take a long time.',
        'It will be fixed soon.',
        'They will fix it themselves.',
        'It is already fixed.',
      ],
      explanation: '"Dunno" = I don’t know; "ages" = a long time.',
      topic: 'everyday',
    },
    {
      audio: 'Well, it’s not exactly what I had in mind, put it that way.',
      question: 'How does the speaker feel?',
      answers: [
        'Disappointed, said politely',
        'Delighted',
        'Confused about the plan',
        'Angry and shouting',
      ],
      explanation: 'Understatement: "not exactly what I had in mind" signals disappointment.',
      topic: 'opinions',
    },
    {
      audio: 'You coming tonight or what? Thought you said you were up for it.',
      question: 'What does the speaker want to know?',
      answers: [
        'Whether you are still coming tonight',
        'What time it starts',
        'Where the place is',
        'Who else is coming',
      ],
      explanation: 'Dropped "Are": (Are) you coming? "Up for it" = keen to do it.',
      topic: 'social',
    },
    {
      audio: 'I could’ve sworn I left it on the table. Must’ve been someone else.',
      question: 'What does the speaker believe?',
      answers: [
        'Someone else moved it.',
        'They never had it.',
        'They put it in a bag.',
        'It is still on the table.',
      ],
      explanation: '"Must’ve been someone else" = someone else probably moved it.',
      topic: 'everyday',
      offset: 0.3,
    },
    {
      audio: 'Yeah, no, I get what you’re saying, but we’ve kinda tried that already.',
      question: 'What is the speaker’s position?',
      answers: [
        'They understand, but the idea has already been tried.',
        'They totally agree and want to try it.',
        'They did not understand the idea.',
        'They have never heard the idea.',
      ],
      explanation: '"Yeah, no" acknowledges, then rejects; "kinda" = kind of.',
      topic: 'work',
      offset: 0.3,
    },
  ]),
  ...dictations(fastSpeech, 6, [
    {
      sentence: 'I should have told you earlier.',
      hint: 'heard as "should’ve"',
      explanation: 'In fast speech should have sounds like "should’ve".',
      topic: 'apology',
    },
    {
      sentence: 'What are you going to do about it?',
      hint: 'heard as "whatcha gonna"',
      explanation: '"Whatcha gonna" = what are you going to.',
      topic: 'conversation',
    },
    {
      sentence: 'Do you want to get something to eat?',
      hint: 'heard as "wanna"',
      explanation: '"Wanna" = want to.',
      topic: 'food',
    },
  ]),
];

export const LISTENING_LIFE_BANK: FoundationItemPack = {
  id: 'bank.listening_life.v1',
  items,
};
