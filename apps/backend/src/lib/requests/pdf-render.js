/**
 * pdf-render.js — renders a Request's frozen template + form data into an
 * archived PDF (Phase 6E), reusing the exact same rendering pieces the live
 * preview uses: `mergeFormDataIntoDoc()` + `renderTemplateHtml()` +
 * `buildApprovalTrailerHtml()`.
 *
 * Images (the letterhead logo, admin-uploaded template assets, signatures)
 * are referenced in the rendered HTML as relative `/api/v1/...` URLs, same
 * as the live app — but those routes require the `authenticate` cookie
 * middleware, which a headless Puppeteer page has no session for. Rather
 * than faking a cookie into Puppeteer, every such URL is resolved directly
 * against object storage (same process, no HTTP round-trip — the URL path
 * *is* the object-storage key with the `/api/v1/` prefix stripped) and
 * inlined as a base64 data URI before the HTML ever reaches Puppeteer.
 */

import puppeteer from 'puppeteer';
import { mergeFormDataIntoDoc } from './tiptap-template.js';
import { renderTemplateHtml } from './tiptap-render.js';
import { buildApprovalTrailerHtml } from './approval-trailer.js';
import { getObjectStream } from '../storage/object-storage.js';

const API_PREFIX = '/api/v1/';

// ─── Idle-timeout browser reuse ──────────────────────────────────────────────
// A fresh headless Chromium launch is the dominant cost of generating a PDF
// (multi-second cold start). Launch one lazily on first use, reuse it across
// every subsequent call (each call still gets its own `page`/tab, closed after
// use), and close it once nobody has generated a PDF for a while so it isn't
// held open forever. Every new generation resets the idle timer, so a burst
// of approvals shares one browser and a quiet period releases it.
const IDLE_TIMEOUT_MS = Number(process.env.PDF_BROWSER_IDLE_TIMEOUT_MS) || 20 * 60 * 1000;

let browserPromise = null;
let idleTimer = null;

function getBrowser() {
  if (!browserPromise) {
    // 'shell' launches chrome-headless-shell, a dedicated headless-only
    // binary with no windowing/GPU compositor at all — 'true' (Puppeteer's
    // "new headless" mode) still runs full Chrome and can flash a visible
    // window on Windows despite being headless.
    browserPromise = puppeteer.launch({ headless: 'shell' }).then((browser) => {
      // A crashed/manually-closed browser must not be reused — drop the
      // cached promise so the next call launches a fresh one.
      browser.once('disconnected', () => {
        clearTimeout(idleTimer);
        browserPromise = null;
      });
      return browser;
    });
  }
  return browserPromise;
}

function scheduleIdleClose() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    const promise = browserPromise;
    browserPromise = null;
    try {
      const browser = await promise;
      await browser.close();
    } catch {
      // Already closed/crashed — nothing left to clean up.
    }
  }, IDLE_TIMEOUT_MS);
  idleTimer.unref?.();
}

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

/** Replaces every internal `/api/v1/...` image src with an inlined base64
 * data URI, resolved directly from object storage. Unresolvable URLs (should
 * never happen for well-formed data, but images are free-form enough not to
 * assume) are left as-is rather than failing the whole PDF. */
async function inlineInternalImages(html) {
  const urls = new Set();
  for (const match of html.matchAll(/src="(\/api\/v1\/[^"]+)"/g)) urls.add(match[1]);

  const replacements = new Map();
  await Promise.all([...urls].map(async (url) => {
    try {
      const key = url.slice(API_PREFIX.length);
      const { stream, contentType } = await getObjectStream(key);
      const buffer = await streamToBuffer(stream);
      replacements.set(url, `data:${contentType ?? 'image/png'};base64,${buffer.toString('base64')}`);
    } catch {
      // Leave the original URL in place — it just won't render in the PDF.
    }
  }));

  return html.replace(/src="(\/api\/v1\/[^"]+)"/g, (full, url) => (
    replacements.has(url) ? `src="${replacements.get(url)}"` : full
  ));
}

