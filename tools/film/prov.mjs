// Realistiskt filmprov för 2011 SATURN INCIDENT (Carl 2026-12-13: «går det att göra realistiska filmer denna gången …
// få med mer än huvudkaraktärerna, bilder på Saturnus, rymdskeppet, flybys osv»). En kall öppning ur rulle 1, ~70 s.
// Samma kedja som Jupiters realistiska körning (jupiter-incident/tools/film/scen.mjs --real --ltx25), med lärdomarna:
//   · repliken står aldrig ordagrant i prompten (LTX ritar den som text), prompten säger bara hur lång den är
//   · en person i bild per tagning som pratar; röster utan kropp (värden i lur, viskningen) låses som ljud
//   · inga NASA-märken, inga logotyper, ingen text i bild
// Nytt: tagningar utan repliker (rymden, statister) får sitt ljud gjort av LTX-2.5 själv (ljudmasken 1 i stället för 0).
//
//   node tools/film/prov.mjs rost            Orpheus-röster  → tools/out/prov/rost/<namn>.wav   (grafikkortet)
//   node tools/film/prov.mjs bild [namn…]    Z-Image, ComfyUI 8188 → tools/out/prov/<namn>.png
//   node tools/film/prov.mjs video [namn…]   LTX-2.5, ComfyUI 8189 → tools/out/prov/<namn>-bilder/, <namn>-ltx.flac
//   node tools/film/prov.mjs klipp           tagningarna + hela provet → tools/out/prov/<namn>.mp4, prov.mp4
//   --om gör om klara steg, --seed N (standard 2011)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'prov'), ROSTUT = path.join(UT, 'rost');
const H88 = 'http://127.0.0.1:8188', IN88 = 'D:/Egen AI/ComfyUi Resources/input';
const H89 = 'http://127.0.0.1:8189', IN89 = 'C:/AI/ComfyUI-ltx25/input';
const ORPHEUS = 'D:/GamesProjects/jupiter-incident/tools/rost/orpheus.py', VENV = 'D:/Egen AI/chatterbox/.venv/Scripts/python.exe';
const W = 1024, H = 576, FPS = 24;

// Stilarna. Inne = realityshowens egna kameror 2011; ute = dokumentärt rymdfoto (Carl: «bilder på Saturnus, rymdskeppet, flybys»)
const INNE = 'photorealistic live-action footage, real actors, natural skin texture, realistic practical lighting, 2011 reality TV broadcast footage, slight video noise, cinematic';
const UTE = 'a grainy raw photograph taken by a robotic space probe camera at Saturn, low resolution with heavy sensor noise and film grain, muted natural beige and grey colours, slightly soft focus, one harsh sunlight from the side, pitch black shadows';
const TOM = 'photorealistic still of an empty room, 2011 TV broadcast footage, slight video noise, cinematic';
const JORD = 'photorealistic live-action footage, real people, realistic practical lighting, 2011 TV broadcast footage, slight video noise, cinematic';
// Z-Image Turbo och LTX distilled körs med cfg 1: negativ text finns inte, och «no X» i prompten LOCKAR fram X
// (v2 13 dec: «no camera» gav kameror, «no flag patches» gav flaggor, «no braids» gav flätor). Skriv bara det som ska synas.
const INGEN_TEXT = 'plain unbranded surfaces and plain clothing';

