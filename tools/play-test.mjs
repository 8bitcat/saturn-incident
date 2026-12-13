// Spelar rulle 1–4 i Chromium (iPhone-storlek) i två varv och tar skärmbilder i shots/ (gitignorerad).
//   Varv 1 «alla»: start → forumnamn → tråden → minispel + rulle 1–4 med riktiga tryck, alla ansikten loggas, spärren vid
//                  rulle 4, sedan tråden, dokumenten, besättningen, rullarna, inställningarna och «Fler spel».
//   Varv 2 «missa»: SAM loggas inte i rulle 1 → hon blir ▒▒▒ i CREW och FILES, «[unknown speaker]» i repliker och
//                  «who is that?» i tråden. Rulle 1 spelas om och SAM loggas → hon kommer tillbaka.
//   node tools/serve.mjs 8942 &   node tools/play-test.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SHOTS = path.join(HERE, '../shots');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const PORT = process.env.PORT || 8942, BAS = `http://localhost:${PORT}/`;
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch();
const errs = [];
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
const shot = (p, namn) => p.screenshot({ path: path.join(SHOTS, namn + '.png') });
async function sida() {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  return p;
}

// spelar rullen som är öppen till slutet; missa = vilka som inte loggas; tar en bild av första LOG
async function spelaRulle(p, { missa = [], logBild = null, kollaUnk = false } = {}) {
  let loggar = 0, unk = false;
  for (let k = 0; k < 900; k++) {
    if (await p.isVisible('.ov-foot')) break;
    if (await p.isVisible('.logbox')) {
      await p.waitForSelector('.logbox .face', { timeout: 3000 });
      const vilka = await p.$$eval('.logbox .face', (els) => els.map((e) => e.dataset.who));
      if (logBild && loggar === 0) { await p.waitForTimeout(150); await shot(p, logBild); }
      for (const w of vilka) if (!missa.includes(w)) await p.click(`.logbox .face[data-who="${w}"]`);
      if (logBild && loggar === 0) { await p.waitForSelector('.log-res b', { timeout: 12000 }); await p.waitForTimeout(200); await shot(p, logBild + '-loggad'); }
      loggar++;
      await p.waitForSelector('.logbox', { state: 'hidden', timeout: 15000 });
      continue;
    }
    await p.click('.feedwrap', { position: { x: 6, y: 6 } }).catch(() => {});
    if (kollaUnk && !unk) unk = (await p.textContent('.chat').catch(() => '')).includes('[unknown speaker]');
    await p.waitForTimeout(60);
  }
  return { loggar, unk };
}
async function losPussel(p, nr, bild) {
  await p.waitForSelector('.pz-head', { timeout: 10000 });
  await p.waitForTimeout(700);
  if (bild) await shot(p, bild);
  const def = await p.evaluate((i) => window.__sat.REELS[i - 1].puzzle, nr);
  if (def.type === 'timecode') {
    await p.$eval('.pz-slider input', (el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, Math.round(def.drift * 1000));
  } else if (def.type === 'occult') {
    for (const c of 'HET') await p.click(`.pz-key:text-is("${c}")`);
    await p.waitForTimeout(250); ok(await p.isVisible('.pz-slots.bad'), 'occult: fel ord avvisas');
    await p.waitForTimeout(900);
    for (const c of def.word) await p.click(`.pz-key:text-is("${c}")`);
  } else if (def.type === 'clean') {
    const r = await p.locator('.pz-rub canvas').boundingBox();
    for (let pass = 0; pass < 4 && !(await p.isVisible('.pz-who')); pass++) {
      for (let y = 0.02; y < 1; y += 0.06) { await p.mouse.move(r.x + 2, r.y + r.height * y); await p.mouse.down(); for (let x = 0; x <= 1; x += 0.04) await p.mouse.move(r.x + r.width * x, r.y + r.height * y); await p.mouse.up(); }
    }
    ok(await p.isVisible('.pz-who'), 'clean: bruset gnuggat bort, stolen syns');
    if (bild) await shot(p, bild + '-rent');
    await p.click('.pz-namebtn:text-is("PRIYA")'); ok(await p.isVisible('.pz-namebtn.bad'), 'clean: fel person avvisas');
    await p.click(`.pz-namebtn:text-is("${def.who === 'MARCUS' ? 'MOOSE' : def.who}")`);
  } else if (def.type === 'tally') {
    await p.click('text=CONFIRM COUNT'); ok((await p.textContent('.pz-msg')).includes('Brightwave says'), `tally: ${def.callers} (det Brightwave säger) avvisas`);
    for (let i = def.callers; i < def.marks; i++) await p.click('#tp');
    await p.click('text=CONFIRM COUNT');
  } else await p.evaluate(() => window.__sat.solve());
  await p.waitForSelector('.feedwrap', { timeout: 15000 });
  ok(true, `minispel ${nr} (${def.type}) löst`);
}
const vantaTraden = async (p) => { for (let k = 0; k < 120; k++) { if (!(await p.isVisible('.typing'))) { await p.waitForTimeout(400); if (!(await p.isVisible('.typing'))) return; } await p.waitForTimeout(250); } };
const stangModal = async (p, bild) => { if (await p.isVisible('.modal')) { if (bild) await shot(p, bild); await p.click('#nnej'); return true; } return false; };

// ================= varv 1: alla loggas =================
{
  console.log('— varv 1: alla ansikten loggas');
  const p = await sida();
  await p.goto(BAS + '?fast=1&notisruta=1');
  await p.waitForSelector('#go'); await p.waitForTimeout(900); await shot(p, 'start');
  await p.click('#go'); await p.waitForSelector('#h', { timeout: 10000 }); await shot(p, 'handle');
  await p.fill('#h', 'carl_test'); await p.click('#ok');
  await p.waitForSelector('#threadgo', { timeout: 30000 }); await shot(p, 'thread-intro'); ok(true, 'tråden: intro-inlägg + RESTORE REEL 01');
  await p.click('#threadgo');
  for (let nr = 1; nr <= 4; nr++) {
    if (nr === 4) {
      await p.waitForSelector('.paywall', { timeout: 8000 }); await p.waitForTimeout(300); await shot(p, 'sparr');
      ok(true, 'spärren visas vid rulle 4'); await p.click('#later');
      ok(await p.isVisible('.tape.paid'), 'rulle 4 har 🔒 SEASON PASS i listan');
      await p.evaluate(() => { window.__sat.opp = true; window.__sat.show('reels'); });
      await p.click('.tape.next');
    }
    await losPussel(p, nr, `pussel-${nr}`);
    const r = await spelaRulle(p, { logBild: nr === 1 ? 'log-r1' : nr === 2 ? 'log-r2' : null });
    if (nr === 1) await shot(p, 'rulle-1-slut');
    ok(await p.isVisible('.ov-foot'), `rulle ${nr} spelad (${r.loggar} LOG)`);
    await stangModal(p, nr === 1 ? 'notisruta' : null);
    if (nr === 2) { await p.evaluate(() => window.__sat.play(2)); await p.waitForTimeout(2600); await shot(p, 'rulle-2-bild'); await spelaRulle(p); await stangModal(p); }
    if (nr < 4) await p.click('#footNext');
  }
  ok((await p.evaluate(() => window.__sat.glomda())).length === 0, 'inga glömda när alla loggats');
  await shot(p, 'rulle-4-slut');
  await p.click('#footThread'); await vantaTraden(p); await shot(p, 'thread');
  ok(!(await p.textContent('#posts')).includes('who is that'), 'tråden: ingen «who is that?» när alla loggats');
  await p.click('#tabs [data-tab=files]'); await shot(p, 'files');
  await p.click('.doc >> nth=4'); await p.waitForSelector('.docbody .vcr', { timeout: 20000 }); await shot(p, 'dokument'); await p.click('.docbody .vcr');
  await p.click('#tabs [data-tab=crew]'); await p.waitForTimeout(200); await shot(p, 'crew');
  ok((await p.$$('.crewcard.glomd')).length === 0, 'CREW: alla sex på band');
  await p.click('#tabs [data-tab=reels]'); await shot(p, 'reels');
  ok(await p.isVisible('.tape.coming.first .nexttag'), 'REELS: rulle 5 som NEXT EPISODE med nedräkning');
  await p.click('#tabs [data-tab=settings]'); await shot(p, 'setup');
  await p.click('#more'); await p.waitForSelector('.more .game'); await p.waitForTimeout(300); await shot(p, 'fler-spel');
  ok((await p.textContent('.more .game')).includes('2011 Jupiter Incident'), '«Fler spel»: 2011 Jupiter Incident överst');
  await p.click('.ov-top .x');
  await p.context().close();
}

// ================= varv 2: SAM missas och hittas igen =================
{
  console.log('— varv 2: SAM loggas inte på rulle 1');
  const p = await sida();
  await p.goto(BAS + '?fast=1');
  await p.click('#go'); await p.waitForSelector('#h', { timeout: 10000 });
  await p.fill('#h', 'glomsk'); await p.click('#ok');
  await p.waitForSelector('#threadgo', { timeout: 30000 }); await p.click('#threadgo');
  await losPussel(p, 1);
  const r1 = await spelaRulle(p, { missa: ['SAM'], logBild: 'log-missa', kollaUnk: true });
  ok((await p.evaluate(() => window.__sat.glomda())).join() === 'SAM', 'SAM är glömd efter att inte ha loggats');
  ok(r1.unk, 'SAM:s repliker efter LOG visas som [unknown speaker]');
  await shot(p, 'rulle-1-missad');
  await p.click('#footReels');
  ok(await p.isVisible('.tape.done .miss'), 'REELS: rulle 1 märkt «1 FACE NOT ON TAPE · REPLAY»'); await shot(p, 'reels-missad');
  await p.click('#tabs [data-tab=crew]'); await p.waitForTimeout(200); await shot(p, 'crew-glomd');
  ok((await p.$$('.crewcard.glomd')).length === 1 && (await p.textContent('.crewcard.glomd')).includes('▒▒▒'), 'CREW: SAM visas som ▒▒▒');
  await p.click('#tabs [data-tab=files]'); await p.click('.doc >> nth=1'); await p.waitForSelector('.docbody .vcr', { timeout: 20000 });
  ok((await p.textContent('.docbody')).includes('▒▒▒▒▒▒▒▒ ▒▒▒▒▒▒▒'), 'FILES: «Samantha Delgado» är ▒▒▒ i vinnarbrevet'); await shot(p, 'dokument-glomd');
  await p.click('.docbody .vcr');
  await p.click('#tabs [data-tab=thread]'); await vantaTraden(p);
  ok((await p.textContent('#posts')).includes('who is that?'), 'THREAD: någon skriver «who is that?»'); await shot(p, 'thread-glomd');
  // spela om rulle 1 och logga alla
  await p.click('#tabs [data-tab=reels]'); await p.click('.tape.done >> nth=0');
  await spelaRulle(p, { logBild: 'log-hittad' });
  ok((await p.evaluate(() => window.__sat.glomda())).length === 0, 'efter omspelning: SAM är tillbaka på band');
  await p.click('#footReels');
  ok(!(await p.isVisible('.tape .miss')), 'REELS: märket om saknat ansikte är borta');
  await p.click('#tabs [data-tab=crew]'); ok((await p.$$('.crewcard.glomd')).length === 0, 'CREW: SAM syns igen');
  await p.click('#tabs [data-tab=thread]'); await vantaTraden(p);
  const tx = await p.textContent('#posts');
  ok(!tx.includes('who is that?') && tx.includes('How did all of us forget?'), 'THREAD: «who is that?» ersatt av att hon hittats igen'); await shot(p, 'thread-hittad');
  await p.context().close();
}

ok(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
await b.close();
