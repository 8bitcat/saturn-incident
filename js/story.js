// Manuset: tolv rullar ur MERIDIAN DAILIES (SIX TO SATURN, 2011), dokumenten som hittats i burkarna och tråden /ringside/
// på /deepsig/. Berättelsen står i STORY.md. Rullarnas id ändras aldrig (sparfiler, röster och filmer hänger på dem).
// Rulle 1–4 släpps först, sedan en i veckan (release = datum då rullen öppnas; före det visas den som «NEXT EPISODE»).
//
// Händelser i en rulle:
//   S(vem, text)           – replik (vem = nyckel i CREW). Glömd person (se LOG) visas som «[unknown speaker]».
//   N(text)                – scenanvisning/textrad i bild, t.ex. [laughter]
//   VO(text)               – BRIGHTWAVE-rösten (programledaren) över bilden
//   TC(text)               – bandets tidkod/rubrik i hörnet byts, t.ex. 'DAY 1,428 · 07:02'
//   SC({...})              – byt bild i flödet (se feed.js): { s: 'kabin'|'fonster'|'bikt'|'studio'|'rum'|'tom'|'ringar'|'kontroll', folk: [...] }
//   FX(namn, arg)          – effekt: glitch, tracking, rewind, static, ping, laugh, applause, phone, tick, dark, light
//   W(ms)                  – paus
//   LOG({ id, folk, text }) – ÅTERSTÄLLARENS LOGG: bilden fryses, spelaren trycker på varje ansikte och loggar personen.
//                            folk = vilka som syns (i bildordning). Den som inte loggas glöms av spelet (se STORY.md
//                            «Core mechanic»). id ändras aldrig.
//   EDIT(text)             – en rad i klipparens logg (Elis tejpetikett), visas i sidopanelen
// {handle} byts mot spelarens namn på forumet, {today} mot dagens datum.

const S = (who, text) => ({ k: 'say', who, text });
const N = (text) => ({ k: 'note', text });
const VO = (text) => ({ k: 'say', who: 'HOST', text, vo: true });
const TC = (text) => ({ k: 'tc', text });
const SC = (o) => ({ k: 'scene', o });
const FX = (name, arg) => ({ k: 'fx', name, arg });
const W = (ms) => ({ k: 'wait', ms });
const LOG = (o) => ({ k: 'log', ...o });
const EDIT = (text) => ({ k: 'edit', text });

export const CREW = {
  DALE: { name: 'DALE', full: 'Capt. Dale Whitaker', col: '#e8c27a', seat: 1 },
  PRIYA: { name: 'PRIYA', full: 'Dr. Priya Nair', col: '#8fd3c8', seat: 2 },
  LENA: { name: 'LENA', full: 'Lena Kowalski', col: '#ff9e7a', seat: 3 },
  MARCUS: { name: 'MOOSE', full: 'Marcus "Moose" Bell', col: '#ffcf4a', seat: 4 },
  SAM: { name: 'SAM', full: 'Sam Delgado', col: '#9ec3ff', seat: 5 },
  ELI: { name: 'ELI', full: 'Eli Cho (camera)', col: '#d0d0d0', seat: 6 },
  HOST: { name: 'BRIGHTWAVE', full: 'Brightwave host', col: '#ff6fb5' },
  KESTREL: { name: 'KESTREL GROUND', full: 'Kestrel Aerospace, flight director', col: '#b8c4cc' },
  TALLY: { name: '', full: '', col: '#f4f1e8' },   // ingen namnrad: rösten som inte finns
};
// de sex som kan loggas och glömmas, i sittordning
export const SIX = ['DALE', 'PRIYA', 'LENA', 'MARCUS', 'SAM', 'ELI'];

// forumets folk: arkivfrivilliga på /deepsig/ /ringside/ (kat_static och orbitalgrief känns igen från Jupiter-tråden)
const vol = ['kat_static', 'orbitalgrief', 'reelrat', 'vhs_vera', 'lurker_77', 'tapehead_99', 'ringwatcher', 'cassini_kid', 'b_roll'];

