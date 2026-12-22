import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { readingItems } from './compact.js';

// Longer reading, A2 to B2. Several questions share a text: one for the gist, the others for
// detail, reference or inference. Wrong options reuse words from the text on purpose, so matching
// words is not enough. All texts are original.

const reading = (key: string, level: Concept['level'], title: string, description: string) =>
  ({ id: `en.read.${key}`, domain: 'reading', level, title, description }) as const;

export const READING_MORE_CONCEPTS: readonly Concept[] = [
  reading('everyday_messages', 'A2', 'Emails and longer messages', 'Plans, changes and requests.'),
  reading('practical_info', 'A2', 'Practical information', 'Adverts, rules and instructions.'),
  reading('stories_blogs', 'B1', 'Stories and blog posts', 'Following events and feelings.'),
  reading('reviews', 'B1', 'Reviews and advice', 'Opinions, reasons and recommendations.'),
  reading('opinion_articles', 'B2', 'Opinion articles', "The writer's view and how it is argued."),
];

const builder = createPackBuilder({
  idPrefix: 'bank.read2',
  tag: 'reading_more',
  register: 'neutral',
  concepts: READING_MORE_CONCEPTS,
});

const ref = (key: string) => builder.concept(`en.read.${key}`, key);

export const READING_MORE_BANK: FoundationItemPack = {
  id: 'reading-more',
  items: [
    ...readingItems(builder, ref('everyday_messages'), [
      {
        topic: 'friends',
        text: `Hi Julia,
Thanks for your message! Yes, I'd love to come to Bologna for the weekend. I finish work at five on Friday, so I can take the train at half past six and arrive at about eight. You don't need to pick me up. I remember the way to your flat.
On Saturday morning I'd like to visit the food market, because my mother wants some of that cheese I brought last time. In the evening we can do what you like, but not the cinema, please! I went three times this month.
I have to leave on Sunday before lunch. It's my nephew's birthday.
See you soon,
Dan`,
        questions: `Why is Dan writing? | To accept an invitation ; To invite Julia to his city ; To say he can't come ; To ask for directions | He says he'd love to come, and gives his travel plans.
        How will Dan get to Julia's flat from the station? | On his own ; In Julia's car ; By taxi with Julia ; With his nephew | "You don't need to pick me up. I remember the way."
        Why does Dan want to go to the market? | To buy something for his mother ; To have lunch there ; To meet his mother ; To sell some cheese | His mother wants the cheese he brought last time.
        What doesn't Dan want to do on Saturday evening? | See a film ; Eat out ; Stay at home ; Go to a concert | "Not the cinema, please!"`,
      },
      {
        topic: 'work',
        text: `Dear all,
The lift will be out of order from Monday to Wednesday next week. Please use the stairs at the back of the building, because the front stairs will be closed too while the men are working.
If you are expecting a large delivery, ask the driver to come on Thursday or Friday. If you can't use the stairs, tell me before the end of this week and you can work from the ground-floor meeting room.
I'm sorry for the trouble.
Karen, Reception`,
        questions: `Which way can people go up on Tuesday? | The back stairs ; The lift ; The front stairs ; Any stairs | The lift and the front stairs are both closed.
        What should you do if a big parcel is coming? | Ask for a different day ; Carry it up the front stairs ; Leave it in the lift ; Tell Karen on Monday | Deliveries should come on Thursday or Friday.
        Who should write to Karen this week? | People who can't climb stairs ; People who use the back stairs ; People who work on the ground floor ; All the delivery drivers | They can work from the ground-floor meeting room.`,
      },
      {
        topic: 'family',
        text: `Hi Mum,
We arrived safely! The journey was long but the kids slept in the car. The house is smaller than in the photos, but it's very clean and the garden is great. There's a little river at the end of it, so I don't let the children play there alone.
Yesterday it rained all day and we played cards. Today we went to the beach. The water was too cold for me, but Leo swam for an hour!
There's no supermarket in the village, only a tiny shop that closes at one. Tomorrow we'll drive to the next town to buy food.
Can you water my plants on Thursday? The key is with Mrs Hill.
Love, Sara`,
        questions: `What does Sara think of the house? | It's nice, but not big ; It's bigger than in the photos ; It's dirty ; It has no garden | "Smaller than in the photos, but very clean."
        Why can't the children play in the garden alone? | There's water near it ; It's too small ; It's always raining ; There are cars | There's a river at the end of the garden.
        Why will they drive to another town? | To shop for food ; To go to the beach ; To see Mrs Hill ; To swim | The village only has a tiny shop.
        What does Sara ask her mother to do? | Look after her plants ; Bring the key ; Call Mrs Hill's daughter ; Come on Thursday to the beach | "Can you water my plants on Thursday?"`,
      },
      {
        topic: 'free time',
        text: `Hello Mr Costa,
Thank you for your interest in our beginners' guitar course. There are still two places in the Tuesday group (6 to 7 p.m.). The Thursday group is full, but I can put your name on the waiting list.
You don't need any experience, but you do need your own guitar. If you don't want to buy one, the music shop next to the school rents them for ten euros a month.
The first lesson is free. If you like it, you can pay for the whole course (90 euros) after the lesson.
Kind regards,
Emma Reid`,
        questions: `Which group can Mr Costa join now? | Tuesday ; Thursday ; Both ; Neither | The Thursday group is full.
        What must students bring? | A guitar ; Ten euros ; Some experience ; The name of a shop | "You do need your own guitar."
        When do students pay for the course? | After the first lesson ; Before the first lesson ; Every month ; At the end of the course | The first lesson is free; you pay after it if you like it.`,
      },
      {
        topic: 'home',
        text: `Hi! I'm Ana, your new neighbour from flat 6. I moved in last Saturday. I'm sorry about the noise: we had to carry everything up by hand because the piano didn't fit in the lift!
I'm having a small party this Friday to meet everyone. It starts at seven and it won't finish late, because I work on Saturdays. Come for five minutes or for the whole evening. Please don't bring food, there'll be too much. But if you have a couple of chairs, I'd be very happy!
Ana (I teach music, but I promise I never play after eight.)`,
        questions: `Why did Ana make a lot of noise? | She was moving in ; She was having a party ; She was playing the piano ; She was mending the lift | "I moved in last Saturday. I'm sorry about the noise."
        What can the neighbours bring to the party? | Chairs ; Food ; Music ; Nothing at all | She has enough food but needs chairs.
        What does Ana promise? | Not to play music in the evening ; Not to have parties ; Not to work on Saturdays ; Not to use the lift | "I never play after eight."`,
      },
    ]),
    ...readingItems(builder, ref('practical_info'), [
      {
        topic: 'city',
        text: `CITY BIKES: HOW IT WORKS
1. Download the app and add your bank card. You must be 16 or over.
2. Scan the code on the bike to unlock it.
3. The first 20 minutes are free. After that, you pay 10 cents a minute.
4. Leave the bike at any station. If the station is full, the app shows you the nearest one with space and gives you ten extra minutes for free.
Is something broken? Don't ride the bike. Turn the seat backwards, so that other people can see there is a problem, and report it in the app.`,
        questions: `How much is a ride of 15 minutes? | Nothing ; Ten cents ; One euro fifty ; Two euros | The first 20 minutes are free.
        What happens if there is no space at the station? | You get more free time ; You leave the bike in the street ; You pay extra ; You call the city | The app gives you ten extra minutes.
        What does a seat turned backwards mean? | The bike is broken ; The bike is free ; The bike is taken ; The rider is under 16 | It shows other people there is a problem.`,
      },
      {
        topic: 'health',
        text: `GREENWOOD SWIMMING POOL
Open every day 7 a.m. to 9 p.m. (Sundays from 9 a.m.)
• Shower before you enter the water.
• Everyone must wear a swimming cap. You can buy one at reception for £3.
• Children under eight must be in the water with an adult.
• Lockers take a £1 coin. You get it back when you leave.
• The small pool is closed on Wednesday mornings for baby classes.
Please leave the water fifteen minutes before closing time.`,
        questions: `By what time must you be out of the water in the evening? | 8:45 ; 9:00 ; 9:15 ; 7:00 | Closing time is nine, and you leave the water fifteen minutes before.
        Who has to wear a cap? | All swimmers ; Only children ; Only people with long hair ; Only babies | "Everyone must wear a swimming cap."
        How much does a locker cost in the end? | Nothing ; £1 ; £3 ; £4 | You get the coin back when you leave.
        What is different on Wednesday mornings? | You can't use the small pool ; The pool opens later ; Children swim alone ; Caps are free | It is closed for baby classes.`,
      },
      {
        topic: 'housing',
        text: `ROOM TO RENT
Sunny room in a quiet flat, ten minutes from the university on foot. You will share the kitchen and bathroom with two students, Mia (22) and Jonas (24). £420 a month. Internet and water are included; you pay your part of the electricity.
We're looking for someone tidy who likes cooking: we usually have dinner together on Sundays. No smokers, please. We have a cat called Biscuit, so the room isn't for you if you have an allergy.
Free from 1 September for at least six months. Write to Mia, please don't call, we're often in lessons.`,
        questions: `What isn't included in the price? | Electricity ; Internet ; Water ; The kitchen | "You pay your part of the electricity."
        Who should NOT ask for the room? | Someone who is allergic to cats ; Someone who likes cooking ; Someone who studies ; Someone who is 25 | There is a cat in the flat.
        How should you contact them? | By message ; By phone ; At the university ; On Sunday at dinner | "Write to Mia, please don't call."
        How long must you stay? | Six months or more ; Until September ; One year ; As long as you want, even one month | "For at least six months."`,
      },
      {
        topic: 'food',
        text: `EASY TOMATO SOUP (for four people)
Cut two onions and cook them slowly in a little oil until they are soft. Don't let them go brown! Add a kilo of ripe tomatoes, half a litre of water and some salt. Cook for twenty-five minutes.
Take the pan off the heat and wait a few minutes before you use the mixer, because hot soup can jump out and burn you. Add some cream if you like.
The soup is even better the next day. You can also freeze it, but then add the cream only when you heat it again.`,
        questions: `How should the onions look before you add the tomatoes? | Soft but not brown ; Brown ; Raw ; Burnt | "Until they are soft. Don't let them go brown!"
        Why should you wait before using the mixer? | It's safer ; The soup tastes better ; The tomatoes need time ; The cream is cold | Hot soup can jump out and burn you.
        What should you do if you want to freeze the soup? | Leave out the cream ; Add more salt ; Eat it the next day ; Use more water | Add the cream only when you heat it again.`,
      },
      {
        topic: 'travel',
        text: `NIGHT BUS N12: NEW TIMETABLE FROM 3 MAY
From Sunday to Thursday, buses leave the station every hour from midnight to 4 a.m. On Friday and Saturday nights they leave every thirty minutes.
The bus no longer stops at Park Road because of building work. Use the stop in Mill Street, two minutes away.
Tickets cost £2.50. You can pay by card or phone, but the driver does not accept cash. Day tickets are not valid on night buses.`,
        questions: `How often does the bus run on a Tuesday night? | Once an hour ; Every half hour ; Every two hours ; It doesn't run | From Sunday to Thursday there's a bus every hour.
        Where should passengers for Park Road get off? | In Mill Street ; At the station ; At the building work ; In Park Road | The Park Road stop is not in use.
        How can you pay? | By phone ; With coins ; With a day ticket ; At a machine only | Card or phone, no cash.`,
      },
    ]),
    ...readingItems(builder, ref('stories_blogs'), [
      {
        topic: 'travel',
        text: `I had always laughed at people who missed flights. How hard can it be? You look at the ticket, you go to the airport. Then came last Tuesday.
My flight to Dublin was at 6:40, so I set two alarms, packed the night before and even called a taxi in advance. I was at the airport at five, feeling rather proud of myself. I had breakfast, bought a magazine and walked calmly to the gate at six. It was empty.
I checked the screen, then my phone, then the screen again. The flight was at 6:40, yes. In the evening. I had thirteen hours to wait and a magazine about gardening.
The funny thing is that it turned into a lovely day. I left my bag at the airport, took a bus to a town nearby that I'd never visited, and had lunch by the canal. When I finally got to Dublin, my sister asked why I looked so relaxed. "I left early," I said.`,
        questions: `What mistake did the writer make? | Reading the time wrongly ; Waking up late ; Going to the wrong airport ; Forgetting the ticket | The flight was at 6:40 in the evening, not in the morning.
        How did the writer feel when walking to the gate? | Pleased and relaxed ; Nervous and late ; Angry with the airline ; Bored | "Feeling rather proud of myself" and "walked calmly".
        What did the writer do with the extra time? | Explored somewhere new ; Waited at the gate ; Went back home ; Read about gardening all day | The writer took a bus to a nearby town and had lunch by the canal.
        Why is the last sentence funny? | It's true, but it hides the mistake ; It's a lie to the sister ; The sister already knew ; The writer was late again | The writer did leave early: thirteen hours too early.`,
      },
      {
        topic: 'work',
        text: `When I told my friends I was leaving the bank to become a baker, most of them thought I was joking. I had a good salary, a nice office and five weeks of holiday. What I didn't have was a single day when I looked forward to work.
The first months were terrible. I got up at three, burnt hundreds of loaves and earned half of what I used to. My hands hurt. Twice I almost called my old boss.
What kept me going was the customers. At the bank, people came to me with problems. Here they come in smiling, because the smell of bread makes everybody happy. One old man buys the same roll every morning and tells me one thing about his late wife. I know her quite well by now.
Do I miss anything? The holidays, of course. And sleeping. But last week I realised I hadn't checked the clock once all morning, and I thought: so this is what they mean.`,
        questions: `Why did the writer leave the bank? | The job gave no pleasure ; The pay was too low ; The hours were too long ; The boss fired them | There wasn't "a single day when I looked forward to work".
        What was hard at the beginning? | The hours, the money and the mistakes ; The customers' problems ; The old boss's phone calls ; The lack of customers | Getting up at three, burnt loaves, half the salary.
        What do we learn about the old man? | He often talks about his wife, who has died ; He comes in with his wife ; He used to work at the bank ; He never says anything | "His late wife" means she is dead.
        Why does the writer mention not checking the clock? | It shows how much they enjoy the work ; The clock was broken ; They were too tired to notice ; They were late with the bread | When you enjoy something, you don't watch the time.`,
      },
      {
        topic: 'technology',
        text: `A month ago I decided to go without my phone every Sunday. Not switched to silent: in a drawer, in another room.
The first Sunday was embarrassing. I reached for my pocket about forty times. I couldn't check a recipe, so I invented one, and it wasn't good. I got lost on a walk I do every month, because I had never really looked at the way.
By the third week something had changed. I'd found an old paper map and begun to notice street names. I finished a novel that had been next to my bed since Christmas. My neighbour rang the bell because I hadn't answered her message, and we ended up talking for two hours.
I won't pretend it's perfect. I missed a change of plan and waited alone outside a restaurant for forty minutes. My brother thinks it's a silly game. But on Monday morning, when I open the drawer, I'm a little less pleased to see my phone than I was the week before.`,
        questions: `What did the writer discover on the first Sunday? | How much they depended on the phone ; How good a cook they were ; A new place to walk ; That the phone was broken | They reached for it forty times, couldn't cook or find the way.
        Why did the neighbour come to the door? | She had got no reply to a message ; She was lost ; She wanted to borrow a map ; She was angry about the noise | She rang the bell because the writer hadn't answered.
        What problem did the experiment cause? | A long wait for someone who didn't come ; An argument with the neighbour ; A lost novel ; A missed train | They missed a message about a change of plan.
        What does the last sentence suggest? | The writer needs the phone less and less ; The writer has bought a new phone ; The writer hates Mondays ; The writer will stop the experiment | Each week they are "a little less pleased" to see it.`,
      },
      {
        topic: 'family',
        text: `My grandfather never talked much about his childhood, so it was a surprise when he asked me to drive him to the village where he was born. It took three hours. He sat with a paper bag on his knees and wouldn't tell me what was in it.
The village had changed. The school was now a hotel, and nobody we spoke to remembered his family. I expected him to be sad, but he only nodded, as if he had known. Then he led me up a path behind the church, slowly, stopping to rest, until we came to a huge walnut tree.
"My father planted this the week I was born," he said. "He told me trees are more patient than people."
He opened the bag. Inside were three walnuts. He had taken them from the tree on the day he left, at the age of nine, and kept them for seventy years. We planted them together, a few metres away. "They're too old," I said. "They'll never grow." He smiled. "You're thinking about the walnuts," he said.`,
        questions: `How did the grandfather react to the changes in the village? | Calmly ; With anger ; With tears ; With surprise | "He only nodded, as if he had known."
        Where did the walnuts come from? | The tree his father had planted ; A shop in the village ; The hotel garden ; The writer's garden | He took them the day he left, at the age of nine.
        What does the writer think about planting the walnuts? | It won't work ; It's a clever idea ; It's too much work ; It's against the rules | "They're too old. They'll never grow."
        What does the grandfather mean at the end? | Planting them together matters more than the result ; The walnuts will surely grow ; The writer should buy new walnuts ; He has forgotten why they came | For him the point isn't whether the walnuts grow.`,
      },
      {
        topic: 'learning',
        text: `I started learning Portuguese at fifty-two, which my teenage daughter found hilarious. "Your brain is closed, Dad," she told me.
For the first three months I agreed with her. Words went in one ear and out of the other. I could order a coffee, but if the waiter asked me anything back, I panicked and said "yes". That's how I once paid for four desserts.
Then I stopped trying to learn "Portuguese" and started learning the things I actually say. I'm a plumber, so I learned pipes, leaks and "Who installed this?" I found a Brazilian colleague and we made a deal: ten minutes of his language, ten of mine, every lunch break. Nobody corrects anybody unless they're asked to.
Two years later I'm not fluent. I still mix up my verbs. But last summer in Porto I fixed a stranger's tap and we talked for an hour, mostly about water pressure. My daughter filmed it. She doesn't laugh any more; she asks me to translate.`,
        questions: `What happened with the four desserts? | He agreed to something he hadn't understood ; He was very hungry ; The waiter made a mistake ; He was paying for his family | He panicked and said "yes" without understanding.
        What change helped him most? | Learning language for his own life ; Studying grammar harder ; Moving to Brazil ; Being corrected all the time | He started learning "the things I actually say".
        What is the rule about corrections? | Only when someone asks ; Always, straight away ; Only in Portuguese ; Only at the end | "Nobody corrects anybody unless they're asked to."
        How has his daughter's attitude changed? | From making fun to respect ; From interest to boredom ; From pride to shame ; It hasn't changed | She doesn't laugh any more; she asks him to translate.`,
      },
    ]),
    ...readingItems(builder, ref('reviews'), [
      {
        topic: 'travel',
        text: `HOTEL MIRAMAR ★★★☆☆
We spent four nights here in June. Let me start with the good news: the staff are wonderful. When my son got ill, the receptionist drove us to the doctor in her own car. Breakfast is simple but fresh, and the beach really is two minutes away.
Now the rest. The "sea view" we paid extra for was a small piece of blue between two buildings. The air conditioning made so much noise that we had to choose between sleeping and breathing. And the walls are thin: we now know a lot about the couple in room 14.
Would I go back? With small children who fall asleep anywhere, yes. For a romantic weekend, no. If you do go, save your money on the view and ask for a room at the back. It's darker, but you'll sleep.`,
        questions: `What does the reviewer like most? | The people who work there ; The view ; The room ; The price | "The staff are wonderful."
        What does the comment about room 14 tell us? | You can hear the other guests ; The guests became friends ; The room is better ; The couple complained | The walls are thin.
        What does the reviewer advise? | Don't pay for the sea view ; Don't take children ; Bring your own breakfast ; Take a room at the front | "Save your money on the view."
        Who is the hotel right for, in the reviewer's opinion? | Families with young children ; Couples ; People who sleep badly ; Business travellers | Children "who fall asleep anywhere".`,
      },
      {
        topic: 'technology',
        text: `I've been using the FitBand 3 for six weeks. It counts steps, measures sleep and tells you to stand up when you've been sitting too long, usually in the middle of a meeting.
The battery is the best thing about it: nine days, when most of its rivals need charging every night. It's also light enough to forget you're wearing it. I was less impressed with the sleep data. According to the band, I slept eight hours on a night when I was up twice with the baby.
The app is free, but the interesting parts, such as training plans, cost five euros a month. The company doesn't mention this on the box, and I think it should.
If you want to walk a bit more, it's a good buy at 60 euros. If you want serious data for sport, spend more on something else.`,
        questions: `How is the FitBand better than similar products? | It runs for longer ; It's cheaper to use ; It measures sleep better ; It has a bigger screen | The battery lasts nine days.
        Why does the reviewer mention the baby? | To show the sleep data is wrong ; To explain why they bought it ; To say it's good for parents ; To complain about work | It said eight hours on a bad night.
        What is the reviewer unhappy about? | A cost that isn't made clear ; The weight ; The colour of the box ; The number of steps | The monthly fee isn't mentioned on the box.
        Who should buy something else? | People who train seriously ; People who sit a lot ; People who want to walk more ; People with little money | "If you want serious data for sport, spend more."`,
      },
      {
        topic: 'work',
        text: `Dear Alex,
You ask how to tell a colleague that he talks too much. First, check that it's a problem for the work and not only for your nerves. If you can wear headphones and forget about it, do that.
If not, speak to him alone and early in the day, not when you're already annoyed. Talk about yourself, not about him. "I find it hard to concentrate in the mornings. Can we save the chat for lunch?" is much easier to hear than "You never stop talking." And do have lunch with him. People who talk all the time are often simply lonely.
What I wouldn't do is send an email. A sentence that sounds friendly in your head can look cold on a screen, and he'll read it ten times. I'd also keep your manager out of it for now. That door is easy to open and very hard to close.`,
        questions: `What should Alex do first? | Decide if it really affects the work ; Buy headphones for the colleague ; Write to the manager ; Have lunch alone | "Check that it's a problem for the work."
        Why is the first example sentence better? | It doesn't blame the colleague ; It's shorter ; It's more formal ; It's funnier | It talks about the speaker, not about him.
        Why is email a bad idea? | It may seem unfriendly ; It takes too long ; He never reads it ; The manager will see it | A friendly sentence "can look cold on a screen".
        What does "That door is easy to open and very hard to close" mean? | Involving the manager can't easily be undone ; The office door is broken ; The manager is always free ; It's easy to change jobs | Once the manager knows, you can't take it back.`,
      },
      {
        topic: 'food',
        text: `Everyone in town has an opinion about Nonna's, the new restaurant in the old post office, and most of them haven't been inside. I went twice before writing this, once on a quiet Tuesday and once on a Saturday.
On Tuesday it was close to perfect. The ravioli were as good as any I've had in Italy, and the owner came over to explain where the cheese came from. On Saturday the same ravioli arrived cold after fifty minutes, and nobody explained anything.
The problem isn't the kitchen. It's that the room has sixty seats and, as far as I could see, two waiters. The prices (around 35 euros without wine) are fair for the cooking but not for the wait.
My advice: go now, but go in the middle of the week. And if the owner is reading this: hire someone. You're nearly there.`,
        questions: `Why did the reviewer go twice? | To give a fair opinion ; Because the food was perfect ; To meet the owner ; Because the first meal was cold | One quiet day and one busy day.
        What causes the trouble on Saturdays? | There aren't enough staff ; The cook is bad ; The room is too small ; The prices are too high | Sixty seats and two waiters.
        What does "You're nearly there" mean? | The restaurant is almost very good ; The restaurant is easy to reach ; The owner should go home ; The reviewer lives nearby | One change would make it excellent.
        What does the writer suggest about people in the town? | They judge without trying it ; They all love the place ; They go every Saturday ; They miss the post office | "Most of them haven't been inside."`,
      },
      {
        topic: 'health',
        text: `Can't sleep? Before you buy another pillow, look at your day.
Light is the most powerful signal your body gets. Twenty minutes outside in the morning, even under grey skies, tells your brain when the day starts, and so when it should end. In the evening do the opposite: fewer lamps, no bright screens in bed.
Coffee is sneakier than people think. Half of what you drink at four in the afternoon is still in your body at nine. If you're not ready to give it up, move it earlier.
And if you wake up in the middle of the night? Don't lie there fighting. After about twenty minutes, get up, sit somewhere dim and do something boring. You want your brain to connect the bed with sleep, not with worry.
None of this works in one night. Give it two weeks before you decide. If nothing changes, see your doctor: some problems need more than good habits.`,
        questions: `Why is morning light useful? | It sets the body's timetable ; It makes coffee unnecessary ; It warms the bedroom ; It replaces exercise | It tells the brain when the day starts and ends.
        What does the writer say about coffee? | Drink it earlier in the day ; Never drink it ; Drink half a cup at nine ; It has no effect on sleep | "Move it earlier."
        Why should you get out of bed if you can't sleep? | So that you don't link the bed with worrying ; To finish some work ; To check the time ; To get some bright light | The brain should connect the bed with sleep.
        When should you see a doctor? | If two weeks of changes don't help ; After one bad night ; Before trying anything ; If you wake up once | "Give it two weeks... If nothing changes, see your doctor."`,
      },
    ]),
    ...readingItems(builder, ref('opinion_articles'), [
      {
        topic: 'city',
        text: `Every few years a city announces that it will make public transport free, and every time the applause is immediate. It's easy to see why. Free buses sound fair, modern and green all at once. The evidence, however, is less exciting.
Where fares have been abolished, passenger numbers have usually risen, but many of the new passengers were people who used to walk or cycle. Drivers, the group everyone hopes to attract, mostly stayed in their cars. Asked why, they rarely mentioned the price of a ticket. They mentioned buses that came late, stopped running at nine, or took an hour to cover what a car does in twenty minutes.
None of this means that free travel is a bad idea. For low-income families it can be a real help. But if the aim is to empty the roads, the money would do more good elsewhere: in frequent services, bus lanes and routes that go where people actually work. A bus that's free and never comes is still a bus that never comes.`,
        questions: `What is the writer's main point? | Better services would attract more drivers than free ones ; Public transport should never be free ; Drivers think tickets cost too much ; Free buses have failed to attract any passengers | The money would do more good in frequent, useful services.
        Who used the free buses most, according to the text? | People who hadn't been driving before ; Former drivers ; Tourists ; People who work at night | Many new passengers used to walk or cycle.
        What does the writer accept about free transport? | It helps people with little money ; It clears the roads ; It makes buses more punctual ; It pays for itself | "For low-income families it can be a real help."
        What is the effect of the last sentence? | It sums up the argument in a memorable way ; It introduces a new problem ; It admits the writer was wrong ; It praises the bus drivers | It repeats the main idea: price doesn't matter without service.`,
      },
      {
        topic: 'work',
        text: `The four-day week has become the favourite good news of business journalism. Company after company reports that staff work fewer hours, produce just as much and are, unsurprisingly, delighted. I believe them. I just don't think they're telling us what we think they are.
Look at who takes part in these trials. They're nearly always offices: designers, marketing teams, software firms. In such places a good part of the week disappears in meetings nobody needs, and a deadline of Thursday simply forces people to cut them. That is a real achievement, but it's an achievement of organisation, not of magic.
Now try it in a hospital or a school. A nurse can't look after Friday's patients on Thursday. For these workers a shorter week means hiring more people, and somebody has to pay for them. That may well be worth doing. But it's a political choice with a price, and we do nurses no favours by pretending it's a productivity trick.`,
        questions: `What does the writer think about the reported results? | They're true, but they prove less than people claim ; They're invented by journalists ; They show that staff are lazy ; They apply to every job | "I believe them. I just don't think they're telling us what we think."
        Why do offices succeed in working four days, in the writer's view? | They stop wasting time ; They hire more people ; They work at night ; They choose better staff | A shorter week forces them to cut useless meetings.
        Why is a hospital different? | The work can't be moved to another day ; Nurses don't want a shorter week ; Hospitals have more meetings ; Patients prefer Fridays | "A nurse can't look after Friday's patients on Thursday."
        What is the writer's attitude to a shorter week for nurses? | It could be right, as long as we admit the cost ; It is impossible ; It would cost nothing ; It is less important than office work | "That may well be worth doing. But it's a political choice with a price."`,
      },
      {
        topic: 'education',
        text: `When my son's school banned phones, the letter home promised better results, less bullying and "a return to real conversation". One year later I asked the head how it was going. She laughed. "The conversation is real," she said. "I never said it was quiet."
I had been against the ban. It seemed to me a way of hiding from the problem: teenagers need to learn to live with these machines, not to be protected from them until 3:30. I still think that's true. What I'd underestimated was how tiring it is to resist something designed by experts to be irresistible. We don't teach children about alcohol by putting a glass of wine on every desk.
The results, by the way, haven't changed much. The library lends twice as many books, the football pitch is full, and nobody films anybody falling down the stairs. Whether that counts as success depends on what you think school is for.`,
        questions: `How has the writer's opinion changed? | They now see a good reason for the ban ; They have turned completely against the school ; They think phones help children learn ; They haven't changed their mind at all | "What I'd underestimated was how tiring it is to resist."
        Why does the writer mention wine? | To show that constant temptation isn't a good lesson ; To criticise parents who drink ; To say schools should teach about alcohol ; To make fun of the head | It's a comparison with leaving phones within reach.
        What has happened to exam results? | They're about the same ; They've doubled ; They've got much worse ; The school won't say | "The results... haven't changed much."
        What does the final sentence imply? | School is about more than marks ; The ban has clearly failed ; Football matters most ; The writer regrets asking | Other things improved, so success depends on the goal.`,
      },
      {
        topic: 'environment',
        text: `I've stopped telling people I don't fly. It isn't that I've changed my mind; it's what happens to the conversation. Within a minute somebody is explaining why their own trip was necessary, or asking whether my phone was made by elves. I say something about trains, and we both go home annoyed.
Personal choices are a strange subject. They're too small to solve the problem, and everybody knows it. One flight more or less won't move the thermometer. Yet they're not pointless either. Researchers who study how habits spread have found that the best predictor of whether a house has solar panels isn't income or politics, but whether the neighbours have them. We copy what we see, not what we're told.
So these days I just send postcards from slow, beautiful places. Last month a colleague who had once called me a hermit asked, rather casually, how long the train to Vienna takes. Eleven hours, I said, and there's a very good dining car. I didn't say anything else. It was quite hard.`,
        questions: `Why has the writer stopped mentioning the choice not to fly? | It makes people defensive ; They've started flying again ; Nobody is interested ; They're ashamed of it | People begin to justify their own trips or attack the writer.
        What point does the solar panel research support? | Seeing others act changes behaviour ; Rich people are greener ; Politics decides what we buy ; Solar panels are too expensive | "We copy what we see, not what we're told."
        Why does the colleague's question matter? | It suggests the example is working ; It shows the colleague is going to Vienna by plane ; It proves the writer is a hermit ; It starts another argument | Someone who used to mock the writer is now curious.
        What was "quite hard" for the writer? | Not giving a lecture ; Travelling for eleven hours ; Finding a dining car ; Writing postcards | "I didn't say anything else."`,
      },
      {
        topic: 'media',
        text: `There is a kind of article you'll have read a hundred times. "Scientists say chocolate helps you live longer." By the weekend, chocolate is killing us again. It's tempting to conclude that scientists can't make up their minds. Usually it's not their minds that are the problem.
Most of these stories start with a study that looked at a lot of people and noticed that two things went together. People who ate a little chocolate had fewer heart attacks, say. The study itself will normally warn that this proves nothing: perhaps people who are already ill have been told to avoid sweets. That sentence is on page nine. The headline is written by someone who stopped at page one.
What can a reader do? Ask three questions. How many people were studied? Compared with whom? And who paid? If the article answers none of them, enjoy it as you would a horoscope. It may even be right. But you'll have learned nothing about chocolate, and quite a lot about headlines.`,
        questions: `Who does the writer blame for the confusion? | Mainly the people who report the studies ; Mainly the scientists ; Chocolate companies ; Readers who eat too much | The headline is written by someone who "stopped at page one".
        Why might people who eat chocolate have fewer heart attacks, according to the text? | Sick people may have been told not to eat it ; Chocolate is a medicine ; They're younger ; They exercise more | People who are already ill avoid sweets, which changes the numbers.
        What does "That sentence is on page nine" suggest? | Important warnings are easy to miss ; The study is too short ; Scientists hide their results on purpose ; The article has nine pages of adverts | The warning is there, but far from the start.
        What does the writer compare a bad health article to? | A horoscope ; A recipe ; A medical exam ; A novel | "Enjoy it as you would a horoscope."`,
      },
      {
        topic: 'society',
        text: `My street has a WhatsApp group. It was created during a week without water and never closed. In five years it has found three cats, one grandfather and countless parcels. It has also taught me more about my neighbours than I wished to know.
I used to think such groups were a poor copy of the community our grandparents had. People leaning out of windows, borrowing sugar, that sort of thing. My grandmother cured me of this. "We knew each other's business because we had no choice," she said. "And if they didn't like you, there was nowhere to go." Her village was close, and she had left it at eighteen.
What's new isn't that neighbours talk behind screens. It's that you can press "mute". That little button makes the whole thing possible: it lets us be available without being trapped. I've muted the group eleven times. I've never once thought of leaving it.`,
        questions: `How did the group start? | Because of a problem in the street ; Because someone lost a cat ; Because the grandmother asked for it ; Because of a street party | It was created "during a week without water".
        What did the grandmother make the writer understand? | Traditional communities could be suffocating ; Her village was perfect ; Neighbours never helped each other ; Phones are dangerous | "There was nowhere to go", and she left at eighteen.
        Why does the writer like the "mute" button? | It lets people choose how involved to be ; It keeps strangers out ; It hides bad news ; It ends arguments for everyone | You can be "available without being trapped".
        What does the final sentence show? | The writer values the group in spite of everything ; The writer is about to leave ; The writer dislikes the neighbours ; The writer never reads messages | Eleven mutes, but never a thought of leaving.`,
      },
    ]),
  ],
};
