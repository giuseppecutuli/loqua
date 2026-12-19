import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import { CONCEPTS } from '../knowledge-graph.js';

import { createPackBuilder, type TaskSpec } from './builder.js';

// Free speaking and writing tasks for daily sessions, scored by AI (production.evaluate). Each
// task has a short, natural model answer: the goal is a direct answer a proficient speaker would
// give, not a long one. Tasks lean on everyday conversation: small talk, plans, work, opinions.

const { concept, tasks } = createPackBuilder({
  idPrefix: 'bank.prod',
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
      `${SAY} introduce yourself to a new colleague: your name and where you are from.`,
      "Hi, I'm Marco. I'm from Turin.",
      "Use I'm, not I am, when you speak: it sounds more natural.",
      'work',
    ),
    t(
      `${SAY} tell someone what you do for work.`,
      "I'm a software developer. I work for a small company.",
      'Use a/an before a job: I am a developer.',
      'work',
    ),
    t(
      `${SAY} a guest at a party asks "How do you know Sara?". Answer.`,
      'We work together. And you?',
      'Answer briefly, then ask the question back: And you?',
      'social',
    ),
    t(
      `${SAY} say where you live and who you live with.`,
      'I live in Milan with my partner and our cat.',
      'Use live with + people: I live with my sister.',
      'home',
    ),
    t(
      `${SAY} say how old you are and when your birthday is.`,
      "I'm thirty-one. My birthday is in May.",
      "Age uses be: I'm thirty, not I have thirty.",
      'personal',
    ),
    t(
      `${SAY} tell a new friend two things you like doing at the weekend.`,
      'I like cooking and going for long walks.',
      'Like + -ing: I like cooking.',
      'free_time',
    ),
    t(
      `${SAY} ask a new neighbour three simple questions about themselves.`,
      'Where are you from? What do you do? Do you like it here?',
      'Questions need do/does: What do you do?',
      'social',
    ),
    t(
      `${SAY} spell your first name and say your phone number slowly.`,
      'My name is Luca: L-U-C-A. My number is three four seven, two one five, nine eight.',
      'Say phone numbers in small groups of digits.',
      'personal',
    ),
    t(
      `${SAY} say which languages you speak and how well.`,
      'I speak Italian and a bit of English.',
      'A bit of = a little. It sounds natural and modest.',
      'personal',
    ),
    t(
      `${SAY} at the end of a short chat, say it was nice to meet the person.`,
      'It was really nice to meet you. See you around!',
      'See you around is a friendly, informal goodbye.',
      'social',
    ),
    t(
      `${SAY} describe your family in two short sentences.`,
      'I have one brother. My parents live near Rome.',
      'People is plural; family members take normal plural verbs.',
      'family',
    ),
    t(
      `${SAY} someone asks "What do you do in your free time?". Answer naturally.`,
      'Not much, really. I play football and watch series.',
      'Short, honest answers are normal in small talk.',
      'free_time',
    ),
  ]),

  ...tasks(transactions, 'speak', [
    t(
      `${SAY} order a drink and a snack at a café.`,
      'Can I have a cappuccino and a croissant, please?',
      'Can I have…, please? is the most natural way to order.',
      'food',
    ),
    t(
      `${SAY} ask how much a train ticket to London costs and if there is a return.`,
      'How much is a ticket to London? Is there a return?',
      'How much is…? is shorter than How much does it cost…?',
      'transport',
    ),
    t(
      `${SAY} at an aperitivo, offer to get your friend another drink.`,
      'Do you want another one? My round.',
      'My round = I am paying for this round of drinks.',
      'drinks',
    ),
    t(
      `${SAY} book a table for four people at eight tonight.`,
      "Hi, I'd like to book a table for four at eight tonight.",
      "I'd like to… is polite and short.",
      'food',
    ),
    t(
      `${SAY} tell the waiter there is a problem: your dish is cold.`,
      "Excuse me, sorry, my pasta's a bit cold. Could you warm it up?",
      'A bit softens a complaint and sounds polite.',
      'food',
    ),
    t(
      `${SAY} ask a shop assistant if they have the same shoes in a bigger size.`,
      'Do you have these in a size forty-three?',
      'Use these/those for things you are pointing at.',
      'shopping',
    ),
    t(
      `${SAY} ask for directions to the nearest pharmacy.`,
      'Excuse me, is there a pharmacy near here?',
      'Is there a… near here? is the simplest way to ask.',
      'city',
    ),
    t(
      `${SAY} at a hotel, say you have a reservation and ask what time breakfast is.`,
      "Hi, I've got a reservation under Rossi. What time is breakfast?",
      'Under + surname is how you say whose name a booking is in.',
      'travel',
    ),
    t(
      `${SAY} ask the bill at the end of dinner and if you can pay by card.`,
      'Could we have the bill, please? Can I pay by card?',
      'Pay by card, pay in cash.',
      'food',
    ),
    t(
      `${SAY} call to say you are running ten minutes late for an appointment.`,
      "Hi, it's Anna. Sorry, I'm running about ten minutes late.",
      "I'm running late is the natural phrase.",
      'work',
    ),
    t(
      `${SAY} return a shirt that is too small and ask for a refund.`,
      "Hi, I bought this shirt yesterday but it's too small. Can I get a refund?",
      'Too small (a problem) is different from very small.',
      'shopping',
    ),
    t(
      `${SAY} at the bar, ask what beers they have on tap and order one.`,
      "What have you got on tap? I'll have a pint of the lager, please.",
      "I'll have… is how people order at a bar.",
      'drinks',
    ),
  ]),

  ...tasks(reasons, 'speak', [
    t(
      `${SAY} would you rather live in a big city or a small town? Give one reason.`,
      "A big city, because there's always something to do.",
      'Because + a full sentence: because there is…',
      'opinions',
    ),
    t(
      `${SAY} a friend suggests a film tonight but you are tired. Say no and give a reason.`,
      "I'd love to, but I'm exhausted. Can we do it tomorrow?",
      "I'd love to, but… is a polite, natural no.",
      'plans',
    ),
    t(
      `${SAY} explain why you are learning English, in two sentences.`,
      'Mostly for work. I have meetings in English every week.',
      'Mostly for… is a short, natural way to give the main reason.',
      'work',
    ),
    t(
      `${SAY} at an aperitivo someone asks about your last holiday. Say where you went and if you liked it.`,
      'We went to Portugal. It was great, the food was amazing.',
      'Past simple for finished trips: we went, it was.',
      'travel',
    ),
    t(
      `${SAY} recommend a restaurant to a friend and say why.`,
      "Try Da Mario. It's cheap and the pizza is really good.",
      'Try… is a friendly way to recommend.',
      'food',
    ),
    t(
      `${SAY} in a standup, say what you did yesterday and what you are doing today.`,
      "Yesterday I finished the login page. Today I'm fixing the tests.",
      'Keep standup updates short: one sentence each.',
      'work',
    ),
    t(
      `${SAY} explain why you prefer working from home, or from the office.`,
      'I prefer the office, because I focus better and I see my colleagues.',
      'Prefer + noun/-ing: I prefer working from home.',
      'work',
    ),
    t(
      `${SAY} tell a friend about a series you are watching and if you recommend it.`,
      "I'm watching a crime series. It's a bit slow at first, but it gets really good.",
      'It gets better/good = it improves later.',
      'media',
    ),
    t(
      `${SAY} a colleague asks why you were late this morning. Explain briefly.`,
      'Sorry, my train was cancelled, so I had to take the bus.',
      'So introduces the result: …, so I had to…',
      'work',
    ),
    t(
      `${SAY} say what you usually do on a Friday evening and why.`,
      'I usually go for a drink with friends. It helps me relax after the week.',
      'Usually goes before the main verb: I usually go.',
      'free_time',
    ),
    t(
      `${SAY} ask a friend to change your dinner plans to another day and say why.`,
      "Can we move dinner to Thursday? Something's come up at work.",
      "Something's come up = an unexpected problem appeared.",
      'plans',
    ),
    t(
      `${SAY} explain why you chose your job.`,
      'I like solving problems, and the job is never boring.',
      'Join two reasons with and.',
      'work',
    ),
    t(
      `${SAY} tell someone at a party what you think of the city you live in.`,
      "I like it. It's expensive, but there's a lot going on.",
      "There's a lot going on = many things happen.",
      'social',
    ),
    t(
      `${SAY} a friend asks "How was your weekend?". Answer with one detail and ask back.`,
      'Really nice, thanks. I went hiking with my sister. How about yours?',
      'How about yours? keeps the conversation going.',
      'social',
    ),
  ]),

  ...tasks(arguing, 'speak', [
    t(
      `${SAY} should offices allow four-day weeks? Give your view and one argument.`,
      'I think they should. People would be less tired and more productive.',
      'I think they should is shorter than I think that it would be good if…',
      'work',
    ),
    t(
      `${SAY} a colleague wants to add a feature before the release. Disagree politely and explain.`,
      "I see your point, but it's risky. Let's ship first and add it next sprint.",
      'I see your point, but… disagrees without sounding rude.',
      'work',
    ),
    t(
      `${SAY} is social media good or bad for friendships? Take a side and answer one objection.`,
      "Mostly good. It helps you stay in touch. Sure, it can be shallow, but that's up to you.",
      'Sure, …, but… lets you accept an objection and still win the point.',
      'opinions',
    ),
    t(
      `${SAY} convince a friend to come to an aperitivo tonight even though they are tired.`,
      "Come on, just one drink. You'll feel better, and you can leave whenever you want.",
      'Come on, just… is a friendly way to persuade.',
      'drinks',
    ),
    t(
      `${SAY} argue for or against banning cars from the city centre.`,
      "I'm in favour. The air would be cleaner and the streets safer. We'd just need better buses.",
      "I'm in favour / I'm against are clear ways to take a side.",
      'city',
    ),
    t(
      `${SAY} your manager wants a report by Friday, but it's not realistic. Negotiate.`,
      'Friday is tight. Could I send a first draft on Friday and the final version on Tuesday?',
      'Offer an alternative instead of only saying no.',
      'work',
    ),
    t(
      `${SAY} is it better to rent or to buy a flat? Give a balanced answer.`,
      'It depends. Buying is a good investment, but renting gives you more freedom.',
      'It depends is a natural start for a balanced answer.',
      'money',
    ),
    t(
      `${SAY} respond to "Remote work kills team spirit."`,
      "I'm not sure I agree. Teams can stay close if they meet in person now and then.",
      "I'm not sure I agree is a soft way to disagree.",
      'work',
    ),
    t(
      `${SAY} defend your favourite holiday destination against a friend who thinks it is boring.`,
      "Boring? No way. The beaches are quiet and the food is incredible. That's the point.",
      "That's the point = that is exactly why it is good.",
      'travel',
    ),
    t(
      `${SAY} should children learn coding at school? Give your view with an example.`,
      'Yes. It teaches logic. My nephew learned it at ten and now he loves maths.',
      'A short personal example makes an argument stronger.',
      'education',
    ),
    t(
      `${SAY} in a meeting, push back on a decision you think is too fast.`,
      "Before we decide, can we look at the costs? I'd hate to rush this.",
      "I'd hate to… is a polite way to express a worry.",
      'work',
    ),
    t(
      `${SAY} answer a friend who says "Learning a language after thirty is pointless."`,
      "I don't buy that. It's slower, maybe, but adults are more motivated.",
      "I don't buy that = I don't believe it (informal).",
      'opinions',
    ),
  ]),

  ...tasks(emphasis, 'speak', [
    t(
      `${SAY} correct a misunderstanding: you said the meeting is on Tuesday, not Thursday.`,
      'No, I said TUESDAY, not Thursday. This Tuesday.',
      'Stress the word you are correcting.',
      'work',
    ),
    t(
      `${SAY} tell a story about a small disaster at a dinner party, building up to the funny part.`,
      "So the guests arrive, everything's ready, and then the oven just dies. We ended up ordering pizza.",
      'Present tense and so/and then make a story feel live.',
      'social',
    ),
    t(
      `${SAY} politely make it clear that a deadline really cannot move.`,
      "I do understand, but the date really can't move. The client signed off on it.",
      'Do + verb (I do understand) adds emphasis.',
      'work',
    ),
    t(
      `${SAY} express strong enthusiasm about a friend's news without sounding fake.`,
      "Wait, seriously? That's brilliant news. You totally deserve it.",
      'Short reactions plus one sincere detail sound real.',
      'social',
    ),
    t(
      `${SAY} soften bad feedback to a colleague about their presentation.`,
      "The content was strong. I'd maybe cut a few slides, it felt a little long.",
      'Maybe, a few, a little soften criticism.',
      'work',
    ),
    t(
      `${SAY} use "What I…" to emphasise the most important point about a project.`,
      'What I really care about is the user experience. Everything else can wait.',
      'What I… is… puts the key idea in focus.',
      'work',
    ),
    t(
      `${SAY} change the subject smoothly at a party when the topic gets too political.`,
      'Anyway, enough of that. Did anyone see the match last night?',
      'Anyway, enough of that is a light way to move on.',
      'social',
    ),
    t(
      `${SAY} summarise a long discussion in two sentences at the end of a meeting.`,
      'So, to sum up: we launch in March, and Paolo owns the budget. Any questions?',
      'To sum up signals a short summary.',
      'work',
    ),
    t(
      `${SAY} hedge a prediction you are not sure about.`,
      "It'll probably be fine, but I wouldn't bet on it.",
      "I wouldn't bet on it = I'm not sure at all.",
      'opinions',
    ),
    t(
      `${SAY} tell someone, with irony, that their very late reply was "quick".`,
      'Wow, thanks for the lightning-fast reply. Only took you a week!',
      'Irony works with an exaggerated word and a light tone.',
      'social',
    ),
  ]),

  ...tasks(personal, 'write', [
    t(
      'Write your name, nationality and city in one or two short sentences.',
      "I'm Giulia. I'm Italian and I live in Bologna.",
      'Nationalities take a capital letter: Italian, English.',
      'personal',
    ),
    t(
      'Write a short text message to a friend: you are at the bar, where are they?',
      "I'm at the bar. Where are you?",
      'Text messages can be very short.',
      'drinks',
    ),
    t(
      'Write two sentences about your job.',
      "I'm a nurse. I work at a hospital in Naples.",
      'Use a/an before a job.',
      'work',
    ),
    t(
      'Write a short note to a colleague: you are at lunch, back at two.',
      'At lunch. Back at 2.',
      'Notes can drop I am: At lunch, back at 2.',
      'work',
    ),
    t(
      'Write three things you have in your bag.',
      'I have my phone, my keys and a book.',
      'Use and before the last item in a list.',
      'home',
    ),
    t(
      'Write a short message to thank a friend for dinner.',
      'Thanks for dinner last night! It was lovely.',
      'Thanks for + noun: thanks for dinner.',
      'social',
    ),
    t(
      'Write what you eat for breakfast on a normal day.',
      'I usually have coffee and toast.',
      'Have is the natural verb for meals: have breakfast, have coffee.',
      'food',
    ),
    t(
      'Write a short message to say you are sick and can’t come to class today.',
      "Hi, I'm sick today, so I can't come to class. Sorry!",
      'So connects the reason and the result.',
      'health',
    ),
    t(
      'Write two sentences about your favourite place in your city.',
      'I love the old market. It is busy and colourful.',
      'Adjectives go before the noun: an old market.',
      'city',
    ),
    t(
      'Write a short reply to "Are you free on Saturday?".',
      'Yes, I am! What do you want to do?',
      'Short answers repeat the auxiliary: Yes, I am.',
      'plans',
    ),
  ]),

  ...tasks(connected, 'write', [
    t(
      'Write 2-3 sentences: what did you do last weekend?',
      'On Saturday I went to the lake with friends. We had lunch there and then went for a swim.',
      'Past simple for finished time: went, had.',
      'free_time',
    ),
    t(
      'Write 2-3 sentences describing your morning routine, using first, then and after that.',
      'First I have a coffee. Then I take the bus to work. After that I check my emails.',
      'First, then, after that order your actions.',
      'routine',
    ),
    t(
      'Write a short message inviting a friend for an aperitivo on Friday, with time and place.',
      'Fancy an aperitivo on Friday? Bar Centrale at seven?',
      'Fancy…? is a casual way to invite.',
      'drinks',
    ),
    t(
      'Write 2-3 sentences about a good restaurant near you, using because.',
      'I like Trattoria Bella because the food is fresh and it is not expensive.',
      'Because + reason, in the same sentence.',
      'food',
    ),
    t(
      'Write a short message to cancel plans with a friend and suggest another day.',
      "Sorry, I can't make it tonight. How about Thursday instead?",
      "I can't make it = I can't come.",
      'plans',
    ),
    t(
      'Write 2-3 sentences about your last holiday: where, who with, and one thing you did.',
      'Last summer I went to Greece with my partner. We rented a boat and visited small islands.',
      'Put time words at the start: Last summer, I…',
      'travel',
    ),
    t(
      'Write a short review of a film or series you liked, using but.',
      'It starts slowly, but the ending is amazing. I really recommend it.',
      'But contrasts two ideas.',
      'media',
    ),
    t(
      'Write a short message to a neighbour asking them to water your plants while you are away.',
      "Hi! I'm away next week. Could you water my plants? Thanks a lot!",
      'Could you…? is a polite request.',
      'home',
    ),
    t(
      'Write 2-3 sentences comparing your city and the town where you grew up.',
      'My city is bigger and busier. My hometown is quieter, but there is less to do.',
      'Short adjectives: bigger, busier; long ones: more expensive.',
      'city',
    ),
    t(
      'Write a short message telling a colleague you will be late and why.',
      "Hi, the train is late, so I'll be about 15 minutes late. Sorry!",
      "I'll be late is more natural than I will arrive late.",
      'work',
    ),
  ]),

  ...tasks(email, 'write', [
    t(
      'Write a short email to a friend you have not seen for months: say what is new and suggest meeting.',
      "Hi Sam, it's been ages! I've changed jobs and I'm finally settling in. Are you free for a drink next week?",
      "It's been ages is the natural way to say we haven't met for a long time.",
      'friends',
    ),
    t(
      'Write a short message to a group chat organising an aperitivo: day, time, place, and ask who is in.',
      "Aperitivo on Friday at 7, Bar Luce? Who's in?",
      "Who's in? = who wants to come? Short and natural in group chats.",
      'drinks',
    ),
    t(
      'Write a short email to a colleague asking for help with a task and saying why you need it.',
      "Hi Laura, could you help me with the sales report? I'm not sure how to read the new numbers. Thanks!",
      'Say what you need first, then why.',
      'work',
    ),
    t(
      'Write a thank-you message to a host after a weekend at their house.',
      'Thanks so much for having us this weekend. We loved the walks and your cooking. Come and visit us soon!',
      'Thanks for having us is the standard phrase after staying with someone.',
      'social',
    ),
    t(
      'Write a short email to a friend recommending a place to visit in your city and why.',
      'You have to see the old port. It is beautiful at sunset and there are great little bars.',
      'You have to see… is a strong, friendly recommendation.',
      'city',
    ),
    t(
      'Write a short message to your landlord: the heating is broken, explain and ask when they can fix it.',
      'Hi, the heating stopped working yesterday and the flat is very cold. When could someone come to fix it?',
      'Stopped working is the natural way to say something broke.',
      'home',
    ),
    t(
      'Write a short message apologising for missing a friend’s birthday party.',
      "I'm so sorry I missed your party. Work was crazy. Let me take you out for a drink to make up for it.",
      'Make up for it = do something good after a mistake.',
      'friends',
    ),
    t(
      'Write a short email asking a hotel if they have a free room for two nights next weekend.',
      'Hello, do you have a double room free from Friday to Sunday next weekend? Could you tell me the price? Thank you.',
      'Free = available. Keep booking emails short and clear.',
      'travel',
    ),
    t(
      'Write a short message to a friend describing a new hobby and inviting them to try it.',
      "I've started climbing and I love it. Want to come along next Tuesday? The first session is free.",
      'Want to come along? is a casual invitation.',
      'free_time',
    ),
    t(
      'Write a short reply to a friend who asks for advice about moving abroad.',
      'Go for it! It is hard at first, but you learn so much. Just save some money before you leave.',
      'Go for it! = do it, I support you.',
      'advice',
    ),
    t(
      'Write a short update to your team: what you finished today and what is blocked.',
      'Today I finished the checkout page. The payment step is blocked: we are still waiting for the API keys.',
      'Blocked = you cannot continue because of something else.',
      'work',
    ),
    t(
      'Write a short message telling a friend about a funny thing that happened at the aperitivo.',
      'You missed a good one! Marco tried to order in French and the waiter answered in perfect Italian.',
      'You missed a good one! is a natural way to start a funny story.',
      'drinks',
    ),
  ]),

  ...tasks(detailed, 'write', [
    t(
      'Write a short paragraph: what are the pros and cons of working from home?',
      'Working from home saves time and money, and it is easier to focus. On the other hand, you can feel isolated and it is harder to switch off.',
      'On the other hand introduces the opposite side.',
      'work',
    ),
    t(
      'Write a short review of a restaurant: food, service, price, and whether you would go back.',
      'The pasta was excellent and the staff were friendly, although we waited a long time for the bill. A bit pricey, but I would definitely go back.',
      'Although adds a contrast inside one sentence.',
      'food',
    ),
    t(
      'Write a short paragraph describing a challenge you faced at work and how you solved it.',
      'Last year our main client threatened to leave. I set up weekly calls, fixed their top three issues and, in the end, they renewed the contract.',
      'Problem, action, result: a clear structure for a story.',
      'work',
    ),
    t(
      'Write a short complaint email about a delayed online order, asking for a solution.',
      'I ordered a jacket on 2 March and it still has not arrived, although the website said three days. Please send it this week or refund me.',
      'State facts first, then exactly what you want.',
      'shopping',
    ),
    t(
      'Write a short paragraph giving your opinion on tourist taxes in popular cities.',
      'I think tourist taxes are fair, as long as the money is spent on the city. Visitors use services, so a small fee seems reasonable.',
      'As long as = only if.',
      'travel',
    ),
    t(
      'Write a short paragraph describing your ideal weekend in detail.',
      'My ideal weekend starts with a slow breakfast, then a long bike ride by the sea. In the evening I would cook for friends and stay up late talking.',
      'Would describes imaginary or ideal situations.',
      'free_time',
    ),
    t(
      'Write a short paragraph explaining a tradition from your country to a foreign friend.',
      'In Italy, aperitivo is an early-evening drink with snacks, usually around seven. It is more about meeting friends than drinking.',
      'It is more about X than Y explains what really matters.',
      'culture',
    ),
    t(
      'Write a short paragraph: should cities spend more on public transport or on roads?',
      'Cities should invest in public transport. Roads fill up again as soon as they are built, while good buses and trains move many more people.',
      'While contrasts two facts in one sentence.',
      'city',
    ),
    t(
      'Write a short message to a colleague giving constructive feedback on their report.',
      'The analysis is clear and well researched. I would add a short summary at the top, because the main point gets lost on page four.',
      'Start with what works, then one concrete change with a reason.',
      'work',
    ),
    t(
      'Write a short paragraph describing how technology has changed the way you keep in touch with friends.',
      'Group chats mean I hear from old friends almost every day. However, we meet in person less, and the chats are often just memes.',
      'However starts a new sentence that contrasts the previous one.',
      'technology',
    ),
  ]),

  ...tasks(professional, 'write', [
    t(
      'Write a short email to your manager proposing a change to a weekly meeting, with reasons.',
      'I suggest we move the weekly sync to Monday morning and cut it to thirty minutes. Most updates are already in the tracker, so we could focus on blockers and decisions.',
      'I suggest we + base verb is a clear, polite proposal.',
      'work',
    ),
    t(
      'Write a short summary of a project status for senior stakeholders: progress, risk, next step.',
      'The migration is 70% complete and on budget. The main risk is the payment provider, whose new API is still unstable. We will run a full test next week and confirm the go-live date by the 15th.',
      'Lead with the outcome; stakeholders read the first line.',
      'work',
    ),
    t(
      'Write a short, diplomatic reply declining a client’s request for a large discount.',
      'Thank you for your interest. We are unable to offer a 30% discount, but we could include onboarding and three months of support at no extra cost.',
      'Decline clearly, then offer an alternative.',
      'work',
    ),
    t(
      'Write a short paragraph arguing for or against a four-day working week, anticipating one objection.',
      'A four-day week would raise productivity and help retain staff. Critics argue that customers need service five days a week, but rotating schedules solve that.',
      'Critics argue that… but… answers an objection.',
      'work',
    ),
    t(
      'Write a short incident report: what happened, the impact, and what will change.',
      'On Tuesday the checkout was down for 40 minutes after a faulty release, affecting around 300 orders. We rolled back and will add an automated test to block similar releases.',
      'Facts, impact, action: keep each to one sentence.',
      'work',
    ),
    t(
      'Write a short LinkedIn-style post about something you learned this year at work.',
      'This year I learned that saying no early saves everyone time. Pushing back on unclear requests felt uncomfortable at first, but our projects now ship faster.',
      'One clear lesson plus one concrete result keeps it credible.',
      'work',
    ),
    t(
      'Write a short email following up on a meeting, listing decisions and owners.',
      'Thanks for today. To confirm: we launch on 10 June; Sara owns the marketing plan and Luca the budget review. Next check-in is Thursday.',
      'To confirm: introduces a short list of decisions.',
      'work',
    ),
    t(
      'Write a short paragraph evaluating a tool or software you use at work.',
      'Our ticketing tool is reliable and well integrated, but the reports are hard to customise. Overall it does the job, although a lighter tool might suit a small team better.',
      'Overall introduces your final judgement.',
      'technology',
    ),
  ]),
];

export const PRODUCTION_TASKS_BANK: FoundationItemPack = {
  id: 'bank.production_tasks.v1',
  items,
};
