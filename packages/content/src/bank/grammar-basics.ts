import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { rewriteLines, ruleGaps } from './compact.js';

// Building blocks of the first levels that had no exercises of their own.

export const GRAMMAR_BASICS_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.gram.noun.plurals',
    domain: 'grammar',
    level: 'A1',
    title: 'Plural nouns',
    description: 'Regular and irregular plurals.',
  },
  {
    id: 'en.gram.demonstratives',
    domain: 'grammar',
    level: 'A1',
    title: 'This, that, these, those',
    description: 'Pointing at near and far things.',
  },
  {
    id: 'en.gram.modals.can',
    domain: 'grammar',
    level: 'A1',
    title: 'Can and could',
    description: 'Ability, permission and requests.',
  },
  {
    id: 'en.gram.imperatives',
    domain: 'grammar',
    level: 'A1',
    title: 'Imperatives',
    description: 'Instructions, warnings and suggestions.',
  },
  {
    id: 'en.gram.pronoun.object',
    domain: 'grammar',
    level: 'A1',
    title: 'Object pronouns',
    description: 'Me, him, her, us and them.',
  },
  {
    id: 'en.gram.possessive_s',
    domain: 'grammar',
    level: 'A1',
    title: "Possessive 's",
    description: 'Saying who something belongs to.',
  },
  {
    id: 'en.gram.pronoun.possessive',
    domain: 'grammar',
    level: 'A2',
    title: 'Possessive pronouns',
    description: 'Mine, yours, his, hers, ours and theirs.',
  },
  {
    id: 'en.gram.quantifiers.some_any',
    domain: 'grammar',
    level: 'A2',
    title: 'Some and any',
    description: 'Quantities we do not count exactly.',
  },
  {
    id: 'en.gram.future.present_continuous',
    domain: 'grammar',
    level: 'A2',
    title: 'Present continuous for plans',
    description: 'Arrangements already made for the future.',
  },
  {
    id: 'en.gram.determiners.other',
    domain: 'grammar',
    level: 'A2',
    title: 'Other and another',
    description: 'Another, other, others and the other.',
  },
  {
    id: 'en.gram.adverbs.manner',
    domain: 'grammar',
    level: 'A2',
    title: 'Adverbs of manner',
    description: 'Saying how something is done.',
  },
  {
    id: 'en.gram.question.words',
    domain: 'grammar',
    level: 'A2',
    title: 'Question words',
    description: 'Who, what, which, whose, how long, how often.',
  },
];

