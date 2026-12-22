import type { FoundationItemPack } from '../item-bank.js';
import type { Concept } from '../knowledge-graph.js';

import { createPackBuilder } from './builder.js';
import { wordGaps } from './compact.js';

// Vocabulary by topic, A2 and B1: the words learners need to talk about ordinary life beyond the
// basics. Wrong options come from the same field, so the sentence has to be understood.

const topic = (key: string, level: 'A2' | 'B1', title: string, description: string) =>
  ({ id: `en.vocab.topic.${key}`, domain: 'vocabulary', level, title, description }) as const;

export const VOCAB_TOPICS_A2B1_CONCEPTS: readonly Concept[] = [
  topic('weather', 'A2', 'Weather and nature', 'Weather, landscapes and animals.'),
  topic('city', 'A2', 'Around the city', 'Buildings, services and getting around.'),
  topic('clothes', 'A2', 'Clothes and shopping', 'Clothes, sizes, materials and buying.'),
  topic('devices', 'A2', 'Phones and computers', 'Devices, apps and simple problems.'),
  topic('free_time', 'A2', 'Free time and sport', 'Hobbies, sport and going out.'),
  topic('learning', 'B1', 'School and learning', 'Courses, exams and study habits.'),
  topic('relationships', 'B1', 'Relationships', 'Friends, couples, family and conflict.'),
  topic('environment', 'B1', 'The environment', 'Pollution, energy, waste and climate.'),
  topic('news', 'B1', 'News and media', 'Reporting, opinions and social media.'),
  topic('housing', 'B1', 'Renting and moving', 'Flats, contracts, repairs and neighbours.'),
  topic('job_hunting', 'B1', 'Finding a job', 'Applications, interviews and contracts.'),
  topic('travel_problems', 'B1', 'When travel goes wrong', 'Delays, luggage and complaints.'),
];

const builder = createPackBuilder({
  idPrefix: 'bank.topic',
  tag: 'vocab_topics',
  register: 'neutral',
  concepts: VOCAB_TOPICS_A2B1_CONCEPTS,
});

const words = (key: string, label: string, text: string) =>
  wordGaps(builder, builder.concept(`en.vocab.topic.${key}`, key), label, text);