// Besättningen och statisterna – samma text i varje tagning så att personen ser likadan ut överallt
const FIG = {
  DALE: 'Captain Dale Whitaker, a 58 year old white American man, short grey crew cut, a weathered tanned face with deep lines, grey stubble, a steel wristwatch, a plain navy blue flight coverall',
  PRIYA: 'Dr. Priya Nair, a 33 year old Indian-American woman, black hair in a neat low bun, calm dark eyes, a light blue flight shirt with a stethoscope around her neck',
  LENA: 'Lena Kowalski, a 29 year old Polish-American woman, messy shoulder-length light brown hair with a pencil stuck behind her ear, a red flannel shirt over a black t-shirt',
  MARCUS: 'Marcus Bell, a 26 year old Black American man, tall and broad, a short neat buzz cut, a warm expressive face, a bright orange polo shirt',
  SAM: 'Sam Delgado, a 24 year old Mexican-American woman, long black hair in two braids, blue ink scribbles on the back of her hand, a faded denim jacket over a yellow t-shirt',
  ELI: 'Eli Cho, a 31 year old Chinese-American man, shaggy black hair under a black beanie, a thin beard, a dark grey utility vest',
  HOST: 'a glamorous 45 year old American TV host woman with a glossy blonde bob, a bright pink blazer, a handheld microphone',
  FLIGHT: 'a 55 year old flight director, balding with grey temples, rolled-up white shirt sleeves and a loosened tie, a telephone headset with a boom microphone',
};
const NAMN = { DALE: 'The captain', PRIYA: 'The doctor', LENA: 'The woman', MARCUS: 'The man', SAM: 'The young woman', ELI: 'The man', HOST: 'The host', FLIGHT: 'The flight director' };
const HAN = { DALE: 'he', PRIYA: 'she', LENA: 'she', MARCUS: 'he', SAM: 'she', ELI: 'he', HOST: 'she', FLIGHT: 'he' };
// Orpheus-röster (amerikanska): män leo/dan/zac, kvinnor tara/leah/jess/zoe/mia. <gasp> används aldrig (skrapar metall).
const ROST = { DALE: 'leo', PRIYA: 'tara', LENA: 'zoe', MARCUS: 'dan', SAM: 'mia', ELI: 'zac', HOST: 'jess', FLIGHT: 'leo', TALLY: 'tara' };

const SKEPP = 'Meridian, a long crewed spaceship from 2007: a cylindrical habitat module wrapped in scuffed matte white thermal blankets with only two tiny round portholes, a large silver dish antenna, two long rectangular gold solar panel wings, a slim truss to a dark engine section, no engine flame';
const RUM = 'the cramped cabin of a spaceship in 2011: plain white padded walls, grey handrails, bundled cables, small glowing monitors, a small round window with Saturn and its rings outside';
const KABIN = 'inside ' + RUM + ', plain clothing';
// Utan kamera i bild (provet 13 dec: alla hade en filmkamera i förgrunden). Bara Eli (12-sex) håller en.
const KABIN_UTAN = KABIN + ', a tight head-and-shoulders portrait at eye level, the person fills the middle of the frame, the wall behind them';