const builder = createPackBuilder({
  idPrefix: 'bank.core',
  tag: 'core_grammar',
  register: 'neutral',
  concepts: GRAMMAR_BASICS_CONCEPTS,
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

export const GRAMMAR_BASICS_BANK: FoundationItemPack = {
  id: 'grammar-basics',
  items: [
    ...topicItems(
      'en.gram.noun.plurals',
      'plurals',
      'home',
      'Look at the number before the noun, then think of its special plural.',
      `
    +children / kids | childs ; childrens ; child | They have three ___: two boys and a girl. | Child has an irregular plural: children.
    feet | foots ; foot ; feets | My ___ hurt after the long walk. | Foot has an irregular plural: feet.
    women | womans ; womens ; woman | Two ___ are waiting outside: Anna and her mother. | Woman has an irregular plural: women.
    cities | citys ; cityes ; city | Rome and Milan are big ___. | Consonant + y becomes -ies: city, cities.
    knives | knifes ; knife ; knive | We need six forks and six ___ for dinner. | Knife changes f to v in the plural: knives.
    boxes | boxs ; box ; boxies | There are four ___ in the car. | After x the plural ends in -es: boxes.
  `,
      `
    Correct the sentence: "I brush my tooths twice a day." => I brush my teeth twice a day. | Tooth has an irregular plural: teeth.
    Correct the sentence: "She has two blacks cats." => She has two black cats. | Adjectives never take -s in English.
  `,
    ),
    ...topicItems(
      'en.gram.demonstratives',
      'demonstratives',
      'shopping',
      'Ask two questions: is it near or far, one or more?',
      `
    These | This ; That ; It | ___ shoes here are very comfortable. | Shoes is plural and near: these.
    those | that ; this ; them | Can you see ___ mountains over there? | Mountains is plural and far: those.
    This | These ; Those ; They | "Hello? ___ is Sara. Is Paul at home?" | On the phone we say who we are with this is.
    that | those ; these ; them | Look at ___ plane up in the sky! | One plane, far away: that.
    these | this ; that ; those | Take ___ keys here in my hand and open the door. | Keys is plural and near: these.
    That | This ; Those ; These | "Let's eat outside." "___'s a great idea!" | Use that for something another person has just said.
  `,
      `
    Correct the sentence: "This books are mine." => These books are mine. | Books is plural: these.
    Make it plural: "That child is happy." => Those children are happy. | That becomes those, and the noun and the verb are plural too.
  `,
    ),
    ...topicItems(
      'en.gram.modals.can',
      'can_could',
      'free time',
      'After this verb you need the base form, without to.',
      `
    can | cans ; can to ; is can | My sister ___ play the guitar very well. | Can has no -s and no to.
    couldn't | can't ; don't can ; didn't can | When I was three, I ___ swim. Now I can. | The past of can't is couldn't.
    Can | Do ; Am ; Have | ___ I use your phone, please? | Use can to ask for permission.
    drive | to drive ; driving ; drives | He can't ___ because he is only fifteen. | After can't, use the base verb.
    Can you | Do you can ; You can to ; Are you can | ___ help me with this bag? It's heavy. | Can goes before the subject; no do.
    Could | Did ; Was ; Were | ___ you speak more slowly, please? | Could you is a polite request.
  `,
      `
    Correct the sentence: "She can to cook Italian food." => She can cook Italian food. | After can, use the verb without to.
    Make a question: "Tom can ride a horse." => Can Tom ride a horse? | Put can before the subject.
  `,
    ),
    ...topicItems(
      'en.gram.imperatives',
      'imperatives',
      'daily',
      'The sentence tells someone what to do: it starts with a plain verb.',
      `
    Don't | Not ; No ; Doesn't | ___ run! The floor is wet. | The negative imperative starts with don't.
    Turn | Turning ; To turn ; Turns | ___ left at the traffic lights. | An instruction starts with the base verb.
    go | to go ; going ; goes | It's a beautiful day. Let's ___ to the beach. | After let's, use the base verb.
    +Let's | We ; Us ; Lets to | I'm hungry. ___ order a pizza! What do you think? | Let's + verb suggests doing something together.
    be | are ; is ; being | Please ___ quiet: the baby is sleeping. | The imperative of am, is and are is be.
    Don't be | Not be ; Aren't ; Don't are | ___ late: the train leaves at eight. | The negative imperative of be is don't be.
  `,
      `
    Correct the sentence: "Not open the window, please." => Don't open the window, please. / Please don't open the window. | Use don't + base verb.
    Suggest it with "Let's": "Why don't we watch a film?" => Let's watch a film. | Let's + base verb makes a suggestion.
  `,
    ),
    ...topicItems(
      'en.gram.pronoun.object',
      'object_pronouns',
      'family',
      'The missing word comes after a verb or a preposition: it is not the subject.',
      `
    him | he ; his ; her | That's my uncle Tom. Do you know ___? | After the verb, he becomes him.
    them | they ; their ; it | I bought some apples. Do you want one of ___? | After a preposition, they becomes them.
    us | we ; our ; them | We're going to the park. Come with ___! | After with, we becomes us.
    +me | I ; my ; mine | I can't hear you. Please call ___ later on my mobile. | After the verb, I becomes me.
    her | she ; hers ; him | Maria is very funny. Everybody likes ___. | After the verb, she becomes her.
    it | him ; them ; its | This soup is delicious. Try ___! | Use it for a thing.
  `,
      `
    Correct the sentence: "I work with he." => I work with him. | After with, use him.
    Use a pronoun for the last two words: "I visit my grandparents." => I visit them. | My grandparents becomes them after the verb.
  `,
    ),
    ...topicItems(
      'en.gram.possessive_s',
      'possessive_s',
      'family',
      'The owner comes first, then the thing.',
      `
    Anna's | Annas ; Anna ; of Anna | This is ___ bag. She left it here. | Name + 's shows the owner.
    parents' | parents ; parent ; of parents | My ___ house is near the sea: they love swimming. | After a plural in -s, add only an apostrophe.
    children's | childrens ; childrens' ; children | The ___ toys are all over the floor. | Children has no final -s, so add 's.
    the end of the | the film's of ; the end the ; end's | I cried at ___ film. | With things we usually use of.
    sister's | sisters ; sister ; sister is | My ___ husband is a doctor, and she is a nurse. | One owner: add 's.
    Whose | Who ; Who's ; Which | "___ coat is this?" "It's Peter's." | Whose asks who the owner is.
  `,
      `
    Say it with 's: "the phone of my mother" => my mother's phone | Owner + 's + thing, and no the before it.
    Correct the sentence: "The dog of Lucy is old." => Lucy's dog is old. | With people, use 's.
  `,
    ),
    ...topicItems(
      'en.gram.pronoun.possessive',
      'possessive_pronouns',
      'home',
      'Is there a noun after the gap? If not, you need the form that stands alone.',
      `
    mine | my ; me ; the mine | That umbrella is ___. I left it here yesterday. | No noun after the gap: mine.
    your | yours ; you ; you're | Is this ___ jacket or Tom's? | There is a noun after the gap: your.
    hers | her ; she ; her's | My room is small, but ___ is huge. She's lucky! | No noun after the gap: hers, with no apostrophe.
    +ours | our ; us ; we | That isn't their car, it's ___: we bought it last week. | No noun after the gap: ours.
    of mine | of me ; my ; of my | I met an old friend ___ at the station. | A friend of mine means one of my friends.
    theirs | their ; them ; they | We finished our work, but they didn't finish ___. | No noun after the gap: theirs.
  `,
      `
    Correct the sentence: "This seat is my." => This seat is mine. | With no noun after it, use mine.
    Say the same with "yours": "Is this your pen?" => Is this pen yours? | Yours stands alone, so pen moves before it.
  `,
    ),
    ...topicItems(
      'en.gram.quantifiers.some_any',
      'some_any',
      'food',
      'Is it a statement, a negative, a real question or an offer?',
      `
    any | some ; no ; a | There isn't ___ sugar left. | Use any after a negative verb.
    some | any ; a ; many | I bought ___ oranges at the market. | Use some in a positive sentence.
    some | any ; no ; a | Would you like ___ more cake? I made it for you! | Use some for an offer.
    no | any ; not ; none | We can't make tea: there is ___ water. | With a positive verb, no gives the negative meaning.
    any | some ; no ; an | Do you have ___ brothers or sisters? | Use any in a real question.
    any | some ; none ; no | You can come at ___ time: I'm free all day. | Any in a positive sentence means it does not matter which.
  `,
      `
    Correct the sentence: "I don't have some friends here." => I don't have any friends here. / I have no friends here. | Use any after a negative verb.
    Say the same with "any": "There are no eggs." => There aren't any eggs. | No = not any.
  `,
    ),
    ...topicItems(
      'en.gram.future.present_continuous',
      'continuous_future',
      'plans',
      'The plan is already arranged with someone or booked.',
      `
    are flying | fly ; will flying ; flew | We ___ to Lisbon on Friday. I have the tickets here. | A booked plan takes the present continuous.
    are you doing | do you do ; did you do ; you doing | What ___ tomorrow evening? Do you want to eat out? | Ask about plans with the present continuous.
    leaves | is leaving to ; leave ; leaving | Hurry up! According to the timetable, the last bus ___ at 11.15. | Timetables take the present simple.
    isn't coming | doesn't coming ; not comes ; isn't come | Sara ___ to the party tonight: she told me she has to work. | Negative arrangement: isn't + -ing.
    am seeing | see ; seeing ; saw | I ___ the doctor at nine tomorrow. I made the appointment last week. | An appointment is a fixed plan: present continuous.
    I'll | I'm ; I ; I'd | "The phone is ringing!" "OK, ___ answer it." | A decision made now takes will.
  `,
      `
    Correct the sentence: "I have lunch with Paul tomorrow." => I'm having lunch with Paul tomorrow. / I am having lunch with Paul tomorrow. | A fixed plan takes the present continuous.
    Ask about the plan: "They are staying at a hotel next week." (Where...?) => Where are they staying next week? | Question word + are + subject + -ing.
  `,
    ),
    ...topicItems(
      'en.gram.determiners.other',
      'other_another',
      'shopping',
      'Is the noun singular, plural or missing? And do we know which one?',
      `
    another | other ; others ; the others | This glass is dirty. Can I have ___ one, please? | One more or a different one, singular: another.
    other | others ; another ; the another | Do you have this shirt in ___ colours? | Before a plural noun: other, with no -s.
    others | other ; another ; the other | Some people like the city; ___ prefer the country. | With no noun after it: others.
    the other | another ; other ; others | I have two sisters: one lives here and ___ lives in Spain. | The second of two: the other.
    the others | the other ; another ; others people | Only Ben is here. Where are ___? | All the rest, with no noun after it: the others.
    another | other ; others ; the others | We're still thirsty. Let's order ___ bottle of water, please. | One more, singular: another.
  `,
      `
    Correct the sentence: "I'd like an other biscuit." => I'd like another biscuit. / I would like another biscuit. | Another is one word.
    Correct the sentence: "The others rooms are free." => The other rooms are free. | Before a noun, other has no -s.
  `,
    ),
    ...topicItems(
      'en.gram.adverbs.manner',
      'adverbs_manner',
      'work',
      'Does the word describe a thing or how someone does something?',
      `
    carefully | careful ; carefuly ; care | It's icy, so drive ___. | It describes how you drive: adverb.
    well | good ; goodly ; nice | You speak French very ___! | The adverb of good is well.
    hard | hardly ; hardest ; harder than | She studied ___ and passed all her exams. | The adverb of hard is hard.
    good | well ; goodly ; deliciously | That soup smells ___. What's in it? | After smell, use an adjective.
    easily | easy ; easly ; easier than | We found the hotel ___, thanks to your map. | It describes how we found it: adverb.
    fast | fastly ; quick ; fastest than | Don't talk so ___! I can't understand you. | Fast is both an adjective and an adverb.
  `,
      `
    Correct the sentence: "My brother cooks very good." => My brother cooks very well. | It says how he cooks: well.
    Say the same with a verb: "She is a slow reader." => She reads slowly. | Adjective + noun becomes verb + adverb.
  `,
    ),
    ...topicItems(
      'en.gram.question.words',
      'question_words',
      'introductions',
      'Look at the answer: is it a person, a time, a length or a choice?',
      `
    How often | How long ; How much ; How far | "___ do you go to the gym?" "Twice a week." | The answer says how many times: how often.
    How long | How often ; How far ; How many | "___ does the film last?" "About two hours." | The answer is a length of time: how long.
    Which | Who ; Whose ; Why | "___ one do you want, the red or the blue?" "The blue one." | A choice between a few things: which.
    How far | How long ; How often ; How much | "___ is the station from here?" "Only 500 metres." | The answer is a distance: how far.
    told | did tell ; does tell ; telling | "Who ___ you the news?" "Anna did." | Who is the subject, so there is no did.
    from | of ; at ; to | "Where are you ___?" "I'm Brazilian." | Where ... from asks about origin; from goes at the end.
  `,
      `
    Ask for the missing information: "She is waiting for someone." (Who...?) => Who is she waiting for? | The preposition stays at the end.
    Correct the sentence: "Who did break the window?" => Who broke the window? | Who is the subject: no did.
  `,
    ),
  ],
};
