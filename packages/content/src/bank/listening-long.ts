import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { listeningItems } from './compact.js';

// Longer listening, A2 to B2, and the sounds that hide words from learners. Every recording is a
// monologue: one synthetic voice reading two parts would be harder than any real conversation.

const listening = (key: string, level: Concept['level'], title: string, description: string) =>
  ({ id: `en.list.${key}`, domain: 'listening', level, title, description }) as const;

export const LISTENING_LONG_CONCEPTS: readonly Concept[] = [
  listening('long.everyday', 'A2', 'Longer messages and announcements', 'Holding on to details.'),
  listening('long.stories', 'B1', 'Personal stories', 'Events, reasons and how people felt.'),
  listening('long.talks', 'B2', 'Short talks and podcasts', 'Following an argument by ear.'),
  listening('sounds.minimal_pairs', 'A2', 'Similar sounds', 'Ship or sheep, live or leave.'),
  listening('sounds.word_stress', 'B1', 'Word stress', 'Hearing which part of a word is strong.'),
];

const builder = createPackBuilder({
  idPrefix: 'bank.listen3',
  tag: 'listening_long',
  register: 'neutral',
  concepts: LISTENING_LONG_CONCEPTS,
});

const ref = (key: string) => builder.concept(`en.list.${key}`, key.replaceAll('.', '_'));

/** `heard | similar word ; similar word | what makes the difference` */
function minimalPairs(text: string) {
  const entries = text
    .trim()
    .split('\n')
    .map((line) => {
      const [heard = '', others = '', why = ''] = line.split('|').map((part) => part.trim());
      const names = [heard, ...others.split(';').map((word) => word.trim())].sort();
      return {
        topic: 'pronunciation',
        text: `Can you say "${heard}" again, please?`,
        questions: `Which word do you hear: ${names.join(', ')}? | ${heard} ; ${others} | ${why}`,
      };
    });
  return listeningItems(builder, ref('sounds.minimal_pairs'), entries);
}

/** `word | strong part in capitals ; wrong ; wrong | tip`; the dictionary mark ˈ is added here. */
function wordStress(text: string) {
  const entries = text
    .trim()
    .split('\n')
    .map((line) => {
      const [word = '', patterns = '', why = ''] = line.split('|').map((part) => part.trim());
      return {
        topic: 'pronunciation',
        text: word,
        questions: `Which part of "${word}" is the strongest? | ${patterns.replace(/[A-Z]{2,}/g, 'ˈ$&')} | ${why}`,
      };
    });
  return listeningItems(builder, ref('sounds.word_stress'), entries);
}

