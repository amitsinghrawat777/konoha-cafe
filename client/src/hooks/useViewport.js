import { useState, useEffect, useCallback, useRef } from 'react';

const ZOOM_FACTOR = 0.08;

export default function useViewport(svgRef, canvasW, canvasH, options = {}) {
  const [viewport, setViewport] = useState({ x: 0, y: 0, w: canvasW, h: canvasH });
  const [isPanMode, setIsPanMode] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const viewportRef = useRef(viewport);
  const isPanningRef = useRef(false);
  const panStartRef = useRef(null);
  const spaceHeldRef = useRef(false);
  const didPanRef = useRef(false);
  const disabledRef = useRef(false);
  const animateRef = useRef(null);

  const MIN_VP_W = canvasW / 8;
  const MAX_VP_W = canvasW * 3;

  useEffect(() => { viewportRef.current = viewport; }, [viewport]);
  useEffect(() => { disabledRef.current = !!options.disabled; }, [options.disabled]);

  /* ── Wheel zoom (imperative for passive:false) ── */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();

      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const svgPt = pt.matrixTransform(ctm.inverse());

      const direction = e.deltaY > 0 ? 1 : -1;
      const factor = 1 + direction * ZOOM_FACTOR;

      setViewport(vp => {
        let newW = vp.w * factor;
        newW = Math.max(MIN_VP_W, Math.min(MAX_VP_W, newW));
        const newH = newW * (canvasH / canvasW);
        const af = newW / vp.w;
        return {
          x: svgPt.x - (svgPt.x - vp.x) * af,
          y: svgPt.y - (svgPt.y - vp.y) * af,
          w: newW,
          h: newH,
        };
      });
    };

    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, [svgRef, canvasW, canvasH, MIN_VP_W, MAX_VP_W]);

  /* ── Spacebar tracking ── */
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spaceHeldRef.current = true;
        setIsPanMode(true);
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false;
        setIsPanMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  /* ── Pan handlers ── */
  const handlePanMove = useCallback((e) => {
    if (!isPanningRef.current || !panStartRef.current) return;
    const { vx, vy, cx, cy, scaleX, scaleY } = panStartRef.current;
    setViewport(prev => ({
      ...prev,
      x: vx - (e.clientX - cx) * scaleX,
      y: vy - (e.clientY - cy) * scaleY,
    }));
  }, []);

  const handlePanEnd = useCallback(() => {
    isPanningRef.current = false;
    setIsPanning(false);
    panStartRef.current = null;
    didPanRef.current = true;
    requestAnimationFrame(() => { didPanRef.current = false; });
    window.removeEventListener('mousemove', handlePanMove);
    window.removeEventListener('mouseup', handlePanEnd);
  }, [handlePanMove]);

  const handleMouseDown = useCallback((e) => {
    if (disabledRef.current) return;
    const shouldPan = e.button === 1 || (e.button === 0 && spaceHeldRef.current);
    if (!shouldPan) return;

    e.preventDefault();
    isPanningRef.current = true;
    setIsPanning(true);

    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const vp = viewportRef.current;
    panStartRef.current = {
      vx: vp.x, vy: vp.y,
      cx: e.clientX, cy: e.clientY,
      scaleX: vp.w / rect.width,
      scaleY: vp.h / rect.height,
    };

    window.addEventListener('mousemove', handlePanMove);
    window.addEventListener('mouseup', handlePanEnd);
  }, [svgRef, handlePanMove, handlePanEnd]);

  /* ── Animated viewport transition ── */
  const animateViewport = useCallback((target, duration = 300) => {
    if (animateRef.current) cancelAnimationFrame(animateRef.current);
    const start = { ...viewportRef.current };
    const t0 = performance.now();

    const tick = (now) => {
      const elapsed = now - t0;
      const t = Math.min(elapsed / duration, 1);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setViewport({
        x: start.x + (target.x - start.x) * ease,
        y: start.y + (target.y - start.y) * ease,
        w: start.w + (target.w - start.w) * ease,
        h: start.h + (target.h - start.h) * ease,
      });
      if (t < 1) animateRef.current = requestAnimationFrame(tick);
    };
    animateRef.current = requestAnimationFrame(tick);
  }, []);

  /* ── Programmatic zoom ── */
  const zoomIn = useCallback(() => {
    setViewport(vp => {
      const cx = vp.x + vp.w / 2, cy = vp.y + vp.h / 2;
      const newW = Math.max(MIN_VP_W, vp.w * 0.8);
      const newH = newW * (canvasH / canvasW);
      return { x: cx - newW / 2, y: cy - newH / 2, w: newW, h: newH };
    });
  }, [canvasW, canvasH, MIN_VP_W]);

  const zoomOut = useCallback(() => {
    setViewport(vp => {
      const cx = vp.x + vp.w / 2, cy = vp.y + vp.h / 2;
      const newW = Math.min(MAX_VP_W, vp.w * 1.25);
      const newH = newW * (canvasH / canvasW);
      return { x: cx - newW / 2, y: cy - newH / 2, w: newW, h: newH };
    });
  }, [canvasW, canvasH, MAX_VP_W]);

  const resetZoom = useCallback(() => {
    animateViewport({ x: 0, y: 0, w: canvasW, h: canvasH });
  }, [canvasW, canvasH, animateViewport]);

  const fitExtents = useCallback((bbox) => {
    const cw = bbox.maxX - bbox.minX;
    const ch = bbox.maxY - bbox.minY;
    if (cw <= 0 || ch <= 0) { resetZoom(); return; }

    const pad = 0.1;
    const pw = cw * (1 + pad * 2);
    const ph = ch * (1 + pad * 2);
    const ar = canvasW / canvasH;

    let fitW, fitH;
    if (pw / ph > ar) { fitW = pw; fitH = pw / ar; }
    else { fitH = ph; fitW = ph * ar; }

    fitW = Math.max(MIN_VP_W, Math.min(MAX_VP_W, fitW));
    fitH = fitW * (canvasH / canvasW);

    const cx = (bbox.minX + bbox.maxX) / 2;
    const cy = (bbox.minY + bbox.maxY) / 2;
    animateViewport({ x: cx - fitW / 2, y: cy - fitH / 2, w: fitW, h: fitH });
  }, [canvasW, canvasH, MIN_VP_W, MAX_VP_W, animateViewport, resetZoom]);

  /* ── Cleanup ── */
  useEffect(() => {
    return () => {
      if (animateRef.current) cancelAnimationFrame(animateRef.current);
    };
  }, []);

  return {
    viewBox: `${viewport.x} ${viewport.y} ${viewport.w} ${viewport.h}`,
    zoomPercent: Math.round((canvasW / viewport.w) * 100),
    isPanMode,
    isPanning,
    didPanRef,
    handlers: { onMouseDown: handleMouseDown },
    zoomIn,
    zoomOut,
    resetZoom,
    fitExtents,
  };
}