// Tagningarna i filmens ordning. rad = repliken (låst röst); utan rad gör LTX-2.5 ljudet efter `ljud`.
// ute/jord väljer stil. sek = längd för tagningar utan replik. av = rösten hörs utan att någon i bild pratar.
export const TAGNINGAR = [
  { namn: '01-saturnus', stil: UTE, sek: 6,
    bild: 'Saturn seen from far away in deep black space, the whole planet small in the middle of the frame with its thin rings at a gentle tilt, a long bright white storm band wrapping around the northern hemisphere, a few faint stars',
    video: 'The camera slowly pushes in toward Saturn. The stars are still. Slow, majestic, silent.',
    ljud: 'a deep quiet space rumble, faint radio static, no music, no speech' },
  { namn: '02-studio', stil: JORD, vem: 'HOST',
    bild: 'standing in a glossy 2011 TV studio with blue and purple stage lights, a giant video wall behind her showing Saturn and its rings, a studio audience in the dark',
    rad: { text: 'Six strangers. One ring. Who will make it home?', satt: 'with bright chirpy TV-presenter energy, gesturing to the giant screen behind her' } },
  { namn: '03-kontroll', stil: JORD, vem: 'FLIGHT',
    bild: 'in the foreground of a dim 2011 mission control room, rows of consoles with glowing screens and staff in headsets behind him, a huge wall screen showing Saturn with a small spacecraft icon',
    rad: { text: 'Meridian, Kestrel ground. You are on approach. Welcome to Saturn.', satt: 'calm and professional, speaking into his headset microphone, eyes on the wall screen', radio: true } },
  { namn: '04-forbi', stil: UTE, sek: 6,
    bild: `${SKEPP}, small in the frame and seen from the side at a distance, its whole length visible against black space, Saturn large and soft far behind it`,
    video: 'The spaceship glides slowly past the camera from left to right, the camera pans to follow it, sunlight glints on the gold solar panels.',
    ljud: 'a low deep whoosh and rumble, no music, no speech' },
  { namn: '05-ringplan', stil: UTE, sek: 5,
    bild: 'a close view inside a planetary ring: a dense field of dirty white ice boulders and grey rock chunks of every size floating in black space, lit hard from one side, filling the whole frame, the field stretching away into a thin bright band',
    video: 'The ice chunks drift and tumble slowly past the camera, sunlight glints on them, the camera glides slowly forward over the rings.',
    ljud: 'a low deep rumble, faint ticking of ice grit on metal, no music, no speech' },
  { namn: '06-grupp', stil: INNE, sek: 5,
    bild: `a group portrait of six crew members side by side in one row, three women and three men, floating together in weightlessness ${KABIN}: ${FIG.DALE}; ${FIG.PRIYA}; ${FIG.LENA}; ${FIG.MARCUS}; ${FIG.SAM}; ${FIG.ELI}. All six faces clearly visible, smiling`,
    video: 'The six crew members float gently in weightlessness and wave at the camera, their hair drifting, small friendly nods, mouths closed.',
    ljud: 'a quiet cabin hum, soft breathing, a faint beep, no music, no words' },
  { namn: '07-en', stil: INNE, vem: 'DALE', bild: KABIN_UTAN, rad: { text: 'One.', satt: 'dry and steady, a small nod' } },
  { namn: '08-tva', stil: INNE, vem: 'PRIYA', bild: KABIN_UTAN, rad: { text: 'Two.', satt: 'precise and kind' } },
  { namn: '09-tre', stil: INNE, vem: 'LENA', bild: KABIN_UTAN, rad: { text: 'Three!', satt: 'fast and excited' } },
  { namn: '10-fyra', stil: INNE, vem: 'MARCUS', bild: KABIN_UTAN, rad: { text: 'Four, baby!', satt: 'loud and warm, pointing at the camera' } },
  { namn: '11-fem', stil: INNE, vem: 'SAM', bild: KABIN_UTAN, rad: { text: 'Five.', satt: 'bright and curious' } },
  { namn: '12-sex', stil: INNE, vem: 'ELI', bild: `${KABIN}, he holds a small handheld camcorder at arm's length and films his own face`,
    rad: { text: 'And six. That\'s me. Behind the camera.', satt: 'quiet and wry, talking to the camcorder like a friend' } },
  { namn: '13-tom', sek: 5, av: 'TALLY',
    stil: TOM, bild: `an empty seat row inside ${RUM}: six plain grey seats with loose grey harness straps, one strap floating in the air, dim light, the monitors flicker`,
    video: 'The camera drifts very slowly across the empty cabin. A loose strap floats. The monitors flicker. The seats stay empty.',
    rad: { text: 'and the rest.', satt: 'a faint whisper from nowhere', viska: true } },
  { namn: '14-lena-storm', stil: INNE, vem: 'LENA',
    bild: `floating ${KABIN}, a waist-up portrait, a small round porthole in the white wall just behind her shoulder, she points back at it, through the porthole Saturn with a long bright white storm band across its northern half, she is inside the cabin in front of the wall`,
    rad: { text: "That's the storm. Biggest one in twenty years. And it's still growing.", satt: 'fast and excited, pointing at the window, then turning to the camera, eyes wide with wonder' } },
  { namn: '15-rostlinjen', stil: JORD, sek: 5,
    bild: 'a 2011 TV phone-vote call center at night, rows of young operators with telephone headsets at desks with landline phones and boxy monitors, a big wall screen shows Saturn',
    video: 'Operators answer ringing phones and type fast, the camera slowly tracks along the row of desks.',
    ljud: 'many telephones ringing, keyboards clicking, a busy murmur of voices, no clear words, no music' },
  { namn: '16-enceladus', stil: UTE, sek: 6,
    bild: 'a small white icy moon alone in pitch black space, a bright snowball sphere covered in fine cracks, filling the left half of the frame, backlit by the distant sun, tall glittering fountains of ice spray erupting from long blue cracks at its south pole, the bright plume fanning out into space',
    video: 'The fountains of ice spray rise slowly from the moon and glitter in the sunlight. Slow, silent.',
    ljud: 'a soft hiss of ice crystals on metal, a low rumble, no music, no speech' },
  { namn: '17-marcus', stil: INNE, vem: 'MARCUS',
    bild: 'alone in a tiny padded confession booth on the spaceship, a single soft lamp, dark behind, a tight head-and-shoulders portrait looking straight into the lens',
    rad: { text: 'Is it weird that I miss my dog breathing? Like, just the sound of it.', satt: 'quiet and vulnerable, looking down, then straight into the camera' } },
  { namn: '18-sam', stil: INNE, vem: 'SAM',
    bild: 'alone in a tiny padded confession booth on the spaceship, a single soft lamp, holding up the back of her hand with blue ink scribbles to the camera',
    rad: { text: 'Everybody keeps saying Tuesday. It was Tuesday yesterday.', satt: 'uneasy and frowning, holding up her hand, glancing over her shoulder' } },
  { namn: '19-hexagon', stil: UTE, sek: 7,
    bild: "looking down at the beige cloud bands of a gas giant from close above, the bands curving toward the horizon, a long bright white storm band of churning cumulus clouds stretching across the whole frame, the black sky of space at the top edge",
    video: 'The white storm clouds churn and boil slowly, the cloud bands drift, the camera glides slowly over them.',
    ljud: 'a deep low rumble and a faint radio ticking like a slow clock, no music, no speech' },
];