export const REELS = [
  // ── RULLE 1 ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 1, title: 'ARRIVAL', ep: 'EPISODE 1 · RAW DAILY', tc: 'DAY 1,302 · 09:14', date: '2011-01-09',
    scene: { s: 'kabin', folk: SIX },
    puzzle: { type: 'timecode', drift: 0.62, tol: 0.06, tutorial: true },
    ev: [
      SC({ s: 'studio' }),
      VO('Six strangers. One ring. Who will make it home?'),
      FX('applause'),
      VO("Previously on Six To Saturn: twelve hundred days, four billion miles, and one very small bathroom."),
      FX('laugh'),
      SC({ s: 'kontroll' }),
      S('KESTREL', 'Meridian, Kestrel ground. You are on approach. Welcome to Saturn.'),
      S('DALE', 'Copy, Kestrel. Meridian is on approach. Crew is in good spirits. Mostly.'),
      SC({ s: 'kabin', folk: SIX }),
      TC('DAY 1,302 · 09:16'),
      S('ELI', "Okay, everybody in. Count off for the folks at home. It's arrival day, let's look alive."),
      S('DALE', 'One.'),
      S('PRIYA', 'Two.'),
      S('LENA', 'Three!'),
      S('MARCUS', 'Four, baby!'),
      S('SAM', 'Five.'),
      S('ELI', "And six. That's me. Behind the camera, where it's safe."),
      W(900),
      N('[very quiet, off-mic]'),
      S('TALLY', 'and the rest.'),
      FX('tracking', 0.6),
      W(700),
      LOG({ id: 'r1-countoff', folk: SIX, text: 'ARRIVAL DAY HEADCOUNT' }),
      S('MARCUS', 'Did somebody say something? Eli, is your mic picking up the toilet again?'),
      S('ELI', "That was one time, Moose."),
      SC({ s: 'fonster', folk: ['LENA'] }),
      S('LENA', "Okay, look. Look, look. Eli, get this. That white band? That's a storm."),
      S('LENA', "Biggest one in twenty years. Amateurs on Earth spotted it a month ago. It's wrapping all the way around the planet."),
      S('SAM', 'Is that bad?'),
      S('LENA', "It's gorgeous. It's going to chase itself all the way around until it catches its own tail."),
      S('SAM', 'And then what?'),
      S('LENA', "Then it dies. Storms do that."),
      EDIT('R1 · arrival · storm shot good · L. very happy'),
      SC({ s: 'kabin', folk: SIX }),
      TC('DAY 1,302 · 21:40'),
      S('PRIYA', "Medical log, evening. Six crew, six heartbeats, six very bad haircuts. Everyone's fine."),
      S('DALE', "Let's keep it tidy, people. Lights in twenty."),
      S('SAM', 'Captain? What day is it tomorrow?'),
      S('DALE', 'Tuesday.'),
      S('SAM', 'Cool. I like Tuesdays.'),
      FX('tick', 3),
      N('[the radio ticks like a clock]'),
      W(1200),
      FX('glitch', 0.5),
    ],
    posts: [
      ['kat_static', "Reel 1 synced. Six crew, all accounted for. Lovely footage. Lena's storm shot is better than anything Cassini sent back that month."],
      ['reelrat', 'the count off at the start. after eli says six. did anyone else hear that'],
      ['vhs_vera', 'tape hiss. old reels do that.'],
      ['reelrat', "it says 'and the rest'. play it with headphones."],
      ['orbitalgrief', "Brightwave cancelled this after six episodes. 'Technical reasons.' Kestrel launched Halcyon eleven weeks later. I'm not saying anything. I'm just saying."],
      ['kat_static', "{handle}, you're logging faces now. If somebody's in the shot, tag them. That's the whole job."],
    ],
  },
  // ── RULLE 2 ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 2, title: 'RING PLANE', ep: 'EPISODE 2 · RAW DAILY', tc: 'DAY 1,309 · 03:02', date: '2011-01-16',
    scene: { s: 'ringar' },
    puzzle: { type: 'occult', word: 'SIX', tol: 0.12 },
    ev: [
      SC({ s: 'studio' }),
      VO("This week on Six To Saturn: they're going through the rings. Not around. Through."),
      FX('applause'),
      SC({ s: 'kabin', folk: ['DALE', 'LENA', 'MARCUS'] }),
      S('DALE', 'Ring plane crossing in ninety seconds. Everybody strapped in. Moose, that means you.'),
      S('MARCUS', "I'm strapped in emotionally."),
      SC({ s: 'ringar' }),
      FX('ping', 6),
      N('[grit hits the hull like hail]'),
      S('LENA', "That's just dust. Ice and dust. It's fine. It's fine."),
      FX('ping', 12),
      S('PRIYA', 'Heart rates are up. Everybody breathe. In for four. Out for four.'),
      W(1500),
      FX('ping', 3),
      SC({ s: 'fonster', folk: ['LENA'] }),
      TC('DAY 1,309 · 03:19'),
      S('LENA', "Eli. Eli, are you rolling? Look at the rings. Those dark streaks."),
      S('ELI', "Rolling. What am I looking at?"),
      S('LENA', "Spokes. They show up and vanish in a few hours. Nobody knows why. But they're turning with the planet. Not with the rings."),
      S('LENA', "That's like the shadow of a tree moving with the wind instead of the sun."),
      FX('tick', 4),
      N('[the radio ticks]'),
      S('LENA', "And that ticking is the planet's radio. Saturn's day. Voyager clocked it at ten hours thirty-nine."),
      S('LENA', "I just clocked it at ten forty-five."),
      S('DALE', "So your clock's off."),
      S('LENA', "Planets don't do that, Captain. Planets don't change how long their day is."),
      LOG({ id: 'r2-window', folk: ['LENA', 'DALE', 'SAM'], text: 'WINDOW · SPOKES' }),
      SC({ s: 'kabin', folk: SIX }),
      S('SAM', "Okay, so the planet's day is getting longer?"),
      S('LENA', "Or something is counting slower."),
      S('MARCUS', 'Great. Love that. Going to sleep with that.'),
      EDIT('R2 · ring plane · spokes 03:19 · radio 10h45m (L.)'),
      FX('glitch', 0.4),
    ],
    posts: [
      ['cassini_kid', "Lena's right about the radio day, by the way. Real thing. Cassini measured it longer than Voyager, and north and south disagree. Nobody really knows why."],
      ['ringwatcher', "the star that blinks behind the rings at 03:21. it's not random. dots and dashes"],
      ['kat_static', "Decoded it. S. I. X."],
      ['lurker_77', 'six what. six crew?'],
      ['reelrat', 'six. it is counting them'],
      ['vhs_vera', "Weird thing. Reel 2's tape label says MERIDIAN – 6. Reel 1's label says MERIDIAN – 6 too, but somebody wrote over it. There's a 7 under the 6."],
    ],
  },
  // ── RULLE 3 ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 3, title: 'CONFESSION BOOTH', ep: 'EPISODE 3 · DIARY ROOM', tc: 'DAY 1,315 · 23:58', date: '2011-01-23',
    scene: { s: 'bikt', folk: ['MARCUS'] },
    puzzle: { type: 'clean', who: 'SAM', tol: 0.8 },
    ev: [
      SC({ s: 'studio' }),
      VO("The diary room. Where our six tell you what they'd never tell each other."),
      FX('applause'),
      SC({ s: 'bikt', folk: ['MARCUS'] }),
      TC('DIARY ROOM · DAY 1,315'),
      S('MARCUS', 'Is it weird that I miss my dog breathing? Like, just the sound of it. At night.'),
      S('MARCUS', "Up here it's so quiet you hear your own blood. Priya says that's normal. Priya says everything's normal."),
      S('MARCUS', "Anyway. Hi, Biscuit. Daddy's on Saturn. Be good."),
      SC({ s: 'bikt', folk: ['PRIYA'] }),
      S('PRIYA', "Medical note for the audience. Sleep is fine. Appetite fine. Morale… fine."),
      S('PRIYA', "One thing. I keep writing the same date in my log. I check it, it's right. Then I check it again the next day, and it's the same date."),
      S('PRIYA', "I'm sure it's fine."),
      SC({ s: 'bikt', folk: ['DALE'] }),
      S('DALE', "My watch is still on Ohio time. My wife set it. I never changed it."),
      S('DALE', "It says Tuesday. It has said Tuesday for a while now."),
      LOG({ id: 'r3-dale', folk: ['DALE'], text: 'DIARY ROOM · CHAIR 1' }),
      SC({ s: 'bikt', folk: ['SAM'] }),
      S('SAM', "Okay, so, everybody keeps saying 'Tuesday'. It was Tuesday yesterday."),
      S('SAM', "I started writing stuff on my hand so I'd know it was real. See? 'Lena birthday. Moose owes me a cookie.'"),
      S('SAM', "Those are from yesterday. Yesterday was Tuesday."),
      LOG({ id: 'r3-sam', folk: ['SAM'], text: 'DIARY ROOM · CHAIR 5' }),
      SC({ s: 'bikt', folk: [] }),
      FX('static', 0.6),
      N('[the chair is empty]'),
      W(1600),
      S('SAM', "It's the same Tuesday."),
      FX('glitch', 0.8),
      N('[the chair is still empty]'),
      EDIT('R3 · diary · last confession: chair empty, audio = SAM?? check sync'),
    ],
    posts: [
      ['kat_static', "{handle}, did you clean the last frame? The noise was hiding something."],
      ['vhs_vera', "There's someone in the chair. Under the noise. It's Sam. But the audio is from 40 seconds later than the picture."],
      ['orbitalgrief', "So she said it before she sat down?"],
      ['vhs_vera', "Or she said it after she got up. And the tape didn't care which."],
      ['tapehead_99', "the date stamp on reel 3 is the same as reel 2. down to the second. i thought it was a copy. it's not a copy, it's different footage"],
      ['lurker_77', "same tuesday"],
    ],
  },
  // ── RULLE 4 ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 4, title: 'THE VOTE', ep: 'EPISODE 4 · LIVE VOTE NIGHT', tc: 'DAY 1,322 · 20:00', date: '2011-01-30',
    scene: { s: 'kabin', folk: SIX },
    puzzle: { type: 'tally', marks: 37, callers: 31, tol: 0 },
    ev: [
      SC({ s: 'studio' }),
      VO("It's vote night! For the first time ever, you decide. Who's your favorite? Who's getting on your nerves?"),
      VO("Lines are open now. It's just for fun, folks. Nobody's actually leaving the ship. Ha!"),
      FX('applause'),
      FX('phone', 8),
      SC({ s: 'rum' }),
      N('[Brightwave vote line · Burbank, CA]'),
      FX('phone', 12),
      SC({ s: 'kabin', folk: SIX }),
      TC('DAY 1,322 · 20:41'),
      S('MARCUS', "I'm going to win. I'm the comic relief. America loves comic relief."),
      S('LENA', "America loves Sam."),
      S('SAM', "America loves Tuesdays."),
      S('DALE', "Result's coming up on the uplink. Eli, you rolling?"),
      S('ELI', "Always."),
      FX('tick', 4),
      W(1200),
      FX('glitch', 0.5),
      N('[uplink: VOTE RESULT – FOR FUN ONLY]'),
      W(900),
      N('[uplink: SAM]'),
      FX('laugh'),
      S('MARCUS', 'Booo! Rigged! I demand a recount!'),
      S('SAM', "Wait, I won? Is that good? What do I win?"),
      S('PRIYA', "You win the right to do the dishes."),
      S('SAM', 'Okay. Okay. I\'m writing it down. "I won." And… "I\'m still here."'),
      S('LENA', "Why'd you write that?"),
      S('SAM', "Just in case."),
      LOG({ id: 'r4-vote', folk: SIX, text: 'VOTE NIGHT · ALL SIX' }),
      FX('laugh'),
      S('ELI', "Okay, that's a wrap on vote night. Good night, Earth."),
      FX('laugh'),
      W(600),
      FX('rewind'),
      N('[the laughter keeps going]'),
      W(1800),
      FX('dark'),
      N('[end of reel]'),
      EDIT('R4 · vote night · result SAM · reel ends mid-laugh. where is the rest of the reel?'),
    ],
    posts: [
      ['kat_static', "{handle}, how many marks are on the result card?"],
      ['reelrat', 'brightwave said 31 people called. there are 37 marks on the card'],
      ['vhs_vera', "Six extra votes. Six."],
      ['orbitalgrief', "Who cast the other six?"],
      ['lurker_77', "something that was counting"],
      ['tapehead_99', "reel 5 label: MERIDIAN – 5. the 5 is in different handwriting than the 6s"],
      ['kat_static', "Next reel uploads in a week. I need sleep. So do you, {handle}. Log everybody you see. Every single face."],
    ],
  },
];

