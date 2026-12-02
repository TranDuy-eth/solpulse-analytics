import { chromium } from 'playwright-core';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.DEMO_APP_URL || 'http://localhost:3000';
const ROOT_DIR = process.cwd();
const DEMO_DIR = path.join(ROOT_DIR, 'demo');
const TMP_DIR = path.join(DEMO_DIR, 'tmp');
const OUTPUT_MP4 = path.join(DEMO_DIR, 'solpulse-demo.mp4');

const SCENES = [
  {
    id: '01_intro',
    title: '01 · SolPulse — Solana Analytics, Data & Media Studio',
    narration:
      'Welcome to SolPulse, an editorial market intelligence and media publishing studio for Solana built on CoinGecko data and Solana Mainnet RPC. Raw market tables do not tell a story — writers and analysts need insight. SolPulse translates live sector flows, launchpad pool cohorts, and on-chain telemetry into publishable narratives and self-updating chart embeds.'
  },
  {
    id: '02_narratives',
    title: '02 · Narrative Rotation Radar & 7-Day Ecosystem Sparklines',
    narration:
      'Starting on the Narrative Rotation Radar, SolPulse compares twenty-four-hour momentum and capital turnover velocity across Real World Assets, DeFi, AI Agents, DePIN, and Solana Memes. An automated Editorial Market Thesis explains where capital is rotating right now, paired with live Solana Mainnet TPS and seven-day sparklines for top ecosystem tokens.'
  },
  {
    id: '03_survival',
    title: '03 · Launchpad & DEX Liquidity Survival Study',
    narration:
      'Next is the Launchpad Survival Study. SolPulse samples dozens of newly launched and trending Solana pools across PumpSwap, Raydium, Meteora, and Orca from CoinGecko Onchain. It tracks what percentage of launches retain twenty-five thousand and one hundred thousand dollars in reserve liquidity across age cohorts, revealing where liquidity actually sticks.'
  },
  {
    id: '04_embed_studio',
    title: '04 · Live Chart Embed Studio for Newsletters & Blogs',
    narration:
      'Writers can click any token to open the Live Embed Studio. Here you can search any Solana mint, toggle Dark Editorial or Light Paper themes, customize liquidity and holder counters, preview the self-updating CoinGecko OHLCV iframe live, and copy a single drop-in HTML embed snippet for Substack, Mirror, or Ghost.'
  },
  {
    id: '05_digest_blink',
    title: '05 · Daily Media Digest, Proof-of-Publish & Solana Blink',
    narration:
      'Finally, the Media Digest tab compiles daily numbers into a ready-to-post five-tweet X thread and Markdown brief. Creators can timestamp the SHA-256 digest hash on Solana via Memo Proof-of-Publish, and share a live Solana Actions version two Blink so readers can bookmark or tip straight from their feed.'
  },
  {
    id: '06_wrapup',
    title: '06 · CoinGecko Pro/Public Architecture & Open Source',
    narration:
      'SolPulse supports CoinGecko Analyst, Pro, Demo, and public endpoints with server-side key isolation and clean Next.js deployment. Turn CoinGecko data into stories readers share with SolPulse.'
  }
];

function ensureCleanTmp() {
  fs.mkdirSync(DEMO_DIR, { recursive: true });
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
}

function generateSceneWav(scene) {
  const wavPath = path.join(TMP_DIR, `${scene.id}.wav`);
  const textEscaped = scene.narration.replace(/'/g, "''");
  const wavEscaped = wavPath.replace(/'/g, "''");
  const psScript = `
    Add-Type -AssemblyName System.Speech
    $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $voices = $synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }
    if ($voices -contains 'Microsoft Zira Desktop') {
      $synth.SelectVoice('Microsoft Zira Desktop')
    } elseif ($voices -contains 'Microsoft David Desktop') {
      $synth.SelectVoice('Microsoft David Desktop')
    }
    $synth.Rate = 0
    $synth.Volume = 100
    $synth.SetOutputToWaveFile('${wavEscaped}')
    $synth.Speak('${textEscaped}')
    $synth.Dispose()
  `;
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
  return wavPath;
}

function getDurationSeconds(filePath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath
    ],
    { encoding: 'utf8' }
  ).trim();
  return parseFloat(out);
}

