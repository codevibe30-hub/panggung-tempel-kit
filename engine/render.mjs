// Renderer chunk: node render.mjs <story.mjs> <fromFrame> <toFrame> <out.mp4>
// Frame digambar @napi-rs/canvas lalu dipipe raw PNG ke ffmpeg (libx264).
import { createCanvas } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { drawScene, sceneAt, totalDuration, W, H, FPS } from './engine.mjs';

const [storyPath, fromS, toS, out] = process.argv.slice(2);
const { SCENES } = await import(pathToFileURL(storyPath).href);
const total = Math.round(totalDuration(SCENES) * FPS);
const from = Math.max(0, parseInt(fromS || '0', 10));
const to = Math.min(total, parseInt(toS || String(total), 10));
if (process.argv.includes('--info')) { console.log(JSON.stringify({ totalFrames: total, duration: totalDuration(SCENES) })); process.exit(0); }

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS),
  '-i', '-', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = from; f < to; f++) {
  const t = f / FPS;
  const [scene, sceneT] = sceneAt(SCENES, t);
  drawScene(ctx, scene, t, sceneT);
  const buf = canvas.toBuffer('image/png');
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await new Promise((res, rej) => ff.on('close', code => code === 0 ? res() : rej(new Error('ffmpeg exit ' + code))));
console.log(`chunk ${from}-${to} -> ${out}`);