// Rullarna som kommer en i veckan. Titlarna syns som «NEXT EPISODE» med nedräkning; inget innehåll i appen förrän de släpps.
export const COMING = [
  { id: 5, title: 'THE SAME TUESDAY', teaser: 'Day 1,431 replays day 1,430. Word for word.' },
  { id: 6, title: 'STORAGE', teaser: 'The sixth bunk was always storage.' },
  { id: 7, title: "THE STORM'S HEAD", teaser: 'When the head reaches the tail, the day ends.' },
  { id: 8, title: 'THE NETWORK', teaser: 'Episode 9: Five. Episode 10: Four.' },
  { id: 9, title: 'ENCELADUS', teaser: 'The frost on the window is counting down.' },
  { id: 10, title: 'THE BIT', teaser: 'The only show where the audience is a planet.' },
  { id: 11, title: "ELI'S CUT", teaser: 'Last viewed by: {handle}.' },
  { id: 12, title: 'REWIND', teaser: 'The name on the vote screen is yours.' },
];

export const INTRO_POSTS = [
  ['orbitalgrief', "New dump. Same board, same anonymous uploader as HALCYON_FDR.bin. Twelve tape reels, labelled MERIDIAN DAILIES."],
  ['kat_static', "It's raw footage from Six To Saturn. The Brightwave reality show. 2011. Cancelled after six episodes 'for technical reasons'."],
  ['vhs_vera', "The reels are in bad shape. Timecode drift, dropouts, noise. We need volunteers to restore them one by one."],
  ['kat_static', "Rules: sync the reel, clean what you can, and LOG EVERY FACE YOU SEE. Archivists remember people. That's the job."],
  ['reelrat', 'i remember there being more of us on this board yesterday'],
];

