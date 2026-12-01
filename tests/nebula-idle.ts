// Exercise the live program and both production textures at two idle times.
// Each landmark is a high-contrast detail in the original hero artwork.
const landmarks = {
  brightRim: [0.641, 0.285],
  dustKnot: [0.752, 0.371],
  needle: [0.751, 0.660],
} as const;

function track(before: Uint8Array, after: Uint8Array, width: number, height: number, point: readonly [number, number]) {
  const x = Math.round(point[0] * width);
  const y = Math.round((1 - point[1]) * height);
  const radius = Math.max(3, Math.round(width * 0.006));
  const search = Math.ceil(width * 0.024);
  const samples = (radius * 2 + 1) ** 2;
  let best = { dx: 0, dy: 0, correlation: -1 };
  for (let dy = -search; dy <= search; dy++) {
    for (let dx = -search; dx <= search; dx++) {
      let a = 0, b = 0, aa = 0, bb = 0, ab = 0;
      for (let j = -radius; j <= radius; j++) {
        for (let i = -radius; i <= radius; i++) {
          const source = (y + j) * width + x + i;
          const first = before[source];
          const second = after[source + dy * width + dx];
          a += first; b += second; aa += first * first; bb += second * second; ab += first * second;
        }
      }
      const variance = (aa - a * a / samples) * (bb - b * b / samples);
      if (variance <= 0) continue;
      const correlation = (ab - a * b / samples) / Math.sqrt(variance);
      if (correlation > best.correlation) best = { dx, dy: -dy, correlation };
    }
  }
  return best;
}

export function checkIdleLayers(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl');
  const program: WebGLProgram | null = gl?.getParameter(gl.CURRENT_PROGRAM);
  if (!gl || !program || gl.isContextLost()) throw new Error('The hero needs an active WebGL program');
  const crop = gl.getUniformLocation(program, 'uCrop');
  const clock = gl.getUniformLocation(program, 'uTime');
  const pointer = gl.getUniformLocation(program, 'uPointer');
  if (!crop || !clock || !pointer) throw new Error('The hero crop, clock or pointer is unavailable');
  const previousCrop = gl.getUniform(program, crop);
  const previousTime = gl.getUniform(program, clock);
  const previousPointer = gl.getUniform(program, pointer);
  const viewport = gl.getParameter(gl.VIEWPORT);
  const aspect = 1672 / 941;
  const width = Math.min(800, canvas.width, Math.floor(canvas.height * aspect));
  const height = Math.round(width / aspect);
  if (width < 320) throw new Error('Use a viewport at least 320 pixels wide for landmark matching');

  const capture = (seconds: number) => {
    gl.uniform1f(clock, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const rgba = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Could not sample the rendered sky');
    const luminance = new Uint8Array(width * height);
    for (let i = 0; i < luminance.length; i++) {
      luminance[i] = (54 * rgba[i * 4] + 183 * rgba[i * 4 + 1] + 19 * rgba[i * 4 + 2]) >> 8;
    }
    return luminance;
  };
  try {
    gl.viewport(0, 0, width, height);
    gl.uniform4f(crop, 1, 1, 0, 0);
    gl.uniform2f(pointer, 0, 0);
    const start = capture(0);
    const end = capture(3);
    const sample = (key: keyof typeof landmarks) => track(start, end, width, height, landmarks[key]);
    const brightRim = sample('brightRim'), dustKnot = sample('dustKnot'), needle = sample('needle');
    const resolved = [brightRim, dustKnot, needle].every(point => point.correlation > 0.7);
    const opposing = brightRim.dx < -width * 0.002 && dustKnot.dx > width * 0.002;
    const stationary = Math.hypot(needle.dx, needle.dy) <= 1;
    return { passed: resolved && opposing && stationary, width, height, brightRim, dustKnot, needle };
  } finally {
    gl.viewport(viewport[0], viewport[1], viewport[2], viewport[3]);
    gl.uniform4fv(crop, previousCrop);
    gl.uniform1f(clock, previousTime);
    gl.uniform2fv(pointer, previousPointer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
