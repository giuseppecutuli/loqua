import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { rewriteLines, ruleGaps } from './compact.js';

// Structures that ask for a choice: tags, so and such, two objects, the passive in every tense.

export const GRAMMAR_CHOICES_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.gram.question.tags',
    domain: 'grammar',
    level: 'B1',
    title: 'Question tags',
    description: "It's cold, isn't it?",
  },
  {
    id: 'en.gram.so_such',
    domain: 'grammar',
    level: 'B1',
    title: 'So and such',
    description: 'So good, such a good film.',
  },
  {
    id: 'en.gram.pronoun.reflexive',
    domain: 'grammar',
    level: 'B1',
    title: 'Reflexive pronouns',
    description: 'Myself, yourself, themselves, each other.',
  },
  {
    id: 'en.gram.determiners.both',
    domain: 'grammar',
    level: 'B1',
    title: 'Both, either and neither',
    description: 'Talking about two things or people.',
  },
  {
    id: 'en.gram.adjectives.ed_ing',
    domain: 'grammar',
    level: 'B1',
    title: 'Adjectives in -ed and -ing',
    description: 'Bored or boring?',
  },
  {
    id: 'en.gram.adjectives.order',
    domain: 'grammar',
    level: 'B1',
    title: 'Order of adjectives',
    description: 'A lovely old wooden table.',
  },
  {
    id: 'en.gram.verb_pattern.two_objects',
    domain: 'grammar',
    level: 'B1',
    title: 'Verbs with two objects',
    description: 'Give me the book, give it to me.',
  },
  {
    id: 'en.gram.verb_pattern.object_infinitive',
    domain: 'grammar',
    level: 'B1',
    title: 'Want someone to do something',
    description: 'Verb + person + (to) + verb.',
  },
  {
    id: 'en.gram.short_agreement',
    domain: 'grammar',
    level: 'B1',
    title: 'So do I, neither do I',
    description: 'Agreeing in a few words.',
  },
  {
    id: 'en.gram.purpose',
    domain: 'grammar',
    level: 'B1',
    title: 'Saying why: to, for, so that',
    description: 'Expressing purpose.',
  },
  {
    id: 'en.gram.passive.tenses',
    domain: 'grammar',
    level: 'B2',
    title: 'The passive in every tense',
    description: 'Was built, has been sold, will be sent.',
  },
  {
    id: 'en.gram.emphatic_do',
    domain: 'grammar',
    level: 'B2',
    title: 'Emphatic do and did',
    description: 'I do like it!',
  },
  {
    id: 'en.gram.modals.preference',
    domain: 'grammar',
    level: 'B2',
    title: 'Would rather and had better',
    description: 'Preferences and strong advice.',
  },
];

const builder = createPackBuilder({
  idPrefix: 'bank.core',
  tag: 'core_grammar',
  register: 'neutral',
  concepts: GRAMMAR_CHOICES_CONCEPTS,
});

/** Gaps first, then sentences to rewrite; ids follow the order of the lines. */
function topicItems(
  id: string,
  key: string,
  topic: string,
  clue: string,
  gaps: string,
  rewrites: string,
) {
  const ref = builder.concept(id, key);
  const items = ruleGaps(builder, ref, topic, clue, gaps);
  return [...items, ...rewriteLines(builder, ref, items.length, topic, clue, rewrites)];
}