export const VOCAB_TOPICS_A2B1_BANK: FoundationItemPack = {
  id: 'vocab-topics-a2b1',
  items: [
    ...words(
      'weather',
      'weather',
      `+fog | wind ; rain ; heat | We drove slowly because the ___ was so thick that we couldn't see the road. | thick cloud close to the ground
      storm | season ; shade ; breeze | There was a terrible ___ last night, with thunder and strong wind. | very bad weather with wind and rain
      +umbrella | towel ; blanket ; scarf | It's raining. Take an ___ or you'll get wet. | the thing you hold over your head in the rain
      freezing | boiling ; warm ; mild | Put your gloves on. It's ___ outside! | very, very cold
      +cloudy | sunny ; clear ; windy | We couldn't see any stars because the sky was so ___. | covered with grey or white shapes
      degrees | grades ; numbers ; points | It was thirty-five ___ in Rome yesterday. | the unit we use for temperature
      forecast | lesson ; story ; advert | The weather ___ says it will be sunny tomorrow. | what experts think will happen
      melt | freeze ; dry ; grow | If you leave the ice cream in the sun, it will ___. | to change from solid to liquid because of heat
      +hill | beach ; lake ; field | We walked up the ___ and saw the whole village from the top. | a high area, smaller than a mountain
      shore | roof ; sky ; forest | They sat on the ___ and watched the waves. | the land next to the sea or a lake
      leaves | roots ; seeds ; stones | In autumn the ___ turn red and yellow and fall to the ground. | the flat green parts of a tree
      +island | river ; bridge ; city | Sardinia is a large ___ in the Mediterranean Sea. | land with water all around it
      waterfall | desert ; valley ; cave | The river drops thirty metres at the ___. | a place where a river falls over rocks
      wild | tame ; polite ; empty | Bears are ___ animals, so don't go near them. | living free in nature, not with people
      sunset | midnight ; lunchtime ; sunrise | We watched the ___ from the beach and then went to dinner. | the time in the evening when the sun goes down
      lightning | thunder ; snow ; fog | The ___ hit a tree and set it on fire. | the bright electric light in the sky during a storm
      dry | wet ; fresh ; muddy | It hasn't rained for months, so the ground is very ___. | with no water
      showers | baths ; drops ; waves | Tomorrow will be mostly sunny with a few ___ in the afternoon. | short periods of rain`,
    ),
    ...words(
      'city',
      'city',
      `+library | bookshop ; bakery ; museum | I borrowed these two novels from the ___. I have to return them in three weeks. | a place that lends books for free
      crossroads | pavement ; car park ; bridge | Turn left at the ___, where the two main streets meet. | the place where two roads cross
      pavement | road ; lane ; roof | Please walk on the ___, not in the road. | the path for people at the side of a street
      town hall | cinema ; stadium ; bakery | You can get the form for your new address at the ___. | the building where the local government works
      +bridge | tunnel ; tower ; wall | The old stone ___ over the river is only for people on foot. | a structure that lets you cross a river or road
      traffic lights | street lamps ; road signs ; car doors | Stop! The ___ are red. | the red, yellow and green signals for cars
      queue | team ; class ; tail | There was a long ___ outside the post office, so I waited twenty minutes. | people standing one behind the other to wait
      crowded | empty ; quiet ; wide | The market is very ___ on Saturdays. You can't move! | full of people
      +hairdresser/hairdresser's | baker ; dentist ; butcher | I need a haircut, so I called the ___. | a person who cuts hair
      suburbs | centre ; basement ; capital | They moved from the busy centre to the quiet ___. | the areas where people live outside the centre of a city
      parking space | garage door ; parking ticket ; driving test | We drove around for half an hour looking for a ___. | a place where you can leave one car
      entrance | exit ; roof ; lift | Let's meet at the main ___ of the museum before we go in. | the door you use to go in
      neighbourhood | neighbour ; relative ; flatmate | It's a friendly ___ with lots of small shops. | the area around your home
      pedestrians | drivers ; pilots ; cyclists | This street is closed to cars and bikes. It's for ___ only. | people who are walking
      +stairs/steps | windows ; doors ; walls | The lift is broken, so we have to use the ___. | you walk up them from one floor to another
      nearby | far ; next ; away | Is there a cash machine ___? | not far from here
      square | corner ; roof ; field | There's a fountain in the middle of the main ___. | an open area in a town with buildings around it
      fine | bill ; tax ; price | He parked in front of the hospital and got a €60 ___. | money you pay because you broke a rule`,
    ),
    ...words(
      'clothes',
      'shopping',
      `+fit | match ; go ; wear | These jeans don't ___ me. They're too small. | to be the right size
      try on | turn on ; put off ; get on | Can I ___ these shoes, please? | to put clothes on to see if they are right
      changing room | waiting room ; kitchen ; bedroom | The ___ is next to the tills, if you want to see how the shirt looks. | the place in a shop where you test clothes
      refund | receipt ; discount ; present | The kettle didn't work, so I took it back and got a ___ of the full price. | your money back
      +sale/sales | bill ; till ; label | I bought this coat in the January ___ for half the price. | a time when shops lower their prices
      sleeves | pockets ; buttons ; laces | It's hot. I'd like a shirt with short ___. | the parts of a shirt that cover your arms
      +pocket | sleeve ; button ; belt | I always keep my keys in my jacket ___. | a small bag inside your clothes
      wool | leather ; plastic ; silver | This jumper is made of ___, so it's very warm. | the hair of sheep, used for warm clothes
      heels | laces ; colours ; prices | I can't walk fast in these shoes because the ___ are too high. | the back part under a shoe
      suit | dress ; skirt ; tracksuit | He wore a dark blue ___, a white shirt and a tie to the interview. | a jacket and trousers of the same material
      tight | loose ; long ; light | These shoes are too ___. They hurt my feet. | too close to your body, uncomfortable
      +belt | scarf ; glove ; sock | My trousers are falling down. I need a ___. | you wear it around your waist
      brand-new | second-hand ; old ; broken | It isn't used, it's ___! I bought it this morning. | completely new
      size | number ; weight ; price | What ___ are you? Small or medium? | how big or small clothes are
      take off | put on ; pick up ; turn off | Please ___ your shoes before you come in. | to remove clothes
      got dressed | got tired ; got lost ; got wet | I had a shower, ___ and ran to the bus stop. | to put your clothes on
      bargain | mistake ; price ; waste | Only ten euros for these boots? What a ___! | something good that costs very little
      basket | till ; shelf ; hanger | I only need three things, so I'll take a ___, not a trolley. | you carry it in a shop to hold your shopping`,
    ),
    ...words(
      'devices',
      'technology',
      `+charger | screen ; keyboard ; printer | My battery is at two per cent. Can I borrow your ___? | you use it to put power in your phone
      password | message ; address ; website | I've forgotten my ___, so I can't open my email. | secret letters and numbers you need to log in
      download | upload ; delete ; print | You can ___ the app for free and use it offline. | to copy something from the internet to your device
      +screen | speaker ; keyboard ; cable | I dropped my phone and the ___ broke. I can't read anything on it. | the part of a phone that you look at
      switch off | pick up ; charge ; plug in | Please ___ your phones before the film starts. | to stop a device
      headphones | loudspeakers ; keyboards ; glasses | Could you use ___? I don't want to listen to your music. | you wear them to hear sound alone
      attachment | password ; screen ; stamp | The photos are in the ___ to this email. | a file you send with an email
      crashed | charged ; saved ; arrived | My computer ___ and I lost my work. | to stop working suddenly
      +button | bottom ; cable ; screen | Press the red ___ to stop the machine. | you press it to make a machine work
      signal | sign ; song ; plug | I can't call you from the mountains because there's no ___. | the connection your phone needs
      log in | log out ; turn off ; hang up | You need to ___ with your email and password to see your orders. | to start using an account
      plug in | turn down ; pick up ; hang up | It isn't working because you forgot to ___ the cable. | to connect something to electricity
      turn it down | turn it up ; turn it on ; turn it over | The TV is too loud. Can you ___? | to make the sound lower
      search for | belong to ; listen to ; wait at | I ___ cheap flights on my phone every evening. | to try to find something
      link | sound ; plug ; button | Click on this ___ to open the page with the map. | an address you click to open a page
      delete | save ; send ; copy | I need more space, so I'm going to ___ some old photos. | to remove something from a device
      +printer | radio ; screen ; camera | The ___ has no paper, so I can't print my ticket. | a machine that puts documents on paper
      battery | button ; light ; petrol | My phone died because the ___ was empty. | the part that keeps power in a phone`,
    ),
    ...words(
      'free_time',
      'free time',
      `join | enter ; connect ; invite | I'd like to ___ a running club. | to become a member
      +team | match ; goal ; ball | There are eleven players in a football ___. | people who play together against others
      won | earned ; beat ; lost | We ___ the match 3–1! What a great result! | to be first or best in a game
      lost | missed ; won ; dropped | Our team played badly and ___ the game. | the opposite of won
      stage | page ; pitch ; screen | The band came on ___ at nine and played for two hours. | the place where actors or musicians perform
      +tickets | receipts ; stamps ; menus | The concert is almost full, so buy your ___ now. | you need them to enter a concert
      hang out | hang up ; go off ; wake up | On Saturdays I usually ___ with my friends in the park. | to spend time relaxing with people
      go camping | make camping ; do camping ; play camping | We ___ every summer and sleep in a tent. | to have a holiday in a tent
      take up | take off ; turn on ; get in | I'd like to ___ painting when I have more time. | to start a new hobby
      go for a walk | make a walk ; do a walk ; play a walk | It's a lovely evening. Shall we ___? | to walk for pleasure
      +draw | write ; read ; sing | My son loves to ___ animals with his new pencils. | to make a picture with a pencil
      instrument | machine ; tool ; song | Do you play a musical ___? | a thing that makes music, like a piano
      practise | win ; hear ; finish | You have to ___ the piano every day if you want to improve. | to do something many times to get better
      audience | orchestra ; director ; actor | The ___ clapped for five minutes at the end of the play. | the people who watch a show
      episode | chapter ; ticket ; page | I watched the last ___ of the series yesterday. | one part of a TV series
      referee | goalkeeper ; fan ; player | The ___ showed him a red card. | the person who checks the rules in a match
      gym | cinema ; library ; airport | I go to the ___ three times a week to lift weights. | a place with machines for exercise
      relax | hurry ; worry ; compete | After work I like to ___ on the sofa with a book. | to become calm and stop working`,
    ),
    ...words(
      'learning',
      'education',
      `+revise | teach ; attend ; pass | I can't go out tonight. I have to ___ for tomorrow's history test. | to study again before an exam
      take | make ; write ; give | I'm going to ___ my driving test next week. | to do an exam
      passed | overcame ; went ; missed | She studied hard and ___ all her exams. | to be successful in an exam
      failed | lost ; missed ; fell | He ___ the exam, but he can take it again in September. | not to be successful in an exam
      marks | votes ; numbers ; signs | I got good ___ in maths this year. | the points a teacher gives your work
      degree | title ; lecture ; study | She has a ___ in engineering from the University of Leeds. | the qualification you get from a university
      deadline | timetable ; headline ; birthday | The ___ for the essay is Friday at noon. After that, it won't be accepted. | the last moment to finish something
      attend | assist ; present ; wait | All students must ___ at least eighty per cent of the lessons. | to go to a lesson or meeting
      by heart | by mind ; by head ; by hand | Our teacher made us learn the poem ___. | so well that you can say it without reading
      make progress | do progress ; take progress ; go progress | You'll ___ faster if you speak a little every day. | to get better step by step
      scholarship | membership ; exam ; receipt | She couldn't afford the fees, but she won a ___. | money given to a good student to pay for studies
      drop out | drop off ; hand out ; fall down | He decided to ___ of university and start a business. | to leave school before the end
      catch up | give up ; get over ; look up | I missed two weeks of lessons, so now I have to ___. | to reach the same level as the others
      hand in | hand out ; give up ; look up | Please ___ your homework at the end of the lesson. | to give your work to the teacher
      skills | subjects ; marks ; fees | The course teaches practical ___, such as writing emails and giving presentations. | things you can do well because you have practised
      +subject | argument ; mark ; page | History was my favourite ___ at school. | something you study, like maths or art
      lecture | exam ; degree ; library | The professor gave a two-hour ___ to three hundred students. | a talk to teach a large group
      training | payment ; holiday ; homework | New staff get two weeks of ___ before they start. | learning the skills for a job
      take notes | do notes ; put notes ; get notes | I always ___ during the lesson and read them in the evening. | to write down important points
      concentrate | attend ; pretend ; consist | I can't ___ with all this noise. | to give all your attention to one thing`,
    ),
    ...words(
      'relationships',
      'relationships',
      `get on | get up ; go on ; get over | I ___ really well with my flatmates. We never argue. | to have a good relationship
      fell out | fell down ; fell off ; broke in | They ___ over money and didn't speak for a year. | to argue and stop being friends
      made up | did up ; put up ; took up | We argued yesterday, but this morning we ___. | to become friends again
      broke up | broke down ; broke in ; cut up | Sam is sad because he and Julia ___ last week. | to end a romantic relationship
      go out | go on ; get out ; come up | How long did they ___ together before they got married? | to have a romantic relationship
      trust | doubt ; borrow ; hope | I tell Anna everything because I know I can ___ her. | to be sure that someone is honest
      rely on | rely in ; rely to ; rely with | You can ___ Marta. She always does what she promises. | to be sure someone will help you
      engaged | divorced ; employed ; arranged | They got ___ in June and the wedding is next spring. | having promised to marry someone
      +ex | old ; last ; past | It's always strange to meet your ___ with his new girlfriend. | a person you used to be with | Two letters. It also works as a prefix: ___-husband.
      colleague | college ; classmate ; roommate | Luca is a ___ of mine. We work in the same office. | a person you work with
      close | near ; next ; tight | My sister and I are very ___. We talk every day. | knowing and liking each other very much
      in common | in same ; in general ; in public | We have a lot ___: we both love cycling and old films. | sharing the same interests
      let me down | let me off ; picked me up ; called me back | He promised to help me move, but he ___ again. | to disappoint someone by not doing what you promised
      support | trouble ; blame ; pressure | My parents gave me a lot of ___ when I lost my job, and I'm very grateful. | help and encouragement
      jealous | proud ; generous ; relaxed | He gets ___ when his girlfriend talks to other men. | unhappy because you fear losing someone
      apologise | excuse ; complain ; forgive | You were rude to her. You should ___. | to say sorry
      forgive | blame ; apologise ; punish | She lied to me, but I love her, so I decided to ___ her. | to stop being angry with someone
      lonely | only ; friendly ; crowded | When I moved to London I didn't know anyone and felt very ___. | sad because you have no company
      behave | belong ; become ; treat | The children didn't ___ very well at the restaurant. | to act in a particular way
      +argue | whisper ; agree ; laugh | My neighbours ___ so loudly that I can hear every angry word. | to speak angrily because you disagree`,
    ),
    ...words(
      'environment',
      'environment',
      `+recycle | burn ; waste ; hide | We ___ glass, paper and plastic so they can be used again. | to treat rubbish so it can be used again
      waste | save ; spend ; lose | Turn off the tap. Don't ___ water! | to use more than you need
      pollution | protection ; population ; solution | Air ___ is a serious problem in cities with a lot of traffic. | harmful things in the air, water or ground
      run out of | run away from ; look out for ; get rid of | If we don't change, we'll ___ clean water. | to have no more of something
      renewable | expensive ; dangerous ; removable | Wind and sun are ___ sources of energy. | that never finish
      species | spices ; cages ; seasons | Many ___ of birds are in danger. | a group of animals or plants of the same type
      flood | drought ; fire ; desert | After three days of rain, a ___ covered the whole village. | a lot of water where it is normally dry
      drought | flood ; storm ; frost | There has been no rain since May, and the ___ is killing the crops. | a long period without rain
      cut down on | look forward to ; put up with ; run out of | We should ___ plastic and use glass instead. | to use less of something
      threat | treat ; help ; answer | Plastic is a serious ___ to life in the sea. | something that could cause harm
      global warming | public transport ; space travel ; solar power | Because of ___, the ice at the poles is melting. | the rise in the temperature of the Earth
      extinct | extreme ; common ; popular | Dinosaurs became ___ millions of years ago. | no longer existing as a species
      electricity | electrician ; petrol ; plastic | Solar panels turn sunlight into ___. | the power for lights and machines
      packaging | shopping ; cooking ; luggage | There is far too much plastic ___ around the fruit in supermarkets. | the material around a product
      protect | prevent ; destroy ; cut down | We need new laws to ___ the forests from fire. | to keep something safe
      harmful | harmless ; helpful ; useful | These chemicals are ___ to bees and have been banned. | causing damage
      crops | tools ; farms ; tractors | Farmers lost most of their ___ because of the heat. | plants that farmers grow for food
      fuel | luggage ; smoke ; space | Planes burn a huge amount of ___. | something you burn to get power
      dump | grow ; pour out ; wash | It is illegal to ___ old fridges in the countryside. | to leave rubbish in a place where it should not be
      +second-hand/used | brand-new ; expensive ; plastic | I buy ___ clothes in charity shops because it's cheaper and better for the planet. | not new, owned by someone before`,
    ),
    ...words(
      'news',
      'media',
      `+headline/headlines | deadline ; article ; column | I only read the ___, not the whole article. | the words in large letters above a news story
      according to | because of ; instead of ; thanks for | ___ the report, one in five people sleeps badly. | as someone or something says
      fake | real ; original ; recent | That photo is ___. It was made with a computer. | not real, made to trick people
      journalist | politician ; newspaper ; novelist | A ___ from the local paper asked me some questions. | a person who writes news
      broadcast | printed ; written ; posted | The final will be ___ on television at eight. | to send out a TV or radio programme
      live | alive ; late ; recorded | The concert was shown ___ on TV, as it was happening. | seen at the same time as it happens
      spread | stop ; shrink ; disappear | False news can ___ very quickly online. | to reach more and more people
      went viral | went wrong ; went out ; went bad | Her video ___ and two million people watched it in a day. | to become popular online very fast
      source | sauce ; course ; title | Always check the ___ before you share a story. | where information comes from
      biased | balanced ; busy ; honest | The article is ___: it only gives one side of the story. | unfairly supporting one side
      cover | hide ; open ; win | Three journalists were sent to ___ the election. | to report on an event
      influence | influenza ; interest ; advice | Social media has a strong ___ on young people. | the power to change what people think or do
      followers | passengers ; customers ; neighbours | She posts recipes and has fifty thousand ___. | people who choose to see your posts
      claims | denies ; asks ; hopes | The company ___ that its product is safe, but there is no proof. | to say something is true without proof
      research | recipe ; homework ; response | New ___ shows that short walks improve memory. | careful study to discover facts
      in detail | in danger ; in advance ; in public | The book explains the war ___. | with all the small facts
      keep up with | put up with ; get rid of ; look down on | I listen to a podcast every morning to ___ the news. | to stay informed about something
      ad | app ; aid ; act | I skip every ___ before a video. | a short text or film to sell something
      comment | command ; content ; contract | Someone left a rude ___ under my photo. | a short opinion written online
      subscribe | unsubscribe ; describe ; prescribe | If you like the channel, don't forget to ___. | to sign up to receive something regularly`,
    ),
    ...words(
      'housing',
      'housing',
      `+landlord/landlady | tenant ; neighbour ; plumber | The heating is broken, so I called the ___, who owns the flat. | the person who owns the flat you rent
      tenant | landlord ; builder ; architect | The previous ___ paid the rent on time but left the flat very dirty. | a person who pays rent to live somewhere
      deposit | salary ; ticket ; tip | We paid a ___ of 800 euros, which we'll get back when we leave. | money you leave as a guarantee
      +rent | loan ; fare ; tax | The ___ is 700 euros a month, and bills are not included. | money you pay every month to live somewhere
      furnished | empty ; finished ; painted | The flat is ___, so you don't need to buy a bed or a table. | with furniture
      bills | notes ; coins ; tickets | Are the ___ for gas and electricity included? | papers that say how much you must pay
      moved in | moved out ; got up ; checked out | We ___ last weekend and there are still boxes everywhere. | to start living in a new home
      leaking | licking ; closing ; losing | The tap is ___. There's water all over the floor. | to let water out by mistake
      repair | prepare ; break ; replay | The landlord promised to ___ the boiler this week. | to make something work again
      view | sight ; look ; scene | The flat has a lovely ___ of the park. | what you can see from a window
      ground floor | top floor ; roof ; balcony | She lives on the ___, so there are no stairs. | the level of a building at street level
      noisy | peaceful ; narrow ; silent | The street is very ___ at night because of the bars. | with a lot of loud sound
      sign | draw ; type ; design | Read the contract carefully before you ___ it. | to write your name on a document
      share | cut ; join ; divide | I ___ a flat with two students. We each have our own room. | to use something together with others
      heating | lighting ; cooking ; washing | It's cold in here. Can you turn the ___ on? | the system that keeps a house warm
      spacious | tiny ; crowded ; dark | The living room is very ___: you could have twenty people for dinner. | with a lot of room
      notice | news ; advice ; permission | You must give two months' ___ before you leave the flat. | telling someone in advance that you will leave
      estate agent | travel agent ; bank clerk ; shop assistant | The ___ showed us four flats in one afternoon. | a person whose job is to sell or rent homes
      decorate | demolish ; describe ; clean up | We're going to ___ the bedroom: new paint and new curtains. | to make a room look nicer
      block | block of ice ; field ; row | They live in a modern ___ of flats near the station. | a tall building with many flats`,
    ),
    ...words(
      'job_hunting',
      'work',
      `apply | appear ; demand ; reply | I'd like to ___ for the job in your Milan office. | to ask formally for a job
      CV | licence ; bill ; ticket | Please send your ___ and a short cover letter. | a document with your studies and experience
      +interview | review ; exam ; contract | I have a job ___ on Monday, and I'm nervous about the questions. | a formal conversation to see if you are right for a job
      experience | experiment ; expert ; difference | Do you have any ___ of working with children? | knowledge from doing something before
      hired | rented ; fired ; bought | The company ___ ten new people last month because it is growing. | to give someone a job
      fired | hired ; promoted ; thanked | He was ___ because he was always late. | to lose your job because you did something wrong
      made redundant | promoted ; employed ; paid extra | The factory closed and two hundred workers were ___. | to lose your job because it no longer exists
      salary | celery ; fare ; rent | The ___ is good, but the hours are long. | the money you receive every month for your job
      full-time | part-time ; free ; short | It's a ___ job: forty hours a week. | for all the normal working hours
      permanent | temporary ; summer ; short-term | After two short contracts, she finally got a ___ job. | with no end date
      skills | shifts ; wages ; offices | Good communication ___ are essential for this role. | abilities you have learned
      reference | receipt ; relation ; prescription | My old boss wrote me an excellent ___. | a letter that says what you are like as a worker
      shift | turn ; job ; hour | I work the night ___, from ten to six. | a period of work in a day
      +resign/quit | retire ; apply ; hire | I've found a better job, so I'm going to ___ from this one next week. | to say that you are leaving your job
      retired | resigned ; graduated ; started | My father ___ at sixty-seven and now he grows vegetables. | to stop working because of your age
      promoted | reduced ; replaced ; fired | She was ___ to manager after only a year. | to get a more important job
      available | absent ; possible ; unable | I'm ___ to start from the first of March. | free to do something
      strengths | hobbies ; mistakes ; salaries | In the interview they asked about my ___ and weaknesses. | the things you are good at
      in charge of | in need of ; in front of ; in favour of | I was ___ a team of six people, so I planned their work. | responsible for
      self-employed | unemployed ; retired ; on holiday | He's ___: he works for himself as a photographer. | working for yourself, not for a company`,
    ),
    ...words(
      'travel_problems',
      'travel',
      `+delayed | cancelled ; early ; missed | Our flight was ___ by three hours because of snow, so we landed at midnight. | leaving later than planned
      cancelled | booked ; boarded ; crowded | The last train was ___, so we had to spend the night in a hotel. | not happening any more
      missed | lost ; failed ; caught | We ___ our connection in Frankfurt because the first plane was late. | to arrive too late for a train or plane
      luggage | passport ; seat ; ticket | My ___ didn't arrive with me, so I had no clean clothes. | the bags you travel with
      complain | congratulate ; check in ; explain | The room was dirty, so I went to reception to ___. | to say that you are not happy with something
      overbooked | empty ; on time ; direct | The flight was ___, and they asked for volunteers to stay behind. | with more tickets sold than seats
      boarding pass | driving licence ; menu ; room key | Have your ___ ready at the gate. | the document you show to get on a plane
      stuck | parked ; early ; free | We were ___ in traffic for two hours. | unable to move
      broke down | broke up ; took off ; set off | The car ___ in the middle of the motorway. | to stop working (a car or machine)
      compensation | competition ; conversation ; permission | If your flight is more than three hours late, you can ask for ___. | money you get because something went wrong
      +insurance | agency ; ticket ; assistance | I broke my leg on holiday, but my travel ___ paid the hospital. | you pay for it so that costs are covered if something goes wrong
      on strike | on time ; on board ; on holiday | There are no buses today because the drivers are ___ to get better pay. | not working, as a protest
      extra charge | free gift ; small change ; big discount | There's an ___ for bags over twenty kilos. | more money to pay
      lost property | ticket ; car rental ; tourist | I left my jacket on the bus, so I called the ___ office. | things that people have left somewhere
      reach | arrive ; get ; come | We didn't ___ the hotel until two in the morning. | to arrive at a place
      set off | set up ; put off ; got off | We ___ early to avoid the traffic. | to start a journey
      get around | get along ; get up ; get over | The easiest way to ___ the island is by scooter. | to move from place to place
      single room | double room ; suite ; dining room | We booked a double, but they gave us a ___ with one small bed. | a room for one person
      sick | hungry ; sleepy ; bored | I always feel ___ on boats when the sea is rough. | feeling that you are going to vomit
      in advance | in the end ; in time ; in total | Book ___, because the ferry is always full in August. | before the time you need something`,
    ),
  ],
};
