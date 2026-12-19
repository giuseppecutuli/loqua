import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import { CONCEPTS } from '../knowledge-graph.js';

import { createPackBuilder, type TaskSpec } from './builder.js';

// Second batch of AI-scored speaking and writing tasks, bringing session production practice to
// the beta target (150 speaking, 100 writing). Same rules as production-tasks.ts: short natural
// model answers, everyday situations, one tip each.

const { concept, tasks } = createPackBuilder({
  idPrefix: 'bank.prod2',
  tag: 'production',
  register: 'neutral',
  concepts: CONCEPTS,
});

function t(prompt: string, sample: string, tip: string, topic: string, offset = 0): TaskSpec {
  return { prompt, sample, tip, topic, offset };
}

const SAY = 'Say it out loud:';

const introductions = concept('en.speak.introductions', 'speak_intro');
const transactions = concept('en.speak.routine_transactions', 'speak_routine');
const reasons = concept('en.speak.giving_reasons', 'speak_reasons');
const arguing = concept('en.speak.arguing_position', 'speak_arguing');
const emphasis = concept('en.speak.fluent_adjusting_emphasis', 'speak_emphasis');

const personal = concept('en.write.personal_details', 'write_personal');
const connected = concept('en.write.connected_sentences', 'write_connected');
const email = concept('en.write.paragraphs_informal_email', 'write_email');
const detailed = concept('en.write.detailed_texts', 'write_detailed');
const professional = concept('en.write.professional_complex', 'write_professional');