export const LISTENING_LONG_BANK: FoundationItemPack = {
  id: 'listening-long',
  items: [
    ...listeningItems(builder, ref('long.everyday'), [
      {
        topic: 'friends',
        text: `Hi Marta, it's Ben. I'm calling about Saturday. I've booked the table, but not for eight, because they were full. It's for half past seven. There'll be six of us, not five, because my cousin is visiting. The restaurant is the one behind the theatre, not the one we went to last time. Oh, and it's Lucy's birthday, so I'm bringing a cake. Could you buy a card? See you there!`,
        questions: `Ben's message: what time is the table booked for? | 7:30 ; 8:00 ; 8:30 ; 6:00 | They were full at eight, so it's half past seven.
        Ben's message: how many people are going to dinner? | Six ; Five ; Seven ; Eight | "Six of us, not five."
        Ben's message: what does Marta need to bring? | A card ; A cake ; Her cousin ; The address | "Could you buy a card?"`,
      },
      {
        topic: 'travel',
        text: `Good morning, ladies and gentlemen. This is an announcement for passengers on the ten fifteen train to Bristol. This train will now leave from platform nine, not platform four. There is no café on the train today, so if you would like something to eat or drink, please buy it before you get on. The front two carriages are for passengers with reservations. The train will leave about ten minutes late. We are sorry for the delay.`,
        questions: `Station announcement: what has changed for the Bristol train? | The platform ; The destination ; The ticket price ; The day | Platform nine, not platform four.
        Station announcement: when will the train leave? | At about 10:25 ; At 10:15 ; At 10:05 ; At 9:10 | It's the 10:15, and it's ten minutes late.
        Station announcement: what should hungry passengers do? | Get food before boarding ; Go to the café on the train ; Sit in the front carriages ; Wait for Bristol | There's no café on the train today.`,
      },
      {
        topic: 'health',
        text: `Hello, this is a message for Mr Rossi from the Park Street Medical Centre. Doctor Khan is ill this week, so we have to change your appointment on Wednesday. You can see Doctor Lee on the same day, but at three o'clock instead of eleven. If you prefer to see Doctor Khan, the first free time is next Monday morning. Please call us before five today to tell us what you want to do. And please don't eat anything for two hours before your visit.`,
        questions: `Medical centre: why are they calling? | A doctor isn't well ; Mr Rossi missed a visit ; The centre is moving ; The results are ready | Doctor Khan is ill this week.
        Medical centre: when can Mr Rossi see Doctor Lee? | On Wednesday at three ; On Wednesday at eleven ; On Monday morning ; Today at five | The same day, but at three o'clock.
        Medical centre: what must Mr Rossi do today? | Phone the centre ; See Doctor Khan ; Stop eating ; Pay for the visit | "Please call us before five today."`,
      },
      {
        topic: 'city',
        text: `Welcome to the Museum of the Sea. The museum has three floors. Start on the top floor with the oldest boats, and then walk down. On the second floor you can go inside a real submarine, but children under six can't enter. Photos are fine everywhere, but please don't use a flash. The café is on the ground floor, next to the exit, and it closes half an hour before the museum. Today at two o'clock there's a free talk about sharks. You don't need to book.`,
        questions: `Sea museum: where should visitors begin? | At the top ; On the ground floor ; In the submarine ; In the café | "Start on the top floor... and then walk down."
        Sea museum: what is not allowed? | Using a flash ; Taking photos ; Entering the submarine ; Eating lunch | Photos are fine, but without a flash.
        Sea museum: what is true about the talk? | You can just go ; You have to pay ; It's for children only ; It's in the morning | It's free and you don't need to book.`,
      },
      {
        topic: 'work',
        text: `Hi everyone. Just a few things before the weekend. The office will be closed on Monday, because it's a holiday. On Tuesday the painters are coming to do the meeting room, so we'll have our meeting in the kitchen. Please take your things out of the meeting room today. And the coffee machine is working again, finally, but please clean it after you use it. If you're the last person to leave tonight, close the windows. Last week someone forgot and there was water everywhere. Have a nice weekend!`,
        questions: `Office news: when is the next working day? | Tuesday ; Monday ; Saturday ; Wednesday | The office is closed on Monday.
        Office news: why will they meet in the kitchen? | The usual room is being painted ; They want coffee ; There's water in the office ; The room is too small | The painters are in the meeting room on Tuesday.
        Office news: what happened last week? | Rain came in through a window ; The coffee machine broke down ; Someone lost the keys ; The painters came | Someone forgot to close the windows.`,
      },
      {
        topic: 'home',
        text: `Hi love, it's me. I'm still at work, so can you start dinner? There's some chicken in the fridge. Don't use the rice, we need it for tomorrow. Make potatoes instead. Dad is coming at seven, and remember that he can't eat cheese. Oh, and the washing is outside. If it starts raining, please bring it in! I'll be home at quarter to seven. I'm going to stop and get some ice cream. Bye!`,
        questions: `Message from home: what should go with the chicken? | Potatoes ; Rice ; Cheese ; Ice cream | "Don't use the rice... Make potatoes instead."
        Message from home: who is coming to dinner? | The speaker's father ; A colleague ; A neighbour ; Nobody | "Dad is coming at seven."
        Message from home: when should the washing come in? | If it rains ; At seven ; After dinner ; Tomorrow | "If it starts raining, please bring it in!"`,
      },
      {
        topic: 'shopping',
        text: `Attention, customers. The shop will close in twenty minutes. Please take your shopping to the tills now. The self-service tills are only for card payments today. If you want to pay in cash, please use tills one to three. This evening all fresh bread and cakes are half price. We open again tomorrow at eight, but please remember that on Sunday we're closed all day. Thank you for shopping with us, and have a pleasant evening.`,
        questions: `Shop announcement: where can you pay with cash? | At tills one to three ; At the self-service tills ; At every till ; Nowhere today | Self-service is only for cards.
        Shop announcement: what is cheaper this evening? | Bread and cakes ; Everything ; Fresh fruit ; Milk | "All fresh bread and cakes are half price."
        Shop announcement: when is the shop closed all day? | On Sunday ; Tomorrow ; This evening ; On Saturday | "On Sunday we're closed all day."`,
      },
      {
        topic: 'free time',
        text: `Hi, this is Tom from the walking group. Tomorrow's walk is still on, even if the weather isn't great. We're meeting at nine in the car park by the lake. Not at the station, OK? The walk is about twelve kilometres, and it takes four hours with a stop for lunch. There's no restaurant, so bring some sandwiches and plenty of water. Wear good boots, because the path is wet after the rain. Dogs are welcome. If you're late, call me. I won't leave before ten past.`,
        questions: `Walking group: where are they meeting? | Near the lake ; At the station ; At a restaurant ; At Tom's house | In the car park by the lake.
        Walking group: why do they need boots? | The ground is wet ; The walk is in the snow ; It's a race ; The dogs are dangerous | "The path is wet after the rain."
        Walking group: until what time will Tom wait? | 9:10 ; 9:00 ; 10:00 ; 9:30 | "I won't leave before ten past."`,
      },
    ]),
    ...listeningItems(builder, ref('long.stories'), [
      {
        topic: 'travel',
        text: `So, my first night in Scotland. I'd rented this tiny cottage, miles from anywhere, because I wanted some peace and quiet. At about two in the morning I heard someone walking around outside. Slow, heavy steps, and then a kind of breathing at the window. I was terrified. I called the owner, whispering, and he said, "Don't open the door, I'm coming." Ten minutes later he turned up in his pyjamas with a torch, and he just started laughing. It was a cow. She'd escaped from his field, and apparently she does it every time there are new guests. He said she likes to say hello. I didn't sleep much, but we had coffee together at three in the morning, and he's been a friend ever since.`,
        questions: `The cottage story: why had the speaker chosen the place? | It was far from other people ; It was cheap ; A friend owned it ; It was near a farm | "I wanted some peace and quiet."
        The cottage story: what was making the noise? | An animal ; The owner ; A thief ; The wind | It was a cow that had escaped.
        The cottage story: how did the owner react when he arrived? | He found it funny ; He got angry ; He called the police ; He was frightened | "He just started laughing."
        The cottage story: how did it end? | They became friends ; The speaker left the next day ; The cow was sold ; The speaker asked for a refund | "He's been a friend ever since."`,
      },
      {
        topic: 'work',
        text: `I'll never forget my first presentation. I'd practised for a week. I knew every word. I walked in, connected my laptop, and there were forty people looking at me. I started talking, and it was going really well, people were even smiling. And then I noticed they were smiling a bit too much. I turned round, and on the screen behind me there weren't my slides. There was my shopping list. "Eggs, toilet paper, call Mum." I just stood there. And then I heard myself say, "As you can see, I'm very organised." Everyone laughed, I found the right file, and honestly, the rest was easy. My boss told me later it was the best start he'd ever seen. He thought I'd done it on purpose, and I've never told him the truth.`,
        questions: `First presentation: why were people smiling? | They could see something private ; They knew the speaker ; The slides were beautiful ; The speaker told a joke at the start | The shopping list was on the screen.
        First presentation: how did the speaker deal with the problem? | With a joke ; By leaving the room ; By apologising to the boss ; By starting again the next day | "As you can see, I'm very organised."
        First presentation: what does the boss believe? | It was planned ; It was a disaster ; The speaker was unprepared ; The laptop was broken | "He thought I'd done it on purpose."`,
      },
      {
        topic: 'learning',
        text: `People always ask me how I learned to swim, because I only started at forty. The truth is, it was because of my daughter. She was six, and every summer she'd say, "Come in, Mum," and every summer I'd say the water was too cold. One day she looked at me and said, "You're scared, aren't you?" And I thought, OK, enough. So I signed up for lessons, secretly. I told my family I was at the gym. For the first month I couldn't even put my face in the water. The teacher was half my age, but he never hurried me. In August we went to the lake as usual, and she said, "Come in, Mum," not really expecting anything. And I just walked in and swam. She didn't say a word. She was crying, and so was I.`,
        questions: `Learning to swim: why did she always say the water was cold? | To hide that she was afraid ; Because she hated the lake ; Because she was often ill ; To keep her daughter safe | Her daughter guessed: "You're scared, aren't you?"
        Learning to swim: what did her family think she was doing? | Going to the gym ; Working late ; Learning to drive ; Visiting a friend | "I told my family I was at the gym."
        Learning to swim: what was good about the teacher? | He was patient ; He was famous ; He was her age ; He was strict | "He never hurried me."
        Learning to swim: why did they cry? | They were moved and happy ; They were frightened ; The water was freezing ; They had argued | It was a happy surprise for her daughter.`,
      },
      {
        topic: 'home',
        text: `We've just finished doing up our kitchen, and I want to give you one piece of advice: don't do it yourselves. My husband had watched some videos and he was convinced we could save a fortune. Two weeks, he said. Well, it took four months. For the first six weeks we washed the dishes in the bath. We put the cupboards up, and then we realised the doors didn't open because the fridge was in the way, so we had to take them all down again. In the end we called a professional, and he finished everything in five days. When I asked my husband how much we'd saved, he went very quiet. Actually, it cost us more. But I have to say, it does look beautiful, and we're still married.`,
        questions: `The kitchen: why did they decide to do the work themselves? | To save money ; To learn a new skill ; Because no builder was free ; Because it was a small job | "He was convinced we could save a fortune."
        The kitchen: what was wrong with the cupboards? | Something blocked the doors ; They were too heavy ; They were the wrong colour ; They arrived late | The fridge was in the way.
        The kitchen: how long did the professional need? | Five days ; Two weeks ; Six weeks ; Four months | "He finished everything in five days."
        The kitchen: how does the speaker feel now? | Pleased with the result, but wiser ; Angry with the builder ; Ready to do the bathroom alone ; Sorry about the colour | It looks beautiful, but don't do it yourselves.`,
      },
      {
        topic: 'relationships',
        text: `My best friend and I met because of a mistake. It was 2009, and I got a text from a number I didn't know. It said, "Don't forget the onions." I wrote back, "I think you've got the wrong number, but good luck with the onions." And she answered, "Thanks. It's for a soup. I've never made it before and his parents are coming." So of course the next day I had to ask how it went. It was awful, she said, the soup was salty and his mother hardly spoke. We kept writing, just little messages, for almost a year before we met. She didn't stay with the guy, by the way. But I was a witness at her wedding, to somebody much nicer. And guess what she served.`,
        questions: `The wrong number: what was the first message about? | Shopping for a meal ; A birthday party ; A lost phone ; A doctor's visit | "Don't forget the onions."
        The wrong number: how did the dinner go? | Badly ; Very well ; It was cancelled ; The speaker went too | The soup was salty and his mother hardly spoke.
        The wrong number: how long did they write before meeting? | Nearly a year ; A few days ; A month ; Ten years | "For almost a year before we met."
        The wrong number: what was probably on the menu at the wedding? | Onion soup ; Salty fish ; A big cake only ; Nothing special | "Guess what she served" points back to the first message.`,
      },
      {
        topic: 'free time',
        text: `I run a repair café in our village. It's once a month, in the old school. People bring things that are broken, and we try to fix them together, for free. It isn't a shop. You can't just leave your toaster and come back later, you have to sit down and help. At the beginning people complained about that, but now it's the part they like best. We repair about two thirds of what comes in. The strangest thing was a singing plastic fish. The man had tears in his eyes when it started singing again, because it had been his father's. And that's what I've learned. Nobody comes because of the toaster. They come because something matters to them, or because they want company on a Saturday morning.`,
        questions: `Repair café: what do visitors have to do? | Take part in the repair ; Pay a small amount ; Leave their things for a day ; Bring a cake | "You have to sit down and help."
        Repair café: how successful are the repairs? | More than half of the things get fixed ; Everything gets fixed ; Almost nothing gets fixed ; Only toasters get fixed | "About two thirds of what comes in."
        Repair café: why was the man so moved by the fish? | It reminded him of his father ; It was very valuable ; He had made it himself ; It was a gift for his son | "It had been his father's."
        Repair café: what has the speaker learned? | People come for more than the object ; People don't like repairing things ; New things are better ; Shops are too expensive | "Nobody comes because of the toaster."`,
      },
      {
        topic: 'food',
        text: `Right, so I'd invited eight people for dinner, and I wanted to impress them. I found this recipe for fish baked in salt, and it said to use two kilos of salt. I thought that sounded like a lot, but I followed it. What I didn't read was the last line, where it says to take the salt off before you serve it. I only realised when I saw my friend Paolo's face. He'd put a huge piece in his mouth, and he was trying so hard to be polite. He even said, "Mmm, tasty." Then somebody asked for water, and then everybody asked for water. In the end we ordered six pizzas and it was one of the best evenings we've had. Now, whenever I invite people, they ask what the recipe is. All of it.`,
        questions: `The salty dinner: what did the cook do wrong? | Didn't read the recipe to the end ; Bought the wrong fish ; Used too little salt ; Cooked it for too long | The last line said to remove the salt.
        The salty dinner: how did Paolo behave? | He pretended to like it ; He complained at once ; He refused to eat ; He laughed at the cook | He was trying to be polite: "Mmm, tasty."
        The salty dinner: what does "All of it" mean at the end? | Friends want to hear the complete recipe ; Friends want to eat everything ; Friends will bring all the food ; Friends want six pizzas | They check that nothing has been missed this time.`,
      },
      {
        topic: 'city',
        text: `I used to drive to work every day. Fifty minutes each way, and I arrived in a bad mood. Last spring my car broke down, and the repair was so expensive that I borrowed my son's old bike, just for a week, I thought. The first morning I was exhausted. I arrived red and sweaty, and I'd forgotten to bring a clean shirt. But the thing is, it only took thirty-five minutes, because I went past all the traffic. By the end of the week I'd discovered a bakery, a park I didn't know existed, and a colleague who lives two streets away from me. So now we cycle together. I've still got the car. I had it repaired in the end. But it's mostly there for the rain, and for my mother-in-law.`,
        questions: `Cycling to work: why did the speaker start? | The car needed an expensive repair ; The doctor advised it ; The son had bought a new bike ; Petrol was too expensive | The car broke down and the repair cost a lot.
        Cycling to work: what was surprising? | It was quicker than driving ; It wasn't tiring at all ; There was no traffic ; The bike was new | Thirty-five minutes instead of fifty.
        Cycling to work: what does the speaker say about the car now? | It's used only sometimes ; It was sold ; It's still broken ; The colleague drives it | "It's mostly there for the rain, and for my mother-in-law."`,
      },
    ]),
    ...listeningItems(builder, ref('long.talks'), [
      {
        topic: 'psychology',
        text: `Let me ask you something. How many times have you said, "I haven't got time"? I used to say it daily. Then, about two years ago, I started writing down what I did every half hour, just for a week. It was painful. I'd been telling everyone that I had no time to read, and there it was in black and white: eleven hours of television. Now, I'm not against television. What struck me was that I'd never decided to watch eleven hours. It had simply happened. So these days, instead of "I haven't got time", I try to say, "It's not a priority." Try it. "I haven't called my sister, it's not a priority." It sounds terrible, doesn't it? And that's exactly the point. Sometimes it's true and you can live with it. And sometimes you pick up the phone.`,
        questions: `Talk on time: what did the speaker's notes show? | A gap between what they said and what they did ; That they worked too much ; That they read a lot ; That television is harmful | No time to read, but eleven hours of television.
        Talk on time: what bothered the speaker about the television? | It wasn't a conscious choice ; The programmes were bad ; It cost too much ; It made them tired | "I'd never decided to watch eleven hours."
        Talk on time: why does the speaker suggest the new sentence? | It makes you face your real choices ; It sounds more polite ; It impresses other people ; It saves time | It sounds terrible, "and that's exactly the point".`,
      },
      {
        topic: 'environment',
        text: `When we talk about saving bees, most people picture honeybees and beekeepers in white suits. And honeybees are wonderful, but they're really farm animals. We look after them, we feed them, and there are more of them today than there were fifty years ago. The ones in trouble are the wild bees, and there are hundreds of species that hardly anyone could name. Many of them live alone, in holes in the ground, and they don't make a drop of honey. So when a company puts a couple of hives on its roof and calls itself green, I'm afraid it may be doing more harm than good, because all those honeybees compete for the same flowers. If you really want to help, do something much less photogenic. Leave a corner of your garden untidy.`,
        questions: `Bees podcast: what common belief does the speaker correct? | That honeybees are the ones at risk ; That bees make honey ; That bees live on farms ; That bees need flowers | Honeybees are increasing; wild bees are in trouble.
        Bees podcast: what is the problem with hives on office roofs? | They take food from wild bees ; They're dangerous for workers ; They're too expensive ; They produce bad honey | They "compete for the same flowers".
        Bees podcast: what does "less photogenic" suggest about the advice? | It won't look impressive ; It takes a lot of work ; It should be photographed ; It's only for beekeepers | An untidy corner helps, but it doesn't make a nice picture.`,
      },
      {
        topic: 'technology',
        text: `I teach at a secondary school, and I'm often asked whether I'm worried about students using artificial intelligence to write their essays. Of course some of them do. You can usually tell, because suddenly a boy who never uses commas is writing like a lawyer. But I've stopped seeing it mainly as cheating. What it showed me, uncomfortably, is that a lot of the homework I used to give was easy for a machine because it wasn't asking for much. "Write three hundred words about the causes of the First World War." So I've changed the questions. Now they interview a grandparent, or they come to class with a text the machine has written and we take it apart together. They love finding the mistakes. Is it more work for me? Enormously. But the essays have never been so interesting, and some of them even have commas.`,
        questions: `The teacher: how can they often recognise work done by a machine? | The style doesn't match the student ; It has too many mistakes ; It's always too short ; The students admit it | A boy who never uses commas "writes like a lawyer".
        The teacher: what did artificial intelligence reveal? | Some of the old homework was too undemanding ; Students are dishonest by nature ; History is a boring subject ; Machines never make mistakes | It "wasn't asking for much".
        The teacher: how do they use machine-written texts now? | As something to criticise in class ; As models to copy ; As punishment ; They don't allow them | "We take it apart together."
        The teacher: what is their general attitude? | Positive, despite the extra effort ; Nostalgic for the old days ; Completely indifferent ; Afraid of losing the job | More work, but the essays "have never been so interesting".`,
      },
      {
        topic: 'economy',
        text: `Have you noticed that your packet of crisps contains more and more air? Economists call it shrinkflation. The price stays the same, but the product gets smaller. Companies do it because we're surprisingly bad at noticing. If a chocolate bar goes up by ten pence, we complain. If it loses ten grams, we just feel vaguely that life isn't what it was. Now, companies will tell you that their costs have gone up, and often that's true. What I object to is the silence. In some countries supermarkets must now put a label on the shelf when a product has shrunk, and guess what: some of the products quietly grew back. So what can you do? Ignore the big number on the label and look for the small one, the price per kilo. It's boring, it's in tiny print, and it's the only number that can't lie to you.`,
        questions: `Shrinkflation: why do companies prefer to reduce the size? | Customers are less likely to notice ; It's healthier ; The law requires it ; It's cheaper to transport | "We're surprisingly bad at noticing."
        Shrinkflation: what does the speaker criticise most? | Not telling customers ; Raising costs ; Selling crisps ; Using labels | "What I object to is the silence."
        Shrinkflation: what happened where labels are required? | Some products went back to their old size ; Prices doubled ; Supermarkets closed ; People stopped buying chocolate | "Some of the products quietly grew back."
        Shrinkflation: what advice does the speaker give? | Compare the price per kilo ; Buy only big packets ; Complain to the shop ; Avoid supermarkets | It's "the only number that can't lie to you".`,
      },
      {
        topic: 'work',
        text: `I've interviewed hundreds of people, and I want to tell you about the question that taught me the most. It isn't a clever one. I simply ask, "Tell me about a time you were wrong." Some candidates smile and say, "Well, I work too hard." I'm afraid that's the end for them. Others panic. But every now and then somebody stops, thinks, and tells me a real story. One woman told me she'd fought for months against a new system, and then discovered it saved her team a day a week. "I had to go back and apologise to a room full of people," she said. I hired her. Not because being wrong is a talent. We're all wrong, constantly. But most of us only find out when it's too late, because nobody dares to tell us. And people who can tell that story are people you can tell.`,
        questions: `Interviews: why is "I work too hard" a bad answer? | It avoids the question ; It's too long ; It shows laziness ; It's a rude thing to say | It's not a real mistake, so it isn't honest.
        Interviews: what had the woman been wrong about? | The value of a new system ; The number of people in her team ; Her own salary ; The date of the meeting | She fought it, then found it saved a day a week.
        Interviews: what does the speaker mean by "people you can tell"? | People who accept criticism ; People who are easy to recognise ; People who talk a lot ; People who tell the truth about others | If they can admit mistakes, colleagues can point them out.`,
      },
      {
        topic: 'city',
        text: `My city has just spent four million on a new square, and I'd like to defend the one thing everybody hates about it, which is that there's nothing there. No fountain, no statue, no flower beds. Just benches, trees and a lot of space. On the day it opened, a man from the newspaper asked me where the design was. But go there on a Sunday. There's a man teaching his daughter to ride a bike. There are teenagers dancing, badly. In the corner some old men have brought their own table. None of them would be there if we'd filled it with things to look at. When we designed it, we actually spent weeks watching where people walked and where they stopped. Emptiness, it turns out, is quite hard to draw, and almost impossible to explain to a committee. But a square isn't a picture. It's more like a stage.`,
        questions: `The square: what do people criticise? | It looks empty ; It was finished late ; It's too noisy ; It has too many statues | "There's nothing there."
        The square: who is probably speaking? | One of the designers ; A journalist ; A tourist ; A member of the committee | "When we designed it, we actually spent weeks watching..."
        The square: why does the speaker describe Sunday? | To prove that the space is used ; To complain about the teenagers ; To show it needs more benches ; To invite people to a festival | People do many different things there.
        The square: what does "It's more like a stage" mean? | People bring it to life ; It should have a theatre ; It's raised above the street ; It's only for shows | The place matters for what people do on it.`,
      },
    ]),
    ...minimalPairs(`ship | sheep ; chip ; cheap | "Ship" has a short, relaxed vowel. "Sheep" is longer, with a wide smile.
      leave | live ; leaf ; life | "Leave" has the long sound of "sheep", and the last sound uses your voice.
      full | fool ; fall ; fell | "Full" is short. "Fool" is long, with round lips.
      bed | bad ; bet ; bird | "Bed" is said with the mouth less open than "bad".
      cap | cup ; cab ; cop | "Cap" has a wide open mouth; "cup" is short and central.
      walk | work ; woke ; wok | "Walk" rhymes with "fork", and the l is silent.
      think | sink ; thing ; thin | Put your tongue between your teeth for the "th".
      three | tree ; free ; sea | "Three" starts with the tongue between the teeth, not with a t.
      hat | at ; hut ; heart | Breathe out at the start: "hat" has an h, "at" doesn't.
      hungry | angry ; hurry ; hung | "Hungry" starts with a breath and the vowel of "cup".
      very | berry ; ferry ; wary | For "very", your top teeth touch your lower lip and your voice is on.
      wet | vet ; wait ; bet | "Wet" starts with round lips, like "oo".
      coat | caught ; cut ; goat | In "coat" the vowel moves, as in "go".
      paper | pepper ; piper ; popper | "Paper" has the sound of the letter A.
      sixteen | sixty ; sixth ; sixes | In "sixteen" the end is long and strong; in "sixty" the start is.
      fifty | fifteen ; fifth ; filthy | In "fifty" the first part is strong and the end is short.
      price | prize ; praise ; press | "Price" ends with a sharp s; "prize" ends with a buzzing z.
      beach | peach ; batch ; bench | "Beach" has a long vowel, with a wide smile.
      won't | want ; went ; warned | "Won't" has the moving vowel of "go". It means "will not".
      thirsty | Thursday ; thirty ; dirty | "Thirsty" has an s and a t in the middle.`),
    ...wordStress(`photograph | PHO-to-graph ; pho-TO-graph ; pho-to-GRAPH | The first syllable is strong. In "photographer" it moves to the second.
      photographer | pho-TO-gra-pher ; PHO-to-gra-pher ; pho-to-GRA-pher | The second syllable is strong, not the first as in "photograph".
      comfortable | COMF-ta-ble ; com-FOR-ta-ble ; com-for-TA-ble | Only three syllables are usually heard, and the first is strong.
      vegetable | VEG-ta-ble ; ve-GE-ta-ble ; ve-ge-TA-ble | The first syllable is strong and the second e disappears.
      hotel | ho-TEL ; HO-tel ; both parts equally | The second syllable is strong.
      develop | de-VE-lop ; DE-ve-lop ; de-ve-LOP | The second syllable is strong.
      interesting | IN-tres-ting ; in-TE-res-ting ; in-te-RES-ting | The first syllable is strong, and one e usually disappears.
      Japanese | Ja-pa-NESE ; JA-pa-nese ; Ja-PA-nese | Words ending in -ese are strong at the end.
      engineer | en-gi-NEER ; EN-gi-neer ; en-GI-neer | Words ending in -eer are strong at the end.
      economy | e-CO-no-my ; e-co-NO-my ; E-co-no-my | The second syllable is strong. In "economic" the third is.
      economic | e-co-NO-mic ; e-CO-no-mic ; E-co-no-mic | The syllable before -ic is strong.
      information | in-for-MA-tion ; in-FOR-ma-tion ; IN-for-ma-tion | The syllable before -tion is always strong.
      politics | PO-li-tics ; po-LI-tics ; po-li-TICS | "Politics" is an exception: the first syllable is strong.
      police | po-LICE ; PO-lice ; both parts equally | Two syllables, and the second is strong.
      necessary | NE-ce-ssa-ry ; ne-CE-ssa-ry ; ne-ce-SSA-ry | The first syllable is strong.
      opportunity | op-por-TU-ni-ty ; op-POR-tu-ni-ty ; OP-por-tu-ni-ty | Words ending in -ity are strong on the syllable before it.
      advertisement | ad-VER-tise-ment ; AD-ver-tise-ment ; ad-ver-TISE-ment | In British English the second syllable is strong.
      determine | de-TER-mine ; DE-ter-mine ; de-ter-MINE | The second syllable is strong, and the end sounds like "min".`),
  ],
};
