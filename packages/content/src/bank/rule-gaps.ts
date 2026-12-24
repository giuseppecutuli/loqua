import type { FoundationItem, FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { listeningItems, rewriteLines, ruleGaps } from './compact.js';

// Rules the tutor can correct but the bank had no exercises for. Each concept has the id of its
// rule, so a mistake made while talking leads straight to its practice.

export const RULE_GAPS_CONCEPTS: readonly Concept[] = [
  {
    id: 'en.gram.tense.stative',
    domain: 'grammar',
    level: 'A2',
    title: 'Stative verbs',
    description: 'Know, want, like and similar verbs in the simple form.',
  },
  {
    id: 'en.disc.capital_letters',
    domain: 'grammar',
    level: 'A1',
    title: 'Capital letters',
    description: 'Names, days, months, languages, nationalities and I.',
  },
  {
    id: 'en.disc.connectors',
    domain: 'grammar',
    level: 'B1',
    title: 'Connectors',
    description: 'Joining ideas with because, so, but, unless and while.',
  },
  {
    id: 'en.disc.cohesion',
    domain: 'grammar',
    level: 'C1',
    title: 'Cohesion',
    description: 'Linking sentences with reference words, substitution and signposts.',
  },
  {
    id: 'en.phon.th_sound',
    domain: 'listening',
    level: 'A1',
    title: 'The th sound',
    description: 'Hearing th apart from t, d, s and f.',
  },
  {
    id: 'en.phon.h_sound',
    domain: 'listening',
    level: 'A1',
    title: 'The h sound',
    description: 'Hearing whether a word starts with h.',
  },
];

const builder = createPackBuilder({
  idPrefix: 'bank.rulegap',
  tag: 'rule_gaps',
  register: 'neutral',
  concepts: RULE_GAPS_CONCEPTS,
});

const stative = builder.concept('en.gram.tense.stative', 'stative');
const capitals = builder.concept('en.disc.capital_letters', 'capitals');
const connectors = builder.concept('en.disc.connectors', 'connectors');
const cohesion = builder.concept('en.disc.cohesion', 'cohesion');
const thSound = builder.concept('en.phon.th_sound', 'th');
const hSound = builder.concept('en.phon.h_sound', 'h');

function pack(
  ref: typeof stative,
  topic: string,
  clue: string,
  gaps: string,
  rewrites: string,
): FoundationItem[] {
  const items = ruleGaps(builder, ref, topic, clue, gaps);
  return [...items, ...rewriteLines(builder, ref, items.length, topic, clue, rewrites)];
}

function capitalItems(text: string): FoundationItem[] {
  const specs = text
    .trim()
    .split('\n')
    .map((line) => {
      const [sentence = '', answers = '', explanation = ''] = line.split('|');
      return {
        prompt: `Which word needs a capital letter? "${sentence.trim()}"`,
        answers: answers.split(';').map((word) => word.trim()),
        explanation: explanation.trim(),
        topic: 'writing',
      };
    });
  return builder
    .choices(capitals, 'cloze', specs)
    .map((item) => ({ ...item, clue: 'Look for a name, a day, a month, a language or "I".' }));
}

/** `sentence heard | word heard ; similar word` */
function soundPairs(ref: typeof thSound, text: string): FoundationItem[] {
  return listeningItems(
    builder,
    ref,
    text
      .trim()
      .split('\n')
      .map((line) => {
        const [sentence = '', words = '', why = ''] = line.split('|').map((part) => part.trim());
        const [heard = '', ...others] = words.split(';').map((word) => word.trim());
        const list = [heard, ...others].sort().join(', ');
        return {
          topic: 'sounds',
          text: sentence,
          questions: `Which word do you hear: ${list}? | ${[heard, ...others].join(' ; ')} | ${why}`,
        };
      }),
  );
}

export const RULE_GAPS_BANK: FoundationItemPack = {
  id: 'rule-gaps',
  items: [
    ...pack(
      stative,
      'daily life',
      'Is it an action, or a state such as knowing, wanting or owning?',
      `+know | am knowing ; knowing ; knows | Don't tell me! I ___ the answer. (know) | "Know" is a state, so it stays in the simple form.
      +wants | is wanting ; want ; wanting | My sister ___ a new phone. (want) | "Want" is a state: no -ing form here.
      do you need | are you needing ; you are needing ; does you need | What ___ from the supermarket today? | "Need" is a state, so the question uses do/does.
      +don't understand/do not understand | am not understanding ; not understand ; doesn't understand | Sorry, I ___ this question. (not understand) | "Understand" is a state: don't + base form.
      +belongs | is belonging ; belong ; belonging | This bag ___ to Emma. (belong) | "Belong" describes possession, which is a state.
      think | am thinking ; thinks ; thinking | I ___ that this film is boring. | "Think" for an opinion is a state.
      are you thinking | do you think ; you are thinking ; you think | You look worried. What ___ about? | "Think about" is an activity in the mind, so -ing is right here.
      have | are having ; has ; having | They ___ a big house near the sea. | "Have" for possession is a state.
      are having | have ; has ; having | Please call later: we ___ dinner right now. | "Have dinner" is an action in progress, so -ing is right here.
      tastes | is tasting ; taste ; tasting | This soup ___ delicious. | "Taste" describing a quality is a state.`,
      `Correct the mistake: "I am liking this song." => I like this song. | "Like" is a state: use the present simple.
      Correct the mistake: "She is hating Mondays." => She hates Mondays. | "Hate" is a state: use the present simple.`,
    ),
    ...capitalItems(`We have an English test on monday. | monday ; test ; have | Days of the week start with a capital letter: Monday.
My birthday is in july. | july ; birthday ; is | Months start with a capital letter: July.
My friend speaks french at home. | french ; friend ; home | Languages start with a capital letter: French.
Her brother lives in london with his wife. | london ; brother ; wife | Names of cities start with a capital letter: London.
Yesterday i went to the park. | i ; went ; park | The pronoun "I" is always a capital letter.
They love italian food. | italian ; food ; love | Nationality words start with a capital letter: Italian.
This is my teacher, anna. | anna ; teacher ; my | Names of people start with a capital letter: Anna.
We visit our family at christmas. | christmas ; family ; visit | Names of holidays start with a capital letter: Christmas.
The shop is on king street, near the bank. | king ; shop ; bank | Street names start with capital letters: King Street.
My uncle works in spain in summer. | spain ; summer ; uncle | Countries need a capital letter, but seasons do not.`),
    ...pack(
      connectors,
      'everyday reasons',
      'What links the two ideas: a reason, a result, a contrast, a condition or a time?',
      `because | so ; but ; although | We stayed at home ___ it was raining heavily. | "Because" introduces the reason.
      so | because ; although ; unless | The shop was closed, ___ we went somewhere else. | "So" introduces the result.
      but | so ; because ; unless | I called him twice, ___ he didn't answer. | "But" introduces a contrast.
      unless | if ; because ; so | You won't pass the test ___ you study. | "Unless" means "if not".
      until | by ; since ; during | Wait here ___ I come back. | "Until" = up to the moment when.
      because of | because ; so ; although | The flight was late ___ the bad weather. | Use "because of" before a noun, "because" before a clause.
      while | during ; unless ; so that | My phone rang ___ I was driving. | "While" goes before a clause, "during" before a noun.
      so that | because of ; unless ; in case of | Speak slowly ___ everyone can follow you. | "So that" introduces a purpose.
      as soon as | until ; unless ; so | I'll text you ___ I arrive. | "As soon as" = immediately when.
      in case | unless ; until ; so | Take an umbrella ___ it rains later. | "In case" = because something might happen.`,
      `Join with "so": "I was tired. I went to bed early." => I was tired, so I went to bed early. | "So" comes before the result.
      Join with "because": "She is happy. She got the job." => She is happy because she got the job. / Because she got the job, she is happy. | "Because" comes before the reason.`,
    ),
    ...pack(
      cohesion,
      'formal writing',
      'What does the missing word point back to, or how does the new sentence follow from the last?',
      `The former | The first of all ; The one ; This former | We can repair the car or buy a new one. ___ option is cheaper, since repairs cost little. | "The former" points back to the first of two things.
      so | it ; that ; such | Will the project be finished on time? I certainly hope ___. | "Hope so" replaces the whole clause.
      This | It is ; What ; Which | Sales fell by a third. ___ decline surprised everyone. | "This" + a summarising noun refers back to the whole idea.
      respectively | separately ; each other ; in return | Anna and Paul scored 80 and 92 ___. | "Respectively" matches two lists in the same order.
      ones | one ; them ; those one | The new chairs are more comfortable than the old ___. | "Ones" replaces a plural noun already mentioned.
      did | made ; had ; was | She said she would resign, and she ___. | An auxiliary replaces the verb phrase already mentioned.
      Otherwise | Therefore ; Moreover ; Likewise | Book early. ___, you may not find a room. | "Otherwise" = if you don't.
      As a result | In contrast ; For instance ; Likewise | The bridge was closed for months. ___, local shops lost customers. | "As a result" signals a consequence.
      By contrast | As a result ; For example ; In other words | The north is wet and cool. ___, the south is dry and hot. | "By contrast" signals an opposite case.
      that | the one of ; it ; those | The climate here is milder than ___ of the mountains. | "That of" replaces a singular noun already mentioned.`,
      `Avoid the repetition with "do so": "He was asked to leave, but he refused to leave." => He was asked to leave, but he refused to do so. | "Do so" replaces a verb phrase already mentioned.
      Avoid the repetition with "those": "Our prices are lower than the prices of our rivals." => Our prices are lower than those of our rivals. | "Those of" replaces a plural noun already mentioned.`,
    ),
    ...soundPairs(
      thSound,
      `I can see three. | three ; tree ; free | "Three" starts with th: the tongue touches the teeth.
I think so. | think ; sink ; drink | "Think" has a soft th, "sink" starts with s.
It's very thin. | thin ; tin ; fin | "Thin" starts with th, "tin" with t.
They are here. | they ; day ; say | "They" has a voiced th, "day" starts with d.
Look at my mouth. | mouth ; mouse ; mouths | "Mouth" ends in th, "mouse" ends in s.
I want both. | both ; boat ; boast | "Both" ends in th, "boat" ends in t.
That's the path. | path ; pass ; part | "Path" ends in th, "pass" ends in s.
Is it a tree? | tree ; three ; tea | "Tree" starts with t, not with th.
Where is the sink? | sink ; think ; pink | "Sink" starts with s, not with th.
It's a thick one. | thick ; tick ; sick | "Thick" starts with th, "tick" with t.`,
    ),
    ...soundPairs(
      hSound,
      `I like your hair. | hair ; air ; are | "Hair" starts with a breath: h. "Air" does not.
Give me your hand. | hand ; and ; end | "Hand" starts with h, "and" does not.
Can you feel the heat? | heat ; eat ; it | "Heat" starts with h, "eat" does not.
It's an old one. | old ; hold ; gold | "Old" starts with a vowel: there is no h.
There is a hill. | hill ; ill ; eel | "Hill" starts with h, "ill" does not.
She was ill. | ill ; hill ; heel | "Ill" starts with a vowel: there is no h.
I hate it. | hate ; ate ; eight | "Hate" starts with h, "ate" does not.
We need some air. | air ; hair ; her | "Air" starts with a vowel: there is no h.
I can hear it. | hear ; ear ; year | "Hear" starts with h, "ear" does not.
This is my ear. | ear ; hear ; here's | "Ear" starts with a vowel: there is no h.`,
    ),
  ],
};
