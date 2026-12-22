import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { wordGaps } from './compact.js';

// Vocabulary by topic, B2 and C1: work, public life, science, money, feelings, word building and
// the precise verbs and evaluative words that written and spoken argument needs.

const topic = (key: string, level: 'B2' | 'C1', title: string, description: string) =>
  ({ id: `en.vocab.topic.${key}`, domain: 'vocabulary', level, title, description }) as const;

export const VOCAB_TOPICS_B2C1_CONCEPTS: readonly Concept[] = [
  topic('business', 'B2', 'Business and meetings', 'Projects, clients, targets, negotiation.'),
  topic('society', 'B2', 'Society and law', 'Rights, crime, politics and public life.'),
  topic('science', 'B2', 'Science and technology', 'Research, data and innovation.'),
  topic('economy', 'B2', 'Money and the economy', 'Prices, debt, tax and markets.'),
  topic('emotions', 'B2', 'Shades of feeling', 'Precise words for moods and reactions.'),
  topic('word_families', 'B2', 'Word families', 'Building nouns, adjectives and adverbs.'),
  topic('precise_verbs', 'C1', 'Precise verbs', 'Verbs that replace a vague phrase.'),
  topic('debate', 'C1', 'Arguing and evaluating', 'Words for claims, evidence and judgement.'),
];

const builder = createPackBuilder({
  idPrefix: 'bank.topic',
  tag: 'vocab_topics',
  register: 'neutral',
  concepts: VOCAB_TOPICS_B2C1_CONCEPTS,
});

const words = (key: string, label: string, text: string) =>
  wordGaps(builder, builder.concept(`en.vocab.topic.${key}`, key), label, text);