// ── hjälpare ──────────────────────────────────────────────────────────────────────────────────────────────
const langd = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
async function kor(host, g, namn) {
  const r = await fetch(host + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g, client_id: 'saturn' }) });
  const j = await r.json(); if (!j.prompt_id) throw new Error('ComfyUI: ' + JSON.stringify(j).slice(0, 2500));
  for (let i = 0; i < 10800; i++) {
    await new Promise((res) => setTimeout(res, 1000));
    const h = (await (await fetch(host + '/history/' + j.prompt_id)).json())[j.prompt_id];
    if (!h) { if (i % 60 === 59 && !(await fetch(host + '/system_stats').then((r) => r.ok, () => false))) throw new Error('ComfyUI svarar inte (minnet slut?) ' + namn); continue; }
    if (h.status?.status_str === 'error') throw new Error('körfel: ' + JSON.stringify(h.status.messages).slice(0, 2500));
    return Object.values(h.outputs);
  }
  throw new Error('timeout ' + namn);
}
const hamta = async (host, im) => Buffer.from(await (await fetch(`${host}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${im.type}`)).arrayBuffer());
const frigor = (host) => fetch(host + '/free', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {});
const ordLangd = (t) => { const n = t.split(/\s+/).length; return n <= 2 ? 'one word' : n <= 5 ? 'a few short words' : n <= 10 ? 'one short sentence' : 'a couple of sentences'; };

// tidslinjen för en tagning: 0,3 s tyst, repliken, 0,8 s efter; utan replik: sek
function tid(tg) {
  if (!tg.rad) return { fore: 0, sek: tg.sek };
  const d = langd(path.join(ROSTUT, tg.namn + '.wav'));
  const sek = Math.max(tg.sek || 0, 0.3 + d + 0.8);
  return { fore: tg.av ? Math.max(0.3, sek - d - 0.6) : 0.3, sek };
}
const bilder = (sek) => Math.round((sek * FPS) / 8) * 8 + 1;

