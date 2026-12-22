import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { taskLines } from './compact.js';

// Speaking and writing tasks by purpose, A2 to B2: describing, telling, explaining, solving and
// arguing. The model answer is one good way to do it, never the only one.

const production = (
  id: string,
  domain: 'speaking' | 'writing',
  level: Concept['level'],
  title: string,
  description: string,
): Concept => ({ id, domain, level, title, description });

export const PRODUCTION_TOPICS_CONCEPTS: readonly Concept[] = [
  production('en.speak.describing', 'speaking', 'A2', 'Describing', 'People, places and objects.'),
  production(
    'en.speak.storytelling',
    'speaking',
    'B1',
    'Telling a story',
    'What happened, in order.',
  ),
  production(
    'en.speak.solving_problems',
    'speaking',
    'B2',
    'Solving problems',
    'Complaints and deals.',
  ),
  production(
    'en.write.everyday_messages',
    'writing',
    'A2',
    'Everyday messages',
    'Clear short texts.',
  ),
  production(
    'en.write.stories_opinions',
    'writing',
    'B1',
    'Stories and opinions',
    'A linked paragraph.',
  ),
  production(
    'en.write.essays_reports',
    'writing',
    'B2',
    'Essays and reports',
    'A structured argument.',
  ),
];

const builder = createPackBuilder({
  idPrefix: 'bank.prod3',
  tag: 'production',
  register: 'neutral',
  concepts: PRODUCTION_TOPICS_CONCEPTS,
});

const speak = (key: string, text: string) =>
  taskLines(
    builder,
    builder.concept(`en.speak.${key}`, `speak_${key}`),
    'speak',
    'conversation',
    text,
  );
const write = (key: string, text: string) =>
  taskLines(builder, builder.concept(`en.write.${key}`, `write_${key}`), 'write', 'writing', text);

