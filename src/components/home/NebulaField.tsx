import { useEffect, useRef } from 'react';
import { fragmentShader, vertexShader } from './nebulaShader';
import { createIlluminationGuide } from './nebulaLighting';
import './nebula-field.css';

type Variant = 'hero' | 'section';
interface NebulaFieldProps {
  shouldAnimate: boolean;
  variant?: Variant;
  className?: string;
  edgeFades?: boolean;
}

const art = {
  hero: { src: '/media/sinan-atlas-hero.webp', focusX: 0.76, focusY: 0.52 },
  section: { src: '/media/sinan-atlas-horizon.webp', focusX: 0.5, focusY: 0.5 },
} as const;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to allocate a nebula shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const reason = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('Nebula shader compilation failed: ' + reason);
  }
  return shader;
}

function uploadTexture(gl: WebGLRenderingContext, unit: number, texture: WebGLTexture, source: TexImageSource) {
  gl.activeTexture(unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (source instanceof ImageData) {
    // Upload numeric RGBA directly so the clearance channel cannot
    // premultiply or erase the sky color in the protected regions.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source.width, source.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, source.data);
  } else {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }
}

function createScene(gl: WebGLRenderingContext, image: HTMLImageElement, hasDial: boolean) {
  let vertex: WebGLShader | null = null;
  let fragment: WebGLShader | null = null;
  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let texture: WebGLTexture | null = null;
  let illumination: WebGLTexture | null = null;

  try {
    vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
    fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
    program = gl.createProgram();
    if (!program) throw new Error('Unable to allocate the nebula program');
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error('Nebula program linking failed: ' + gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    const crop = gl.getUniformLocation(program, 'uCrop');
    const time = gl.getUniformLocation(program, 'uTime');
    const pointer = gl.getUniformLocation(program, 'uPointer');
    const sampler = gl.getUniformLocation(program, 'uArtwork');
    const lightSampler = gl.getUniformLocation(program, 'uIllumination');
    const aspect = gl.getUniformLocation(program, 'uArtworkAspect');
    if (!crop || !time || !pointer || !sampler || !lightSampler || !aspect) throw new Error('Nebula shader uniforms are missing');

    buffer = gl.createBuffer();
    texture = gl.createTexture();
    illumination = gl.createTexture();
    if (!buffer || !texture || !illumination) throw new Error('Unable to allocate nebula geometry or textures');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uploadTexture(gl, gl.TEXTURE0, texture, image);
    uploadTexture(gl, gl.TEXTURE1, illumination, createIlluminationGuide(image, hasDial));
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error('WebGL artwork upload failed: ' + error);
    gl.uniform1i(sampler, 0);
    gl.uniform1i(lightSampler, 1);
    gl.uniform1f(aspect, image.naturalWidth / image.naturalHeight);
    return { program, buffer, texture, illumination, crop, time, pointer };
  } catch (error) {
    gl.deleteTexture(texture);
    gl.deleteTexture(illumination);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    throw error;
  } finally {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
  }
}

/** The decoded plate is both the first paint and the fallback for GPU loss.
 * GPU sampling uses the same cover crop and focal point as the HTML image. */
export function NebulaField({ shouldAnimate, variant = 'hero', className = '', edgeFades = true }: NebulaFieldProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLImageElement>(null);
  const elapsed = useRef(0);
  const { src, focusX, focusY } = art[variant];

  useEffect(() => {
    const wrap = wrapRef.current;
    const surface = surfaceRef.current;
    const image = plateRef.current;
    if (!wrap || !surface || !image) return;

    // React can replay the effect or toggle motion on a mounted element. Only
    // this effect owns this canvas and can retire its context at teardown.
    const canvas = document.createElement('canvas');
    canvas.className = 'nebula-canvas';
    surface.appendChild(canvas);
    wrap.dataset.renderer = 'poster';
    wrap.dataset.motion = 'static';
    const gl = canvas.getContext('webgl', {
      alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
      preserveDrawingBuffer: false, powerPreference: 'low-power',
    });
    if (!gl) {
      wrap.dataset.renderer = 'unavailable';
      console.warn('[NebulaField] WebGL unavailable; showing the artwork.');
      return () => canvas.remove();
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotion.matches;
    const finePointer = window.matchMedia('(pointer: fine)');
    const pointerHost = wrap.closest('section') ?? wrap.parentElement ?? wrap;
    let scene: ReturnType<typeof createScene> | null = null;
    let state: 'ready' | 'lost' | 'failed' = 'ready';
    let disposed = false;
    let onscreen = false;
    let frameId = 0;
    let previousFrame: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;

    const visible = () => onscreen && document.visibilityState === 'visible';
    const canAnimate = () => shouldAnimate && !prefersReducedMotion;
    const stop = () => {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      previousFrame = null;
    };
    const sizeScene = () => {
      if (!scene) return;
      const {width, height} = surface.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const budget = variant === 'hero' && width >= 768 ? 1_050_000 : 650_000;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(budget / (width * height)), 1600 / width, 1600 / height);
      const w = Math.max(1, Math.floor(width * scale));
      const h = Math.max(1, Math.floor(height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      const cover = (width / height) / (image.naturalWidth / image.naturalHeight);
      const spanX = Math.min(1, cover);
      const spanY = Math.min(1, 1 / cover);
      gl.uniform4f(scene.crop, spanX, spanY, (1 - spanX) * focusX, (1 - spanY) * (1 - focusY));
    };
    const draw = () => {
      if (!scene) return;
      gl.uniform1f(scene.time, elapsed.current);
      gl.uniform2f(scene.pointer, pointerX, pointerY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const frame = (now: number) => {
      frameId = 0;
      if (disposed || !scene || !canAnimate() || !visible()) return;
      const deltaMs = previousFrame === null ? 0 : now - previousFrame;
      if (previousFrame === null || deltaMs >= 1000 / 30 - 0.5) {
        const delta = Math.min(deltaMs / 1000, 0.1);
        elapsed.current += delta;
        const easing = 1 - Math.exp(-delta * 3);
        pointerX += (targetX - pointerX) * easing;
        pointerY += (targetY - pointerY) * easing;
        previousFrame = now;
        draw();
      }
      frameId = window.requestAnimationFrame(frame);
    };
    const synchronize = () => {
      stop();
      if (disposed || state !== 'ready') return;
      if (!visible()) {
        wrap.dataset.motion = 'paused';
        return;
      }
      if (!image.complete || !image.naturalWidth) return;
      if (!scene) {
        try {
          scene = createScene(gl, image, variant === 'hero');
          sizeScene();
        } catch (error) {
          state = 'failed';
          wrap.dataset.renderer = 'failed';
          wrap.dataset.motion = 'static';
          console.error('[NebulaField] Could not initialize artwork rendering.', error);
          return;
        }
      }
      if (!canAnimate()) pointerX = pointerY = targetX = targetY = 0;
      draw();
      gl.flush();
      wrap.dataset.renderer = 'webgl';
      wrap.dataset.motion = canAnimate() ? 'running' : prefersReducedMotion ? 'reduced' : 'static';
      if (canAnimate()) frameId = window.requestAnimationFrame(frame);
    };

    const onMotionPreference = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      synchronize();
    };
    const onImageError = () => {
      stop();
      state = 'failed';
      wrap.dataset.renderer = 'image-error';
      wrap.dataset.motion = 'static';
      console.error('[NebulaField] Could not load the local artwork:', image.currentSrc);
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      stop();
      state = 'lost';
      scene = null;
      wrap.dataset.renderer = 'context-lost';
      wrap.dataset.motion = 'paused';
      console.warn('[NebulaField] WebGL context lost; showing the artwork.');
    };
    const onRestored = () => {
      state = 'ready';
      synchronize();
    };
    const onPointer = (event: PointerEvent) => {
      if (!scene || !visible() || !canAnimate() || !finePointer.matches || event.pointerType === 'touch') return;
      const bounds = wrap.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      targetX = Math.max(-0.5, Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5));
      targetY = Math.max(-0.5, Math.min(0.5, 0.5 - (event.clientY - bounds.top) / bounds.height));
    };
    const onLeave = () => { targetX = targetY = 0; };
    const onResize = () => {
      if (disposed || !scene) return;
      sizeScene();
      if (visible()) { draw(); gl.flush(); }
    };

    image.addEventListener('load', synchronize);
    image.addEventListener('error', onImageError);
    if (image.complete && !image.naturalWidth) onImageError();
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    pointerHost.addEventListener('pointermove', onPointer, { passive: true });
    pointerHost.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', synchronize);
    reducedMotion.addEventListener('change', onMotionPreference);
    const resize = new ResizeObserver(onResize);
    resize.observe(surface);
    const intersection = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      synchronize();
    });
    intersection.observe(wrap);

    return () => {
      disposed = true;
      stop();
      intersection.disconnect();
      resize.disconnect();
      image.removeEventListener('load', synchronize);
      image.removeEventListener('error', onImageError);
      document.removeEventListener('visibilitychange', synchronize);
      reducedMotion.removeEventListener('change', onMotionPreference);
      pointerHost.removeEventListener('pointermove', onPointer);
      pointerHost.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (scene) {
        gl.deleteTexture(scene.texture);
        gl.deleteTexture(scene.illumination);
        gl.deleteBuffer(scene.buffer);
        gl.deleteProgram(scene.program);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, [shouldAnimate, variant, focusX, focusY]);

  return (
    <div ref={wrapRef} className={'nebula-field ' + className} data-variant={variant} data-fades={edgeFades} aria-hidden="true">
      <img ref={plateRef} className="nebula-plate" src={src} alt="" decoding="async"
        loading={variant === 'hero' ? 'eager' : 'lazy'} fetchPriority={variant === 'hero' ? 'high' : 'auto'}
        style={{objectPosition: focusX * 100 + '% ' + focusY * 100 + '%'}} />
      <div ref={surfaceRef} className="nebula-surface" />
    </div>
  );
}
export default NebulaField;