// ── röster ───────────────────────────────────────────────────────────────────────────────────────────────
function roster(valda, om) {
  fs.mkdirSync(ROSTUT, { recursive: true });
  const jobb = valda.filter((tg) => tg.rad && (om || !fs.existsSync(path.join(ROSTUT, tg.namn + '.wav'))))
    .map((tg) => ({ id: tg.namn, rost: ROST[tg.vem || tg.av], text: tg.rad.text, temp: 0.6 }));
  if (om) for (const j of jobb) fs.rmSync(path.join(ROSTUT, j.id + '.wav'), { force: true });
  if (!jobb.length) return console.log('alla röster finns');
  const fil = path.join(UT, 'rost-jobb.json'); fs.writeFileSync(fil, JSON.stringify(jobb, null, 1));
  execFileSync(VENV, [ORPHEUS, fil, ROSTUT], { stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' } });
}

// ── stillbilder (Z-Image Turbo, ComfyUI 8188) ─────────────────────────────────────────────────────────────
function stillText(tg) {
  if (!tg.vem) return `${tg.stil}. ${tg.bild}. ${INGEN_TEXT}`;
  return `${tg.stil}. ${FIG[tg.vem]}, ${tg.bild}. Medium close-up, face clearly visible, mouth closed, eyes open, a neutral expression. ${INGEN_TEXT}`;
}
async function bild(tg, seed) {
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'z_image_turbo_bf16.safetensors', weight_dtype: 'fp8_e4m3fn' } },
    3: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['1', 0], shift: 3 } },
    4: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'lumina2', device: 'default' } },
    5: { class_type: 'VAELoader', inputs: { vae_name: 'ae.safetensors' } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['4', 0], text: stillText(tg) } },
    7: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['6', 0] } },
    8: { class_type: 'EmptySD3LatentImage', inputs: { width: W, height: H, batch_size: 1 } },
    9: { class_type: 'KSampler', inputs: { model: ['3', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['8', 0], seed, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } },
    10: { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['5', 0] } },
    11: { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: 'saturn/prov-' + tg.namn } },
  };
  const ut = await kor(H88, g, tg.namn);
  fs.writeFileSync(path.join(UT, tg.namn + '.png'), await hamta(H88, ut.flatMap((o) => o.images || [])[0]));
}