export const VOCAB_TOPICS_B2C1_BANK: FoundationItemPack = {
  id: 'vocab-topics-b2c1',
  items: [
    ...words(
      'business',
      'business',
      `launch | lunch ; land ; throw | We plan to ___ the new product in September. | to make a new product available
      target | goalkeeper ; budget ; deadline | We sold 900 units, so we missed our sales ___ of 1,000. | a result you are trying to reach
      budget | bucket ; schedule ; profit | We've already spent the whole ___, and the project isn't finished. | the money planned for something
      agenda | diary ; agency ; contract | The first point on the ___ is the new website. | the list of things to discuss in a meeting
      minutes | hours ; seconds ; orders | Who's going to take the ___ of the meeting? | the written record of what was said in a meeting
      outsource | outnumber ; outgrow ; overcharge | It's cheaper to ___ our customer service to another firm. | to pay another company to do part of your work
      stakeholders | competitors ; householders ; bystanders | All the ___, from staff to local residents, were asked for their views. | people with an interest in a project
      negotiate | navigate ; neglect ; nominate | We managed to ___ a better price with the supplier. | to discuss in order to reach an agreement
      follow up | give up ; make up ; put up | I'll ___ with an email after the call. | to do something more after a first contact
      turnover | overtime ; takeover ; handover | The company has an annual ___ of six million euros. | the total sales of a business in a period
      merge | emerge ; compete ; split | The two banks will ___ to form the largest in the country. | to join together to become one
      competitors | colleagues ; customers ; suppliers | Our prices are lower than those of our main ___. | other companies selling the same thing
      feasible | invisible ; faithful ; fragile | Finishing by Friday isn't ___ with only two people. | possible to do
      deliver | delay ; discuss ; borrow | They promised a lot, but they failed to ___ results. | to produce what you promised
      setback | feedback ; success ; backup | Losing our biggest client was a serious ___. | a problem that delays progress
      bottleneck | shortcut ; milestone ; headline | Approving invoices is the ___ that slows everything down. | the point where a process gets stuck
      expand | expire ; exchange ; explain | The firm wants to ___ into Asia. | to become larger
      sign off on | get away with ; look down on ; run out of | The director has to ___ the final design before we print it. | to give official approval
      workload | workshop ; network ; framework | Two people have left, so our ___ has doubled. | the amount of work to be done
      profitable | bankrupt ; predictable ; affordable | After three years of losses, the company is finally ___. | making more money than it spends`,
    ),
    ...words(
      'society',
      'society',
      `witness | victim ; judge ; suspect | A ___ told the police that she had seen the man leave the bank. | a person who sees a crime
      +evidence/proof | advice ; crime ; doubt | He was released because there was no ___ against him. | facts that show something is true
      guilty | innocent ; free ; honest | The jury found her ___, and she went to prison. | having committed a crime
      sentenced | invited ; promoted ; forgiven | He was ___ to three years in prison. | to be given a punishment by a court
      poll | law ; debate ; speech | The latest ___ suggests that the government will lose the election. | a study that asks people their opinion
      vote | drive ; protest ; volunteer | You choose a party on the ballot paper when you ___ in national elections. | to choose someone in an election
      policy | politics ; police ; politician | The government has announced a new ___ on housing. | an official plan of action
      inequality | equality ; wealth ; friendship | The gap between rich and poor shows how much ___ there is. | an unfair difference between groups
      charity | company ; ministry ; bank | She works for a ___ that collects money to help homeless people. | an organisation that helps people in need
      ban | allow ; invite ; attract | Many cities want to ___ diesel cars from the centre because of the pollution. | to say officially that something is not allowed
      citizens | tourists ; visitors ; strangers | All ___ of the country have the right to vote. | people who legally belong to a country
      illegal | legal ; polite ; compulsory | It's ___ to drive without a licence. | against the law
      riot | parade ; concert ; meeting | The protest turned into a ___, and shop windows were smashed. | violent behaviour by a crowd
      raise awareness | make sense ; take notice ; pay attention | The campaign aims to ___ of mental health problems. | to make people know more about a problem
      majority | minority ; half ; handful | The ___ of residents, almost seventy per cent, support the plan. | more than half of a group
      take part | take place ; take turns ; take care | Thousands of people ___ in the march every year. | to be one of the people doing an activity
      refugees | tourists ; soldiers ; employers | The town has welcomed ___ who escaped the war. | people who leave their country to be safe
      burglary | murder ; accident ; strike | There was a ___ next door: someone broke in and took the computers. | the crime of entering a building to steal
      community service | military service ; customer service ; room service | Instead of prison, he got a hundred hours of ___. | unpaid work as a punishment
      welfare | warfare ; farewell ; justice | The state spends billions on ___ for people who can't work. | help from the state for people in need`,
    ),
    ...words(
      'science',
      'science',
      `+experiment | experience ; expedition ; expression | The scientists repeated the ___ three times to check the results. | a scientific test
      findings | feelings ; questions ; patients | The team published its ___ in a medical journal. | what research discovers
      breakthrough | breakdown ; mistake ; outbreak | The new vaccine was a ___ that saved millions of lives. | an important sudden discovery
      sample | example ; pressure ; symptom | The nurse took a blood ___ to test it for iron. | a small amount used to test something
      device | advice ; formula ; virus | This small ___ on your wrist measures your heart rate. | a tool made for a purpose
      cure | care ; cause ; symptom | There is still no ___ for the common cold. | something that makes an illness go away
      artificial | natural ; daily ; solar | ___ light from screens can affect your sleep. | made by people, not natural
      reliable | valuable ; expensive ; complicated | We can't use this data, because the method isn't ___: it gives a different result each time. | that you can trust
      measure | increase ; predict ; prevent | They used satellites to ___ how high the waves were. | to find the size or amount
      led to | came from ; gave up ; depended on | A small mistake in the lab ___ an important discovery. | to have as a result
      prove | suggest ; deny ; ignore | The study suggests a link, but it doesn't ___ one. | to show that something is certainly true
      side effects | benefits ; causes ; ingredients | The drug works, but its ___ include headaches. | unwanted results of a medicine
      gather | lose ; guess ; delete | It took ten years to ___ enough data for the study. | to collect
      wearable | portable speaker ; invisible ; disposable | ___ devices such as smartwatches record every step. | that you can have on your body
      obsolete | essential ; popular ; advanced | CDs are almost ___ now that everyone streams music. | no longer used because something newer exists
      decline | growth ; peak ; recovery | The number of insects is in rapid ___, and birds have less to eat. | a gradual fall
      accurate | wrong ; modern ; expensive | The old clock isn't very ___: it loses five minutes a day. | correct and exact
      average | purpose ; schedule ; request | On ___, people check their phones ninety times a day. | the typical amount
      trial | jury ; operation ; prescription | The new drug is in a clinical ___ with two hundred patients. | a test with real people
      harmless | harmful ; poisonous ; deadly | The spider looks dangerous but is completely ___. | not able to cause damage`,
    ),
    ...words(
      'economy',
      'money',
      `+debt | doubt ; credit ; profit | He borrowed too much and is now 10,000 euros in ___. | money that you owe | The b is silent.
      loan | wage ; fine ; bill | We took out a ___ from the bank to buy the car. | money you borrow and pay back
      mortgage | insurance ; pension ; postage | They'll be paying their ___ for thirty years, but the house is theirs. | a loan to buy a home
      interest | profit ; income ; tax | The bank charges six per cent ___ on loans. | extra money you pay on a loan
      owe | own ; allow ; lend | I still ___ you twenty euros for the concert ticket. | to have to give money back
      afford | offer ; save ; permit | We can't ___ a holiday this year. | to have enough money for something
      worth | worthy ; cheap ; expensive | This painting is ___ a fortune. | having a value in money
      income | outcome ; expense ; debt | Her main ___ comes from renting out two flats. | money you receive regularly
      inflation | invention ; population ; competition | Because of ___, everything costs more than last year. | a general rise in prices
      recession | reception ; celebration ; boom | During the ___, thousands of businesses closed. | a period when the economy gets smaller
      unemployment | employment ; retirement ; investment | ___ has fallen: far fewer people are looking for a job than last year. | the situation of having no job
      invest | invent ; investigate ; insist | They want to ___ in green energy. | to put money into something to make a profit
      waste | saving ; piece ; source | That gym membership was a ___ of money. I went twice. | a bad use of something
      cut back on | keep up with ; look forward to ; get on with | We need to ___ eating out if we want to save. | to spend less on something
      make ends meet | break the ice ; call it a day ; pull my leg | On that salary, it's hard to ___. | to have just enough money to live
      tax | tip ; fare ; prize | The government wants to raise the ___ on sugary drinks. | money people must pay to the state
      soared | fell ; froze ; dropped | Energy prices ___ last winter, almost doubling in a month. | to rise very fast
      steady | sudden ; violent ; unexpected | There has been ___ growth of two per cent a year for a decade. | gradual and regular
      goods | services ; staff ; passengers | The lorry was carrying ___ worth a million euros. | things that are made to be sold
      bankrupt | wealthy ; profitable ; public | The airline went ___ and all its flights were cancelled. | unable to pay what you owe`,
    ),
    ...words(
      'emotions',
      'feelings',
      `relieved | nervous ; sorry ; jealous | I was so ___ when the doctor said it was nothing serious. | happy because something bad didn't happen
      frustrated | delighted ; curious ; satisfied | She felt ___ because, whatever she tried, nothing worked. | annoyed because you can't do what you want
      overwhelmed | bored ; relaxed ; amused | With three deadlines on the same day, he felt completely ___. | having too much to deal with
      thrilled | annoyed ; ashamed ; frightened | We were ___ to hear that you're having a baby! | extremely pleased
      embarrassed | pregnant ; impressed ; proud | I was so ___ when I called my boss "Mum". | feeling silly in front of others
      ashamed | fond ; capable ; proud | He was ___ of what he had done and couldn't look at her. | feeling bad because you did something wrong
      disappointed | impressed ; pleased ; delighted | We were ___ with the hotel: it looked much better online. | sad because something wasn't as good as you hoped
      grateful | greedy ; guilty ; ready | I'm really ___ for all your help this week. | wanting to thank someone
      anxious | ancient ; calm ; cheerful | I always get ___ before flying, and I can't sleep the night before. | worried and nervous
      homesick | seasick ; excited ; generous | In her first month abroad she was ___ and called her family every night. | sad because you are far from home
      furious | curious ; thankful ; amused | My dad was ___ when he saw what I'd done to the car. | extremely angry
      moved | shaken off ; confused ; bored | We were deeply ___ by his speech, and some people cried. | feeling strong emotion, often sadness or sympathy
      stunned | bored ; careful ; sleepy | I was ___ when I heard I'd won. I couldn't speak. | very surprised
      content | restless ; bitter ; envious | She doesn't want more money. She's ___ with her life. | happy with what you have
      reluctant | eager ; happy ; quick | He was ___ to admit that he had made a mistake. | not wanting to do something
      puzzled | certain ; convinced ; pleased | I was ___ by her message. What did she mean? | confused because you can't understand
      fed up | in love ; pleased ; familiar | I'm ___ with this rain. When is summer coming? | annoyed because something has gone on too long
      keen | good ; cruel ; afraid | My son is really ___ on dinosaurs. | very interested in something
      terrified | fond ; proud ; tired | She's ___ of spiders and leaves the room if she sees one. | very frightened
      gutted | over the moon ; delighted ; relieved | We were ___ when our team lost in the last minute. | (informal) extremely disappointed`,
    ),
    ...words(
      'word_families',
      'word building',
      `+decision | decide ; decisive ; decidedly | It was a difficult ___, but I think I chose well. (DECIDE) | the noun from "decide" | You need a noun after "difficult".
      +successful | success ; succeed ; successfully | She runs a very ___ business. (SUCCESS) | the adjective from "success" | You need an adjective before "business".
      +unfortunately | fortune ; unfortunate ; fortunately | ___, we have no tables left tonight. (FORTUNE) | the negative adverb from "fortune" | Is the news good or bad? You need an adverb at the start.
      +weight | weigh ; weighty ; weighing | He has lost a lot of ___ since January. (WEIGH) | the noun from "weigh" | You need a noun. Watch the last letter.
      +impossible | possible ; possibility ; possibly | Without a car, it's ___ to get there. (POSSIBLE) | the opposite of "possible" | The meaning is negative. Which prefix goes before p?
      +knowledge | know ; knowing ; known | His ___ of wine is amazing. (KNOW) | the noun from "know" | You need a noun after "his".
      +dangerous | danger ; endanger ; dangerously | It's ___ to swim here when the flag is red. (DANGER) | the adjective from "danger" | You need an adjective after "it's".
      +improvement | improve ; improved ; improving | There has been a big ___ in her English. (IMPROVE) | the noun from "improve" | You need a noun after "big". Add an ending to the verb.
      +unemployed | employ ; employee ; employment | He lost his job and has been ___ for a year. (EMPLOY) | without a job | Add something at the beginning and at the end.
      +strength | strong ; strengthen ; strongly | You need a lot of ___ to climb that wall. (STRONG) | the noun from "strong" | You need a noun. The vowel changes.
      +carefully | care ; careful ; careless | Please drive ___. The road is icy. (CARE) | the adverb from "care" | How should you drive? You need an adverb.
      +arrival | arrive ; arriving ; arrived | On ___ at the hotel, please show your passport. (ARRIVE) | the noun from "arrive" | You need a noun after "on".
      +misunderstood | understand ; understanding ; misunderstand | I thought we were meeting on Monday. I must have ___. (UNDERSTAND) | to understand something wrongly | After "must have" use the third form. The meaning is "wrongly".
      +competition | compete ; competitive ; competitor | There is a lot of ___ for places at that school. (COMPETE) | the noun from "compete" | You need an abstract noun, not a person.
      +irresponsible | responsible ; responsibility ; respond | Leaving a child alone in a car is completely ___. (RESPONSIBLE) | the opposite of "responsible" | The meaning is negative. Which prefix goes before r?
      +variety | various ; vary ; varied | The market sells a wide ___ of cheeses. (VARY) | the noun from "vary" | You need a noun after "wide".
      +explanation | explain ; explanatory ; explaining | He gave no ___ for being late. (EXPLAIN) | the noun from "explain" | You need a noun. One letter of the verb disappears.
      +disagreement | agree ; agreement ; disagree | We had a small ___ about the bill, but it's fine now. (AGREE) | the negative noun from "agree" | Add something at the beginning and at the end.
      +poverty | poor ; poorly ; impoverish | Millions of people still live in ___. (POOR) | the noun from "poor" | You need a noun after "in". It looks quite different from the adjective.
      +unexpectedly | expect ; expected ; unexpected | My cousin turned up ___ at midnight. (EXPECT) | the negative adverb from "expect" | Nobody knew he was coming. You need an adverb.`,
    ),
    ...words(
      'precise_verbs',
      'precise language',
      `alleviate | elevate ; aggravate ; allocate | These tablets ___ the pain, although they don't cure the illness. | to make pain or a problem less severe
      exacerbate | exaggerate ; resolve ; alleviate | Far from helping, cutting staff now would only ___ the problem. | to make a bad situation worse
      undermine | underline ; reinforce ; determine | Constant criticism can ___ a child's confidence. | to weaken gradually
      overlook | oversee ; overtake ; overrule | It's easy to ___ a small mistake in such a long report. | to fail to notice
      foster | stifle ; forfeit ; hinder | Good managers ___ a spirit of cooperation. | to encourage something to develop
      hinder | assist ; enhance ; hasten | Heavy snow continued to ___ the rescue team. | to make progress difficult
      convey | convince ; convert ; convene | It's hard to ___ in words how beautiful it was. | to communicate an idea or feeling
      scrutinise | skim ; draft ; ignore | Suspicious lawyers will ___ every line of the contract. | to examine very carefully
      dismiss | embrace ; demolish ; discuss | Experts were quick to ___ the theory as nonsense. | to decide something is not worth considering
      entail | derail ; curtail ; entitle | The job will ___ a great deal of travel. | to involve as a necessary part
      curb | boost ; encourage ; curse | The new rules are meant to ___ spending, which has got out of hand. | to control or limit
      elicit | illustrate ; solicit ; deduce | The teacher's questions failed to ___ any response. | to get a reaction or information from someone
      jeopardise | guarantee ; secure ; generalise | One careless email could ___ the whole deal. | to put at risk
      reconcile | recoil ; conceal ; recount | It's hard to ___ his generosity in public with his behaviour at home. | to find a way for two different things to fit together
      disclose | enclose ; dispose ; propose | The company refused to ___ how much it had paid. | to make information known
      deter | attract ; defer ; determine | High prices don't seem to ___ tourists: numbers are up again. | to discourage from doing something
      amend | attend ; demand ; offend | Parliament voted to ___ the law. | to change a text slightly to improve it
      thrive | wither ; strive ; perish | Some plants ___ in poor soil, where others die. | to grow or do very well`,
    ),
    ...words(
      'debate',
      'argument',
      `compelling | compulsory ; confusing ; feeble | She makes a ___ case for change, and few readers will remain unconvinced. | so strong that you believe it
      flawed | flawless ; sound ; thorough | The argument is ___: it rests on figures from a single day. | containing a mistake or weakness
      counterproductive | beneficial ; compulsory ; effective | Punishing late students by sending them home is ___, since they learn even less. | having the opposite effect from the one wanted
      far-fetched | far-reaching ; far-sighted ; well-founded | The idea that the moon landing was filmed in a studio is ___. | very unlikely to be true
      inconclusive | inclusive ; decisive ; exclusive | The results were ___, so the study will have to be repeated. | not leading to a clear answer
      oversimplify | overcome ; overcharge ; clarify | To blame everything on social media is to ___ a complex problem. | to describe something as less complicated than it is
      premise | promise ; premium ; conclusion | The whole theory rests on the ___ that people act rationally. | an idea on which an argument is based
      drawback | merit ; purpose ; upside | The main ___ of the plan is its cost. | a disadvantage
      plausible | absurd ; valuable ; impossible | His explanation sounds ___, but I'd like to see some proof. | seeming likely to be true
      outweigh | outwit ; outlive ; equal | The benefits clearly ___ the risks, so we should go ahead. | to be greater or more important than
      Notwithstanding | Nevertheless ; Although ; Owing to | ___ its faults, the book remains the best introduction to the subject. | in spite of
      clear-cut | complicated ; ambiguous ; roundabout | There is no ___ answer: it depends on the circumstances. | definite and easy to see
      take issue with | take part in ; take pride in ; take advantage of | I ___ the claim that nothing has improved: the figures say otherwise. | to disagree with something said
      anecdotal | statistical ; scientific ; overwhelming | The evidence is purely ___: a few stories from friends. | based on personal stories, not research
      sceptical | certain ; convinced ; enthusiastic | Many scientists remain ___ about the claims and want more data. | doubting that something is true
      valid | irrelevant ; minor ; pointless | That's a ___ point, and we should change the plan. | reasonable and generally accepted
      hinges on | results in ; gives up ; leads to | The success of the project ___ finding the right partner. | to depend completely on
      blanket | partial ; temporary ; modest | A ___ ban on phones ignores the pupils who use them to learn. | applying to everyone without exceptions`,
    ),
  ],
};
