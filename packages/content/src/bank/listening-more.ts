import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { LISTENING_LIFE_CONCEPTS } from './listening-life.js';

// Second real-life listening pack: natural, native-style audio with fillers, contractions and
// indirect answers, plus casual chat over drinks, where meaning often sits in tone and
// understatement rather than in the literal words.

export const LISTENING_MORE_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.list.life.small_talk',
    domain: 'listening',
    level: 'B1',
    title: 'Casual chat and small talk',
    description:
      'Following relaxed chat between friends or colleagues: news, plans, reactions and hints.',
  },
];

const { concept, listening } = createPackBuilder({
  idPrefix: 'bank.listen2',
  tag: 'listening_life',
  register: 'neutral',
  concepts: [...LISTENING_LIFE_CONCEPTS, ...LISTENING_MORE_CONCEPTS],
});

const numbers = concept('en.list.life.numbers_times', 'numbers');
const transport = concept('en.list.life.transport', 'transport');
const messages = concept('en.list.life.messages', 'messages');
const work = concept('en.list.life.work', 'work');
const opinions = concept('en.list.life.opinions', 'opinions');
const radio = concept('en.list.life.radio', 'radio');
const fastSpeech = concept('en.list.life.fast_speech', 'fast');
const smallTalk = concept('en.list.life.small_talk', 'smalltalk');

