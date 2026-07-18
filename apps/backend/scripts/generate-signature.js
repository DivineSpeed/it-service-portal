/**
 * generate-signature.js — deterministic, per-user "signature-looking"
 * PNG generation for seed data.
 *
 * Same username always produces the same image at the same object-storage
 * key, so re-seeding never leaks a fresh orphaned object (the previous
 * approach uploaded a shared placeholder under a brand-new random UUID every
 * single seed run), and a coworker's totally empty environment gets a
 * distinct, believable-looking signature for every mock account with zero
 * manual drawing required.
 *
 * The generated filename still has to satisfy signatures.service.js's
 * FILENAME_PATTERN (a real UUID + .png) — these seeded signatures are real
 * `User.signatureImage` values, so if a mock account is ever used to submit
 * or approve something for real, `snapshotUserSignature()` must be able to
 * `copyObject()` it just like any hand-drawn one.
 */

import crypto from 'crypto';
import puppeteer from 'puppeteer';

const CANVAS_WIDTH = 380;
const CANVAS_HEIGHT = 150;

/** Deterministic pseudo-UUID (matches signatures.service.js's UUID shape) derived from a seed string. */
export function deterministicSignatureFilename(seed) {
  const hex = crypto.createHash('md5').update(`seed-signature:${seed}`).digest('hex');
  const uuid = [
    hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32),
  ].join('-');
  return `${uuid}.png`;
}

function hashSeed(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  return hash >>> 0;
}

function mulberry32(seed) {
  let state = seed;
  return function next() {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds 1-2 stroke paths (arrays of {x,y}), unique per seed string. Each
 * stroke is a damped random walk (not a clean sine wave — that reads as a
 * mathematical curve, not a scribble) with occasional small loops thrown in,
 * the way a cursive "l"/"h"/"e" loops back on itself.
 */
function buildStrokes(seedStr) {
  const rand = mulberry32(hashSeed(seedStr));
  const strokes = [];
  const numStrokes = 1 + Math.floor(rand() * 2);
  const strokeSpan = (CANVAS_WIDTH - 50) / numStrokes;
  let cursorX = 25;

  for (let s = 0; s < numStrokes; s++) {
    const points = [];
    let x = cursorX;
    let y = CANVAS_HEIGHT / 2 + (rand() - 0.5) * 16;
    let velocity = 0;
    const steps = 22 + Math.floor(rand() * 16);
    const stepLen = (strokeSpan - 10) / steps;

    for (let i = 0; i < steps; i++) {
      velocity += (rand() - 0.5) * 9;
      velocity = Math.max(-9, Math.min(9, velocity));
      y = Math.max(24, Math.min(CANVAS_HEIGHT - 24, y + velocity));
      x += stepLen * (0.7 + rand() * 0.6);
      points.push({ x, y });

      // Occasional small loop — a cursive-letter flourish, not just a wiggle.
      if (rand() < 0.16 && i < steps - 3) {
        const loopRadius = 9 + rand() * 9;
        const loopDir = rand() < 0.5 ? 1 : -1;
        points.push({ x: x + loopRadius * 0.5, y: y - loopDir * loopRadius });
        points.push({ x: x - loopRadius * 0.15, y: y - loopDir * loopRadius * 1.7 });
        points.push({ x: x + loopRadius * 0.3, y: y - loopDir * loopRadius * 0.6 });
      }
    }

    strokes.push(points);
    cursorX += strokeSpan;
  }

  return strokes;
}

/** @param {{x:number,y:number}[][]} strokes @param {number} w @param {number} h */
function drawStrokesOnCanvas(strokes, w, h) {
  // Runs inside the Puppeteer page — no access to the outer module scope.
  const canvas = document.getElementById('signature-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0d1b2a';

  for (const points of strokes) {
    // Natural pen-pressure variation: draw short segments through smoothed
    // midpoints with a slightly wandering width, instead of one flat weight.
    for (let i = 0; i < points.length - 2; i++) {
      const t = i / points.length;
      ctx.lineWidth = 2.1 + Math.sin(t * 9) * 0.6 + 0.3;
      const from = i === 0 ? points[0] : {
        x: (points[i].x + points[i - 1].x) / 2,
        y: (points[i].y + points[i - 1].y) / 2,
      };
      const to = {
        x: (points[i].x + points[i + 1].x) / 2,
        y: (points[i].y + points[i + 1].y) / 2,
      };
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(points[i].x, points[i].y, to.x, to.y);
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/png');
}

/**
 * One shared headless page renders every signature (cheap redraw + extract
 * per call) instead of paying a fresh browser launch per user. Puppeteer
 * only actually launches on the first `generate()` call — a seed run where
 * every account already has a real signature never pays this cost at all.
 */
export function createSeedSignatureGenerator() {
  let browserPromise = null;
  let pagePromise = null;

  async function getPage() {
    if (!browserPromise) browserPromise = puppeteer.launch({ headless: true });
    if (!pagePromise) {
      pagePromise = browserPromise.then(async (browser) => {
        const page = await browser.newPage();
        await page.setViewport({ width: CANVAS_WIDTH, height: CANVAS_HEIGHT });
        await page.setContent(
          `<!DOCTYPE html><html><body style="margin:0">`
          + `<canvas id="signature-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>`
          + `</body></html>`,
        );
        return page;
      });
    }
    return pagePromise;
  }

  /** @returns {Promise<Buffer>} a PNG buffer, deterministic for a given seed string */
  async function generate(seedStr) {
    const page = await getPage();
    const strokes = buildStrokes(seedStr);
    const dataUrl = await page.evaluate(drawStrokesOnCanvas, strokes, CANVAS_WIDTH, CANVAS_HEIGHT);
    return Buffer.from(dataUrl.split(',')[1], 'base64');
  }

  async function close() {
    if (!browserPromise) return;
    const browser = await browserPromise;
    await browser.close();
  }

  return { generate, close };
}