export const DOCS = [
  { id: 'casting', after: 1, name: 'brightwave_casting_call_2006.txt', lines: [
    'BRIGHTWAVE NETWORK – OPEN CASTING',
    'SIX TO SATURN – "The Greatest Show Off Earth"',
    'Five seats. One goes to YOU, America – by phone vote!',
    'Four-year cruise. Daily footage. Weekly episodes.',
    'Applicants must be 21+, in good health, and comfortable being watched.',
    'Vehicle and flight operations: Kestrel Aerospace.',
  ] },
  { id: 'samletter', after: 1, name: 'delgado_winner_letter.pdf', lines: [
    'Dear Ms. Samantha Delgado,',
    'Congratulations! With 2,214,906 calls, America has chosen YOU',
    'for the sixth seat aboard Meridian.',
    'Please do not tell your coworkers until the announcement.',
    '(Handwritten on the back: "I entered as a JOKE. — S.")',
  ] },
  { id: 'seating', after: 2, name: 'meridian_seating_chart.xls', lines: [
    'SEAT 1  WHITAKER, D.   CAPTAIN',
    'SEAT 2  NAIR, P.       FLIGHT SURGEON',
    'SEAT 3  KOWALSKI, L.   SCIENCE',
    'SEAT 4  BELL, M.       CREW',
    'SEAT 5  DELGADO, S.    CREW (VIEWER VOTE)',
    'SEAT 6  CHO, E.        CAMERA',
    'SEAT 7  ▒▒▒▒▒▒▒▒▒▒     ▒▒▒▒▒▒▒',
  ] },
  { id: 'rotation', after: 2, name: 'kowalski_notes_radio_day.jpg', lines: [
    'Saturn kilometric radiation – period',
    'Voyager 1980:   10h 39m',
    'Cassini 2004:   10h 45m',
    'Meridian D1302: 10h 45m',
    'Meridian D1309: 10h 47m',
    '(scribbled) it is not rotating. it is counting.',
  ] },
  { id: 'medlog', after: 3, name: 'nair_medical_log_p14.jpg', lines: [
    'D1315  6 crew. HR normal. Sleep 6.5h avg.',
    'D1315  6 crew. HR normal. Sleep 6.5h avg.',
    'D1315  6 crew. HR normal. Sleep 6.5h avg.',
    '(same hand, smaller) Why do I keep writing this line?',
  ] },
  { id: 'votecard', after: 4, name: 'ep4_vote_result_card.tif', lines: [
    'BRIGHTWAVE VOTE LINE – EPISODE 4 – FOR ENTERTAINMENT ONLY',
    'TOTAL CALLERS ...................... 31',
    'TALLY MARKS ON CARD ................ 37',
    'RESULT ............................. DELGADO',
    'Operator note: "card was already marked when I sat down??"',
  ] },
];

// Slutet kommer med rulle 12. Bara ramen här, så att tråden och spararen vet om det.
export const ENDINGS = {
  keep: { title: 'ENDING 1 / 2 — SAME TIME NEXT WEEK', last: 'If it is on tape, it happened.' },
  erase: { title: 'ENDING 2 / 2 — MERIDIAN – SIX', last: "You don't remember writing it." },
};

export const VOLUNTEERS = vol;