function buildSilenceWav(durationSec, outPath) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=r=22050:cl=mono',
      '-t',
      durationSec.toFixed(3),
      '-acodec',
      'pcm_s16le',
      outPath
    ],
    { stdio: 'pipe' }
  );
}

function concatAudioWithPauses(wavInfos) {
  const pauseSec = 0.65;
  const pausePath = path.join(TMP_DIR, 'pause.wav');
  buildSilenceWav(pauseSec, pausePath);

  const listPath = path.join(TMP_DIR, 'audio_list.txt');
  const lines = [];
  let cursor = 0;
  const timeline = [];

  wavInfos.forEach((info, idx) => {
    const start = cursor;
    lines.push(`file '${info.wavPath.replace(/\\/g, '/')}'`);
    cursor += info.duration;
    if (idx < wavInfos.length - 1) {
      lines.push(`file '${pausePath.replace(/\\/g, '/')}'`);
      cursor += pauseSec;
    }
    timeline.push({ ...info, startSec: start, endSec: cursor });
  });

  fs.writeFileSync(listPath, lines.join('\n'), 'utf8');
  const masterWav = path.join(TMP_DIR, 'narration.wav');
  execFileSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', masterWav],
    { stdio: 'pipe' }
  );
  return { masterWav, timeline, totalDuration: cursor };
}

function writeSrtFile(timeline) {
  const srtPath = path.join(TMP_DIR, 'chapters.srt');
  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };
  const blocks = timeline.map(
    (item, idx) =>
      `${idx + 1}\n${formatTime(item.startSec)} --> ${formatTime(item.endSec)}\n${item.title}\n`
  );
  fs.writeFileSync(srtPath, blocks.join('\n'), 'utf8');
  return srtPath;
}

async function prewarmEndpoints() {
  console.log('Pre-warming SolPulse API cache...');
  const endpoints = [
    '/api/narratives',
    '/api/survival',
    '/api/telemetry',
    '/api/digest',
    '/api/embed-token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    '/api/embed-token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    '/api/actions/digest'
  ];
  await Promise.all(endpoints.map((ep) => fetch(`${APP_URL}${ep}`).catch(() => null)));
}