// ── video (LTX-2.5, ComfyUI 8189) ─────────────────────────────────────────────────────────────────────────
function videoText(tg) {
  if (!tg.vem) return `${tg.stil}. ${tg.bild}. ${tg.video}${tg.rad ? ' The room stays empty and still.' : ''} Sound: ${tg.ljud || 'silence'}. ${INGEN_TEXT}.`;
  const v = tg.vem, n = NAMN[v], h = HAN[v];
  return `${tg.stil}. ${FIG[v]}, ${tg.bild}. ${n} speaks ${tg.rad.satt}, ${ordLangd(tg.rad.text)}. ${h[0].toUpperCase() + h.slice(1)} moves the lips only while speaking, lips and jaw clearly in sync with every word, and keeps the mouth closed before and after. Natural blinking, small head and body movements, real emotion in the face. Static camera. ${INGEN_TEXT}.`;
}
async function video(tg, seed) {
  const { fore, sek } = tid(tg), n = bilder(sek), varA = (n - 1) / FPS;
  fs.mkdirSync(IN89, { recursive: true });
  const wav = path.join(IN89, 'saturn-' + tg.namn + '.wav');
  // låst röst: jämnstark och stark, annars rör munnen sig knappt (Jupiter 12-08). Utan replik: tyst ljud som LTX skriver över.
  if (tg.rad && tg.vem) ff('-i', path.join(ROSTUT, tg.namn + '.wav'), '-af', `adelay=${Math.round(fore * 1000)}:all=1,dynaudnorm=f=150:g=5:p=0.95,volume=1.5,alimiter=limit=0.95,apad,atrim=0:${varA.toFixed(3)}`, '-ar', '48000', '-ac', '2', wav);
  else ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', varA.toFixed(3), wav);
  fs.copyFileSync(path.join(UT, tg.namn + '.png'), path.join(IN89, 'saturn-' + tg.namn + '.png'));
  const lasRost = !!(tg.rad && tg.vem); // röst utan kropp (13-tom) läggs på i klippet; LTX gör rummets ljud
  const sig1 = '1.0, 0.99375, 0.9875, 0.98125, 0.975, 0.909375, 0.725, 0.421875, 0.0', sig2 = '0.85, 0.7250, 0.4219, 0.0';
  const NEG0 = 'cartoon, anime, 3d render, video game, blurry, low quality, frozen face, subtitles, text, watermark, logo, deformed face, extra fingers, morphing, music, camera in frame, camcorder, tripod, flag, patch, logo on clothes, person merging with window';
  const NEG = tg.vem === 'ELI' ? NEG0.replace('camera in frame, camcorder, tripod, ', '') : NEG0;
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'ltx-2.5-22b-distilled-transformer-comfy-int8-convrot.safetensors', weight_dtype: 'default' } },
    2: { class_type: 'CLIPLoader', inputs: { clip_name: 'gemma4-12b-with-proj-ltx-2.5-comfy-int8-convrot.safetensors', type: 'ltxv', device: 'default' } },
    3: { class_type: 'VAELoader', inputs: { vae_name: 'ltx-2.5-video-vae-bf16.safetensors' } },
    4: { class_type: 'VAELoader', inputs: { vae_name: 'ltx-2.5-audio-vae-bf16.safetensors' } },
    5: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: videoText(tg) } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: NEG } },
    7: { class_type: 'LTXVConditioning', inputs: { positive: ['5', 0], negative: ['6', 0], frame_rate: FPS } },
    8: { class_type: 'LoadImage', inputs: { image: 'saturn-' + tg.namn + '.png' } },
    9: { class_type: 'LTXVPreprocess', inputs: { image: ['8', 0], img_compression: 18 } },
    10: { class_type: 'LoadAudio', inputs: { audio: 'saturn-' + tg.namn + '.wav' } },
    11: { class_type: 'LTXVAudioVAEEncode', inputs: { audio: ['10', 0], audio_vae: ['4', 0] } },
    // mask 0 = rösten låst (munnen följer den), mask 1 = LTX gör ljudet själv efter prompten
    12: { class_type: 'SolidMask', inputs: { value: lasRost ? 0 : 1, width: W, height: H } },
    13: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['11', 0], mask: ['12', 0] } },
    14: { class_type: 'EmptyLTXVLatentVideo', inputs: { width: W / 2, height: H / 2, length: n, batch_size: 1 } },
    15: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['3', 0], image: ['9', 0], latent: ['14', 0], strength: 0.85, bypass: false } },
    16: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['15', 0], audio_latent: ['13', 0] } },
    17: { class_type: 'RandomNoise', inputs: { noise_seed: seed } },
    18: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler_ancestral' } },
    19: { class_type: 'ManualSigmas', inputs: { sigmas: sig1 } },
    20: { class_type: 'LTXVDualCFGGuider', inputs: { model: ['1', 0], positive: ['7', 0], negative: ['7', 1], video_cfg: 1, audio_cfg: 1 } },
    21: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['17', 0], guider: ['20', 0], sampler: ['18', 0], sigmas: ['19', 0], latent_image: ['16', 0] } },
    22: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['21', 0] } },
    23: { class_type: 'LatentUpscaleModelLoader', inputs: { model_name: 'ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors' } },
    24: { class_type: 'LTXVLatentUpsampler', inputs: { samples: ['22', 0], upscale_model: ['23', 0], vae: ['3', 0] } },
    25: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['3', 0], image: ['9', 0], latent: ['24', 0], strength: 1, bypass: false } },
    26: { class_type: 'SolidMask', inputs: { value: 0, width: W, height: H } },
    27: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['22', 1], mask: ['26', 0] } },
    28: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['25', 0], audio_latent: ['27', 0] } },
    29: { class_type: 'RandomNoise', inputs: { noise_seed: 42 } },
    30: { class_type: 'ManualSigmas', inputs: { sigmas: sig2 } },
    31: { class_type: 'LTXVDualCFGGuider', inputs: { model: ['1', 0], positive: ['7', 0], negative: ['7', 1], video_cfg: 1, audio_cfg: 1 } },
    32: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['29', 0], guider: ['31', 0], sampler: ['18', 0], sigmas: ['30', 0], latent_image: ['28', 0] } },
    33: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['32', 0] } },
    34: { class_type: 'VAEDecodeTiled', inputs: { samples: ['33', 0], vae: ['3', 0], tile_size: 512, overlap: 64, temporal_size: 64, temporal_overlap: 16 } },
    35: { class_type: 'SaveImage', inputs: { images: ['34', 0], filename_prefix: 'saturn25/' + tg.namn } },
    36: { class_type: 'LTXVAudioVAEDecode', inputs: { samples: ['33', 1], audio_vae: ['4', 0] } },
    37: { class_type: 'SaveAudio', inputs: { audio: ['36', 0], filename_prefix: 'saturn25/' + tg.namn + '-ljud' } },
  };
  console.log(videoText(tg));
  const ut = await kor(H89, g, tg.namn);
  const ims = ut.flatMap((o) => o.images || []), ljud = ut.flatMap((o) => o.audio || []);
  const dir = path.join(UT, tg.namn + '-bilder'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (let i = 0; i < ims.length; i++) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), await hamta(H89, ims[i]));
  if (ljud[0]) fs.writeFileSync(path.join(UT, tg.namn + '-ltx.flac'), await hamta(H89, ljud[0]));
}

