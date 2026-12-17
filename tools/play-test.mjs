// Spelar rulle 1–8 i Chromium (iPhone-storlek) och tar skärmbilder i shots/ (gitignorerad), utbyggnaden i shots/utbyggnad/.
//   Varv 1 «alla»: start → forumnamn → tråden → minispel + rulle 1–4 med riktiga tryck, alla ansikten loggas, spärren vid
//                  rulle 4, sedan tråden, dokumenten, besättningen, rullarna, inställningarna och «Fler spel».
//                  Klockan låses till 15 dec (?nu=, bara lokalt) så att rulle 5 är «NEXT EPISODE».
//     … utbyggnaden (samma spelare): klockan till 22 dec 19:00 – rulle 5 har gått i luften («Previously on…»-rutan,
//                  NEW-märket, säsongsspärren), HEADCOUNT; sedan ?alla=1 för rulle 6–8 före sina datum: SPLICE, DRIFT
//                  (fel tryck → ledtråd och SKIP syns), TUNE. Alla bandetiketter tas, LOG, bedrifterna, count_me_in
//                  överst i tråden, FILES, Tallyns kort, de frivilliga och VHS-utseendet i SETUP.
//   Varv 2 «missa»: SAM loggas inte i rulle 1 → hon blir ▒▒▒ i CREW och FILES, «[unknown speaker]» i repliker och
//                  «who is that?» i tråden. Rulle 1 spelas om och SAM loggas → hon kommer tillbaka.
//   node tools/serve.mjs 8942 &   node tools/play-test.mjs        (annan port: PORT=8951 node tools/play-test.mjs)
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SHOTS = path.join(HERE, '../shots');
const { chromium } = createRequire('D:/GamesProjects/eldvakt/tools/_npm/')('playwright');
const PORT = process.env.PORT || 8942, BAS = `http://localhost:${PORT}/`;
fs.mkdirSync(path.join(SHOTS, 'utbyggnad'), { recursive: true });
const FORE = '2026-12-15T12:00:00Z', PREMIAR = '2026-12-22T19:00:00Z';   // före rulle 5 / en timme efter att den sänts
const b = await chromium.launch();
const errs = [];
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
const shot = (p, namn) => p.screenshot({ path: path.join(SHOTS, namn + '.png') });
// väntar tills skyltarna överst (bedrift, bandetikett) har försvunnit, så att de inte skymmer skärmbilden
const utanToast = async (p) => { for (let k = 0; k < 60 && (await p.$('.toast')); k++) await p.waitForTimeout(250); };
async function sida() {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  return p;
}

