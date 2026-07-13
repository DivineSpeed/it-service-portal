/**
 * ZoomablePage — renders `children` at their true, fixed intended width
 * (`naturalWidth`, an A4-ish page by default) and visually scales the whole
 * thing down with `transform: scale()` to fit whatever container it's given,
 * instead of trying to responsively reflow a page-shaped document at every
 * width. This is the same technique document/PDF viewers (Google Docs, Word
 * Online, PDF.js) use — three earlier rounds of clamp()/percentage-based
 * responsive CSS on the page itself kept fighting the fact that a page
 * genuinely designed for ~794px looks broken when force-reflowed into a
 * 450px column; scaling preserves every internal proportion exactly.
 *
 * Auto-fits to the available width by default; a small zoom control lets the
 * user go beyond that, at which point the frame's native scrollbars (both
 * axes) handle panning — no custom drag-to-pan needed.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import './ZoomablePage.css';

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.15;

export default function ZoomablePage({ children, naturalWidth = 794, className = '' }) {
  const { t } = useTranslation('requests');
  const frameRef = useRef(null);
  const contentRef = useRef(null);
  const [autoScale, setAutoScale] = useState(1);
  const [zoomOverride, setZoomOverride] = useState(null);
  const [contentHeight, setContentHeight] = useState(0);

  // Fit-to-width: never scale up past 100% (would just blur/oversize text).
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const observer = new ResizeObserver((entries) => {
      const available = entries[0].contentRect.width;
      setAutoScale(Math.min(1, available / naturalWidth));
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [naturalWidth]);

  // The content renders at its true (unscaled) size internally — track that
  // real height so the sizer element can reserve the correctly-scaled space
  // in the surrounding layout instead of leaving stale whitespace behind.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;
    const observer = new ResizeObserver((entries) => {
      setContentHeight(entries[0].contentRect.height);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const scale = zoomOverride ?? autoScale;

  const zoomIn = useCallback(
    () => setZoomOverride(Math.min(MAX_ZOOM, Math.round((scale + ZOOM_STEP) * 100) / 100)),
    [scale],
  );
  const zoomOut = useCallback(
    () => setZoomOverride(Math.max(MIN_ZOOM, Math.round((scale - ZOOM_STEP) * 100) / 100)),
    [scale],
  );
  const resetZoom = useCallback(() => setZoomOverride(null), []);

  return (
    <div className={`zoomable-page ${className}`}>
      <div className="zoomable-page__frame" ref={frameRef}>
        <div
          className="zoomable-page__sizer"
          style={{ width: naturalWidth * scale, height: contentHeight * scale || undefined }}
        >
          <div
            className="zoomable-page__content"
            ref={contentRef}
            style={{ width: naturalWidth, transform: `scale(${scale})` }}
          >
            {children}
          </div>
        </div>
      </div>
      <div className="zoomable-page__controls">
        <button type="button" onClick={zoomOut} title={t('catalog.template.zoomOut')} disabled={scale <= MIN_ZOOM}>
          <MinusOutlined />
        </button>
        <button type="button" className="zoomable-page__zoom-level" onClick={resetZoom} title={t('catalog.template.zoomReset')}>
          {Math.round(scale * 100)}%
        </button>
        <button type="button" onClick={zoomIn} title={t('catalog.template.zoomIn')} disabled={scale >= MAX_ZOOM}>
          <PlusOutlined />
        </button>
      </div>
    </div>
  );
}