const items: FoundationItem[] = [
  ...tasks(introductions, 'speak', [
    t(
      `${SAY} greet a colleague on Monday morning and ask how they are.`,
      'Morning! How are you doing?',
      'Morning! is a short, friendly greeting.',
      'work',
    ),
    t(
      `${SAY} say what time you usually get up and go to bed.`,
      'I usually get up at seven and go to bed at eleven.',
      'At + clock time: at seven.',
      'routine',
    ),
    t(
      `${SAY} tell someone where you work and how you get there.`,
      'I work in the city centre. I go by tram.',
      'By + transport: by tram, by bus.',
      'work',
    ),
    t(
      `${SAY} say what food you like and what you don't like.`,
      "I love pasta, but I don't like fish.",
      "Don't like for things you dislike.",
      'food',
    ),
    t(
      `${SAY} a new colleague asks "Is this your first time here?". Answer.`,
      'Yes, it is. I started on Monday.',
      'Short answers repeat the verb: Yes, it is.',
      'work',
    ),
    t(
      `${SAY} describe your flat in two sentences.`,
      "It's small but bright. It has two rooms and a balcony.",
      'It has… describes what is inside.',
      'home',
    ),
    t(
      `${SAY} say what you did yesterday evening.`,
      'I watched a film and went to bed early.',
      'Past simple: watched, went.',
      'routine',
    ),
    t(
      `${SAY} introduce a friend to another friend at a bar.`,
      'Anna, this is Luca. We work together.',
      'This is… introduces someone.',
      'social',
    ),
    t(
      `${SAY} ask someone for their phone number in a friendly way.`,
      "Can I have your number? Let's stay in touch.",
      'Stay in touch = keep talking after today.',
      'social',
    ),
    t(
      `${SAY} say what the weather is like today.`,
      "It's sunny but a bit cold.",
      'Weather uses it is: it is sunny.',
      'weather',
    ),
    t(
      `${SAY} tell someone what your favourite day of the week is and why.`,
      'Saturday, because I can sleep late.',
      'Days of the week need a capital letter in writing.',
      'routine',
    ),
    t(
      `${SAY} say how long you have studied English.`,
      "I've studied English for three years.",
      'For + period with the present perfect.',
      'learning',
    ),
    t(
      `${SAY} ask a new friend where they are from and if they like it here.`,
      'Where are you from? Do you like it here?',
      'Do you like it here? is natural small talk.',
      'social',
    ),
    t(
      `${SAY} say goodbye to colleagues on a Friday afternoon.`,
      'Bye everyone, have a nice weekend!',
      'Have a nice weekend! is the standard Friday goodbye.',
      'work',
    ),
  ]),

  ...tasks(transactions, 'speak', [
    t(
      `${SAY} ask a waiter if a dish is vegetarian.`,
      'Is the lasagne vegetarian?',
      'Keep questions to waiters short.',
      'food',
    ),
    t(
      `${SAY} ask for a glass of tap water at a restaurant.`,
      'Could I have a glass of tap water, please?',
      'Tap water is free water from the tap.',
      'food',
    ),
    t(
      `${SAY} buy two tickets for the seven o'clock film.`,
      "Two tickets for the seven o'clock show, please.",
      'Show or screening = one showing of a film.',
      'free_time',
    ),
    t(
      `${SAY} ask the pharmacist for something for a headache.`,
      'Do you have something for a headache?',
      'Something for + problem.',
      'health',
    ),
    t(
      `${SAY} at the supermarket, ask where the eggs are.`,
      'Excuse me, where can I find the eggs?',
      'Where can I find…? is polite in shops.',
      'shopping',
    ),
    t(
      `${SAY} order a takeaway pizza by phone and give your street.`,
      "Hi, I'd like a margherita for delivery to Via Roma twelve.",
      'For delivery / for collection.',
      'food',
    ),
    t(
      `${SAY} ask a taxi driver how long it takes to the airport.`,
      'How long does it take to the airport?',
      'How long does it take…? asks about time.',
      'transport',
    ),
    t(
      `${SAY} at the gym reception, ask about monthly membership.`,
      'How much is a monthly membership?',
      'How much is…? is enough.',
      'free_time',
    ),
    t(
      `${SAY} tell a shop assistant you are just looking.`,
      "I'm just looking, thanks.",
      'The standard polite answer in shops.',
      'shopping',
    ),
    t(
      `${SAY} ask a friend at the bar what they want to drink.`,
      'What are you having?',
      'What are you having? = what do you want to drink?',
      'drinks',
    ),
    t(
      `${SAY} ask a hotel receptionist to call you a taxi for six.`,
      'Could you call me a taxi for six, please?',
      'Call me a taxi = order one for me.',
      'travel',
    ),
    t(
      `${SAY} report that your room key does not work.`,
      "Sorry, my key card isn't working. Room two-oh-four.",
      'Say room numbers digit by digit.',
      'travel',
    ),
    t(
      `${SAY} ask if you can try on a jacket.`,
      'Can I try this on?',
      'Try on = put clothes on to check the size.',
      'shopping',
    ),
    t(
      `${SAY} order an aperitivo for two at the bar.`,
      'Two spritzes, please, and some crisps.',
      'At the bar, item + please is enough.',
      'drinks',
    ),
    t(
      `${SAY} ask the bus driver if this bus goes to the station.`,
      'Does this bus go to the station?',
      'Does this bus go to…? is the standard question.',
      'transport',
    ),
    t(
      `${SAY} split the bill with friends at the end of dinner.`,
      'Shall we split it? About twenty each.',
      'Split the bill = everyone pays a part.',
      'food',
    ),
  ]),

  ...tasks(reasons, 'speak', [
    t(
      `${SAY} explain why you are tired today.`,
      "I didn't sleep well. The neighbours were really loud.",
      'Give the reason in a second short sentence.',
      'routine',
    ),
    t(
      `${SAY} say which season you prefer and why.`,
      'Autumn. It is not too hot and the colours are beautiful.',
      'Not too hot = pleasantly warm.',
      'weather',
    ),
    t(
      `${SAY} recommend a city to visit in your country and why.`,
      'Go to Bologna. The food is amazing and it is easy to walk around.',
      'Easy to walk around = you can see it on foot.',
      'travel',
    ),
    t(
      `${SAY} explain why you were late to the aperitivo.`,
      'Sorry, I got stuck at work. What did I miss?',
      'Got stuck at work = could not leave work.',
      'drinks',
    ),
    t(
      `${SAY} say why you like or don't like your job.`,
      'I like it, because my team is great and I keep learning.',
      'Keep + -ing = continue to.',
      'work',
    ),
    t(
      `${SAY} a friend asks why you are learning to cook. Answer.`,
      'I want to eat healthier, and it saves money.',
      'Healthier: compare with -er.',
      'food',
    ),
    t(
      `${SAY} explain why you chose your last holiday destination.`,
      'It was cheap to fly there, and a friend lives there.',
      'Cheap to fly = flights were cheap.',
      'travel',
    ),
    t(
      `${SAY} say what you would change about your city and why.`,
      'More cycle lanes, because cycling here is dangerous.',
      'More + noun for something you want.',
      'city',
    ),
    t(
      `${SAY} tell a colleague why you need to leave early today.`,
      'I have a dentist appointment at four, so I need to leave at half three.',
      'Half three = 3:30 (informal British).',
      'work',
    ),
    t(
      `${SAY} explain why you prefer series to films, or the opposite.`,
      'Series, because you get to know the characters better.',
      'You get to know = you learn about over time.',
      'media',
    ),
    t(
      `${SAY} a friend asks why you didn't come to the party. Answer honestly but kindly.`,
      'I was exhausted, to be honest. Sorry, next time for sure.',
      'To be honest softens an honest answer.',
      'social',
    ),
    t(
      `${SAY} say what you are planning to do this weekend and why.`,
      "I'm going to stay home and rest. It's been a crazy week.",
      'Going to for plans.',
      'plans',
    ),
    t(
      `${SAY} explain which app you use most and why.`,
      'Probably maps. I get lost easily.',
      'Probably = I think so, not 100% sure.',
      'technology',
    ),
    t(
      `${SAY} in a standup, explain why a task is late.`,
      "The login fix is late because the API changed. I'll finish it today.",
      'Reason + plan: keep it short.',
      'work',
    ),
    t(
      `${SAY} tell someone what you liked most about a concert.`,
      'The atmosphere. Everyone was singing along.',
      'Sing along = sing with the band.',
      'free_time',
    ),
    t(
      `${SAY} explain why you prefer cooking at home or eating out.`,
      'Eating out is fun, but cooking at home is cheaper and healthier.',
      'But contrasts two sides.',
      'food',
    ),
    t(
      `${SAY} a colleague asks why you look happy today. Answer.`,
      'I just found out I got the flat I wanted!',
      'Found out = learned new information.',
      'home',
    ),
    t(
      `${SAY} explain why you like the place where you usually have aperitivo.`,
      'It has a nice terrace, and the snacks are really good.',
      'Nice terrace: adjective before noun.',
      'drinks',
    ),
    t(
      `${SAY} say why you would or wouldn't like to live abroad.`,
      "I'd like to try it, because I want to improve my English.",
      "I'd like to = I want to (polite).",
      'travel',
    ),
    t(
      `${SAY} explain to a friend why you are saving money.`,
      "I'm saving for a trip to Japan next year.",
      'Save for + goal.',
      'money',
    ),
  ]),

  ...tasks(arguing, 'speak', [
    t(
      `${SAY} argue whether students should wear school uniforms.`,
      "I think they should. It's cheaper for families and nobody feels judged.",
      'Give two short reasons after your view.',
      'education',
    ),
    t(
      `${SAY} is it better to travel alone or with friends? Take a side.`,
      'Alone, honestly. You meet more people and you decide everything.',
      'Honestly signals a personal view.',
      'travel',
    ),
    t(
      `${SAY} a friend says "Phones ruin dinners." Agree or disagree and explain.`,
      "I agree, mostly. People stop listening. Let's put them away.",
      "Let's… turns an opinion into a suggestion.",
      'technology',
    ),
    t(
      `${SAY} should restaurants charge for tap water? Give your view.`,
      "No. Water is basic, and it's cheap for them anyway.",
      'Anyway adds a final point.',
      'food',
    ),
    t(
      `${SAY} persuade your team to try a new tool.`,
      "Let's try it for two weeks. If it doesn't help, we go back.",
      'A small trial is easier to accept.',
      'work',
    ),
    t(
      `${SAY} argue for or against tipping in restaurants.`,
      "I'm for it when service is good. It shows you noticed the effort.",
      "I'm for it = I support it.",
      'food',
    ),
    t(
      `${SAY} respond to "Working late shows you are committed."`,
      "I don't think so. It often just shows bad planning.",
      "I don't think so is a clear but polite no.",
      'work',
    ),
    t(
      `${SAY} should cities ban short-term holiday rentals? Give a balanced view.`,
      'They should limit them. Tourists help, but locals need homes too.',
      'Limit = control, not ban completely.',
      'city',
    ),
    t(
      `${SAY} a colleague wants to cancel the weekly meeting. Argue to keep it.`,
      "Let's keep it but make it shorter. It's the only time we all talk.",
      'Offer a compromise.',
      'work',
    ),
    t(
      `${SAY} argue whether it is better to read the book before watching the film.`,
      'Book first. Your imagination does the work, and the film never matches it.',
      'Short sentences make your point stronger.',
      'media',
    ),
    t(
      `${SAY} disagree with a friend who says English grammar is impossible.`,
      "It's not impossible. It's just practice: a little every day.",
      'Just = only, it is simpler than you think.',
      'learning',
    ),
    t(
      `${SAY} argue whether everyone should learn to cook.`,
      "Definitely. It's healthier, cheaper, and great for impressing friends.",
      'Lists of three sound persuasive.',
      'food',
    ),
    t(
      `${SAY} negotiate with your partner where to go on holiday.`,
      'You pick the city, I pick the hotel. Deal?',
      'Deal? = do you agree?',
      'travel',
    ),
    t(
      `${SAY} defend taking a gap year before university.`,
      'It helps you grow up. You come back knowing what you want.',
      'Grow up = become more mature.',
      'education',
    ),
    t(
      `${SAY} respond to a colleague who says remote meetings are a waste of time.`,
      'Some are, sure. But a short call can save ten emails.',
      'Concede, then counter with but.',
      'work',
    ),
    t(
      `${SAY} argue whether shops should close on Sundays.`,
      "I'd keep them open. Many people can only shop at weekends.",
      "I'd keep… gives a firm but soft opinion.",
      'city',
    ),
    t(
      `${SAY} persuade a friend to try a language exchange.`,
      "Come with me. It's free, and you practise with real people.",
      'Come with me is a friendly push.',
      'learning',
    ),
    t(
      `${SAY} disagree politely with your manager about a deadline.`,
      "I understand the pressure, but two days isn't enough to test it properly.",
      'I understand…, but… shows respect while disagreeing.',
      'work',
    ),
    t(
      `${SAY} argue for more green spaces in your neighbourhood.`,
      'We need more parks. Kids need space to play and the air would be cleaner.',
      'Would for imagined results.',
      'city',
    ),
    t(
      `${SAY} respond to "Online friends aren't real friends."`,
      "I disagree. Some of my best friends started online. It's about trust, not where you meet.",
      "It's about X, not Y reframes the debate.",
      'social',
    ),
  ]),

  ...tasks(emphasis, 'speak', [
    t(
      `${SAY} insist, politely, that you really did send the email.`,
      'I did send it, I promise. Let me forward it again.',
      'Did + verb stresses that it happened.',
      'work',
    ),
    t(
      `${SAY} downplay a compliment about your English in a natural way.`,
      "Oh, thanks! I'm still working on it, though.",
      'Though at the end softens a statement.',
      'learning',
    ),
    t(
      `${SAY} react to surprising news with understatement.`,
      "Well, that's not ideal, is it?",
      'Understatement makes bad news sound lighter.',
      'social',
    ),
    t(
      `${SAY} interrupt politely in a meeting to add a point.`,
      'Sorry to jump in, but can I add one thing?',
      'Sorry to jump in = sorry to interrupt.',
      'work',
    ),
    t(
      `${SAY} buy time before answering a difficult question.`,
      "That's a good question. Let me think for a second.",
      'Buying time sounds natural, not weak.',
      'work',
    ),
    t(
      `${SAY} tell a short anecdote that ends with a funny twist.`,
      'So I ran to catch the train, made it just in time, and then realised it was the wrong one.',
      'Save the twist for the end.',
      'social',
    ),
    t(
      `${SAY} stress that the problem is the timing, not the idea.`,
      "It's not the idea I'm worried about. It's the timing.",
      "It's not X… It's Y puts focus on Y.",
      'work',
    ),
    t(
      `${SAY} turn down an invitation warmly but firmly.`,
      "I'd honestly love to, but I really can't this time. Rain check?",
      'Rain check = let us do it another time.',
      'social',
    ),
    t(
      `${SAY} sum up your opinion of a film in a punchy way.`,
      'Great cast, weak story. Worth it for the ending, though.',
      'Short, balanced phrases sound confident.',
      'media',
    ),
    t(
      `${SAY} show sympathy to a friend who failed an exam, without sounding fake.`,
      "Oh no, I'm so sorry. You worked so hard. Want to grab a coffee and talk?",
      'Offer something concrete after sympathy.',
      'social',
    ),
    t(
      `${SAY} clarify what you meant after a misunderstanding.`,
      'What I meant was that we need more time, not more people.',
      'What I meant was… corrects gently.',
      'work',
    ),
    t(
      `${SAY} use a rhetorical question to make a point about rising prices.`,
      'Five euros for a coffee? Who can afford that every day?',
      'A rhetorical question expects no answer.',
      'money',
    ),
    t(
      `${SAY} express mild annoyance with humour about slow Wi-Fi.`,
      'The Wi-Fi is so slow I could walk the email there faster.',
      'Exaggeration makes complaints funny.',
      'technology',
    ),
    t(
      `${SAY} highlight the one thing that matters most for a trip.`,
      'Honestly, the only thing that matters is good company. The rest is a bonus.',
      'The only thing that matters is… focuses attention.',
      'travel',
    ),
    t(
      `${SAY} give a quick, confident self-introduction for a networking event.`,
      "I'm Sara, I lead product at a small fintech, and I'm here to meet people building in payments.",
      'Name, role, reason: three short parts.',
      'work',
    ),
    t(
      `${SAY} tactfully tell a friend their plan might not work.`,
      "I love the idea. I'm just not sure the budget works yet. Can we look at it together?",
      'Love the idea first, then the doubt.',
      'money',
    ),
    t(
      `${SAY} wrap up a phone call politely when you need to go.`,
      "Listen, I'd better go, but it was great catching up. Speak soon!",
      "I'd better go signals the end of a call.",
      'social',
    ),
    t(
      `${SAY} express that you completely agree, with emphasis.`,
      "Absolutely, I couldn't agree more with you.",
      "I couldn't agree more = I totally agree.",
      'opinions',
    ),
    t(
      `${SAY} play down your own role after a team success.`,
      'It was really a team effort. I just kept everyone on track.',
      'Just reduces your own part.',
      'work',
    ),
    t(
      `${SAY} admit a mistake gracefully at work.`,
      'That one is on me. I misread the date. I will fix it today.',
      'That is on me = it is my fault.',
      'work',
    ),
  ]),

  ...tasks(personal, 'write', [
    t(
      'Write a short message to say you arrived home safely.',
      'Home safe! Thanks for tonight.',
      'Home safe is a common short text.',
      'social',
    ),
    t(
      'Write two sentences about your best friend.',
      'My best friend is Paolo. He is funny and very kind.',
      'He is + adjective.',
      'friends',
    ),
    t(
      'Write a short message asking a friend what time the party starts.',
      'Hi! What time does the party start?',
      'What time does… start?',
      'social',
    ),
    t(
      'Write two sentences about what you do on Sundays.',
      'On Sundays I sleep late. Then I have lunch with my family.',
      'On + day.',
      'routine',
    ),
    t(
      'Write a short note for your flatmate: you bought milk and bread.',
      'I bought milk and bread. They are in the kitchen.',
      'Bought is the past of buy.',
      'home',
    ),
    t(
      'Write a short message wishing a colleague happy birthday.',
      'Happy birthday! Have a great day!',
      'Have a great day is a warm ending.',
      'work',
    ),
  ]),

  ...tasks(connected, 'write', [
    t(
      'Write 2-3 sentences about your best holiday ever.',
      'My best holiday was in Sicily. The sea was beautiful and we ate amazing food every day.',
      'Past simple for a finished holiday.',
      'travel',
    ),
    t(
      'Write a short message asking a friend to recommend a good series.',
      "I've finished my series and need something new. Any recommendations?",
      'Any recommendations? is short and natural.',
      'media',
    ),
    t(
      'Write 2-3 sentences describing your workplace.',
      'I work in a big open office. It is noisy, but my colleagues are friendly.',
      'But adds a contrast.',
      'work',
    ),
    t(
      'Write a short message telling a friend you got a new job.',
      'Big news: I got the job! I start next month.',
      'Big news: grabs attention in a message.',
      'work',
    ),
    t(
      'Write 2-3 sentences about a typical aperitivo with your friends.',
      'We meet at a bar near the river after work. We have a spritz, eat some snacks and talk for hours.',
      'Present simple for habits.',
      'drinks',
    ),
    t(
      'Write a short message asking a neighbour to keep the noise down, politely.',
      'Hi, sorry to bother you. Could you keep the music down a bit after eleven? Thanks!',
      'Sorry to bother you opens a polite request.',
      'home',
    ),
    t(
      'Write 2-3 sentences about a sport or activity you do.',
      'I go running twice a week. It helps me relax, and I sleep better.',
      'Go + -ing for many activities.',
      'free_time',
    ),
    t(
      'Write a short message saying you will bring something to a dinner party.',
      "I'll bring dessert. Is tiramisu OK?",
      "I'll for offers and promises.",
      'food',
    ),
    t(
      'Write 2-3 sentences about the last book or article you read.',
      'I read an article about sleep. It said most adults need seven hours, so I go to bed earlier now.',
      'So shows the result.',
      'media',
    ),
    t(
      'Write a short message to a friend: the restaurant is full, suggest another place.',
      'Da Gino is full tonight. Shall we try the Thai place next door?',
      'Shall we…? makes a suggestion.',
      'food',
    ),
  ]),

  ...tasks(email, 'write', [
    t(
      'Write a short email to a friend inviting them to visit your city for a weekend.',
      "Why don't you come for a weekend in May? You can stay at mine, and I'll show you the best bars.",
      'Stay at mine = stay at my place.',
      'friends',
    ),
    t(
      'Write a short message to a colleague asking to swap shifts and saying why.',
      'Hi Marta, could we swap shifts on Friday? I have a family dinner. I can cover your Monday.',
      'Offer something in return.',
      'work',
    ),
    t(
      'Write a short message congratulating a friend on their engagement.',
      "Congratulations! That's wonderful news. I'm so happy for you both!",
      "I'm so happy for you is warm and natural.",
      'friends',
    ),
    t(
      'Write a short email to a gym asking to pause your membership for a month.',
      'Hello, I am travelling in July. Could I pause my membership for a month? Thank you.',
      'Pause = stop for a short time.',
      'free_time',
    ),
    t(
      'Write a short message telling your group chat about a new bar you discovered.',
      'Found a great new bar near the station: cheap spritz and a nice terrace. Shall we try it on Friday?',
      'Messages can drop I: Found a great…',
      'drinks',
    ),
    t(
      'Write a short email to a teacher explaining you will miss the next lesson.',
      "Dear Ms Rossi, I'm sorry, but I can't come to Thursday's lesson because of a work trip. Could you send me the homework?",
      "Thursday's lesson: possessive with 's.",
      'learning',
    ),
    t(
      'Write a short reply accepting a dinner invitation and offering to bring something.',
      "I'd love to come! Can I bring anything? Wine or dessert?",
      "I'd love to is a warm yes.",
      'food',
    ),
    t(
      'Write a short message to a friend giving directions to your flat.',
      "Get off at Garibaldi, take the first left, and it's the green door at number eight.",
      'Imperatives for directions: get off, take.',
      'city',
    ),
    t(
      'Write a short email asking a colleague for feedback on your presentation.',
      'Hi Tom, could you have a quick look at my slides before Friday? Any feedback is welcome.',
      'Have a quick look = check briefly.',
      'work',
    ),
    t(
      'Write a short message to a friend sharing a funny moment from your day.',
      'Today my boss called me Maria all morning. My name is Marta. I just went with it!',
      'Went with it = accepted it without correcting.',
      'work',
    ),
    t(
      'Write a short email complaining kindly to a neighbour about bikes blocking the entrance.',
      'Hi, just a quick note: the bikes in the entrance make it hard to get in with a pram. Could we find another spot for them? Thanks!',
      'Just a quick note softens a complaint.',
      'home',
    ),
    t(
      'Write a short message thanking a colleague for helping you.',
      'Thanks so much for your help yesterday. You saved me hours!',
      'You saved me hours shows real thanks.',
      'work',
    ),
  ]),

  ...tasks(detailed, 'write', [
    t(
      'Write a short paragraph comparing living alone and sharing a flat.',
      'Living alone gives you peace and freedom, but it is expensive and sometimes lonely. Sharing is cheaper and more social, although you need patience.',
      'Although adds a contrast within the sentence.',
      'home',
    ),
    t(
      'Write a short paragraph describing a person who influenced you.',
      'My grandmother taught me to be patient. She never rushed, and she always listened before giving advice.',
      'Past simple for someone’s habits in the past.',
      'family',
    ),
    t(
      'Write a short paragraph on whether tourists should learn a few words of the local language.',
      'Yes. A few words like hello and thank you show respect, and locals are usually much friendlier in return.',
      'In return = as a response.',
      'travel',
    ),
    t(
      'Write a short paragraph explaining how you organise a busy week.',
      'On Sunday I plan the week and block time for important tasks. I keep evenings free twice a week, otherwise I burn out.',
      'Otherwise = if not.',
      'routine',
    ),
    t(
      'Write a short paragraph describing a city you would love to live in and why.',
      'I would love to live in Lisbon. It is sunny, relaxed and close to the sea, and the cost of living is still reasonable.',
      'Would love to for wishes.',
      'city',
    ),
    t(
      'Write a short paragraph on the advantages of learning a language through films and series.',
      'Series show how people really speak: fast, with slang and jokes. With subtitles in English you learn useful phrases without noticing.',
      'Without + -ing.',
      'learning',
    ),
    t(
      'Write a short paragraph describing a problem in your neighbourhood and a possible solution.',
      'Parking is a nightmare in my area. A small car-sharing scheme and better buses would reduce the number of cars.',
      'Would for a proposed solution.',
      'city',
    ),
    t(
      'Write a short paragraph about a habit you want to change and how.',
      'I check my phone too often. From now on I will leave it in another room while I work.',
      'From now on = starting today.',
      'routine',
    ),
    t(
      'Write a short review of a café or bar for a review website.',
      'Cosy place with great coffee and friendly staff. It gets crowded at lunch, so go early. Prices are fair.',
      'Reviews can drop the subject: Cosy place…',
      'food',
    ),
    t(
      'Write a short paragraph explaining why teamwork matters in your job.',
      'Nobody can see every problem alone. When we review each other’s work, we catch mistakes early and learn faster.',
      'When + present for general truths.',
      'work',
    ),
    t(
      'Write a short paragraph giving advice to someone starting a new job.',
      'Ask questions early, even simple ones. Learn names quickly, and take notes in the first weeks.',
      'Imperatives give clear advice.',
      'work',
    ),
    t(
      'Write a short paragraph describing how your city changes in summer.',
      'In summer the city empties in August. Many shops close, but the evenings are lively, with concerts and markets outdoors.',
      'In + month or season.',
      'city',
    ),
  ]),

  ...tasks(professional, 'write', [
    t(
      'Write a short email to a client apologising for a delay and giving a new date.',
      'I am sorry for the delay on the design files. Due to a supplier issue, we will deliver them on Thursday 12th instead of Monday.',
      'Due to + noun gives the reason formally.',
      'work',
    ),
    t(
      'Write a short proposal email suggesting a pilot project to your manager.',
      'I would like to propose a four-week pilot of automated testing on the checkout. If it cuts bugs by a third, we can extend it to other areas.',
      'If + present, will/can for a measurable plan.',
      'work',
    ),
    t(
      'Write a short paragraph summarising customer feedback for your team.',
      'Most customers like the new design, but many find checkout slow on mobile. Fixing the payment step should be our first priority.',
      'Most…, but many… summarises mixed feedback.',
      'work',
    ),
    t(
      'Write a short email declining a meeting invitation and suggesting an alternative.',
      'Thank you for the invitation. I am not available on Tuesday, but I could meet on Wednesday morning or send my input by email.',
      'Offer two alternatives.',
      'work',
    ),
    t(
      'Write a short paragraph explaining a technical decision to non-technical colleagues.',
      'We are moving to a new hosting provider because the current one has too many outages. Customers should notice faster pages and fewer errors.',
      'Explain the benefit, not the technology.',
      'technology',
    ),
    t(
      'Write a short email asking your manager for a salary review.',
      'I would like to discuss a salary review. Over the last year I have led two major projects and taken on team training.',
      'Over the last year + present perfect lists achievements.',
      'work',
    ),
    t(
      'Write a short paragraph presenting the risks of launching a product too early.',
      'Launching early could damage our reputation if users hit basic bugs. A two-week delay would cost less than losing their trust.',
      'Could and would compare possible outcomes.',
      'work',
    ),
    t(
      'Write a short message introducing two colleagues by email.',
      'Anna, meet Paolo, our new data analyst. Paolo, Anna runs the marketing team and would love your help with campaign reports.',
      'Meet X is a common email introduction.',
      'work',
    ),
    t(
      'Write a short paragraph giving feedback to a supplier on poor quality.',
      'The last two deliveries contained several damaged items. Please check your packaging process and confirm the changes by Friday.',
      'Facts, request, deadline.',
      'work',
    ),
    t(
      'Write a short end-of-year message to your team highlighting achievements.',
      'What a year! We launched the app, doubled our users and still found time for pizza on Fridays. Thank you all.',
      'One personal detail keeps it warm.',
      'work',
    ),
  ]),
];

export const PRODUCTION_TASKS_MORE_BANK: FoundationItemPack = {
  id: 'bank.production_tasks.v2',
  items,
};
