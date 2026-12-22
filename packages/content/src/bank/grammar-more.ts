import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { rewriteLines, ruleGaps } from './compact.js';

// Grammar the bank did not cover yet, mostly B1 to C1. Each concept mixes gaps (typed whenever a
// single form is right) with rewrites, because using a structure is harder than recognising it.

const grammar = (key: string, level: Concept['level'], title: string, description: string) =>
  ({ id: `en.gram.${key}`, domain: 'grammar', level, title, description }) as const;

export const GRAMMAR_MORE_CONCEPTS: readonly Concept[] = [
  grammar('tense.past_continuous', 'A2', 'Past continuous', 'Was/were + -ing for the background.'),
  grammar('modals.obligation', 'A2', "Must, have to, don't have to", 'Rules, needs and freedom.'),
  grammar(
    'quantifiers',
    'A2',
    'Much, many, a few, a little',
    'Quantity with count and mass nouns.',
  ),
  grammar('superlatives', 'A2', 'Superlatives', 'The -est, the most, the best.'),
  grammar('tense.present_perfect_continuous', 'B1', 'Present perfect continuous', 'How long.'),
  grammar('tense.past_perfect', 'B1', 'Past perfect', 'The earlier of two past events.'),
  grammar('used_to', 'B1', 'Used to and be used to', 'Past habits and familiar things.'),
  grammar('reported_speech', 'B1', 'Reported speech', 'Telling someone what another person said.'),
  grammar('linkers.contrast', 'B1', 'Although, despite, however', 'Joining contrasting ideas.'),
  grammar('future.continuous_perfect', 'B2', 'Future continuous and perfect', 'At and by a time.'),
  grammar('conditional.third', 'B2', 'Third conditional', 'Imagining a different past.'),
  grammar('wish', 'B2', 'Wish and if only', 'Regrets and things you would like to change.'),
  grammar('causative', 'B2', 'Have something done', 'When someone else does it for you.'),
  grammar('modals.past', 'B2', 'Should have, could have', 'Criticism and missed chances.'),
  grammar('passive.reporting', 'B2', 'It is said that', 'Impersonal passive for reports.'),
  grammar('conditional.mixed', 'C1', 'Mixed conditionals', 'Past causes, present results.'),
  grammar('participle_clauses', 'C1', 'Participle clauses', 'Compact clauses with -ing and -ed.'),
  grammar('cleft', 'C1', 'Cleft sentences', 'What I need is... It was Anna who...'),
  grammar('subjunctive', 'C1', 'Suggest that he go', 'Base form after demands and proposals.'),
];

const builder = createPackBuilder({
  idPrefix: 'bank.gram2',
  tag: 'grammar_more',
  register: 'neutral',
  concepts: GRAMMAR_MORE_CONCEPTS,
});

const ref = (key: string) => builder.concept(`en.gram.${key}`, key.replaceAll('.', '_'));

/** Gaps first, then rewrites, with the numbering carried over. */
function pack(key: string, topic: string, clue: string, gaps: string, rewrites: string) {
  const items = ruleGaps(builder, ref(key), topic, clue, gaps);
  return [...items, ...rewriteLines(builder, ref(key), items.length, topic, clue, rewrites)];
}