// Adapted from DocumentPreview.css — same selectors/classes so the PDF is
// visually identical to the live preview.
//
// Width and vertical (top/bottom) spacing are handled by two *different*
// mechanisms on purpose:
//   - `.pdf-page`'s width (794px = A4 width at 96dpi) + horizontal padding
//     is a single continuous box the whole document flows through — that's
//     fine, since the box is the same width on every page regardless of
//     where a page break falls.
//   - Top/bottom spacing CANNOT come from that same div's padding — padding
//     on one continuous flow only bookends the very start/end of the whole
//     document, not the top/bottom of *each* printed page. A multi-page
//     request looked fine on page 1 (which got the padding) but had text
//     running edge-to-edge with no margin on every page after that — the
//     "not respecting the footer" bug. Real per-page top/bottom margin has
//     to come from Puppeteer's own native `page.pdf({margin})`, which the
//     browser's print engine repeats identically on every page (confirmed
//     empirically against this project's actual installed Puppeteer
//     version, not just assumed from docs — see pdf-render test notes).
//     Left/right margin stays 0 there, so the full 794px design width is
//     always available (matches the earlier width-squeeze fix).
const PDF_STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; }
  .pdf-page {
    width: 794px;
    padding: 0 56px;
    font-family: Georgia, "Times New Roman", Times, serif;
    font-size: 14px;
    line-height: 1.65;
    color: #1c1f26;
  }
  h1, h2, h3 {
    font-weight: 700; margin-top: 1.2em; margin-bottom: 0.4em;
    break-after: avoid-page; page-break-after: avoid;
  }
  h1:first-child, h2:first-child { margin-top: 0; }
  ul, ol { padding-left: 1.5em; margin: 0.5em 0; }
  li { margin-bottom: 0.2em; }
  ol { list-style-type: decimal; }
  ol ol { list-style-type: lower-alpha; }
  ol ol ol { list-style-type: lower-roman; }
  p, li { orphans: 2; widows: 2; }
  blockquote {
    margin: 0.8em 0; padding: 8px 14px; border-left: 3px solid #9aa1ad;
    background: #f4f5f7; color: #3d4250;
    break-inside: avoid; page-break-inside: avoid;
  }
  .variable-node {
    display: inline-block; min-width: 8ch; max-width: 100%;
    overflow-wrap: break-word; word-break: break-word; padding: 0 3px; color: #111827;
  }
  .variable-node--empty { color: #9199a8; font-style: italic; }
  .variable-node--text { min-width: 12ch; }
  .variable-node--number { min-width: 6ch; }
  .variable-node--date { min-width: 10ch; }
  .variable-node--dropdown { min-width: 14ch; }
  .variable-node--multiline { min-width: 20ch; }
  .variable-node--checkbox { min-width: 0; }
  .variable-node__signature { max-height: 48px; vertical-align: middle; }
  table { border-collapse: collapse; margin: 0.8em 0; width: 100%; table-layout: fixed; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  th, td { border: 1px solid #d9d9d9; padding: 6px 10px; }
  table.doc-table--borderless, table.doc-table--borderless th, table.doc-table--borderless td {
    border: none; background: transparent; vertical-align: top;
  }
  .doc-image { display: block; max-width: 100%; height: auto; border-radius: 2px; break-inside: avoid; }
  .doc-image--center { margin: 0 auto 12px; }
  .doc-image--left { float: left; margin: 4px 16px 12px 0; }
  .doc-image--right { float: right; margin: 4px 0 12px 16px; }
  .doc-image--full { width: 100%; margin: 0 0 12px; }
  .approval-trailer {
    margin-top: 32px; padding-top: 16px; border-top: 1px solid #9aa1ad;
    font-family: -apple-system, "Segoe UI", Helvetica, Arial, sans-serif;
  }
  .approval-trailer__title {
    font-weight: 600; font-size: 12px; text-transform: uppercase;
    letter-spacing: 0.06em; color: #4a5063; margin-bottom: 12px;
  }
  .approval-trailer__steps {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;
  }
  .approval-trailer__step {
    display: flex; flex-direction: column;
    border: 1px solid #9aa1ad; border-radius: 2px; background: #fff;
    overflow: hidden; break-inside: avoid; page-break-inside: avoid;
  }
  .approval-trailer__step--approved { border-width: 1.5px; border-color: #4a5063; }
  .approval-trailer__step--rejected, .approval-trailer__step--skipped { border-style: dashed; }
  .approval-trailer__role {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
    font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.03em;
    background: #eceff2; border-bottom: 1px solid #9aa1ad; padding: 6px 14px;
  }
  .approval-trailer__jobtitle {
    font-weight: 500; font-size: 10.5px; text-transform: none; letter-spacing: normal; color: #6b7280;
  }
  .approval-trailer__approver, .approval-trailer__status, .approval-trailer__date {
    font-size: 12.5px; color: #3d4250; padding: 0 14px;
  }
  .approval-trailer__approver {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
    margin-top: 8px; font-weight: 600;
  }
  .approval-trailer__cin {
    font-weight: 400; font-size: 11px; color: #8b93a3; font-variant-numeric: tabular-nums;
  }
  .approval-trailer__status { color: #6b7280; }
  .approval-trailer__date { color: #8b93a3; }
  .approval-trailer__signature {
    display: block; max-height: 48px; max-width: 160px; object-fit: contain; margin: 6px 14px 12px;
  }
  .approval-trailer__signature-placeholder {
    font-size: 12px; color: #9199a8; font-style: italic;
    padding: 0 14px 10px; margin: 6px 14px 12px;
  }
  .approval-trailer__audit-id {
    margin-top: auto; font-size: 9.5px; color: #aeb3bd; font-variant-numeric: tabular-nums;
    border-top: 1px solid #e4e6ea; padding: 4px 14px;
  }
`;

async function buildHtmlDocument(request) {
  // Mirrors DocumentPreview.jsx's own fallback: a request submitted through
  // the real API always has templateSnapshot frozen at submit time, but
  // older/seed-fabricated rows can predate that, so fall back to the type's
  // current live template rather than handing `mergeFormDataIntoDoc` a null doc.
  const templateDoc = request.templateSnapshot ?? request.requestType?.formTemplate;
  const merged = mergeFormDataIntoDoc(templateDoc, request.formData ?? {}, {
    approvalSteps: request.approvalSteps,
    requestStatus: request.status,
  });
  const bodyHtml = renderTemplateHtml(merged);
  const trailerHtml = buildApprovalTrailerHtml({
    approvalSteps:          request.approvalSteps,
    chainPreset:            request.requestType?.approvalChainPreset,
    requesterName:          request.requester?.fullName,
    requesterJobTitle:      request.requester?.jobTitle,
    requesterCin:           request.requester?.cin,
    submittedAt:            request.submittedAt,
    employeeSignatureImage: request.employeeSignatureImage,
    requestId:              request.id,
  });

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>${PDF_STYLES}</style></head>
<body><div class="pdf-page">${bodyHtml}${trailerHtml}</div></body>
</html>`;

  return inlineInternalImages(html);
}

/** @returns {Promise<Buffer>} */
export async function renderRequestPdf(request) {
  const html = await buildHtmlDocument(request);

  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    // Matches `.pdf-page`'s own 794x1123 (A4 at 96dpi) so the pre-print
    // rendering pass lays out against the same width the print pass will
    // use — no ambiguity between "screen" and "print" layout width.
    await page.setViewport({ width: 794, height: 1123 });
    await page.setContent(html, { waitUntil: 'networkidle0' });
    return await page.pdf({
      format:          'A4',
      printBackground: true,
      // Top/bottom repeat natively on every printed page (see the
      // `.pdf-page` comment above) — left/right stay 0 so the full 794px
      // design width is always available, matching `.pdf-page`'s own width.
      margin: {
        top: '13mm', bottom: '13mm', left: '0', right: '0',
      },
    });
  } finally {
    await page.close();
    scheduleIdleClose();
  }
}
