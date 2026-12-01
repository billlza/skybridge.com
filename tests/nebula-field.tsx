// Development-only browser fixture. Uses the real renderer, including React's
// effect replay, without requiring auth, a backend, or changes to OS preferences.
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NebulaField } from '../src/components/home/NebulaField';
import { checkIdleLayers } from './nebula-idle';

// Observe real draw calls and occasionally read actual GPU pixels immediately
// after a draw (before the browser discards the default drawing buffer).
// This instrumentation exists only in this test page, never the application.
const draws = new WeakMap<HTMLCanvasElement | OffscreenCanvas, { count: number; hash: number; changes: number; sampled: number }>();
const originalDraw = WebGLRenderingContext.prototype.drawArrays;
WebGLRenderingContext.prototype.drawArrays = function (mode, first, count) {
  originalDraw.call(this, mode, first, count);
  const record = draws.get(this.canvas) ?? { count: 0, hash: 0, changes: 0, sampled: -Infinity };
  record.count++;
  const now = performance.now();
  if (now - record.sampled >= 1000) {
    const pixels = new Uint8Array(24 * 24 * 4);
    this.readPixels(Math.floor(this.drawingBufferWidth / 2), Math.floor(this.drawingBufferHeight / 2),
      24, 24, this.RGBA, this.UNSIGNED_BYTE, pixels);
    let hash = 2166136261;
    for (const value of pixels) hash = Math.imul(hash ^ value, 16777619) >>> 0;
    if (record.sampled !== -Infinity && record.hash !== hash) record.changes++;
    record.hash = hash;
    record.sampled = now;
  }
  draws.set(this.canvas, record);
};
import.meta.hot?.dispose(() => { WebGLRenderingContext.prototype.drawArrays = originalDraw; });

export function Checks() {
  const [animate, setAnimate] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [idleResult, setIdleResult] = useState('');
  const host = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLOutputElement>(null);
  const lostContext = useRef<WEBGL_lose_context | null>(null);

  useEffect(() => {
    const report = () => {
      const canvas = host.current?.querySelector('canvas');
      const field = host.current?.querySelector<HTMLElement>('.nebula-field');
      const gl = canvas?.getContext('webgl');
      const lost = gl?.isContextLost();
      const program = gl && !lost ? gl.getParameter(gl.CURRENT_PROGRAM) : null;
      const timeLocation = program ? gl?.getUniformLocation(program, 'uTime') : null;
      const pointerLocation = program ? gl?.getUniformLocation(program, 'uPointer') : null;
      if (output.current) output.current.textContent = JSON.stringify({
        mounted: !!canvas,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        context: gl ? (lost ? 'lost' : 'webgl') : 'none',
        program: !!program,
        time: timeLocation && gl ? gl.getUniform(program, timeLocation) : null,
        pointer: pointerLocation && gl ? Array.from(gl.getUniform(program, pointerLocation)) : null,
        error: gl && !lost ? gl.getError() : null,
        buffer: canvas ? [canvas.width, canvas.height] : null,
        renderer: field?.dataset.renderer,
        motion: field?.dataset.motion,
        pixels: canvas ? draws.get(canvas) : null,
      }, null, 2);
    };
    const timer = window.setInterval(report, 500);
    return () => window.clearInterval(timer);
  }, []);

  const changeContext = (restore: boolean) => {
    if (restore) {
      lostContext.current?.restoreContext();
      return;
    }
    const gl = host.current?.querySelector('canvas')?.getContext('webgl');
    lostContext.current = gl?.getExtension('WEBGL_lose_context') ?? null;
    lostContext.current?.loseContext();
  };
  const field = mounted ? <NebulaField shouldAnimate={animate} edgeFades={false} /> : null;
  const measureIdle = () => {
    try {
      const canvas = host.current?.querySelector('canvas');
      if (!canvas) throw new Error('Mount the field before measuring idle motion');
      setIdleResult(JSON.stringify(checkIdleLayers(canvas), null, 2));
    } catch (error) {
      setIdleResult(JSON.stringify({ passed: false, error: String(error) }));
    }
  };

  return <>
    <div style={{ position: 'sticky', top: 0, zIndex: 5, padding: 16, background: '#101627' }}>
      <button onClick={() => setAnimate(!animate)}>Toggle animation</button>{' '}
      <button onClick={() => setMounted(!mounted)}>Mount / unmount</button>{' '}
      <button onClick={() => setNarrow(!narrow)}>Resize</button>{' '}
      <button onClick={() => changeContext(false)}>Lose context</button>{' '}
      <button onClick={() => changeContext(true)}>Restore context</button>
      {' '}<button onClick={measureIdle}>Check idle layers</button>
      <pre><output ref={output} /></pre>
    </div>
    <div ref={host} style={{ position: 'relative', width: narrow ? 390 : '100%', height: 640, maxWidth: '100%' }}>
      {field}
    </div>
    {idleResult && <pre aria-label="Idle layer result">{idleResult}</pre>}
    <div style={{height:1800,padding:24}}>Scroll the field out of view to verify pausing.</div>
  </>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing test root');
createRoot(root).render(<StrictMode><Checks /></StrictMode>);
