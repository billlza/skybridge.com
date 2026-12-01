import { clearanceRange } from './nebulaLighting';

export const vertexShader = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uArtwork;
uniform sampler2D uIllumination;
uniform vec4 uCrop;
uniform float uTime;
uniform vec2 uPointer;
uniform float uArtworkAspect;

const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
const vec3 dustColor = vec3(0.012, 0.014, 0.023);
const float clearanceRange = ${clearanceRange};

vec4 lightingAt(vec2 uv) {
  // The numerical guide is uploaded in row order from the top of the artwork.
  return texture2D(uIllumination, vec2(uv.x, 1.0 - uv.y));
}

float transmission(vec3 artwork, vec4 guide) {
  float skyLight = dot(guide.rgb - dustColor, luma);
  float t = clamp((dot(artwork - dustColor, luma) + 0.008) / max(skyLight + 0.008, 0.008), 0.26, 1.0);
  float dust = smoothstep(0.024, 0.095, skyLight) * smoothstep(0.004, 0.027, guide.a * clearanceRange);
  return mix(1.0, t, dust);
}

// Independent winds start at registration. The cosine term bends each
// wisp's path sideways without accumulating camera travel.
vec2 drift(vec2 rate, vec2 bend, vec2 reach) {
  vec2 angle = rate * uTime;
  return reach * (sin(angle) * (1.0 + 0.18 * bend) + 0.30 * bend * (1.0 - cos(angle)));
}

vec2 transported(vec2 uv, vec2 offset, float room) {
  // Bound the displacement by the actual distance to protected artwork.
  // A point outside the plate or a star cannot sample across its edge.
  vec2 metric = offset * vec2(uArtworkAspect, 1.0);
  return uv - offset * (room / max(0.001, length(vec3(metric, room))));
}

void main() {
  vec2 uv = vUv * uCrop.xy + uCrop.zw;
  vec4 guide = lightingAt(uv);
  vec2 edge = smoothstep(vec2(0.0), vec2(0.045), min(uv, 1.0 - uv));
  float cloud = edge.x * edge.y * smoothstep(0.026, 0.106, dot(guide.rgb, luma));
  float room = 0.54 * max(0.0, guide.a * clearanceRange - 0.007);
  vec2 camera = uPointer * vec2(0.012, 0.010);

  vec2 farWind = drift(vec2(0.092, 0.079), vec2(0.22, -0.38), vec2(0.007, 0.008));
  vec2 midBend = vec2(sin(4.1 * uv.y + 2.8 * uv.x), cos(5.2 * uv.x - 1.7 * uv.y));
  vec2 midWind = drift(vec2(0.182, 0.157), midBend, vec2(-0.0145, 0.014));
  vec2 dustBend = vec2(sin(7.3 * uv.y - 2.7 * uv.x), cos(8.4 * uv.x + 3.7 * uv.y));
  vec2 dustWind = drift(vec2(0.219, 0.196), dustBend, vec2(0.022, -0.024));

  vec2 farUv = transported(uv, cloud * (farWind + camera * 0.16), room);
  vec2 midUv = transported(uv, cloud * (midWind + camera * 0.54), room);
  vec2 nearUv = transported(uv, cloud * (dustWind + camera), room);

  vec3 farLight = lightingAt(farUv).rgb;
  vec4 midSky = lightingAt(midUv);
  vec3 midArt = texture2D(uArtwork, midUv).rgb;
  float midTransmission = transmission(midArt, midSky);
  // Undo the original foreground attenuation before extracting the filaments.
  // At rest, recomposing these terms reconstructs the source pixel exactly.
  vec3 filaments = dustColor + (midArt - dustColor) / midTransmission - midSky.rgb;

  vec4 nearSky = lightingAt(nearUv);
  float nearTransmission = transmission(texture2D(uArtwork, nearUv).rgb, nearSky);
  gl_FragColor = vec4(mix(dustColor, farLight + filaments, nearTransmission), 1.0);
}
`;