// ── läppsynk ─────────────────────────────────────────────────────────────────────────────────────────────
// LTX rör munnen efter sitt eget avkodade ljud (<namn>-ltx.flac), och det ligger inte exakt där vi lade rösten:
// i provet 13 dec låg det 20–60 ms före den rena rösten i klippet (Carl: «ljudet är lite mini mini off»).
// Mät förskjutningen med korskorrelation av energikurvorna (10 ms-steg) och flytta rösten dit.
function energi(fil, extraAf) {
  const af = ['aformat=channel_layouts=mono', extraAf].filter(Boolean).join(',');
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', fil, '-af', af, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2), h = 80, n = Math.floor(x.length / h), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < h; j++) s += x[i * h + j] ** 2; e[i] = Math.sqrt(s / h); }
  const m = e.reduce((a, b) => a + b, 0) / (n || 1); return e.map((v) => v - m);
}
// ms som LTX-ljudet ligger efter rösten (negativt = före). 0 om det inte går att mäta säkert.
function lappsynk(tg, foreMs) {
  const ltx = path.join(UT, tg.namn + '-ltx.flac'); if (!fs.existsSync(ltx)) return 0;
  const a = energi(ltx), b = energi(path.join(ROSTUT, tg.namn + '.wav'), `adelay=${foreMs}:all=1`);
  const m = Math.min(a.length, b.length); let bast = 0, bastV = -Infinity, na = 0, nb = 0;
  for (let i = 0; i < m; i++) { na += a[i] ** 2; nb += b[i] ** 2; }
  for (let k = -15; k <= 15; k++) {
    let s = 0; for (let j = Math.max(0, -k); j < m - Math.max(0, k); j++) s += a[j + k] * b[j];
    if (s > bastV) { bastV = s; bast = k; }
  }
  const korr = bastV / Math.sqrt(na * nb || 1);
  return korr > 0.6 ? bast * 10 : 0;
}

