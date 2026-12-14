// Samlingarna och bedrifterna (utbyggnaden E3/E5): bandetiketterna (story.js LABELS) och ACHIEVEMENTS.
// Bedrifterna är lokala och sparas i sparfilen (S.bedrifter = { id: tidpunkt }) – en gång upplåst förblir upplåst.
// id ändras aldrig: Game Center-id är gcId(id) (från appversion 1.1, js/gc.js + app/tools/asc-gc.mjs).
// ok(c) får ett sammanhang från main.js:
//   c = { S, glomda: Set, LOGS: { id: { reel, folk } }, etiketter: antal, LABELS: antal, lasta: antal lästa dokument
//         (rulle 1–8), DOCS: antal, mott: antal frivilliga man mött, BOARD: antal }

export const gcId = (id) => `io.eightbitcat.saturnincident.ach.${id}`;

// alla ansikten i rullens LOG:ar loggade någon gång (bandet minns – unionen av alla genomspelningar)
const allaLoggade = (c, rullar) => Object.entries(c.LOGS).filter(([, L]) => rullar.includes(L.reel)).every(([id, L]) => c.S.log[id] && L.folk.every((w) => c.S.log[id][w]));
const pz = (c, id) => c.S.pussel?.[id];

export const ACHIEVEMENTS = [
  { id: 'faces_1_4', title: 'FACES ON FILE', desc: 'Log every face in reels 1–4.', ok: (c) => [1, 2, 3, 4].every((r) => c.S.played[r]) && allaLoggade(c, [1, 2, 3, 4]) },
  { id: 'dead_on_sync', title: 'DEAD-ON SYNC', desc: 'Lock the TIMECODE at 00 frames offset.', ok: (c) => !!pz(c, 1)?.exakt },
  { id: 'six_then_five', title: 'SIX, THEN FIVE', desc: 'Get the HEADCOUNT right on the first try.', ok: (c) => !!pz(c, 5) && !pz(c, 5).hoppat && pz(c, 5).fel === 0 },
  { id: 'no_rough_cuts', title: 'NO ROUGH CUTS', desc: 'Restore reels 5–8 without skipping a single restoration.', ok: (c) => [5, 6, 7, 8].every((r) => pz(c, r) && !pz(c, r).hoppat) },
  { id: 'found_again', title: 'THE TAPE REMEMBERS', desc: 'Bring a forgotten face back by replaying their reel.', ok: (c) => Object.values(c.S.aterfunnen || {}).some(Boolean) },
  { id: 'premiere', title: 'SAME TIME NEXT WEEK', desc: 'Watch a new reel within 24 hours of it going on the air.', ok: (c) => !!c.S.premiar },
  { id: 'kept_six', title: 'KEPT ALL SIX', desc: 'Finish reel 8 with all six crew still on tape.', ok: (c) => !!c.S.played[8] && c.glomda.size === 0 },
  { id: 'half_season', title: 'HALF A SEASON', desc: 'Restore reels 1–8.', ok: (c) => [1, 2, 3, 4, 5, 6, 7, 8].every((r) => c.S.played[r]) },
  { id: 'label_maker', title: 'LABEL MAKER', desc: 'Find all eight hidden tape labels.', ok: (c) => c.etiketter >= c.LABELS },
  { id: 'paper_trail', title: 'PAPER TRAIL', desc: 'Read every document found in the canisters.', ok: (c) => c.lasta >= c.DOCS },
  { id: 'whole_board', title: 'THE WHOLE BOARD', desc: 'Meet all twelve volunteers on /ringside/.', ok: (c) => c.mott >= c.BOARD },
  { id: 'file_seven', title: 'FILE 7 OF 6', desc: 'Open the file nobody wrote.', ok: (c) => !!c.S.read.tallyfil },
];

// Tallyns kort på CREW-skärmen (E2): låses upp efter rulle 8, öppnas som ett dokument med svärtade rader
export const TALLY_FILE = { id: 'tallyfil', name: 'crew_file_07_REDACTED.txt', lines: [
  'MERIDIAN CREW FILE 7 OF 6',
  'NAME ............ ▒▒▒▒▒▒▒▒▒▒',
  'VOTE LINE ID .... SAME_DAY',
  'SEAT ............ 7 ("and the rest")',
  'FIRST ON TAPE ... D1302, count-off, off-mic',
  'KEEPS ........... what nobody counts',
  'WEAKNESS ........ ▒▒▒▒ (see: tape)',
  '(Eli, in pen) It can make them forget. It cannot edit a recording.',
  '(another hand) and {handle}.',
] };