const items: FoundationItem[] = [
  ...listening(numbers, [
    {
      audio: 'Can I get a large latte to take away? … Great, that’s three forty, please.',
      question: 'Takeaway coffee: what is the price?',
      answers: ['£3.40', '£3.14', '£4.30', '£13.40'],
      explanation: '"Three forty" means three pounds forty.',
      topic: 'café',
    },
    {
      audio: 'The next train to Brighton leaves at quarter past six from platform two.',
      question: 'Train to Brighton: what time does it leave?',
      answers: ['6:15', '6:45', '5:45', '2:15'],
      explanation: '"Quarter past six" is 6:15.',
      topic: 'transport',
    },
    {
      audio: 'Sorry, the pharmacy closes at half five today. We open again at nine tomorrow.',
      question: 'Pharmacy: when does it close today?',
      answers: ['5:30', '9:00', '4:30', '5:00'],
      explanation: '"Half five" is British English for 5:30.',
      topic: 'shopping',
    },
    {
      audio: 'It’s twelve euros each, but if you buy two, you get the second one half price.',
      question: 'Market stall: how much do two cost?',
      answers: ['€18', '€24', '€12', '€6'],
      explanation: '12 for the first plus 6 (half price) for the second makes 18.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      audio: 'My birthday? It’s on the twenty-third of March. Yeah, a Thursday this year.',
      question: 'Birthday chat: what is the date?',
      answers: ['23 March', '3 March', '13 March', '23 May'],
      explanation: '"The twenty-third of March" = 23 March.',
      topic: 'social',
    },
    {
      audio: 'The flat’s nine hundred a month, and bills are about a hundred and fifty on top.',
      question: 'Renting a flat: what are the bills?',
      answers: [
        'About 150 a month',
        'About 900 a month',
        'About 50 a month',
        'About 1,050 a month',
      ],
      explanation: '"A hundred and fifty on top" means the bills are extra, around 150.',
      topic: 'home',
      offset: 0.3,
    },
    {
      audio: 'Doors open at seven, but the band won’t be on till about nine.',
      question: 'Concert night: when does the band start playing?',
      answers: ['Around nine', 'At seven', 'Before seven', 'Around eleven'],
      explanation: '"Won’t be on till about nine" = they start playing around nine.',
      topic: 'free time',
    },
    {
      audio: 'There’s a fifteen per cent service charge already added, so no need to tip.',
      question: 'Restaurant bill: is the tip included?',
      answers: [
        'Yes, a 15% service charge is included',
        'No, you should add 15%',
        'Yes, but only 5%',
        'No, tips are not allowed',
      ],
      explanation: '"Already added" means it is on the bill, so you don’t need to tip.',
      topic: 'food',
    },
    {
      audio: 'You’re in room four-one-two, on the fourth floor. Breakfast is seven till ten.',
      question: 'Hotel check-in: what is the room number?',
      answers: ['412', '402', '421', '214'],
      explanation: 'Numbers are often read digit by digit: "four-one-two" = 412.',
      topic: 'travel',
    },
    {
      audio: 'It’s a ten-minute walk, or two stops on the bus if it’s raining.',
      question: 'Asking the way: how far is it on foot?',
      answers: ['Ten minutes', 'Two minutes', 'Two hours', 'Twenty minutes'],
      explanation: '"A ten-minute walk" tells you the time on foot.',
      topic: 'directions',
    },
    {
      audio: 'We’re about thirty in total — twenty from work and ten-ish friends.',
      question: 'Party planning: how many guests in total?',
      answers: ['About 30', 'About 20', 'About 10', 'About 13'],
      explanation: '"About thirty in total" gives the full number.',
      topic: 'social',
    },
    {
      audio: 'The gym’s forty quid a month, or you can pay three-sixty for the whole year.',
      question: 'Gym membership: how much for a year?',
      answers: ['£360', '£40', '£480', '£300'],
      explanation: '"Quid" is informal for pounds; "three-sixty" = 360.',
      topic: 'health',
      offset: 0.4,
    },
  ]),
  ...listening(transport, [
    {
      audio:
        'This is a platform alteration. The twelve-oh-five to Leeds will now depart from platform nine.',
      question: 'Station announcement: what has changed?',
      answers: ['The platform', 'The departure time', 'The destination', 'The price'],
      explanation: 'A "platform alteration" means the train leaves from a different platform.',
      topic: 'transport',
    },
    {
      audio: 'We apologise for the delay. This is due to a signal failure near Reading.',
      question: 'Train delay: why is the train late?',
      answers: ['A signal problem', 'Bad weather', 'A missing driver', 'Too many passengers'],
      explanation: '"Signal failure" = a problem with the signals on the line.',
      topic: 'transport',
    },
    {
      audio: 'Go straight on, take the second left, and it’s just past the bank on your right.',
      question: 'Directions: where exactly is the place?',
      answers: [
        'After the bank, on the right',
        'Before the bank, on the left',
        'Opposite the bank',
        'At the first left',
      ],
      explanation: '"Just past the bank on your right" = right after the bank.',
      topic: 'directions',
    },
    {
      audio: 'This bus terminates here. All change, please. All change.',
      question: 'On the bus: what should passengers do?',
      answers: ['Get off the bus', 'Stay on the bus', 'Show their tickets', 'Move to the back'],
      explanation: '"Terminates here" and "all change" mean everyone gets off.',
      topic: 'transport',
    },
    {
      audio:
        'Passengers for gate B twelve, boarding is now closed. Final call for passenger Rossi.',
      question: 'Airport: what is happening at gate B12?',
      answers: [
        'Boarding has finished',
        'Boarding is starting',
        'The gate has changed',
        'The flight is cancelled',
      ],
      explanation: '"Boarding is now closed" = it is too late to get on.',
      topic: 'travel',
    },
    {
      audio: 'Mind the gap between the train and the platform.',
      question: 'Underground warning: what should you be careful about?',
      answers: [
        'The space between the train and the platform',
        'The closing doors',
        'Other passengers',
        'Your luggage',
      ],
      explanation: '"Mind" = be careful of; "the gap" = the space.',
      topic: 'transport',
    },
    {
      audio:
        'Due to engineering works, there’s a replacement bus service between Oxford and Didcot this weekend.',
      question: 'Weekend travel: how do you get from Oxford to Didcot?',
      answers: [
        'By bus instead of train',
        'By train as normal',
        'You can’t travel',
        'By taxi only',
      ],
      explanation: 'A "replacement bus service" runs instead of the train.',
      topic: 'transport',
      offset: 0.3,
    },
    {
      audio: 'You can’t miss it — it’s the big glass building right next to the roundabout.',
      question: 'Finding the office: where is the building?',
      answers: [
        'Next to the roundabout',
        'Behind the station',
        'Across the river',
        'Near the bank',
      ],
      explanation: '"Right next to the roundabout" gives the location.',
      topic: 'directions',
    },
    {
      audio:
        'Traffic’s terrible on the ring road, so I’d go through the town centre if I were you.',
      question: 'Driving advice: which way does the speaker suggest?',
      answers: [
        'Through the town centre',
        'On the ring road',
        'On the motorway',
        'Wait and go later',
      ],
      explanation: '"I’d go through the town centre" is the suggestion.',
      topic: 'transport',
      offset: 0.3,
    },
    {
      audio: 'The taxi’s gonna be another ten minutes, the driver’s stuck in traffic.',
      question: 'Waiting for a taxi: why is it late?',
      answers: [
        'The driver is in traffic',
        'The driver is lost',
        'The car broke down',
        'It was booked for later',
      ],
      explanation: '"Stuck in traffic" explains the delay.',
      topic: 'transport',
    },
    {
      audio:
        'This train is for Cambridge only. Passengers for Ely, please use the front four carriages.',
      question: 'On the train: what should passengers for Ely do?',
      answers: [
        'Sit in the front four carriages',
        'Change at Cambridge',
        'Get off now',
        'Sit at the back',
      ],
      explanation: 'The train splits: only the front carriages continue to Ely.',
      topic: 'transport',
      offset: 0.4,
    },
    {
      audio: 'Two returns to Bath, please. Coming back tomorrow, off-peak if possible.',
      question: 'Ticket office: what tickets does the customer want?',
      answers: [
        'Two return tickets, off-peak',
        'Two single tickets',
        'One return ticket, peak time',
        'Two tickets for today only',
      ],
      explanation: '"Returns" go there and back; "off-peak" is the cheaper time.',
      topic: 'transport',
    },
  ]),
  ...listening(messages, [
    {
      audio:
        'Hi, it’s Sam. Just to say I’m running about twenty minutes late. Start without me, yeah?',
      question: 'Voice message from Sam: what should the others do?',
      answers: ['Start without Sam', 'Wait for Sam', 'Call Sam back', 'Cancel the plan'],
      explanation: '"Start without me" is the request.',
      topic: 'social',
    },
    {
      audio:
        'Hello, this is the dental surgery calling to confirm your appointment on Tuesday at two. Please call us if you can’t make it.',
      question: 'Message from the dentist: why are they calling?',
      answers: [
        'To confirm an appointment',
        'To cancel an appointment',
        'To ask for payment',
        'To move the appointment',
      ],
      explanation: '"Calling to confirm your appointment" gives the purpose.',
      topic: 'health',
    },
    {
      audio:
        'Hey, it’s me. Could you grab some milk on your way home? Oh, and bread if they’ve got it.',
      question: 'Message from home: what is the main thing to buy?',
      answers: ['Milk', 'Bread', 'Coffee', 'Eggs'],
      explanation: 'Milk is the request; bread is only "if they’ve got it".',
      topic: 'home',
    },
    {
      audio: 'Hi, it’s Laura from HR. Nothing urgent — just give me a ring when you get a sec.',
      question: 'Message from HR: how urgent is it?',
      answers: ['Not urgent', 'Very urgent', 'Urgent by tomorrow', 'It doesn’t say'],
      explanation: '"Nothing urgent" and "when you get a sec" mean there is no hurry.',
      topic: 'work',
    },
    {
      audio:
        'Hi, it’s the delivery driver. I’ve left your parcel with your neighbour at number twelve.',
      question: 'Delivery message: where is the parcel?',
      answers: [
        'With the neighbour',
        'At the post office',
        'By the front door',
        'Back at the depot',
      ],
      explanation: '"Left your parcel with your neighbour" tells you where it is.',
      topic: 'home',
    },
    {
      audio:
        'Hiya! So, slight change of plan — we’re meeting at the pub instead of the restaurant. Same time.',
      question: 'Change of plan: what is different?',
      answers: ['The place', 'The time', 'The day', 'The people'],
      explanation: 'They meet at the pub instead; the time stays the same.',
      topic: 'social',
    },
    {
      audio:
        'Morning, it’s Tom. I’m off sick today, sorry. Could someone cover my ten o’clock call?',
      question: 'Tom’s message: what does he need?',
      answers: [
        'Someone to take his call',
        'A doctor’s appointment',
        'A day off next week',
        'Help with a report',
      ],
      explanation: '"Cover my ten o’clock call" = take the call for him.',
      topic: 'work',
    },
    {
      audio:
        'Hi, I’m calling about the bike you’re selling online. Is it still available? Call me back on this number.',
      question: 'Call about the bike: what does the caller want to know?',
      answers: [
        'If the bike is still for sale',
        'The price of the bike',
        'The colour of the bike',
        'Where to collect the bike',
      ],
      explanation: '"Is it still available?" = is it still for sale?',
      topic: 'shopping',
    },
    {
      audio:
        'Hey, sorry I missed your call! I was in a meeting. I’m free after four if you wanna chat.',
      question: 'Returned call: when is the speaker free?',
      answers: ['After four', 'Before four', 'Now', 'Tomorrow morning'],
      explanation: '"I’m free after four" gives the time.',
      topic: 'social',
    },
    {
      audio:
        'This is a reminder that your car is due for its service next week. Reply YES to book a slot.',
      question: 'Garage reminder: what is it about?',
      answers: ['A car service', 'A parking fine', 'A new car offer', 'Car insurance'],
      explanation: '"Due for its service" = the car needs its regular check.',
      topic: 'transport',
      offset: 0.3,
    },
    {
      audio:
        'Hi, it’s Mia. I think I left my scarf at yours on Saturday. Could you hang on to it for me?',
      question: 'Mia’s message: what does she ask?',
      answers: [
        'To keep her scarf for her',
        'To send her scarf by post',
        'To buy her a scarf',
        'To throw away the scarf',
      ],
      explanation: '"Hang on to it" = keep it for now.',
      topic: 'social',
      offset: 0.3,
    },
    {
      audio:
        'Hello, it’s the school office. Nothing to worry about, but Leo’s got a bit of a temperature. Could someone pick him up?',
      question: 'School call: what do they want?',
      answers: [
        'Someone to collect the child',
        'A meeting with the teacher',
        'Money for a school trip',
        'A form to be signed',
      ],
      explanation: '"Pick him up" = come and collect him.',
      topic: 'family',
      offset: 0.4,
    },
  ]),
  ...listening(work, [
    {
      audio: 'Can we push the meeting back to Thursday? I’ve got a clash on Wednesday afternoon.',
      question: 'Meeting change: what does the speaker want?',
      answers: [
        'To move the meeting later',
        'To move the meeting earlier',
        'To cancel the meeting',
        'To make the meeting longer',
      ],
      explanation: '"Push back" = move to a later time; a "clash" is two things at once.',
      topic: 'work',
    },
    {
      audio: 'Let’s park that for now and come back to it next week, once we’ve got the numbers.',
      question: 'In the meeting: what happens to the topic?',
      answers: [
        'They will discuss it later',
        'They decide now',
        'They drop it forever',
        'Someone else takes it',
      ],
      explanation: '"Park that for now" = stop discussing it and return to it later.',
      topic: 'work',
    },
    {
      audio: 'I’m a bit snowed under this week. Any chance we could do it Monday instead?',
      question: 'Colleague request: why does she want Monday?',
      answers: ['She’s very busy', 'She’s on holiday', 'She’s ill', 'She doesn’t want to do it'],
      explanation: '"Snowed under" = to have too much work.',
      topic: 'work',
    },
    {
      audio:
        'Just to loop you in — the client signed off on the designs this morning, so we’re good to go.',
      question: 'Update from a colleague: what is the news?',
      answers: [
        'The client approved the designs',
        'The client rejected the designs',
        'The client wants a meeting',
        'The project is cancelled',
      ],
      explanation: '"Signed off on" = officially approved; "loop you in" = inform you.',
      topic: 'work',
      offset: 0.3,
    },
    {
      audio:
        'The deadline’s tight, but if we split the work between us, I reckon we can do it by Friday.',
      question: 'Planning the work: what does the speaker think?',
      answers: [
        'They can finish by Friday if they share the work',
        'They will miss the deadline',
        'They need a new deadline',
        'One person should do everything',
      ],
      explanation: '"I reckon we can" = I think we can.',
      topic: 'work',
    },
    {
      audio: 'Sorry, you cut out there for a second. Could you say the last bit again?',
      question: 'Video call: what is the problem?',
      answers: [
        'The sound was lost for a moment',
        'The other person spoke too fast',
        'The other person was rude',
        'The call ended',
      ],
      explanation: '"You cut out" = your audio stopped briefly.',
      topic: 'work',
    },
    {
      audio:
        'Who’s taking the lead on this? We need one person to own it, otherwise nothing happens.',
      question: 'Team discussion: what does the speaker want?',
      answers: [
        'One person to be responsible',
        'Everyone to work alone',
        'To cancel the task',
        'A bigger team',
      ],
      explanation: '"Own it" = be responsible for it.',
      topic: 'work',
    },
    {
      audio:
        'I’ll ping you the slides after lunch. Have a quick look and let me know if anything jumps out.',
      question: 'After the meeting: what will the speaker do?',
      answers: [
        'Send the slides after lunch',
        'Present the slides now',
        'Delete the slides',
        'Print the slides',
      ],
      explanation: '"Ping you" = send you a quick message or file.',
      topic: 'work',
      offset: 0.3,
    },
    {
      audio: 'To be honest, the budget’s been cut, so the new hire’s on hold until next quarter.',
      question: 'News about hiring: what is happening?',
      answers: [
        'Hiring is paused',
        'They are hiring two people',
        'Someone is leaving',
        'Salaries are going up',
      ],
      explanation: '"On hold" = paused for now.',
      topic: 'work',
      offset: 0.4,
    },
    {
      audio: 'Great work on the presentation, by the way. The directors were really impressed.',
      question: 'Feedback: how did the presentation go?',
      answers: ['Very well', 'Badly', 'It was cancelled', 'It is next week'],
      explanation: '"Really impressed" is strong positive feedback.',
      topic: 'work',
    },
    {
      audio: 'Can you keep an eye on the inbox while I’m away? Only flag anything that’s urgent.',
      question: 'Before leaving: what does the speaker ask?',
      answers: [
        'To check emails and report urgent ones',
        'To answer every email',
        'To delete old emails',
        'To turn off the email',
      ],
      explanation: '"Keep an eye on" = watch; "flag" = point out.',
      topic: 'work',
    },
    {
      audio: 'We’re not quite there yet. Let’s have another go at the intro and tighten it up.',
      question: 'Reviewing a draft: what does the speaker think?',
      answers: [
        'The intro needs to be shorter and better',
        'The draft is perfect',
        'They should start again from zero',
        'The ending is the problem',
      ],
      explanation: '"Tighten it up" = make it shorter and clearer.',
      topic: 'work',
      offset: 0.4,
    },
  ]),
  ...listening(opinions, [
    {
      audio: 'The food was alright, I suppose, but for the price I expected a lot more.',
      question: 'Restaurant review: how did the speaker feel?',
      answers: ['Disappointed', 'Delighted', 'Angry', 'Surprised in a good way'],
      explanation: '"Alright, I suppose" and "expected a lot more" show disappointment.',
      topic: 'food',
    },
    {
      audio: 'Honestly? It’s the best thing I’ve watched in ages. I binged the whole thing.',
      question: 'TV series: what does the speaker think?',
      answers: ['They loved it', 'It was boring', 'It was too long', 'They didn’t finish it'],
      explanation: '"Best in ages" and "binged" (watched all at once) are very positive.',
      topic: 'free time',
    },
    {
      audio: 'It’s not really my cup of tea, but I can see why people like it.',
      question: 'Talking about a band: what is the opinion?',
      answers: [
        'The speaker doesn’t like it much',
        'The speaker loves it',
        'The speaker has never heard it',
        'The speaker hates people who like it',
      ],
      explanation: '"Not my cup of tea" = not something I like.',
      topic: 'music',
    },
    {
      audio: 'The hotel was fine. Nothing special, but clean, and the staff were lovely.',
      question: 'Hotel review: which part does the speaker praise?',
      answers: ['The staff', 'The view', 'The food', 'The price'],
      explanation: '"The staff were lovely" is the clear praise.',
      topic: 'travel',
    },
    {
      audio: 'I wanted to like it, I really did, but the ending just didn’t make any sense.',
      question: 'Film chat: what was the problem?',
      answers: ['The ending', 'The actors', 'The music', 'The length'],
      explanation: '"The ending just didn’t make any sense" names the problem.',
      topic: 'free time',
    },
    {
      audio: 'Their new album? Meh. It’s more of the same, to be honest.',
      question: 'New album: what does the speaker think?',
      answers: [
        'It’s not new or exciting',
        'It’s their best album',
        'It’s completely different',
        'It’s too short',
      ],
      explanation: '"Meh" and "more of the same" show it is unexciting.',
      topic: 'music',
    },
    {
      audio: 'I was dreading it, but actually the course was really useful. I’d do it again.',
      question: 'Training course: how did the speaker’s view change?',
      answers: [
        'Worried before, happy after',
        'Happy before, disappointed after',
        'Bored before and after',
        'They didn’t go',
      ],
      explanation: '"Dreading it" means worried; "really useful" shows the change.',
      topic: 'work',
      offset: 0.3,
    },
    {
      audio: 'It’s a bit pricey, but you get what you pay for. It’s lasted me five years.',
      question: 'Buying a jacket: what does the speaker say?',
      answers: [
        'It’s expensive but good quality',
        'It’s cheap and bad quality',
        'It’s cheap and good quality',
        'It broke quickly',
      ],
      explanation: '"You get what you pay for" = higher price, better quality.',
      topic: 'shopping',
      offset: 0.3,
    },
    {
      audio: 'Overrated, if you ask me. Two hours queuing for a burger? No thanks.',
      question: 'Famous burger place: what is the opinion?',
      answers: ['Not worth the wait', 'Worth every minute', 'The best burger ever', 'Too far away'],
      explanation: '"Overrated" = less good than people say.',
      topic: 'food',
    },
    {
      audio: 'I couldn’t put it down. I finished it in one weekend.',
      question: 'Talking about a book: how much did the speaker enjoy it?',
      answers: ['A lot', 'Not at all', 'A little', 'They didn’t read it'],
      explanation: '"Couldn’t put it down" = it was too good to stop reading.',
      topic: 'free time',
    },
    {
      audio: 'It wasn’t bad, as such. It just wasn’t what I was expecting from the trailer.',
      question: 'After the cinema: what does the speaker mean?',
      answers: [
        'It was different from what they expected',
        'It was terrible',
        'It was exactly like the trailer',
        'They loved it',
      ],
      explanation: '"Wasn’t bad, as such" softens a mixed opinion.',
      topic: 'free time',
      offset: 0.4,
    },
    {
      audio: 'Five stars from me. Great value, friendly people, and the dog was welcome too.',
      question: 'Café review: what is the overall opinion?',
      answers: ['Very positive', 'Mixed', 'Negative', 'Neutral'],
      explanation: '"Five stars" and "great value" are strongly positive.',
      topic: 'food',
    },
  ]),
  ...listening(radio, [
    {
      audio:
        'And now the weather. A grey start for most of us, but it should brighten up nicely by the afternoon.',
      question: 'Weather forecast: what will the afternoon be like?',
      answers: ['Brighter', 'Rainy', 'Stormy', 'Colder and grey'],
      explanation: '"Brighten up" = become sunnier.',
      topic: 'weather',
    },
    {
      audio:
        'Commuters are being warned of long delays on the M25 after a lorry overturned near junction ten.',
      question: 'Traffic news: what caused the delays?',
      answers: ['A lorry accident', 'Road works', 'Snow', 'A strike'],
      explanation: '"A lorry overturned" = a truck fell on its side.',
      topic: 'transport',
    },
    {
      audio:
        'My guest today quit a well-paid job in finance to open a tiny bakery. She says she’s never been happier.',
      question: 'Podcast intro: what is the guest’s story?',
      answers: [
        'She left finance to open a bakery',
        'She moved from a bakery to finance',
        'She lost her job in a bakery',
        'She wants to quit her bakery',
      ],
      explanation: '"Quit a job in finance to open a bakery" is her story.',
      topic: 'work',
    },
    {
      audio:
        'Scientists say the findings are promising, but stress it’s far too early to talk about a cure.',
      question: 'Science news: what is the scientists’ attitude?',
      answers: ['Hopeful but careful', 'Very excited', 'Completely negative', 'Not interested'],
      explanation: '"Promising" but "far too early" shows careful optimism.',
      topic: 'science',
      offset: 0.3,
    },
    {
      audio:
        'Ticket prices for the festival have gone up again this year, and fans aren’t happy about it.',
      question: 'Festival news: how do fans feel?',
      answers: [
        'Unhappy about prices',
        'Excited about the line-up',
        'Happy with the prices',
        'Surprised by the date',
      ],
      explanation: '"Fans aren’t happy about it" refers to higher prices.',
      topic: 'music',
    },
    {
      audio:
        'Now, I know what you’re thinking — another podcast about productivity. But hear me out, this one’s different.',
      question: 'Podcast host: what is the host doing?',
      answers: [
        'Asking listeners to keep listening',
        'Ending the episode',
        'Apologising for a mistake',
        'Introducing a guest',
      ],
      explanation: '"Hear me out" = listen before you judge.',
      topic: 'media',
      offset: 0.3,
    },
    {
      audio:
        'The council has finally given the green light to the new cycle lanes, after two years of debate.',
      question: 'Local news: what happened to the cycle lanes?',
      answers: [
        'They were approved',
        'They were rejected',
        'They were removed',
        'They were delayed again',
      ],
      explanation: '"Given the green light" = approved.',
      topic: 'city',
    },
    {
      audio:
        'Ahead of tonight’s match, the manager admitted his side were the underdogs, but said anything can happen.',
      question: 'Sports news: what does the manager say about his team?',
      answers: [
        'They are not expected to win',
        'They are sure to win',
        'They will not play',
        'They have already won',
      ],
      explanation: 'The "underdogs" are the team expected to lose.',
      topic: 'sport',
      offset: 0.3,
    },
    {
      audio:
        'House prices dipped slightly last month, the first fall in over a year, though experts say it’s nothing to panic about.',
      question: 'Economy news: what happened to house prices?',
      answers: ['They fell a little', 'They rose sharply', 'They stayed the same', 'They crashed'],
      explanation: '"Dipped slightly" = went down a little.',
      topic: 'money',
      offset: 0.4,
    },
    {
      audio:
        'If you’re just joining us, we’re talking about working from home — is it here to stay? Lines are open.',
      question: 'Phone-in show: what can listeners do?',
      answers: ['Call in with their views', 'Win a prize', 'Order a book', 'Download the show'],
      explanation: '"Lines are open" = you can phone the show now.',
      topic: 'media',
    },
    {
      audio:
        'Critics have slammed the new film as lazy and predictable, but audiences seem to love it.',
      question: 'Film news: how do critics and audiences differ?',
      answers: [
        'Critics dislike it, audiences like it',
        'Both love it',
        'Both hate it',
        'Critics like it, audiences don’t',
      ],
      explanation: '"Slammed" = strongly criticised.',
      topic: 'free time',
      offset: 0.4,
    },
    {
      audio: 'Expect some disruption on the trains tomorrow, with drivers walking out over pay.',
      question: 'Travel news: why will trains be disrupted?',
      answers: ['A strike about pay', 'Bad weather', 'Repairs to the line', 'A public holiday'],
      explanation: '"Walking out over pay" = going on strike about pay.',
      topic: 'transport',
      offset: 0.4,
    },
  ]),
  ...listening(fastSpeech, [
    {
      audio: 'Whaddya reckon, shall we just get a takeaway tonight?',
      question: 'Fast speech, dinner: what is being suggested?',
      answers: [
        'Ordering food to eat at home',
        'Cooking together',
        'Eating at a restaurant',
        'Skipping dinner',
      ],
      explanation: '"Whaddya reckon" = what do you think; a "takeaway" is food you order.',
      topic: 'food',
    },
    {
      audio: 'Dunno, mate. Might be up for it, depends how knackered I am after work.',
      question: 'Fast speech, plans: is the speaker coming?',
      answers: ['Maybe, if not too tired', 'Definitely yes', 'Definitely no', 'Only if it’s free'],
      explanation: '"Might be up for it" = maybe; "knackered" = very tired.',
      topic: 'social',
    },
    {
      audio: 'Ya gotta be kidding me. They’ve put the rent up again?',
      question: 'Fast speech, rent: how does the speaker feel?',
      answers: ['Annoyed and surprised', 'Happy', 'Relieved', 'Bored'],
      explanation: '"You’ve got to be kidding me" shows annoyed surprise.',
      topic: 'home',
    },
    {
      audio: 'Lemme know when you’re outside, I’ll buzz you in.',
      question: 'Fast speech, arriving: what will the speaker do?',
      answers: ['Open the door for you', 'Come outside', 'Call a taxi', 'Wait at the station'],
      explanation: '"Lemme" = let me; "buzz you in" = open the door with the intercom.',
      topic: 'home',
    },
    {
      audio: 'Didja end up going to that thing on Saturday, or…?',
      question: 'Fast speech, catching up: what is the question?',
      answers: [
        'Whether you went to an event',
        'Whether you are free on Saturday',
        'What you are doing tonight',
        'Who organised the event',
      ],
      explanation: '"Didja end up going" = did you finally go?',
      topic: 'social',
    },
    {
      audio: 'Not gonna lie, I kinda zoned out halfway through the meeting.',
      question: 'Fast speech, after a meeting: what happened?',
      answers: [
        'The speaker stopped paying attention',
        'The speaker left the meeting',
        'The speaker led the meeting',
        'The speaker fell asleep at home',
      ],
      explanation: '"Zoned out" = stopped paying attention.',
      topic: 'work',
      offset: -0.3,
    },
    {
      audio: 'I’d’ve come if I’d known, but nobody told me it was on.',
      question: 'Fast speech, a missed party: why didn’t the speaker go?',
      answers: ['Nobody told them', 'They were ill', 'They didn’t want to', 'They were working'],
      explanation: '"I’d’ve come" = I would have come.',
      topic: 'social',
    },
    {
      audio: 'Can’t be bothered to cook, to be honest. Shall we just grab something?',
      question: 'Fast speech, evening plans: how does the speaker feel about cooking?',
      answers: [
        'Doesn’t want to make the effort',
        'Loves cooking',
        'Can’t cook at all',
        'Has no food',
      ],
      explanation: '"Can’t be bothered" = don’t want to make the effort.',
      topic: 'food',
      offset: -0.3,
    },
    {
      audio: 'Hang on, hang on — are you saying you’ve quit? Since when?',
      question: 'Fast speech, big news: how does the speaker react?',
      answers: ['Shocked, asking for details', 'Angry', 'Not interested', 'Already knew'],
      explanation: '"Hang on" + "since when?" shows surprise and a request for details.',
      topic: 'work',
    },
    {
      audio: 'She’s sorta seeing someone, I think, but it’s early days, so keep it to yourself.',
      question: 'Fast speech, gossip: what does the speaker ask?',
      answers: [
        'Not to tell anyone',
        'To ask her about it',
        'To invite them both',
        'To forget her',
      ],
      explanation: '"Keep it to yourself" = don’t tell anyone.',
      topic: 'social',
    },
    {
      audio: 'Oh, it was a whole thing. Long story. Remind me to tell you later.',
      question: 'Fast speech, a story: what does the speaker mean?',
      answers: [
        'It’s complicated; they’ll explain later',
        'Nothing happened',
        'They don’t remember',
        'They told you already',
      ],
      explanation: '"A whole thing" and "long story" = complicated situation.',
      topic: 'social',
      offset: -0.3,
    },
    {
      audio: 'Tell ya what, why don’t we split it? You get this one, I’ll get the next round.',
      question: 'Fast speech, at the bar: what does the speaker propose?',
      answers: [
        'Taking turns to pay',
        'Paying for everything',
        'Leaving now',
        'Not drinking anymore',
      ],
      explanation: '"I’ll get the next round" = I’ll pay for the next drinks.',
      topic: 'social',
      offset: -0.3,
    },
  ]),
  ...listening(smallTalk, [
    {
      audio:
        'So how do you know Marco? — Oh, we used to work together, years ago. Small world, eh?',
      question: 'At a party: how does the speaker know Marco?',
      answers: ['They were colleagues', 'They are cousins', 'They met at school', 'They just met'],
      explanation: '"We used to work together" = they were colleagues.',
      topic: 'social',
    },
    {
      audio:
        'Good weekend? — Yeah, quiet one, really. Bit of a lie-in, caught up on some telly. You?',
      question: 'Monday chat: what was the weekend like?',
      answers: ['Relaxed and quiet', 'Very busy', 'Bad', 'Full of parties'],
      explanation: '"Quiet one", "lie-in" and "telly" mean a relaxing weekend.',
      topic: 'free time',
      offset: -0.3,
    },
    {
      audio: 'What are you having? — I’ll just have a lime and soda, I’m driving. — Fair enough.',
      question: 'At the bar: why no alcohol?',
      answers: [
        'The speaker is driving',
        'The speaker doesn’t like it',
        'It’s too expensive',
        'They’re working',
      ],
      explanation: '"I’m driving" explains the soft drink.',
      topic: 'social',
      offset: -0.3,
    },
    {
      audio:
        'Have you been here before? — Once, ages ago. It’s changed a lot — they’ve done it up.',
      question: 'At a bar: what has happened to the place?',
      answers: ['It has been renovated', 'It has closed', 'It has moved', 'It has got cheaper'],
      explanation: '"Done it up" = renovated it.',
      topic: 'social',
    },
    {
      audio:
        'Anyway, I should probably make a move — early start tomorrow. Lovely to see you, though!',
      question: 'End of the evening: what is the speaker doing?',
      answers: [
        'Saying they need to leave',
        'Ordering another drink',
        'Moving to another table',
        'Starting a game',
      ],
      explanation: '"Make a move" = leave.',
      topic: 'social',
    },
    {
      audio:
        'So what is it you do, exactly? — Oh, it’s boring, honestly. Accounts, spreadsheets, that sort of thing.',
      question: 'Meeting someone new: what does the speaker do?',
      answers: ['Work with numbers and accounts', 'Teach', 'Work in a shop', 'Design websites'],
      explanation: '"Accounts, spreadsheets" describes the job.',
      topic: 'work',
    },
    {
      audio: 'Is it just me, or is it absolutely freezing in here? — No, it’s not just you.',
      question: 'Chat at the venue: what do they agree on?',
      answers: ['It’s very cold', 'It’s very loud', 'It’s too crowded', 'The music is bad'],
      explanation: '"Freezing" = very cold; "it’s not just you" = I agree.',
      topic: 'weather',
      offset: -0.3,
    },
    {
      audio: 'How was the holiday? — Amazing, but I could’ve done with another week, to be honest.',
      question: 'After a holiday: what does the speaker mean?',
      answers: [
        'They wanted it to be longer',
        'It was too long',
        'It was boring',
        'They didn’t go',
      ],
      explanation: '"I could’ve done with another week" = I wanted more time.',
      topic: 'travel',
    },
    {
      audio: 'You must be Anna! I’ve heard so much about you. — All good, I hope! — Ha, mostly!',
      question: 'Meeting a friend’s friend: what is the tone?',
      answers: ['Friendly and joking', 'Angry', 'Very formal', 'Sad'],
      explanation: '"All good, I hope!" and "Ha, mostly!" is friendly teasing.',
      topic: 'social',
    },
    {
      audio: 'Are you still doing that pottery class? — Nah, I gave up. It just wasn’t for me.',
      question: 'Catching up: what happened to the pottery class?',
      answers: [
        'The speaker stopped going',
        'The class closed',
        'The speaker became a teacher',
        'The class got harder',
      ],
      explanation: '"Gave up" = stopped; "wasn’t for me" = didn’t suit me.',
      topic: 'free time',
    },
    {
      audio: 'Same again? — Go on then, just a small one. — You say that every time!',
      question: 'Ordering drinks: what does the friend mean?',
      answers: [
        'The speaker always says "just a small one"',
        'The speaker never drinks',
        'The speaker always pays',
        'The speaker is always late',
      ],
      explanation: '"You say that every time" is friendly teasing about a habit.',
      topic: 'social',
      offset: 0.3,
    },
    {
      audio: 'We should do this more often! — Definitely. Let’s not leave it another six months.',
      question: 'Saying goodbye: what do they agree?',
      answers: [
        'To meet again sooner',
        'To meet in six months',
        'To stop meeting',
        'To call each other daily',
      ],
      explanation: '"Let’s not leave it another six months" = let’s meet sooner.',
      topic: 'social',
    },
  ]),
];

export const LISTENING_MORE_BANK: FoundationItemPack = {
  id: 'bank.listening_more.v1',
  items,
};