async function smoothScroll(page, targetY, durationMs = 1300) {
  await page.evaluate(
    async ({ y, ms }) => {
      const startY = window.scrollY;
      const diff = y - startY;
      const startTime = performance.now();
      await new Promise((resolve) => {
        function step(now) {
          const p = Math.min(1, (now - startTime) / ms);
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          window.scrollTo(0, startY + diff * eased);
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      });
    },
    { y: targetY, ms: durationMs }
  );
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function holdUntil(startMs, targetEndSec) {
  const elapsedSec = (Date.now() - startMs) / 1000;
  const remainingMs = Math.max(0, (targetEndSec - elapsedSec) * 1000);
  if (remainingMs > 0) await sleep(remainingMs);
}

async function main() {
  ensureCleanTmp();
  await prewarmEndpoints();

  console.log('Generating TTS narration clips...');
  const wavInfos = SCENES.map((scene) => {
    const wavPath = generateSceneWav(scene);
    const duration = getDurationSeconds(wavPath);
    console.log(`  - ${scene.id}: ${duration.toFixed(2)}s`);
    return { ...scene, wavPath, duration };
  });

  const { masterWav, timeline, totalDuration } = concatAudioWithPauses(wavInfos);
  console.log(`Total narration duration: ${totalDuration.toFixed(2)}s`);
  if (totalDuration >= 178) {
    throw new Error(`Narration too long (${totalDuration.toFixed(2)}s >= 178s)`);
  }

  const srtPath = writeSrtFile(timeline);
  console.log('Launching Playwright Chrome (1920x1080) to record demo...');

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: TMP_DIR, size: { width: 1920, height: 1080 } }
  });

  const page = await context.newPage();
  const video = page.video();

  await page.goto(APP_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Automated Editorial Market Thesis', { timeout: 25000 });
  await sleep(1000);

  const recordingStartMs = Date.now();

  // Scene 1: Intro & Editorial Thesis
  await smoothScroll(page, 140, 1200);
  await holdUntil(recordingStartMs, timeline[0].endSec);

  // Scene 2: Narrative Rotation Charts & 7d Sparklines
  await smoothScroll(page, 540, 1800);
  await sleep(5000);
  await smoothScroll(page, 1180, 1800);
  await sleep(4500);
  await smoothScroll(page, 0, 1000);
  await holdUntil(recordingStartMs, timeline[1].endSec);

  // Scene 3: Launchpad Survival Study
  await page.click('[data-tab="survival"]');
  await page.waitForSelector('text=Cohort Findings', { timeout: 15000 });
  await sleep(2200);
  await smoothScroll(page, 480, 1800);
  await sleep(4500);
  await smoothScroll(page, 1020, 1600);
  await sleep(3000);
  await smoothScroll(page, 0, 900);
  await holdUntil(recordingStartMs, timeline[2].endSec);

  // Scene 4: Live Embed Studio
  await page.click('[data-tab="embed"]');
  await page.waitForSelector('text=Live Newsletter Iframe Preview', { timeout: 15000 });
  await sleep(3000);
  await page.click('[data-embed-preset="BONK"]');
  await sleep(3000);
  await page.click('[data-theme-btn="light"]');
  await sleep(3500);
  await page.click('[data-theme-btn="dark"]');
  await holdUntil(recordingStartMs, timeline[3].endSec);

  // Scene 5: Daily Media Digest, Proof-of-Publish & Blink
  await page.click('[data-tab="digest"]');
  await page.waitForSelector('text=Ready-to-Post X (Twitter) Thread', { timeout: 15000 });
  await sleep(2800);
  const jsonBtn = page.getByRole('button', { name: /Inspect JSON/i });
  if ((await jsonBtn.count()) > 0) await jsonBtn.click();
  await smoothScroll(page, 320, 1500);
  await holdUntil(recordingStartMs, timeline[4].endSec);

  // Scene 6: Wrap-up on Narrative Radar
  await page.click('[data-tab="narratives"]');
  await smoothScroll(page, 0, 700);
  await holdUntil(recordingStartMs, timeline[5].endSec + 1.2);

  await context.close();
  const rawWebm = await video.path();
  await browser.close();

  const escapedSrt = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const subtitleFilter = `subtitles='${escapedSrt}':force_style='FontName=Arial,FontSize=15,PrimaryColour=&H00F1F5F9,BackColour=&H99080C14,BorderStyle=3,Outline=1,Shadow=0,MarginV=22,Alignment=2'`;

  const ffmpegArgs = [
    '-y',
    '-i',
    rawWebm,
    '-i',
    masterWav,
    '-filter_complex',
    `[0:v]scale=1920:1080:flags=lanczos,${subtitleFilter}[v];[1:a]loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-crf',
    '20',
    '-preset',
    'medium',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-shortest',
    '-movflags',
    '+faststart',
    OUTPUT_MP4
  ];

  console.log('Encoding final 1080p MP4 with ffmpeg...');
  const res = spawnSync('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
  if (res.status !== 0) throw new Error(`ffmpeg exited with ${res.status}`);

  const finalDuration = getDurationSeconds(OUTPUT_MP4);
  console.log(`DONE! Final video: ${OUTPUT_MP4} (${finalDuration.toFixed(2)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