export const GRAMMAR_CHOICES_BANK: FoundationItemPack = {
  id: 'grammar-choices',
  items: [
    ...topicItems(
      'en.gram.question.tags',
      'question_tags',
      'small talk',
      'Repeat the helping verb of the sentence, and change positive to negative or the opposite.',
      `
    isn't it | is it ; doesn't it ; isn't | It's a lovely day, ___? | Positive sentence with is: isn't it?
    don't you | aren't you ; isn't it ; do you | You work with my cousin, ___? | Work is a normal verb: don't you?
    is she | isn't she ; does she ; is it | Marta isn't married, ___? | Negative sentence, positive tag.
    did they | didn't they ; were they ; do they | They didn't win the match, ___? | Didn't in the sentence, did in the tag.
    can't he | can he ; doesn't he ; isn't he | Your brother can swim, ___? | Can in the sentence, can't in the tag.
    have you | haven't you ; did you ; are you | You haven't seen my keys, ___? | Haven't in the sentence, have in the tag.
  `,
      `
    Correct the sentence: "She lives in Rome, isn't it?" => She lives in Rome, doesn't she? | Lives is a normal verb with she: doesn't she?
    Add a tag to the sentence: "You were at the party." => You were at the party, weren't you? | Were becomes weren't, and the subject is you.
  `,
    ),
    ...topicItems(
      'en.gram.so_such',
      'so_such',
      'opinions',
      'Is there a noun after the adjective?',
      `
    so | such ; such a ; very much | I was ___ tired that I fell asleep on the sofa. | Adjective with no noun: so.
    such a | so ; such ; so a | It's ___ beautiful place! I want to stay here. | A / an + adjective + noun: such a.
    such | so ; such a ; so much | They are ___ nice people. I love visiting them. | Plural noun with an adjective: such.
    so many | so much ; such ; such many | There were ___ people that we couldn't get in. | Countable plural: so many.
    so much | so many ; such ; such a | Don't make ___ noise! The baby is asleep. | Noise is uncountable here: so much.
    that | than ; as ; what | It was such a long film ___ we missed the last bus. | Such ... that gives the result.
  `,
      `
    Say the same with "such": "The food was so good." (It...) => It was such good food. | Food is uncountable: such with no a.
    Correct the sentence: "He is a so good teacher." => He is such a good teacher. | With a noun, use such a.
  `,
    ),
    ...topicItems(
      'en.gram.pronoun.reflexive',
      'reflexives',
      'daily',
      'Is the person doing the action also the person who receives it?',
      `
    herself | her ; himself ; she | Be careful with Lucy: she cut ___ with that knife yesterday. | Lucy did it to Lucy: herself.
    each other | themselves ; ourselves ; them | My parents love ___ after forty years together. | One person to the other: each other.
    by myself | by me ; for me ; by my own | I like travelling ___: I can do what I want. | By myself means alone.
    relax | relax myself ; relaxing me ; relax me | After work I just want to ___ in front of the TV. | Relax is not reflexive in English.
    yourselves | yourself ; you ; themselves | Hello, everybody! Help ___ to food and drinks. | More than one you: yourselves.
    himself | him ; his ; itself | Nobody helped Tom: he repaired the car ___. | Himself shows that he did it without help.
  `,
      `
    Correct the sentence: "I feel myself better today." => I feel better today. | Feel is not reflexive in English.
    Correct the sentence: "Did you hurt you?" => Did you hurt yourself? / Did you hurt yourselves? | The same person does and receives the action.
  `,
    ),
    ...topicItems(
      'en.gram.determiners.both',
      'both_either',
      'opinions',
      'There are two of them: is it one and the other, one or the other, or none?',
      `
    Both | Either ; Neither ; Each | ___ my parents are teachers. They work at the same school. | One and the other: both, with a plural verb.
    or | and ; nor ; but | You can have either soup ___ salad with the menu. | Either goes with or.
    Neither | Either ; Both ; None | I tried two keys. ___ of them opened the door, so I called a friend. | Not one and not the other of two: neither.
    nor | or ; and ; not | He speaks neither English ___ French, only Spanish. | Neither goes with nor.
    and | or ; nor ; with | She is both a singer ___ an actress. | Both goes with and.
    either | neither ; both ; none | "Tuesday or Thursday?" "I don't mind: ___ day is fine." | One or the other, it does not matter: either.
  `,
      `
    Correct the sentence: "Neither of us didn't sleep." => Neither of us slept. | Neither is already negative.
    Join with "both ... and": "Anna likes tea. Anna likes coffee." => Anna likes both tea and coffee. | Both goes before the first thing, and before the second.
  `,
    ),
    ...topicItems(
      'en.gram.adjectives.ed_ing',
      'ed_ing',
      'feelings',
      'Is it how someone feels, or what causes the feeling?',
      `
    bored | boring ; bore ; boringly | The children are ___: they have nothing to do. | How they feel: -ed.
    exciting | excited ; excite ; excitedly | What an ___ match! Three goals in ten minutes. | What causes the feeling: -ing.
    interested | interesting ; interest ; interests | Are you ___ in modern art? There's a new exhibition. | How you feel about it: -ed.
    tiring | tired ; tire ; tiredly | Looking after four small kids is very ___. | The activity causes the feeling: -ing.
    disappointed | disappointing ; disappoint ; disappointment | We were ___ with the hotel: it was dirty and noisy. | How we felt: -ed.
    confusing | confused ; confuse ; confusion | These instructions are really ___. Nobody understands them. | The instructions cause the feeling: -ing.
  `,
      `
    Correct the sentence: "I am very exciting about the trip." => I am very excited about the trip. | How you feel: -ed.
    Say the same about the book: "I was bored by the book." (The book...) => The book was boring. | The book causes the feeling: -ing.
  `,
    ),
    ...topicItems(
      'en.gram.adjectives.order',
      'adjective_order',
      'shopping',
      'Opinions come first; what a thing is made of comes last.',
      `
    beautiful old | old beautiful ; beautifully old ; old and beautifully | They live in a ___ house near the river. | Opinion comes before age.
    small black | black small ; small and blackly ; blacks small | I'm looking for a ___ bag. Have you seen it? | Size comes before colour.
    new Italian | Italian new ; newly Italian ; Italian newer | We tried the ___ restaurant in the centre. | Age comes before origin.
    lovely warm woollen | woollen warm lovely ; warm woollen lovely ; woollen lovely warm | My grandmother made me a ___ jumper. | Opinion first, material last.
    big white | white big ; bigly white ; white and bigger | There's a ___ dog in our garden! | Size comes before colour.
    black leather | leather black ; leathers black ; blackly leather | He was wearing a ___ jacket. | Colour comes before material.
  `,
      `
    Correct the sentence: "She has a car red." => She has a red car. | The adjective goes before the noun.
    Add "old" to the sentence: "He lives in a nice stone cottage." => He lives in a nice old stone cottage. | Opinion, age, material: nice old stone.
  `,
    ),
    ...topicItems(
      'en.gram.verb_pattern.two_objects',
      'two_objects',
      'family',
      'Look at the order: is the person before the thing or after it?',
      `
    me | to me ; for me ; at me | Can you lend ___ ten euros until Monday? | Person before thing: no to.
    to | for ; at ; of | I sent the photos ___ my grandmother last night. | Send something to someone.
    for | to ; at ; of | She made a cake ___ my birthday party guests. | Make something for someone.
    it to me | me it to ; to me it ; it me to | That's my book! Give ___, please. | With a pronoun, the thing goes first: it to me.
    the rules to us | us the rules ; to us rules the ; the rules us | The teacher explained ___ very clearly. | Explain something to someone.
    her some flowers | to her some flowers ; some flowers her ; for her some flowers | It's Mum's birthday, so I bought ___. | Person before thing: no preposition.
  `,
      `
    Say the same without "to": "He gave the ticket to Sara." => He gave Sara the ticket. | Person before thing: no to.
    Correct the sentence: "Can you explain me this word?" => Can you explain this word to me? | Explain something to someone.
  `,
    ),
    ...topicItems(
      'en.gram.verb_pattern.object_infinitive',
      'object_infinitive',
      'work',
      'Some verbs need to before the second verb, but let and make do not.',
      `
    you to | that you ; you ; to you | I want ___ meet my sister. She's great! | Want + person + to + verb.
    go | to go ; going ; went | My boss let me ___ home early yesterday. | Let + person + base verb.
    not to | to not to ; don't ; not | The doctor told him ___ smoke. | Tell someone not to do something.
    laugh | to laugh ; laughing ; laughed | That film always makes me ___. | Make + person + base verb.
    him | he ; his ; that he | We'd like ___ to join our team. | After would like, use the object pronoun.
    to turn | turn ; turning ; that turn | The neighbours asked us ___ the music down. | Ask + person + to + verb.
  `,
      `
    Correct the sentence: "I want that she helps me." => I want her to help me. | Want + person + to + verb.
    Say the same with "let": "They allowed us to park here." => They let us park here. | Let + person + base verb.
  `,
    ),
    ...topicItems(
      'en.gram.short_agreement',
      'so_do_i',
      'small talk',
      'Repeat the helping verb of the sentence you agree with.',
      `
    do | am ; have ; did | "I live near the school." "Really? So ___ I." | Live is present simple: do.
    am | do ; have ; was | "I'm a bit nervous." "So ___ I." | Repeat be: am.
    Neither | So ; Both ; Either | "I don't eat meat." "___ do I." | After a negative, use neither.
    did | do ; have ; was | "I went to bed late last night." "So ___ I." | Went is past simple: did.
    can | do ; am ; could to | "I can't whistle." "Neither ___ I." | Repeat the modal without the negative.
    I don't | So do I ; Neither do I ; I'm not | "I like horror films." "Oh, ___. They're too scary!" | To disagree, use the opposite: I don't.
  `,
      `
    Agree with a short answer starting with "So": "I have finished." => So have I. | Repeat have after so.
    Agree with a short answer starting with "Neither": "I didn't understand." => Neither did I. | After a negative, use neither + did + I.
  `,
    ),
    ...topicItems(
      'en.gram.purpose',
      'purpose',
      'daily',
      'Look at what follows: a verb, a noun or a whole sentence?',
      `
    to | for ; for to ; so | I'm learning English ___ get a better job. | To + verb gives the purpose.
    for | to ; so that ; because | Let's go out ___ a pizza tonight. | For + noun gives the purpose.
    so that | for ; to ; in order | I left early ___ I could catch the first train. | A whole sentence follows: so that.
    to ask | for ask ; for asking ; ask | She phoned the hotel ___ about the price. | To + verb says why she phoned.
    opening | open ; to opening ; opened | This tool is for ___ bottles. | For + -ing says what a thing is used for.
    not to | to not to ; for not ; don't | We walked quietly so as ___ wake the baby. | So as not to + verb gives a negative purpose.
  `,
      `
    Correct the sentence: "I went to the shop for buy bread." => I went to the shop to buy bread. | Before a verb, use to.
    Join with "to": "He stopped. He wanted to rest." => He stopped to rest. | Stop to do something: the second action is the reason.
  `,
    ),
    ...topicItems(
      'en.gram.passive.tenses',
      'passive_tenses',
      'news',
      'Put be in the tense the sentence needs, then add the past participle.',
      `
    is being repaired | is repairing ; has repaired ; is been repaired | We can't use the lift today: it ___. | Work in progress: is being + participle.
    has been stolen | has stolen ; is stealing ; has being stolen | Call the police! My bike ___! | Recent event with a result now: has been + participle.
    will be sent | will send ; will be send ; will sent | Your order ___ tomorrow morning by courier. | Future passive: will be + participle.
    must be worn | must wear ; must be wore ; must worn | Helmets ___ at all times on this site. | Modal passive: must be + participle.
    was given | gave ; was gave ; has given | She ___ a prize for her first novel in 2019. | The person who receives can be the subject: was given.
    were being questioned | were questioning ; are being questioned ; were been questioned | When I arrived, two men ___ by the police. | Past action in progress: were being + participle.
  `,
      `
    Make it passive: "They have cancelled the concert." => The concert has been cancelled. | Have cancelled becomes has been cancelled.
    Make it passive: "Someone is cleaning the office." => The office is being cleaned. | Is cleaning becomes is being cleaned.
  `,
    ),
    ...topicItems(
      'en.gram.emphatic_do',
      'emphatic_do',
      'opinions',
      'The helping verb adds force: which tense does the sentence need?',
      `
    did | do ; was ; have | "You never told me!" "I ___ tell you! You weren't listening." | Past simple with force: did + base verb.
    does | do ; is ; has | He's often late, but he ___ work hard: I have to admit it. | He takes does.
    do | does ; am ; be | I know I complain a lot, but I ___ love my job. | Present simple with I: do + base verb.
    enjoy | enjoyed ; enjoying ; enjoys | The weather was terrible, but we did ___ the food. | After did, use the base verb.
    Do | Does ; Did ; Are | "___ sit down and make yourself comfortable!" said our host. | Do makes an invitation warmer.
    know | knows ; knew ; knowing | She pretends she has no idea, but she does ___ the answer. | After does, use the base verb.
  `,
      `
    Add force with "did": "I locked the door." => I did lock the door. | Did + base verb.
    Add force with "does": "This soup needs salt." => This soup does need salt. | Does + base verb, with no -s.
  `,
    ),
    ...topicItems(
      'en.gram.modals.preference',
      'preferences',
      'plans',
      'After these expressions you need a verb without to.',
      `
    stay | to stay ; staying ; stayed to | I'm tired. I'd rather ___ at home tonight. | Would rather + base verb.
    than | that ; to ; from | I'd rather cook ___ eat out every night. | Would rather A than B.
    better not | not better ; better don't ; better to not | You'd ___ touch that wire: it's dangerous. | The negative is had better not.
    told | tell ; to tell ; would tell | I'd rather you ___ me the truth, even if it hurts. | With a different subject, use the past.
    to | than ; from ; at | My father prefers trains ___ planes. | Prefer A to B.
    had | would ; have ; should | We ___ better book now, or there will be no tables left. | The expression is had better.
  `,
      `
    Say the same with "would rather": "I would prefer not to drive." => I would rather not drive. / I'd rather not drive. | Would rather not + base verb.
    Correct the sentence: "You had better to see a doctor." => You had better see a doctor. / You'd better see a doctor. | Had better + base verb.
  `,
    ),
  ],
};