// spelar rullen som är öppen till slutet; missa = vilka som inte loggas; tar en bild av första LOG.
// Bandetiketten (ET) trycks på när den syns – kollen och hoppet görs i samma JS-varv så att ingen etikett hoppas förbi.
// scenBild = [scen, bildnamn]: en bild första gången rullen visar den scenen ('kojer:1' = kojerna med draperiet draget).
async function spelaRulle(p, { missa = [], logBild = null, kollaUnk = false, scenBild = null } = {}) {
  let loggar = 0, unk = false, etiketter = 0, scenTagen = false;
  for (let k = 0; k < 1500; k++) {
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
    if (scenBild && !scenTagen && (await p.evaluate(() => { const sc = window.__sat.feed?.scene; return sc ? sc.s + (sc.dorr != null ? ':' + sc.dorr : '') : ''; })) === scenBild[0]) { await p.waitForTimeout(700); await shot(p, scenBild[1]); scenTagen = true; }
    const ser = await p.evaluate(() => { if (document.querySelector('.etikett:not(.tagen)')) return 'etikett'; if (document.querySelector('.logbox:not([hidden])') || document.querySelector('.ov-foot')) return 'annat'; document.querySelector('.feedwrap')?.click(); return 'hopp'; });
    if (ser === 'etikett') { await p.click('.etikett:not(.tagen)'); etiketter++; await p.waitForTimeout(150); continue; }
    if (kollaUnk && !unk) unk = (await p.textContent('.chat').catch(() => '')).includes('[unknown speaker]');
    await p.waitForTimeout(60);
  }
  return { loggar, unk, etiketter };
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
  } else if (def.type === 'headcount') {
    // rätt på första försöket (bedriften SIX, THEN FIVE): tryck + för varje person i varje tagning
    for (const [i, n] of def.takes.entries()) for (let k = 0; k < n; k++) await p.locator('.pz-take .plus').nth(i).click();
    await p.click('button:text-is("CONFIRM HEADCOUNT")');
  } else if (def.type === 'splice') {
    // byt plats på rutorna tills de står i ordning (riktiga tryck), först ett felaktigt försök
    await p.click('button:text-is("CHECK THE SPLICE")'); ok((await p.textContent('.pz-msg')).includes('frames in the right place'), 'splice: fel ordning avvisas');
    for (let i = 0; i < 6; i++) {
      const ks = await p.$$eval('.pz-frame', (e) => e.map((x) => +x.dataset.k)), j = ks.indexOf(i);
      if (j !== i) { await p.locator('.pz-frame').nth(j).click(); await p.locator('.pz-frame').nth(i).click(); }
    }
    if (bild) await shot(p, bild + '-ordnad');
    await p.click('button:text-is("CHECK THE SPLICE")');
  } else if (def.type === 'drift') {
    const box = await p.locator('.pz-drift canvas').boundingBox(), mal = await p.evaluate(() => window.__sat.pz().mal());
    // fel tryck: svansen i första fotot (lon = tail) – ska avvisas och ge en ledtråd
    await p.mouse.click(box.x + (0.05 + def.tail[0] / 360 * 0.9) * box.width, box.y + mal[0].y * box.height);
    ok((await p.textContent('.pz-msg')).includes("That's the tail") && await p.isVisible('.pz-hinttext'), 'drift: svansen avvisas, ledtråd visas');
    for (const m of mal) await p.mouse.click(box.x + m.x * box.width, box.y + m.y * box.height);
    ok(await p.isVisible('.pz-step2'), 'drift: huvudet följt i alla tre fotona');
    const satt = (v) => p.$eval('.pz-step2 input', (e, x) => { e.value = x; e.dispatchEvent(new Event('input')); }, v);
    await satt(def.answer + 20); await p.click('button:text-is("PREDICT")');
    await satt(def.answer - 20); await p.click('button:text-is("PREDICT")');
    ok(await p.isVisible('.pz-skip'), 'drift: efter tre fel finns SKIP · USE A ROUGH CUT (ingen fastnar)');
    await satt(def.answer); await p.waitForTimeout(500);
    if (bild) await shot(p, bild + '-prognos');
    await p.click('button:text-is("PREDICT")');
  } else if (def.type === 'tune') {
    const ins = p.locator('.pz-slider input');
    await ins.nth(0).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, Math.round(def.filter * 1000));
    await ins.nth(1).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, def.khz * 10 + 20);
    await p.waitForTimeout(1200); if (bild) await shot(p, bild + '-lyssnar');
  } else await p.evaluate(() => window.__sat.solve());
  await p.waitForSelector('.feedwrap', { timeout: 15000 });
  ok(true, `minispel ${nr} (${def.type}) löst`);
}
const vantaTraden = async (p) => { for (let k = 0; k < 120; k++) { if (!(await p.isVisible('.typing'))) { await p.waitForTimeout(400); if (!(await p.isVisible('.typing'))) return; } await p.waitForTimeout(250); } };
const stangModal = async (p, bild) => { if (await p.isVisible('.modal')) { if (bild) await shot(p, bild); await p.click('#nnej, #tnej'); return true; } return false; };

// ================= varv 1: alla loggas =================
{
  console.log('— varv 1: alla ansikten loggas');
  const p = await sida();
  await p.goto(BAS + `?fast=1&notisruta=1&nu=${FORE}`);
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
    ok(await p.isVisible('.ov-foot'), `rulle ${nr} spelad (${r.loggar} LOG, ${r.etiketter} bandetikett)`);
    await stangModal(p, nr === 1 ? 'notisruta' : nr === 3 ? 'teaser-r3' : null);
    if (nr === 2) { await p.evaluate(() => { window.__sat.play(2); }); await p.waitForTimeout(2600); await shot(p, 'rulle-2-bild'); await spelaRulle(p); ok(await p.isVisible('.ov-foot'), 'rulle 2 omspelad'); await stangModal(p); }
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
  await utbyggnad(p);
  await p.context().close();
}