// ── klipp ────────────────────────────────────────────────────────────────────────────────────────────────
// Ljudet: repliken (ren Orpheus-röst; i lur = radiofilter, viskning = tyst med eko) ovanpå LTX:s eget ljud.
function klipp(tg) {
  const dir = path.join(UT, tg.namn + '-bilder'); if (!fs.existsSync(dir)) return false;
  const { fore } = tg.rad ? tid(tg) : { fore: 0 }, n = fs.readdirSync(dir).length, sek = n / FPS;
  const inn = ['-framerate', String(FPS), '-i', path.join(dir, '%04d.png')], fg = [], mix = [];
  const ltx = path.join(UT, tg.namn + '-ltx.flac');
  if (fs.existsSync(ltx) && !(tg.rad && tg.vem)) { inn.push('-i', ltx); fg.push(`[${inn.filter((x) => x === '-i').length - 1}:a]aformat=channel_layouts=stereo,volume=0.9[l]`); mix.push('[l]'); }
  if (tg.rad) {
    inn.push('-i', path.join(ROSTUT, tg.namn + '.wav')); const i = inn.filter((x) => x === '-i').length - 1;
    const fx = tg.rad.radio ? 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.1:ratio=6,volume=1.6'
      : tg.rad.viska ? 'volume=0.55,aecho=0.8:0.7:120|260:0.35|0.2,lowpass=f=5000' : 'volume=1.2';
    // + rättning mätt direkt på munnen i bilden (tools/film/munsynk.py → tools/out/prov/munsynk.json; Carl 14 dec: «rösten
    // är off på hur munnen rör sig» – LTX-ljudet visade sig inte vara vad munnen följer i alla tagningar)
    const mun = fs.existsSync(path.join(UT, 'munsynk.json')) ? JSON.parse(fs.readFileSync(path.join(UT, 'munsynk.json'), 'utf8')) : {};
    const foreMs = Math.round(fore * 1000), synk = tg.vem ? lappsynk(tg, foreMs) + (mun[tg.namn] || 0) : 0;
    if (synk) console.log(`${tg.namn}: rösten flyttas ${synk > 0 ? '+' : ''}${synk} ms till munnen`);
    fg.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,${fx},adelay=${Math.max(0, foreMs + synk)}:all=1[r]`); mix.push('[r]');
  }
  // jämn ljudnivå mellan tagningarna (provet 13 dec: -15 till -49 LUFS): repliker -19, miljöljud -26
  const niva = tg.rad && tg.vem ? -19 : -26;
  const ljud = mix.length ? `${fg.join(';')};${mix.join('')}amix=inputs=${mix.length}:normalize=0,apad,atrim=0:${sek.toFixed(3)},loudnorm=I=${niva}:TP=-2:LRA=11,aresample=48000,apad,atrim=0:${sek.toFixed(3)}[a]` : `anullsrc=r=48000:cl=stereo,atrim=0:${sek.toFixed(3)}[a]`;
  ff(...inn, '-filter_complex', ljud, '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-r', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', path.join(UT, tg.namn + '.mp4'));
  return true;
}
// hela provet: tagningarna efter varandra med 6 bilders svart mellan, och en lätt bandkänsla (brus, lite färgskift)
function helaProvet() {
  const klara = TAGNINGAR.map((tg) => path.join(UT, tg.namn + '.mp4')).filter((f) => fs.existsSync(f));
  if (!klara.length) return console.log('inga klipp än');
  const fg = klara.map((_, i) => `[${i}:v]fps=${FPS},format=yuv420p,fade=t=in:st=0:d=0.12[v${i}];[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo[a${i}]`).join(';')
    + ';' + klara.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${klara.length}:v=1:a=1[v][a];[v]noise=alls=7:allf=t,eq=saturation=0.92:contrast=1.04[vut]`;
  ff(...klara.flatMap((f) => ['-i', f]), '-filter_complex', fg, '-map', '[vut]', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(UT, 'prov.mp4'));
  console.log('prov.mp4', klara.length, 'tagningar,', langd(path.join(UT, 'prov.mp4')).toFixed(1), 's');
}

// ── körning ──────────────────────────────────────────────────────────────────────────────────────────────
const arg = process.argv.slice(2), steg = arg[0], om = arg.includes('--om');
const seed = arg.includes('--seed') ? +arg[arg.indexOf('--seed') + 1] : 2011;
const namn = arg.slice(1).filter((a, i, l) => !a.startsWith('--') && l[i - 1] !== '--seed');
const valda = TAGNINGAR.filter((tg) => !namn.length || namn.some((n) => tg.namn.includes(n)));
fs.mkdirSync(UT, { recursive: true });
if (steg === 'rost') roster(valda, om);
else if (steg === 'bild') {
  for (const tg of valda) {
    if (!om && fs.existsSync(path.join(UT, tg.namn + '.png'))) { console.log(tg.namn, 'bild finns'); continue; }
    const t0 = Date.now(); await bild(tg, seed); console.log(tg.namn, 'bild', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  await frigor(H88);
} else if (steg === 'video') {
  for (const tg of valda) {
    if (!om && fs.existsSync(path.join(UT, tg.namn + '.mp4'))) { console.log(tg.namn, 'film finns'); continue; }
    const t0 = Date.now(); await video(tg, seed); klipp(tg); console.log(tg.namn, 'video', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    await frigor(H89); await new Promise((r) => setTimeout(r, 3000));
  }
  helaProvet();
} else if (steg === 'klipp') { for (const tg of valda) klipp(tg); helaProvet(); }
else if (steg === 'lista') for (const tg of TAGNINGAR) console.log(tg.namn.padEnd(16), tg.rad ? `${tg.vem || tg.av}: ${tg.rad.text}` : `(${tg.sek} s, ljud av LTX)`);
else console.log('node tools/film/prov.mjs rost|bild|video|klipp|lista [namn…] [--om] [--seed N]');