export const PRODUCTION_TOPICS_BANK: FoundationItemPack = {
  id: 'production-topics',
  items: [
    ...speak(
      'describing',
      `describe your best friend: appearance, character, and one thing you do together. => My best friend is Luca. He's tall, with short dark hair, and he's very funny. We play tennis every Thursday. | Use "is" for appearance and character: he's tall, he's funny.
      describe the room you are in now. Say at least three things you can see and where they are. => I'm in my kitchen. There's a big table in the middle and a window on the left. The fridge is next to the door. | "There is / there are" introduces things; then say where: next to, on the left.
      compare your town now and ten years ago. => It's bigger and noisier now. There are more restaurants, but there are fewer small shops. | Comparatives: bigger, noisier, more, fewer.
      describe what you are wearing today and why you chose it. => I'm wearing jeans and a blue jumper because it's cold and I'm working from home. | For clothes right now, use "I'm wearing".
      you have lost your bag on the bus. Describe it to the person at the lost property office. => It's a small brown leather bag with a long strap. There's a red wallet inside, and my keys. | Order: size, colour, material. A small brown leather bag.
      describe your favourite meal and how to make it in three steps. => My favourite meal is pasta with pesto. First you cook the pasta, then you add the pesto, and finally you put some cheese on top. | Order the steps with first, then, finally.
      describe a typical Sunday in your family. => We get up late and have a big breakfast. After lunch we usually go for a walk, and in the evening we watch a film. | Use the present simple with usually, always, never.
      tell a tourist which place to visit in your area and what they can do there. => You should go to the lake. You can swim, rent a boat, and there's a really good ice cream shop. | "You should" gives advice; "you can" says what is possible.
      describe the weather in your area in winter and in summer. => In winter it's cold and foggy, and it sometimes snows. Summers are very hot, so we go to the mountains. | "It" starts most weather sentences: it's cold, it snows.
      describe a photo on your phone: who is in it, where, and what is happening. => This is my sister on a beach in Greece. She's laughing because a wave has just hit her. | For the action in a photo use is/are + -ing.`,
    ),
    ...speak(
      'storytelling',
      `tell a friend about a journey that went wrong. Say what happened and how it ended. => We were driving to Genoa when the car broke down. We waited two hours for help, so we missed the ferry. In the end we slept in a tiny hotel, and it was actually fun. | Set the scene with the past continuous, then use the past simple for events.
      tell the story of how you met an important person in your life. => I met Paolo at a language course. We were the only two who hadn't done the homework, so we started laughing, and we've been friends ever since. | "Ever since" + present perfect links the story to now.
      talk about something you were afraid to do, but did anyway. => I was terrified of speaking in public, but last year I had to give a talk at work. My hands were shaking, but nobody noticed, and afterwards I felt great. | Say how you felt before, during and after.
      tell the plot of a film or a book you liked, without the ending. => It's about a man who wakes up every morning on the same day. At first he goes crazy, but then he starts to change. I won't tell you how it ends! | Tell plots in the present simple.
      talk about a childhood memory with your grandparents or another relative. => Every summer I used to stay with my grandmother. We would pick tomatoes early in the morning, and she always let me drive the tractor for a minute. | "Used to" and "would" describe repeated past actions.
      tell someone about a misunderstanding that was funny in the end. => I told my English boss that I was "excited to know him", and he looked confused. Later a colleague explained that I meant "pleased to meet you". We still laugh about it. | A funny story needs a short setup and a clear last line.
      describe a decision that changed something in your life. => Five years ago I decided to leave my job and go back to university. It was hard, because I had no money, but if I hadn't done it, I wouldn't be a nurse today. | Finish with the result: what is different today.
      tell a friend about a meal you will never forget. => It was in a small village in Portugal. We'd been walking all day, and an old lady offered us soup. It was only potatoes and cabbage, but it was the best thing I'd ever eaten. | The past perfect gives the background: we'd been walking.
      explain what you did last weekend, linking at least four actions. => On Saturday I got up late, then I cleaned the flat. After that I met Sara in town, and we ended up staying out until two. | Vary the links: then, after that, in the end.
      tell someone about the best advice you have ever received. => When I started working, my father told me to ask one question every day. I thought it was silly, but I still do it, and it has helped me a lot. | Report advice with "told me to" + verb.`,
    ),
    ...speak(
      'solving_problems',
      `your online order arrived broken. Call the shop, explain the problem and say what you want. => Hi, I'm calling about a lamp I ordered last week. It arrived with a broken base, so I'd like a replacement or, if that isn't possible, a full refund. | State the problem, then what you want, then an alternative.
      your neighbour plays loud music at night. Talk to them politely and suggest a compromise. => Hi, sorry to bother you. I'm not sure if you realise, but the music is quite loud at night. Would it be possible to turn it down after eleven? I'd really appreciate it. | Soften with "I'm not sure if you realise" and "Would it be possible".
      your flight has been cancelled and you have an important meeting tomorrow. Talk to the airline staff. => I understand it's not your fault, but I need to be in Berlin by nine tomorrow. Could you put me on another airline tonight? And who will cover the hotel if not? | Stay polite but specific: say when and where you must be.
      two friends want different holidays, one the sea and one the mountains. Suggest a solution. => Why don't we split the week? We could spend three days by the lake, where you can swim, and then go up to the mountains. That way everybody gets something. | Offer ideas with "Why don't we" and "We could".
      you can't finish a project on time. Tell your manager, explain why and propose a plan. => I wanted to let you know early that we won't finish by Friday. The client changed two things yesterday. If we move the testing to Monday, we can deliver on Tuesday without cutting corners. | Bad news works best with a reason and a plan.
      you have been charged twice for the same dinner. Speak to the restaurant manager. => Excuse me, there seems to be a mistake. My card has been charged twice for the same bill. Here are both payments. Could you cancel one of them, please? | "There seems to be a mistake" is firm without accusing anybody.
      your team is divided about a decision. Summarise both sides and suggest how to move on. => So, some of us want to launch now, and others would rather wait for more tests. Both have a point. How about launching with a small group first and deciding after two weeks? | Show that you have understood both sides before you propose something.
      you want to return something but you have lost the receipt. Convince the shop assistant. => I'm afraid I've lost the receipt, but I paid by card, so I can show you the payment on my phone. Would you be able to exchange it, at least? | Admit the problem first, then offer other proof.
      your landlord wants to raise the rent. Negotiate with good reasons. => I understand that costs have gone up, but I've always paid on time and I repaired the kitchen myself. Would you consider a smaller increase if I sign for two more years? | Give something in exchange: "if I sign for two more years".
      a colleague takes credit for your work. Talk to them privately. => Can I talk to you about yesterday's meeting? I felt uncomfortable when you presented the design as yours. I'd like us to make it clear next time who did what. | Describe your reaction with "I felt", not "You always".`,
    ),
    ...write(
      'everyday_messages',
      `Write a message to your neighbour. You are having a party on Saturday: say when it is, apologise for the noise and invite them. => Hi! I'm having a small party on Saturday from eight. I'm sorry if there's some noise. We'll stop the music at midnight. Please come and have a drink with us! | Give the day, the time and a friendly ending.
      Write an email to a language school. Ask about the price, the times and the level of a course. => Hello, I'm interested in your English course. How much does it cost, and what time are the lessons? I think my level is A2. Is there a test? Thank you, Marco | Ask one clear question at a time.
      A friend invited you to dinner, but you can't go. Write a reply: thank them, give a reason and suggest another day. => Thanks for the invitation! I'd love to come, but I'm working on Friday evening. Are you free next Wednesday? I can cook this time. | Thank, reason, new idea.
      Write a note for a guest who is staying at your flat while you are away: the wifi, the heating and one thing not to do. => Welcome! The wifi password is on the fridge. The heating is too high sometimes, so turn it down at night. Please don't open the bathroom window, it's broken. Enjoy your stay! | Instructions use the simple verb: turn, open, don't open.
      Write a short message to your doctor's surgery to change an appointment. => Hello, I have an appointment with Dr Bianchi on Tuesday at ten, but I can't come because of work. Is there anything free on Thursday or Friday? Thank you, Anna Neri | Say which appointment, why, and what you need.
      Describe your last holiday to an online friend: where, with whom, what you did and how it was. => Last summer I went to Croatia with my brother. We swam every day and ate a lot of fish. The people were very friendly, but it was too hot for me! | Use the past simple: went, swam, ate, was.
      Write an advert to sell your old bike: describe it, give the price and say how to contact you. => For sale: blue city bike, five years old, in good condition. The lights are new. 80 euros. You can see it any evening after six. Call or text Sara on this number. | Adverts are short: age, condition, price, contact.
      Write to a friend about your new flat: what it is like and what you like or don't like. => My new flat is great! It's on the third floor and it has a small balcony. The kitchen is tiny, but it's very quiet. Come and see it! | Link the good and the bad with "but".
      You are late for a meeting with a friend. Write a message: apologise, explain and say when you will arrive. => So sorry! The bus didn't come, so I'm walking. I'll be there in fifteen minutes. Get a coffee and I'll pay for it! | Use "I'll be there in..." for your arrival.
      Write about your job or your studies: what you do, when, and one thing you would like to change. => I work in a shop in the centre from Tuesday to Saturday. I like my colleagues, but I'd like to finish earlier in the evening. | "I'd like to" + verb for a wish.`,
    ),
    ...write(
      'stories_opinions',
      `Write a story (80-100 words) that starts: "When I opened the door, I couldn't believe my eyes." => When I opened the door, I couldn't believe my eyes. My whole family was standing there with a cake. I had told everyone that I didn't want a party, because I hate surprises. My mother was wearing a silly hat and my brother was filming. For a second I was angry. Then I saw my grandfather, who had travelled six hours by train, and I started to cry. It was the best birthday I've ever had, but please, never again. | Mix the past perfect (background), past continuous (scene) and past simple (events).
      Is it better to live in a city or in the country? Write a paragraph with your opinion, two reasons and one point against. => In my opinion it's better to live in a small city. First of all, you can walk everywhere, so you save time and money. Secondly, there are enough things to do in the evening. On the other hand, it can be hard to find work, and I know people who had to leave. Still, I wouldn't swap it for a big city. | Organise with first of all, secondly, on the other hand.
      Write an email to a friend who wants to learn your language. Give three pieces of advice. => Hi Kate, great news! If I were you, I'd start with songs, because they're easy to remember. Try to speak from the first week, even if you make mistakes. And don't study for hours: ten minutes a day is better. We can chat on Sundays if you like! | Advice: if I were you I'd..., try to..., don't...
      Describe a problem you had with a product or a service, and what the company did about it. => Last month I bought a coffee machine online, but it leaked from the first day. I wrote to the company and they answered within an hour. They asked me for a photo and sent a new one, and they let me keep the old one for parts. I was so surprised that I've already recommended them to two friends. | Tell it in order: problem, what you did, result.
      Should children under fourteen have a smartphone? Write your opinion with reasons and an example. => I don't think children under fourteen need a smartphone. They can call their parents with a simple phone, and they sleep better without a screen. My niece got one at eleven and stopped reading completely. However, I understand parents who worry about their child being left out. Perhaps the best solution is for the whole class to wait together. | Support an opinion with an example, then admit the other side.
      Write a review of a film or series you have watched: what it is about, what you liked, what you didn't, and who should watch it. => I've just finished a series about a small hospital in the mountains. The stories are simple, but the characters feel real, especially the old nurse. The middle episodes are a bit slow, and I guessed the ending. If you like quiet stories, you'll enjoy it. If you need action, choose something else. | Reviews use the present for the story and "If you like..." for advice.
      You have won a weekend for two anywhere in Europe. Write about where you would go, with whom and what you would do. => If I could choose any place, I'd go to Lisbon with my sister. We've talked about it for years. We'd take the old tram, eat too many custard tarts and listen to music in a tiny bar. I wouldn't visit a single museum. She would probably complain, but she'd thank me later. | Imagined situations take "would".
      Write to your manager asking to work from home two days a week. Explain why and how it would work. => Dear Helen, I'd like to ask if I could work from home on Tuesdays and Thursdays. My journey takes three hours a day, and I concentrate better at home when I write reports. I'd be online from nine to six, and I'd come in for client meetings. Could we try it for a month? Best wishes, Paolo | Make the request, give the reason, remove the worry, propose a trial.
      Describe a tradition in your family or your town, and say what it means to you. => On the first Sunday of September my town cooks one enormous fish stew. Everyone brings something, even if it's only bread, and people who haven't spoken all year sit at the same table. When I was young I found it boring. Now I live far away, and it's the only date I never miss. | End with your feeling: it makes a description personal.
      Write a message to an online group: ask for advice about moving to an English-speaking country. => Hi all, I'm thinking of moving to Ireland next year. I've been a cook for six years and my English is about B1. Has anyone found a job before moving, or is it better to look when you're there? I'd also like to know how expensive rooms really are. Any advice would be great, thanks! | Give the facts people need before you ask your questions.`,
    ),
    ...write(
      'essays_reports',
      `"Social media has made friendships weaker." Write a short essay (120-150 words): present both sides and give your opinion. => It is often claimed that social media has weakened friendship. There is some truth in this. Pressing a button takes less effort than making a call, and it is easy to confuse knowing about people with knowing them. Many of us also spend evenings with friends while looking at a screen. On the other hand, these tools keep alive friendships that would once have died with a house move. I speak to my oldest friend every day, although she lives in Canada. For people who are ill or isolated, online contact may be the only contact available. In my view, social media does not weaken friendship; it reveals how much we invest in it. Used to arrange a walk, it helps. Used instead of the walk, it does not. The difference is not in the phone, but in us. | Plan: claim, one side, other side, your view with a reason.
      Write a report for your manager on how staff use the office kitchen. Include the problems and two recommendations. => This report looks at how the kitchen is used and suggests improvements. Most staff use it between 12:30 and 1:30, when there is often a queue for the microwave. The main complaints concern dirty dishes and food left in the fridge for weeks. Two changes would help. First, a second microwave would cut waiting times. Second, the fridge should be emptied every Friday, with a notice explaining this. Both measures are cheap and could start next month. | Reports are neutral: aim, findings, recommendations.
      Write a formal letter of complaint about a course that did not match its description. Say what you expect. => Dear Sir or Madam, I am writing to complain about the photography course I attended in May. Your website promised groups of eight and a professional studio. In fact there were nineteen of us, and four of the six lessons took place in a classroom without lights. I raised the matter with the teacher, who agreed but was unable to help. I would therefore like a refund of half the fee. I look forward to hearing from you within two weeks. Yours faithfully, Elena Ricci | Facts first, then a precise request with a deadline.
      Should university be free for everyone? Write a paragraph that argues one side and answers one objection. => University should be free, because society benefits from it as much as the student does. We all need doctors and engineers, whether or not we studied ourselves. Critics reply that it is unfair to make a bus driver pay for a future lawyer's degree. However, that lawyer will earn more and pay more tax for forty years. The alternative, a large debt at the age of twenty-two, does not stop the rich. It only stops the rest. | Name the objection with "Critics reply that", then answer it with "However".
      Write an article for a local magazine about a change you would like to see in your town, and persuade your readers. => Have you ever tried to cross our main street with a pushchair? I have, and I do not recommend it. Every day four hundred children walk to the school on the other side, past cars that rarely slow down. A crossing with lights would cost less than the fountain we mended last year. Other towns have done it and accidents have fallen by half. Let's not wait for the first one here. Come to the council meeting on Thursday, and bring the pushchair. | Hook the reader with a question and finish with something to do.
      Describe a chart: in 2010 20% of people in a town cycled to work, in 2015 25%, in 2020 45%. Summarise the trend and suggest possible reasons. => The chart shows the share of residents who cycled to work between 2010 and 2020. The figure rose slightly in the first five years, from 20 to 25 per cent, before climbing sharply to 45 per cent in 2020. In other words, it more than doubled over the decade. The sudden increase may be due to new cycle lanes or higher petrol prices, although the chart itself does not tell us the cause. | Trend words: rose slightly, climbed sharply, more than doubled.
      Write a proposal to improve English lessons at your school or company. Explain the current situation and your idea. => At present our lessons focus on grammar, and most of us still avoid speaking in meetings. I propose replacing one lesson in three with a conversation hour in small groups, led by a different student each time. This would cost nothing and would give everyone at least ten minutes of speaking. We could test the idea for two months and then ask participants whether they feel more confident. | A proposal needs a problem, an idea, its benefit and a way to check it.
      "People should retire later because we live longer." Discuss, giving your own view. => Since people live longer, it seems logical that they should work longer. Pensions are expensive, and many people in their sixties enjoy their jobs and have a lot to teach. Yet averages hide important differences. A teacher may be able to continue until seventy; a builder's back often gives up at fifty-five. What is more, those who do the hardest jobs also tend to live shorter lives. I would therefore support a flexible age, which depends on the kind of work and on how many years a person has already done. | Challenge a general statement by showing whom it doesn't fit.
      Write an email to a colleague abroad explaining why a project is behind schedule and what will happen next. => Hi Ingrid, I wanted to update you on the website. We are about ten days behind, mainly because the translations arrived late and contained several errors. They have now been corrected. We will finish testing by the 14th and go live on the 18th. Nothing changes for your campaign, but I would avoid sending the newsletter before the 20th, just to be safe. Let me know if that causes any problems. | Situation, cause, new dates, effect on the reader.
      Write a review of a book or an exhibition that disappointed you, being critical but fair. => I had been looking forward to this exhibition for months, so perhaps my expectations were too high. The photographs themselves are superb, particularly the portraits of fishermen. Unfortunately, they are hung so close together that you can hardly step back to see one, and the texts explain far too little. At eighteen euros, visitors deserve better. The catalogue, on the other hand, is excellent. My advice is to buy that and enjoy it at home. | Fair criticism names what works as well as what doesn't.`,
    ),
  ],
};