export const GRAMMAR_MORE_BANK: FoundationItemPack = {
  id: 'grammar-more',
  items: [
    ...pack(
      'tense.past_continuous',
      'stories',
      'Was the action already in progress, or did it happen at one moment?',
      `+was cooking | cooked ; cook ; am cooking | I ___ dinner when you called. (cook) | Use was/were + -ing for the action in progress when something else happened.
      +were waiting | waited ; wait ; are waiting | While we ___ for the bus, it started to rain. (wait) | "While" introduces a longer action in progress: were + -ing.
      +rang | was ringing ; rings ; ring | I was having a shower when the phone ___. (ring) | The short action that interrupts takes the past simple.
      +weren't listening/were not listening | didn't listen ; aren't listening ; don't listen | The students ___, so they didn't hear the question. (not listen) | The negative is weren't + -ing.
      were you doing | did you do ; you were doing ; are you doing | What ___ at eight o'clock last night? | Ask about an action in progress at a past time with was/were + subject + -ing.
      +was wearing | wear ; is wearing ; wears | When I saw her she ___ a red coat. (wear) | Clothes at a past moment are described with was/were wearing.
      broke | was breaking ; breaks ; has broken | He ___ his arm while he was skiing. | Breaking an arm happens at one moment, so use the past simple.
      was shining | shine ; is shining ; shines | The sun ___ and the birds were singing when we left. | The past continuous sets the scene of a story.`,
      `Join the sentences with "when": "I was walking home. I found a wallet." => I was walking home when I found a wallet. / When I was walking home, I found a wallet. / I found a wallet when I was walking home. | The longer action is in the past continuous, the short one in the past simple.
      Correct the mistake: "She was read a book when I arrived." => She was reading a book when I arrived. | After was/were use the -ing form.
      Make a question: "They were playing cards." (What?) => What were they playing? / What were they doing? | Put was/were before the subject.`,
    ),
    ...pack(
      'modals.obligation',
      'rules',
      'Is it necessary, forbidden, or simply not necessary?',
      `don't have to | mustn't ; can't ; haven't to | It's Sunday tomorrow, so you ___ get up early. | "Don't have to" means it isn't necessary.
      mustn't | don't have to ; needn't ; haven't to | You ___ touch that wire! It's dangerous. | "Mustn't" means it is forbidden.
      +has to | have to ; must to ; having to | My sister ___ wear a uniform at work. (have) | With he, she and it use "has to".
      +had to | must ; have to ; musted | We missed the bus, so we ___ walk home. (have) | "Must" has no past form. Use "had to".
      Do you have to | Must you to ; Have you to ; Do you must | ___ pay to use the pool, or is it free? | Make questions with do/does + have to.
      +doesn't have to/does not have to | mustn't ; hasn't to ; don't have to | The museum is free on Mondays. He ___ buy a ticket. (not have) | It isn't necessary: doesn't have to.
      must | mustn't ; must to ; don't have to | You ___ try this cake. It's delicious! | "Must" is also used for strong recommendations. No "to" after it.
      didn't have to | mustn't ; hadn't to ; don't had to | Entry was free, so we ___ pay. | The past of "don't have to" is "didn't have to".`,
      `Say the same with "have to": "It is necessary for me to work on Saturday." => I have to work on Saturday. | "Have to" expresses necessity.
      Say the same with "don't have to": "It isn't necessary for you to come." => You don't have to come. | "Don't have to" means you are free to choose.
      Correct the mistake: "He must to finish today." => He must finish today. / He has to finish today. | After "must" use the base form without "to".`,
    ),
    ...pack(
      'quantifiers',
      'shopping',
      'Can you count the noun? Is the sentence positive or negative?',
      `+much | many ; a few ; lots | How ___ money do you need? | Money is uncountable: how much.
      +many | much ; a little ; lot of | How ___ people are coming to the party? | People is a plural noun: how many.
      a few | a little ; much ; any | I've got ___ minutes before my train. We can have a coffee. | "A few" goes with plural nouns and means some.
      a little | a few ; many ; few | Could I have ___ milk in my tea, please? | "A little" goes with uncountable nouns.
      too much | too many ; enough of ; too | There's ___ salt in this soup. I can't eat it. | "Too much" with uncountable nouns means more than you want.
      too many | too much ; too ; very | I ate ___ biscuits and now I feel ill. | "Too many" with plural nouns.
      +enough | too ; much ; many | We don't have ___ chairs. Two people will have to stand. | "Enough" goes before the noun.
      old enough | enough old ; too old ; old too | He's sixteen, so he isn't ___ to drive a car. | "Enough" goes after an adjective.
      hardly any | hardly no ; almost some ; nearly much | There's ___ milk left. Can you buy some? | "Hardly any" means almost none.`,
      `Correct the mistake: "I don't have many time today." => I don't have much time today. / I do not have much time today. | Time is uncountable here: much time.
      Correct the mistake: "She isn't enough tall to reach it." => She isn't tall enough to reach it. / She is not tall enough to reach it. | Adjective + enough.`,
    ),
    ...pack(
      'superlatives',
      'comparisons',
      'Is the adjective short or long? Does it have a special form?',
      `+the biggest | the bigger ; the most big ; biggest of | This is ___ pizza I've ever seen! (big) | One-syllable adjectives take the -est. Big doubles the g.
      +the most expensive | the expensivest ; the more expensive ; most expensive of | It was ___ hotel in the city. (expensive) | Long adjectives take "the most".
      +the best | the better ; the most good ; the goodest | She's ___ cook in our family. (good) | Good, better, the best.
      +the worst | the worse ; the baddest ; the most bad | It was ___ film I've ever seen. I left after ten minutes. (bad) | Bad, worse, the worst.
      +the happiest | the happyest ; the most happy ; the happier | It was ___ day of my life. (happy) | Adjectives ending in -y change to -iest.
      in | of ; from ; by | It's the oldest building ___ the town. | Use "in" with places and groups after a superlative.
      I've ever eaten | I never ate ; I ever eat ; I've never eaten | This is the best ice cream ___. | Superlative + present perfect with "ever".
      the least | the less ; the fewer ; the most little | I chose this one because it was ___ expensive. | "The least" is the opposite of "the most".`,
      `Finish the idea with a superlative: "No river in Italy is longer than the Po." (long) => The Po is the longest river in Italy. | The + -est + in + place.
      Correct the mistake: "He is the most tall boy in the class." => He is the tallest boy in the class. / He's the tallest boy in the class. | Tall is short, so use -est.`,
    ),
    ...pack(
      'tense.present_perfect_continuous',
      'daily life',
      'Did it start in the past and is it still going on, or are you interested in the activity itself?',
      `+have been waiting | am waiting ; wait ; was waiting | I ___ for you for an hour! Where are you? (wait) | An action that started in the past and continues now: have been + -ing.
      +has been raining | is raining ; rains ; rained | It ___ since this morning and it still hasn't stopped. (rain) | "Since" + a continuing action: has been + -ing.
      have you been learning | are you learning ; do you learn ; have you been learn | How long ___ English? | Ask "how long" about an action still in progress with the present perfect continuous.
      have known | have been knowing ; know ; am knowing | I ___ Tom since we were children. | "Know" is a state verb, so it doesn't take the continuous form.
      have read | have been reading ; read ; am reading | I ___ three of her books this month. | When you say how many, use the present perfect simple.
      +have been running | ran ; am running ; run | "Why are you so red?" "Because I ___." (run) | The activity explains what you can see now.
      since | for ; from ; during | She's been working here ___ 2021. | "Since" + the starting point.
      for | since ; from ; ago | We've been driving ___ six hours and I'm exhausted. | "For" + the length of time.`,
      `Say the same with one sentence: "I started learning the piano in March and I still play." => I have been learning the piano since March. / I've been learning the piano since March. / I have been playing the piano since March. / I've been playing the piano since March. | Start in the past + still true = present perfect continuous.
      Correct the mistake: "I am living here for ten years." => I have been living here for ten years. / I've been living here for ten years. / I have lived here for ten years. / I've lived here for ten years. | With "for" and a situation that is still true, don't use the present.
      Make a question with "how long": "She is studying medicine." => How long has she been studying medicine? | How long + has + subject + been + -ing.`,
    ),
    ...pack(
      'tense.past_perfect',
      'stories',
      'Which of the two past actions happened first?',
      `+had left | leaves ; has left ; was leaving | When we got to the station, the train ___ ten minutes earlier. (leave) | The earlier past action takes had + past participle.
      +had forgotten | have forgotten ; forget ; was forgetting | I couldn't get in because I ___ my keys. (forget) | First I forgot the keys, then I couldn't get in.
      +had never seen/'d never seen | have never seen ; never see ; was never seeing | She was amazed because she ___ snow before. (never see) | An experience before a past moment: had never + past participle.
      had already started | has already started ; already starts ; was already start | The film ___ when we sat down, so we missed the beginning. | "Already" with the earlier of two past events.
      By the time | Until the time ; Meanwhile ; During | ___ I arrived, everybody had gone home. | "By the time" introduces the later event.
      had eaten | has eaten ; eats ; have eaten | He wasn't hungry because he ___ a big lunch. | The lunch came first, so use the past perfect.
      after | before ; until ; while | I only remembered his name ___ he had left. | The leaving happened first.
      +hadn't slept/had not slept | haven't slept ; didn't slept ; don't sleep | He was exhausted because he ___ the night before. (not sleep) | Negative: hadn't + past participle.`,
      `Join the sentences with "because": "I lost my ticket. I couldn't get on the train." => I couldn't get on the train because I had lost my ticket. / I couldn't get on the train because I'd lost my ticket. | The cause happened first: past perfect.
      Join the sentences with "after": "She finished work. Then she went home." => She went home after she had finished work. / After she had finished work, she went home. / After she finished work, she went home. / She went home after she finished work. | "After" goes with the earlier action.`,
    ),
    ...pack(
      'used_to',
      'habits',
      'Is it a habit that finished, or something that feels normal now?',
      `+used to | use to ; am used to ; was used to | I ___ smoke, but I stopped five years ago. | "Used to" + base form describes a past habit that has finished.
      use to | used to ; using to ; uses to | Did you ___ have long hair? | After "did" use the base form: use to.
      +didn't use to/did not use to | don't use to ; wasn't used to ; didn't used to | There ___ be so many cars here. It was quiet. (not / use) | The negative is didn't use to.
      living | live ; to live ; lived | I'm used to ___ alone now. I like it. | "Be used to" (= be familiar with) takes a noun or -ing.
      getting up | get up ; to get up ; got up | It took me months to get used to ___ at five. | "Get used to" + -ing means become familiar with.
      'm not used to | didn't use to ; not used to ; don't use to | I ___ the cold. I grew up in Sicily. | "I'm not used to" = it still feels strange.
      would | will ; use to ; was | Every summer my grandmother ___ make ice cream for us. | "Would" can describe repeated past actions in a story.
      used to be | would be ; is used to be ; use to be | This building ___ a cinema. Now it's a gym. | For past states use "used to", not "would".`,
      `Say the same with "used to": "I lived in Turin, but I don't live there now." => I used to live in Turin. / I used to live in Turin, but I don't live there now. / I used to live in Turin, but I don't now. | Past situation that is no longer true.
      Correct the mistake: "I'm used to work at night." => I'm used to working at night. / I am used to working at night. | Be used to + -ing.
      Make a question: "He used to play the guitar." => Did he use to play the guitar? | Did + subject + use to.`,
    ),
    ...pack(
      'reported_speech',
      'conversation',
      'Move the tense one step back, and check who the pronouns refer to.',
      `+was | is ; were ; be | "I'm tired." → She said she ___ tired. | Present simple becomes past simple: am → was.
      +would | will ; shall ; wants | "I'll call you." → He said he ___ call me. | "Will" becomes "would".
      +had seen | see ; has seen ; sees | "I've seen that film." → She said she ___ that film. (see) | Present perfect becomes past perfect.
      if | that ; what ; do | "Do you like fish?" → He asked me ___ I liked fish. | Yes/no questions are reported with "if" or "whether".
      where I lived | where did I live ; where do I live ; where I live in | "Where do you live?" → She asked me ___. | Reported questions keep normal word order: no do/did.
      to wait | wait ; that I wait ; waiting | "Wait here, please." → He asked me ___ there. | Requests: ask someone + to + verb.
      not to touch | to not touching ; don't touch ; not touch | "Don't touch it!" → She told me ___ it. | Negative orders: tell someone + not to + verb.
      the next day | tomorrow ; yesterday ; today | "I'm leaving tomorrow." → He said he was leaving ___. | Time words change when you report later.
      told | said ; spoke ; talked | She ___ me that she was busy. | "Tell" needs a person; "say" doesn't.`,
      `Report it: "I can't swim," said Leo. => Leo said he couldn't swim. / Leo said that he couldn't swim. / Leo said he could not swim. | Can becomes could.
      Report it: "What time is it?" she asked me. => She asked me what time it was. | Reported question: question word + subject + verb.
      Report it: "Open the window," he told me. => He told me to open the window. | Orders are reported with told + person + to + verb.`,
    ),
    ...pack(
      'linkers.contrast',
      'opinions',
      'What comes after the gap: a subject and verb, a noun or -ing, or a new sentence?',
      `Although | Despite ; However ; In spite | ___ it was raining, we went for a walk. | "Although" + subject + verb.
      despite | although ; however ; even though | We went for a walk ___ the rain. | "Despite" + noun.
      However | Although ; Despite ; Whereas | The hotel was expensive. ___, the room was tiny. | "However" starts a new sentence and is followed by a comma.
      in spite of | in spite ; although ; despite of | He passed the exam ___ being ill. | "In spite of" + noun or -ing.
      whereas | despite ; however ; in spite of | My brother loves football, ___ I prefer tennis. | "Whereas" compares two different facts in one sentence.
      even though | even if of ; despite ; however | She went to work ___ she had a fever. | "Even though" is a stronger "although".
      +feeling | feel ; felt ; to feel | Despite ___ tired, he finished the race. (feel) | After "despite" use -ing.
      though | although ; despite ; however of | It's a small flat. I like it, ___. | "Though" can go at the end of a spoken sentence.`,
      `Say the same with "despite": "Although the traffic was heavy, we arrived on time." => Despite the heavy traffic, we arrived on time. / We arrived on time despite the heavy traffic. / Despite the traffic, we arrived on time. / Despite the traffic being heavy, we arrived on time. | Despite + noun.
      Correct the mistake: "Despite of the cold, she went swimming." => Despite the cold, she went swimming. / In spite of the cold, she went swimming. | "Despite" is never followed by "of".
      Join the ideas with "although": "He is rich. He isn't happy." => Although he is rich, he isn't happy. / He isn't happy although he is rich. / Although he's rich, he isn't happy. / Although he is rich, he's not happy. | Although + subject + verb, no "but".`,
    ),
    ...pack(
      'future.continuous_perfect',
      'plans',
      'Will the action be in progress at that time, or already finished by that time?',
      `+will be flying/'ll be flying | flew ; fly ; will have flown | This time tomorrow, I ___ over the Atlantic. (fly) | In progress at a future moment: will be + -ing.
      +will have finished/'ll have finished | finished ; finish ; will be finishing | By Friday, we ___ the report. (finish) | Completed before a future moment: will have + past participle.
      by | until ; since ; during | I'll have saved enough money ___ next summer. | "By" = not later than. It often goes with the future perfect.
      will be sleeping | will have slept ; sleep ; are sleeping | Don't call at eleven. The baby ___. | The action will be in progress at eleven.
      will have been | will be ; are ; have been | Next June they ___ married for fifty years. | A length of time completed at a future point: will have been.
      Will you be using | Do you use ; Will you have used ; Are you use | ___ the car tonight? If not, can I borrow it? | The future continuous is a polite way to ask about plans.
      +will have left/'ll have left | leaving ; will be leaving ; have left | If you come at ten, I ___ already. I'm going out at nine. (leave) | Leaving at nine is completed before ten.
      will be working | will have worked ; works ; has worked | She can't come to lunch on Monday because she ___ all day. | An activity that fills a future period.`,
      `Say the same with the future perfect: "I'll finish the course before December." (by) => I will have finished the course by December. / I'll have finished the course by December. / By December, I will have finished the course. / By December I'll have finished the course. | By + time + will have + past participle.
      Correct the mistake: "At nine tomorrow I will have driven to work, so don't call me." => At nine tomorrow I will be driving to work, so don't call me. / At nine tomorrow I'll be driving to work, so don't call me. | You will be in the car at that moment: future continuous.`,
    ),
    ...pack(
      'conditional.third',
      'regrets',
      'It is about the past, so it cannot change. Which half has "had" and which has "would have"?',
      `+had known/'d known | would have known ; knew ; have known | If I ___ you were in hospital, I would have visited you. (know) | In the if-clause use had + past participle.
      +would have caught/'d have caught | had caught ; would catch ; will catch | If we had left earlier, we ___ the train. (catch) | In the result use would have + past participle.
      hadn't been | wouldn't have been ; weren't ; haven't been | If it ___ for you, I would have given up. | "If it hadn't been for" = without.
      might have | might ; had ; may to have | If you had asked him nicely, he ___ helped. | "Might have" makes the result less certain.
      +wouldn't have bought/would not have bought | hadn't bought ; didn't buy ; won't buy | If I had tried it on, I ___ this jacket. It's too tight. (not buy) | Negative result: wouldn't have + past participle.
      would you have done | had you done ; did you do ; will you have done | What ___ if you had missed the last bus? | Question: would + subject + have + past participle.
      +hadn't rained/had not rained | wouldn't have rained ; didn't rain ; doesn't rain | We would have eaten outside if it ___. (not rain) | The if-clause can come second; it still takes had.
      Had | If ; Have ; Would | ___ I known the truth, I would have acted differently. | In formal English "had" can replace "if" at the start.`,
      `Imagine the opposite: "I didn't study, so I failed." (If...) => If I had studied, I wouldn't have failed. / If I'd studied, I wouldn't have failed. / If I had studied, I would have passed. / If I'd studied, I would have passed. / If I had studied, I would not have failed. | If + had done, would have done.
      Imagine the opposite: "She didn't see the sign, so she got lost." (If...) => If she had seen the sign, she wouldn't have got lost. / If she'd seen the sign, she wouldn't have got lost. / If she had seen the sign, she would not have got lost. / If she had seen the sign, she wouldn't have gotten lost. | If + had done, wouldn't have done.
      Correct the mistake: "If you would have told me, I would have come." => If you had told me, I would have come. / If you'd told me, I would have come. / If you had told me, I'd have come. | Never put "would" in the if-clause.`,
    ),
    ...pack(
      'wish',
      'regrets',
      'Is the wish about now, about the past, or about something that annoys you?',
      `+had | have ; would have ; has | I wish I ___ more free time. I'm always working. (have) | A wish about the present takes the past simple.
      were | am ; will be ; have been | I wish I ___ taller. | "I wish I were" is the careful form for an unreal present; "was" is common in speech.
      +hadn't eaten/had not eaten | didn't eat ; haven't eaten ; wouldn't eat | I feel sick. I wish I ___ so much. (not eat) | A regret about the past takes the past perfect.
      would stop | stops ; will stop ; had stopped | I wish that dog ___ barking! It's driving me mad. | "Wish + would" for things that annoy you.
      +could | can ; will ; may | I wish I ___ play the piano, but I never learned. | "Can" becomes "could" after wish.
      If only | Only if ; If just ; Unless | ___ I had listened to you! Now it's too late. | "If only" is a stronger "I wish".
      hope | wish ; want ; would | I ___ you have a good journey tomorrow. | For real future possibilities use "hope".
      +had told/'d told | told ; would tell ; have told | He wishes he ___ her the truth when he had the chance. (tell) | Regret about the past: past perfect.`,
      `Use "I wish": "I don't speak French. It's a pity." => I wish I spoke French. / I wish I could speak French. | Present situation: wish + past simple.
      Use "I wish": "I sold my bike. That was a mistake." => I wish I hadn't sold my bike. / I wish I had not sold my bike. | Past regret: wish + past perfect.
      Use "I wish": "You always interrupt me. Stop it!" => I wish you wouldn't interrupt me. / I wish you would stop interrupting me. / I wish you'd stop interrupting me. / I wish you wouldn't always interrupt me. | Annoying habit: wish + would.`,
    ),
    ...pack(
      'causative',
      'services',
      'Did the person do it alone, or did someone else do it for them?',
      `+cut | cutting ; to cut ; cuts | I had my hair ___ yesterday. (cut) | Have + object + past participle.
      +repaired | repair ; repairing ; to repair | We need to get the roof ___ before winter. (repair) | Get + object + past participle is a more informal version.
      had it checked | had checked it ; have checked it ; was checking it | The car was making a noise, so I ___ by a mechanic. | The object goes between "had" and the participle.
      having | have ; had ; to have | We're ___ the kitchen painted this week. | The causative can be used in any tense.
      get | make ; do ; let | Where did you ___ those photos printed? | "Get something done" = pay or ask someone to do it.
      had his phone stolen | stole his phone ; was stolen his phone ; had stolen his phone | He ___ on the bus. | The same structure describes bad things that happen to you.
      +tested | test ; testing ; to test | You should have your eyes ___ every two years. (test) | Have + object + past participle.
      by | from ; with ; of | She had the dress made ___ a tailor in Naples. | Name the person who does it with "by".`,
      `Say the same with "have": "Someone cleans our windows every month." => We have our windows cleaned every month. | Have + object + past participle.
      Say the same with "have": "A photographer took our picture." => We had our picture taken by a photographer. / We had our picture taken. | Past: had + object + past participle.
      Correct the mistake: "I cut my hair at the hairdresser's." => I had my hair cut at the hairdresser's. / I got my hair cut at the hairdresser's. | You didn't cut it alone, so use the causative.`,
    ),
    ...pack(
      'modals.past',
      'regrets',
      'Was it a mistake, a missed chance, or something that was not needed?',
      `should have called | should call ; must have called ; should had called | You ___ me! I was worried about you. | "Should have" criticises something that wasn't done.
      +shouldn't have said/should not have said | mustn't say ; didn't should say ; shouldn't say | I ___ that. I'm sorry I hurt you. (not say) | "Shouldn't have" = it was wrong to do it.
      could have been | can be ; could be ; must be | Slow down! We ___ killed back there. | "Could have" describes something bad that was possible but didn't happen.
      needn't have cooked | mustn't have cooked ; couldn't have cooked ; hadn't to cook | You ___ so much food. Everybody had already eaten. | "Needn't have" = you did it, but it wasn't necessary.
      could have become | can have become ; must become ; could became | She ___ a professional, but she chose to be a teacher. | A chance in the past that wasn't taken.
      must have | should have ; can't have ; would | There's nobody here. They ___ gone home. | "Must have" is a logical conclusion about the past.
      can't have | mustn't have ; shouldn't have ; needn't have | It ___ been Paul you saw. He's in Canada this week. | "Can't have" = I'm sure it isn't true.
      +should have booked/'d have booked | should book ; must book ; should had booked | The restaurant is full. We ___ a table. (should / book) | Should have + past participle for a past mistake.`,
      `Use "should have": "You didn't tell me. That was wrong." => You should have told me. / You should've told me. | Should have + past participle.
      Use "shouldn't have": "I ate too much. It was a mistake." => I shouldn't have eaten so much. / I shouldn't have eaten too much. / I should not have eaten so much. | Shouldn't have + past participle.
      Correct the mistake: "You could had asked me." => You could have asked me. / You could've asked me. | After a modal, use "have", never "had".`,
    ),
    ...pack(
      'passive.reporting',
      'news',
      'Nobody in particular says it. Does the sentence start with "it" or with the person?',
      `is said | says ; is saying ; has said | It ___ that the building is haunted. | It + is said + that: an impersonal report.
      to be | that he is ; be ; being | He is thought ___ hiding in Spain. | Person + is thought + to + verb.
      to have stolen | to steal ; that stole ; having stolen | She is believed ___ the money last year. | For an earlier action use to have + past participle.
      +is expected | expects ; expected ; is expecting | The minister ___ to resign this week. (expect) | Subject + is expected + to + verb.
      There are thought | They are thought ; It thinks ; There think | ___ to be only fifty tigers left in the region. | "There" can be the subject of a reporting passive.
      was reported | reported ; has reported ; reports | It ___ that three people had been injured. | Past report: it was reported that.
      is supposed | supposes ; supposed ; is supposing | The new café ___ to be very good. Shall we try it? | "Be supposed to" = people say so.
      +known | know ; knew ; knowing | The area is ___ to be dangerous at night. (know) | Is known to + verb.`,
      `Start with "It": "People say that garlic is good for you." => It is said that garlic is good for you. / It's said that garlic is good for you. | It + is said + that.
      Start with "Garlic": "People say that garlic is good for you." => Garlic is said to be good for you. | Subject + is said + to + verb.
      Start with "He": "People believe that he lives abroad." => He is believed to live abroad. / He's believed to live abroad. / He is believed to be living abroad. | Subject + is believed + to + verb.`,
    ),
    ...pack(
      'conditional.mixed',
      'hypotheses',
      'Is each half about the past or about now? Choose the form for each one separately.',
      `would be living | would have lived ; will live ; had lived | If I had taken that job in Rome, I ___ there now. | Past condition, present result: would + base or be + -ing.
      +would have helped/'d have helped | would help ; had helped ; will help | If he weren't so lazy, he ___ us yesterday. (help) | Permanent present condition, past result: would have + past participle.
      +wouldn't be/would not be | wouldn't have been ; hadn't been ; won't be | If you had slept, you ___ so tired now. (not be) | Past cause, present result.
      spoke | had spoken ; would speak ; has spoken | If I ___ better German, I would have understood the joke last night. | A general fact about you takes the past simple.
      hadn't lost | wouldn't have lost ; didn't lose ; haven't lost | If I ___ my passport, I would be on the beach right now. | The cause is in the past: past perfect.
      would have | would ; had ; will have | If she were more careful, she ___ noticed the mistake. | Present character, past result.
      were not | would not be ; had not been ; is not | If the flat ___ so small, we would have invited everyone. | The flat is still small, so use the past form for an unreal present.
      would still be | would still have been ; will still be ; had still been | If the doctors hadn't acted quickly, he ___ in hospital today. | Past condition, result today.`,
      `Imagine the opposite: "I didn't save any money, so I'm poor now." (If...) => If I had saved some money, I wouldn't be poor now. / If I had saved money, I wouldn't be poor now. / If I'd saved some money, I wouldn't be poor now. / If I'd saved money, I wouldn't be poor now. | Past cause: had + participle. Present result: would + base form.
      Imagine the opposite: "She is afraid of flying, so she didn't come with us." (If...) => If she weren't afraid of flying, she would have come with us. / If she wasn't afraid of flying, she would have come with us. / If she were not afraid of flying, she would have come with us. | Present fact: past simple. Past result: would have + participle.`,
    ),
    ...pack(
      'participle_clauses',
      'narrative',
      'Who does the action? Active meaning takes -ing, passive meaning takes the past participle.',
      `Having finished | Finished ; To finish ; Have finished | ___ the report, she went home. | "Having + participle" shows that the first action was complete.
      +Built | Building ; To build ; Having build | ___ in 1650, the palace is now a hotel. (build) | Passive meaning: the palace was built.
      Not knowing | Not known ; Don't knowing ; Without know | ___ what to say, he stayed silent. | The negative is not + -ing.
      living | lived ; live ; to live | Anyone ___ near the river should leave now. | "Living" replaces "who lives".
      injured | injuring ; who injured ; to injure | The people ___ in the crash were taken to hospital. | "Injured" replaces "who were injured".
      Seen | Seeing ; Having seen ; To see | ___ from the air, the island looks like a heart. | Passive meaning: when it is seen.
      +Feeling | Felt ; Feel ; To feel | ___ tired, I went to bed early. (feel) | A reason with the same subject: -ing.
      Weather permitting | Weather permitted ; The weather permits ; Permitting weather | ___, the match will start at three. | A fixed expression: if the weather allows it.`,
      `Shorten with a participle: "Because he was ill, he stayed at home." => Being ill, he stayed at home. | "Being" replaces "because he was".
      Shorten with a participle: "The man who is standing by the door is my boss." => The man standing by the door is my boss. | Drop "who is".
      Shorten with a participle: "After she had read the letter, she started to cry." => Having read the letter, she started to cry. / After having read the letter, she started to cry. / After reading the letter, she started to cry. | "Having + participle" for the earlier action.`,
    ),
    ...pack(
      'cleft',
      'emphasis',
      'Which piece of information does the speaker want to stress?',
      `What | That ; Which ; It | ___ I need is a long holiday. | What + subject + verb + is... puts the focus at the end.
      who | which ; what ; whom he | It was Anna ___ told me the news. | It was + person + who/that.
      that | what ; which it ; then | It was only yesterday ___ I found out. | It was + time + that.
      All | Everything what ; What all ; That | ___ I want is a bit of peace. | "All I want" = the only thing I want.
      is | are being ; it is ; does | What annoys me most ___ his attitude. | A what-clause takes a singular verb.
      The reason | The reason because ; Why ; The cause why | ___ I called was to say thank you. | The reason (why) + clause + is/was.
      What happened | That happened ; It happened ; What it happened | ___ was that the brakes failed. | "What happened was" focuses on the whole event.
      It wasn't until | Not until ; It was until ; Until | ___ I got home that I noticed my bag was missing. | It wasn't until... that = only then.`,
      `Start with "What": "I love the silence here." => What I love is the silence here. / What I love here is the silence. | What + subject + verb + is + focus.
      Start with "It was": "Marco broke the window." (not Luca) => It was Marco who broke the window. / It was Marco that broke the window. | It was + focus + who/that.
      Start with "All": "I only want to sleep." => All I want is to sleep. / All I want to do is sleep. / All I want to do is to sleep. | All + clause + is.`,
    ),
    ...pack(
      'subjunctive',
      'formal English',
      'After a demand or a proposal, the verb does not change for he, she or it.',
      `+be | is ; was ; to be | The doctor insisted that he ___ taken to hospital. (be) | After insist, demand and suggest + that, formal English uses the base form.
      +attend | attends ; attended ; to attend | It is essential that every member ___ the meeting. (attend) | It is essential that + base form.
      not be | isn't ; doesn't be ; not to be | We recommend that the date ___ changed again. | The negative is not + base form, without "do".
      should | would ; will ; shall to | She suggested that he ___ see a lawyer. | "Should" is the usual British alternative to the bare form.
      went | go ; have gone ; will go | It's late. It's high time we ___ home. | "It's (high) time" + past simple for something that should happen now.
      didn't | don't ; won't ; not | I'd rather you ___ tell anyone about this. | "Would rather" + another person + past form.
      were | is ; has been ; will be | He talks to me as if I ___ a child. | "As if" + past form for something that isn't true.
      come | came ; comes ; to come | ___ what may, we'll finish on time. | A fixed expression: whatever happens.`,
      `Correct the mistake (formal): "They demanded that she leaves immediately." => They demanded that she leave immediately. / They demanded that she should leave immediately. | Base form after "demand that".
      Use "I'd rather": "Please don't smoke in here." => I'd rather you didn't smoke in here. / I would rather you didn't smoke in here. / I'd rather you did not smoke in here. | I'd rather + person + past simple.`,
    ),
  ],
};
