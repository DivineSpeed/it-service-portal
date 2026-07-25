/**
 * generate-signature.js — deterministic, per-user "signature-looking" PNG
 * generation for seed data, uploaded via the real `POST /signatures` API
 * (see scripts/seed/seed-signatures.js) instead of writing directly to object
 * storage — same reason every other seed step moved off direct-DB writes:
 * it goes through the exact same validation/storage code a real hand-drawn
 * signature would, and the server (not this script) picks the filename.
 *
 * The generated image is deterministic per username (same input always
 * produces the same-looking scribble) purely so a fresh environment looks
 * consistent across re-runs — this script only ever calls it for an account
 * that doesn't already have a signature, so the orphaned-object question
 * that matters for a real user *redrawing* theirs doesn't apply here.
 *
 * A single seed drives everything about the result — which of 4 archetypes
 * is used, its scale/slant/start position, ink color and stroke weight —
 * so different usernames produce genuinely different-looking signatures,
 * not just the same shape with different wiggle counts.
 */

import puppeteer from 'puppeteer';

const CANVAS_WIDTH = 380;
const CANVAS_HEIGHT = 150;

const INK_COLORS = ['#0d1b2a', '#141414', '#1a2744', '#241a05', '#0b2b26'];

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
 * One rhythmic cursive "letter" appended to `points` (mutated in place),
 * shared across archetypes. Returns the new cursor x.
 */
function addCursiveRun(rand, points, x, baseline, scaleY, numLetters) {
  for (let i = 0; i < numLetters; i++) {
    const glyphType = rand();
    const height = -(10 + rand() * 18) * scaleY;
    const width = 6 + rand() * 8;

    if (glyphType < 0.35) {
      // "e" / "l" style loop: forward-up, pull back-up, forward-down
      x += width * 0.8; points.push({ x, y: baseline + height * 0.7 });
      x += -width * 0.4; points.push({ x, y: baseline + height });
      x += width * 0.8; points.push({ x, y: baseline });
    } else if (glyphType < 0.7) {
      // "i" / "t" style spike: sharp up, sharp down
      x += width * 0.6; points.push({ x, y: baseline + height });
      x += width * 0.2; points.push({ x, y: baseline });
    } else {
      // "m" / "n" style hump: up, rounded over, down
      x += width * 0.4; points.push({ x, y: baseline + height * 0.6 });
      x += width * 0.6; points.push({ x, y: baseline });
    }
  }
  return x;
}

function buildCapitalFlourish(rand, points, x, baseline, scaleY) {
  const capHeight = -(35 + rand() * 25) * scaleY;
  const capWidth = 10 + rand() * 15;

  points.push({ x, y: baseline });
  x += capWidth * 0.5; points.push({ x, y: baseline + capHeight });
  if (rand() > 0.3) {
    x += -capWidth * 0.3; points.push({ x, y: baseline + capHeight * 0.8 });
  }
  x += capWidth * 0.8; points.push({ x, y: baseline + capHeight * 0.2 });
  x += capWidth * 0.5; points.push({ x, y: baseline });
  return x;
}

function buildBigLoopFlourish(rand, x, baseline, scaleY) {
  const points = [];
  const loopHeight = -(45 + rand() * 30) * scaleY;
  const loopWidth = 18 + rand() * 14;

  points.push({ x, y: baseline });
  x += loopWidth * 0.6; points.push({ x, y: baseline + loopHeight });
  x += -loopWidth * 0.35; points.push({ x, y: baseline + loopHeight * 0.55 });
  x += loopWidth * 0.75; points.push({ x, y: baseline + loopHeight * 0.1 });
  x += loopWidth * 0.3; points.push({ x, y: baseline });

  x = addCursiveRun(rand, points, x, baseline, scaleY, 3 + Math.floor(rand() * 3));
  return { points, endX: x };
}

function buildTwinWords(rand, x, baseline, scaleY) {
  const strokes = [];
  let endX = x;

  for (let w = 0; w < 2; w++) {
    const wordBaseline = baseline + (rand() - 0.5) * 12;
    const points = [];
    let wx = endX;
    wx = buildCapitalFlourish(rand, points, wx, wordBaseline, scaleY * (0.7 + rand() * 0.5));
    wx = addCursiveRun(rand, points, wx, wordBaseline, scaleY, 3 + Math.floor(rand() * 5));
    strokes.push(points);
    endX = wx + 18 + rand() * 22;
  }

  return { strokes, endX: endX - (18 + rand() * 22) };
}

function buildCompactInitials(rand, x, baseline, scaleY) {
  const strokes = [];
  let cx = x;
  const numInitials = 2 + Math.floor(rand() * 2);

  for (let i = 0; i < numInitials; i++) {
    const points = [];
    const height = -(28 + rand() * 20) * scaleY;
    points.push({ x: cx, y: baseline + 6 });
    cx += 6 + rand() * 4; points.push({ x: cx, y: baseline + height });
    if (rand() > 0.5) {
      cx += 4 + rand() * 4; points.push({ x: cx, y: baseline + height * 0.4 });
    }
    strokes.push(points);
    cx += 10 + rand() * 10;
  }

  // Short trailing surname scrawl after the initials.
  const tail = [];
  cx = buildCapitalFlourish(rand, tail, cx, baseline, scaleY * 0.7);
  cx = addCursiveRun(rand, tail, cx, baseline, scaleY * 0.8, 3 + Math.floor(rand() * 4));
  strokes.push(tail);

  return { strokes, endX: cx };
}