// ================= utbyggnaden: rulle 5–8 med samma spelare =================
async function utbyggnad(p) {
  console.log('— utbyggnaden: rulle 5–8');
  const U = (n) => 'utbyggnad/' + n;
  const S = () => p.evaluate(() => window.__sat.S);
  ok((await S()).etiketter && Object.keys((await S()).etiketter).length === 4, 'bandetiketterna i rulle 1–4 tagna (4/8)');
  // en timme efter att rulle 5 sänts: «Previously on…»-rutan på startskärmen
  await p.goto(BAS + `?fast=1&nu=${PREMIAR}`);
  await p.waitForSelector('.bumper.prev', { timeout: 8000 }); await p.waitForTimeout(400); await shot(p, U('comeback-previously'));
  ok((await p.textContent('.bumper.prev')).includes('REEL 05'), '«Previously on SIX TO SATURN…» – REEL 05 is on the air');
  await p.click('#cbnej'); await p.click('#lib'); await p.waitForSelector('#reels');
  ok(await p.isVisible('.tape.next .nytag'), 'REELS: rulle 5 är spelbar med NEW-märke');
  ok((await p.textContent('.tape.coming.first')).includes('STORAGE'), 'REELS: rulle 6 är nästa NEXT EPISODE med nedräkning');
  await p.click('#tabs [data-tab=thread]'); await vantaTraden(p);
  ok(await p.isVisible('#tabs [data-tab=reels].ny'), 'flikraden: NEW på REELS');
  await p.click('#tabs [data-tab=reels]'); await shot(p, U('new-badge-reel05'));
  // säsongsspärren gäller rulle 5 precis som rulle 4
  await p.click('.tape.next'); await p.waitForSelector('.paywall', { timeout: 8000 }); ok(true, 'rulle 5 kräver säsongsköpet (som rulle 4)');
  await p.click('#later'); await p.evaluate(() => { window.__sat.opp = true; });
  await p.click('.tape.next');
  await losPussel(p, 5, U('pussel-5-headcount'));
  let r = await spelaRulle(p, { logBild: U('log-r5-tagning'), scenBild: ['tom', U('rulle-5-tom-plats')] });
  ok(await p.isVisible('.ov-foot'), `rulle 5 spelad (${r.loggar} LOG, ${r.etiketter} bandetikett)`);
  ok((await S()).premiar === 5, 'premiären: rulle 5 sedd samma dag som den sändes');
  await stangModal(p);
  await p.click('#footReels');
  ok(!(await p.isVisible('.tape .nytag')), 'NEW-märket på rulle 5 är borta när den öppnats');
  // rulle 6–8 före sina datum med ?alla=1 (bara lokalt); rutan säger att rulle 6 är i luften
  await p.goto(BAS + `?fast=1&paid=1&alla=1&nu=${PREMIAR}`);
  await p.waitForSelector('.bumper.prev', { timeout: 8000 });
  ok((await p.textContent('.bumper.prev')).includes('REEL 06'), '?alla=1: rulle 6 öppen före sitt datum');
  await p.click('#cbgo');
  const scen = { 6: ['kojer:1', U('rulle-6-koj-sex')], 7: ['saturnus', U('rulle-7-stormen')], 8: ['studio', U('rulle-8-promon')] };
  for (const nr of [6, 7, 8]) {
    if (nr > 6) await p.click('#footNext');
    await losPussel(p, nr, U(`pussel-${nr}-${['splice', 'drift', 'tune'][nr - 6]}`));
    r = await spelaRulle(p, { scenBild: scen[nr] });
    ok(await p.isVisible('.ov-foot'), `rulle ${nr} spelad (${r.loggar} LOG, ${r.etiketter} bandetikett)`);
    await stangModal(p);
  }
  const s = await S();
  ok((await p.evaluate(() => window.__sat.glomda())).length === 0, 'LOG: inga glömda efter rulle 8 (Sams frånvaro i 5–8 är berättelse, inte LOG)');
  ok(Object.keys(s.etiketter).length === 8, 'alla åtta bandetiketter hittade');
  for (const id of ['faces_1_4', 'dead_on_sync', 'six_then_five', 'no_rough_cuts', 'premiere', 'kept_six', 'half_season', 'label_maker']) ok(!!s.bedrifter[id], `bedrift: ${id}`);
  ok(!s.bedrifter.found_again, 'bedrift found_again inte upplåst utan att någon glömts');
  await shot(p, U('rulle-8-slut'));
  // tråden: count_me_in har «alltid» stått överst
  await p.click('#footThread'); await vantaTraden(p);
  const forsta = await p.textContent('#posts .post .u');
  ok(forsta.startsWith('count_me_in'), 'THREAD: count_me_in står överst, ovanför trådstarten');
  await utanToast(p); await p.evaluate(() => { document.querySelector('#view').scrollTop = 0; }); await shot(p, U('thread-count_me_in'));
  ok(!!(await S()).bedrifter.whole_board, 'bedrift: whole_board (alla tolv frivilliga mötta)');
  // FILES: bandetiketterna och bedrifterna
  await p.click('#tabs [data-tab=files]'); await p.waitForTimeout(300); await utanToast(p); await shot(p, U('files-bandetiketter'));
  ok((await p.$$('.etk.har')).length === 8, 'FILES: 8/8 bandetiketter');
  ok((await p.textContent('#view')).includes('BRIGHTWAVE BROADCAST'), 'FILES: belöningen nämns');
  await p.locator('#bedrifter').scrollIntoViewIfNeeded(); await p.evaluate(() => { const v = document.querySelector('#view'); v.scrollTop = document.querySelector('#bedrifter').offsetTop - 60; }); await p.waitForTimeout(200);
  await shot(p, U('files-bedrifter'));
  ok((await p.$$('.ach.har')).length >= 9, `FILES: ${(await p.$$('.ach.har')).length}/12 bedrifter`);
  ok((await p.$$('.doc')).length === 13, 'FILES: 13 dokument (7 nya från rulle 5–8)');
  await p.click('.doc >> nth=12'); await p.waitForSelector('.docbody .vcr', { timeout: 20000 }); await shot(p, U('dokument-setlist')); await p.click('.docbody .vcr');
  // CREW: Tallyns kort och forumet
  await p.click('#tabs [data-tab=crew]'); await p.waitForTimeout(300);
  ok(await p.isVisible('.tallycard'), 'CREW: Tallyns kort upplåst efter rulle 8');
  await p.locator('.tallycard').scrollIntoViewIfNeeded(); await shot(p, U('crew-tally-kort'));
  ok((await p.textContent('#view')).includes('VOLUNTEERS MET 12/12'), 'CREW: 12/12 frivilliga');
  await p.locator('.board').scrollIntoViewIfNeeded(); await shot(p, U('crew-forumet'));
  await p.click('.tallycard'); await p.waitForSelector('.docbody .vcr', { timeout: 20000 }); await utanToast(p); await shot(p, U('tally-fil'));
  ok(!!(await S()).bedrifter.file_seven, 'bedrift: file_seven (Tallyns akt öppnad)');
  await p.click('.docbody .vcr'); await p.waitForSelector('.tallycard');
  // SETUP: VHS-utseendet är upplåst
  await p.click('#tabs [data-tab=settings]'); ok(await p.isVisible('#look'), 'SETUP: VHS-utseendet upplåst');
  await p.click('#look'); ok((await S()).look === 'broadcast', 'SETUP: BRIGHTWAVE BROADCAST påslaget'); await shot(p, U('setup-vhs-look'));
  await utanToast(p); await p.evaluate(() => { window.__sat.play(6); }); await p.waitForTimeout(2200); await shot(p, U('vhs-broadcast-rulle-6'));
  await p.click('.ov-top .x');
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