function buildLongFlatScrawl(rand, x, baseline, scaleY) {
  const points = [];
  let cx = x;
  const tickHeight = -(14 + rand() * 10) * scaleY;
  points.push({ x: cx, y: baseline });
  cx += 6; points.push({ x: cx, y: baseline + tickHeight });
  cx += 6; points.push({ x: cx, y: baseline });

  cx = addCursiveRun(rand, points, cx, baseline, scaleY * 0.55, 9 + Math.floor(rand() * 6));
  return { points, endX: cx };
}

/**
 * Picks one of 4 distinct archetypes from the seed and derives the shared
 * "handwriting knobs" (start position, vertical scale, slant, ink color) so
 * two different usernames land on genuinely different-looking results, not
 * just the same silhouette with different wiggle counts.
 */
function buildSignature(seedStr) {
  const rand = mulberry32(hashSeed(seedStr));
  const archetype = Math.floor(rand() * 4);
  const startX = 20 + rand() * 40;
  const scaleY = 0.75 + rand() * 0.6;
  const slant = -0.05 + rand() * 0.35;
  const baseline = CANVAS_HEIGHT / 2 + (rand() - 0.5) * 30;
  const color = INK_COLORS[Math.floor(rand() * INK_COLORS.length)];
  const baseWidth = 1.5 + rand() * 1.0;

  let mainStrokes;
  let endX;
  if (archetype === 0) {
    const r = buildBigLoopFlourish(rand, startX, baseline, scaleY);
    mainStrokes = [r.points]; endX = r.endX;
  } else if (archetype === 1) {
    const r = buildTwinWords(rand, startX, baseline, scaleY);
    mainStrokes = r.strokes; endX = r.endX;
  } else if (archetype === 2) {
    const r = buildCompactInitials(rand, startX, baseline, scaleY);
    mainStrokes = r.strokes; endX = r.endX;
  } else {
    const r = buildLongFlatScrawl(rand, startX, baseline, scaleY);
    mainStrokes = [r.points]; endX = r.endX;
  }

  // Trailing underline flourish (always its own separate stroke/pen-lift).
  const underlineY = baseline + 25 + rand() * 12;
  const underline = [
    { x: startX - 10, y: underlineY - 2 },
    { x: startX + (endX - startX) * 0.5, y: underlineY + (rand() - 0.5) * 8 },
    { x: endX + 10 + rand() * 10, y: underlineY - 4 - rand() * 5 },
  ];

  const shear = (pt) => ({ x: pt.x, y: pt.y + (pt.x - startX) * slant });
  const strokes = [...mainStrokes, underline].map((s) => s.map(shear));

  return { strokes, color, baseWidth };
}

/**
 * @param {{strokes:{x:number,y:number}[][], color:string, baseWidth:number}} signature
 * @param {number} w @param {number} h
 */
function drawSignatureOnCanvas(signature, w, h) {
  const canvas = document.getElementById('signature-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = signature.color;

  // Draws lines with variable thickness based on the stroke's direction
  function drawCalligraphic(points, baseWidth) {
    if (points.length < 2) return;

    for (let i = 0; i < points.length - 2; i++) {
      const p0 = i === 0 ? points[0] : {
        x: (points[i].x + points[i - 1].x) / 2,
        y: (points[i].y + points[i - 1].y) / 2,
      };
      const p1 = points[i];
      const p2 = {
        x: (points[i].x + points[i + 1].x) / 2,
        y: (points[i].y + points[i + 1].y) / 2,
      };

      // Calculate vertical direction (dy). Positive means moving down the page.
      const dy = p2.y - p0.y;

      // Simulate pen pressure: Downstrokes are thicker, upstrokes are thinner.
      // We clamp the modifier so it doesn't get excessively thick or invisible.
      const pressureModifier = Math.max(-1, Math.min(1.5, dy * 0.15));
      ctx.lineWidth = baseWidth + pressureModifier;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      ctx.stroke();
    }
  }

  // Last stroke is always the trailing underline flourish — drawn thinner.
  const underline = signature.strokes[signature.strokes.length - 1];
  for (let i = 0; i < signature.strokes.length - 1; i++) {
    drawCalligraphic(signature.strokes[i], signature.baseWidth);
  }
  drawCalligraphic(underline, signature.baseWidth * 0.8);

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
    // 'shell' launches chrome-headless-shell (no windowing/GPU compositor at
    // all) — 'true' still runs full Chrome's "new headless" mode, which can
    // flash a visible window on Windows despite being headless.
    if (!browserPromise) browserPromise = puppeteer.launch({ headless: 'shell' });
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

  /** @returns {Promise<string>} a `data:image/png;base64,...` URL, deterministic for a given seed string */
  async function generateDataUrl(seedStr) {
    const page = await getPage();
    const signature = buildSignature(seedStr);
    return page.evaluate(drawSignatureOnCanvas, signature, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  async function close() {
    if (!browserPromise) return;
    const browser = await browserPromise;
    await browser.close();
  }

  return { generateDataUrl, close };
}
