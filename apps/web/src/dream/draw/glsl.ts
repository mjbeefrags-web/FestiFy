/** The shader every world is painted with. A world adds its own sky, its own way of bending space, and its own touches. */
import { Color } from "three";

/** A colour as people write it, as the shader wants it. */
export const C = (hex: string, k = 1): string => { const c = new Color(hex); return `vec3(${[c.r, c.g, c.b].map((x) => (x * k).toFixed(4)).join(",")})`; };

export const NOISE = /* glsl */ `
  float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1)), f.x), f.y), f.z); }
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
  /** x: how near the nearest cell's middle is, y: how near its edge is, z: the cell's own number. */
  vec3 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9., k = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = h22(i + g), r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; k = h2(i + g + 7.); } else b = min(b, d); } return vec3(sqrt(a), sqrt(b) - sqrt(a), k); }
  mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
  vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  float sat(float x) { return clamp(x, 0., 1.); }
  /** Little points of light on the dome, n to a face. */
  float starry(vec3 d, float n, float few) { vec3 a = abs(d); vec2 p = a.x > a.y && a.x > a.z ? d.yz / a.x : a.y > a.z ? d.xz / a.y + 7. : d.xy / a.z + 13.; p *= n; vec2 i = floor(p), o = h22(i); float k = h2(i + 3.); return step(1. - few, k) * smoothstep(.11, .0, length(fract(p) - .2 - o * .6)) * (.35 + .65 * h2(i + 9.)); }`;

/** What every material of a world is told, every frame. */
export const SAID = /* glsl */ `
  uniform float uT, uGo, uKick, uBass, uHigh, uVoice, uEnergy, uBeat, uUndo, uFog, uAspect, uHit, uHeld, uRush, uHush, uWord, uSide; uniform vec4 uRip; uniform vec3 uEye, uKey, uKeyCol, uDome, uGround; uniform vec4 uLamp[4]; uniform vec3 uLampCol[4];
  /** A word lands, and it goes out from you through everything. */
  float ripple(vec3 w) { float d = length(w - uEye) - uRip.x * uRip.z; return uRip.y * exp(-d * d / (uRip.w * uRip.w)); }`;

export const LIGHT = /* glsl */ `
  struct Surf { vec3 col; float glow, gloss, metal, sheen; vec3 n; float ao, alpha; };
  float ggx(float nh, float r) { float a = r * r, d = nh * nh * (a * a - 1.) + 1.; return min(a * a / (3.1416 * d * d + 1e-5), 5.); }
  vec3 fogged(vec3 c, vec3 w) { vec3 d = w - uEye; float l = length(d), f = 1. - exp(-pow(l * uFog, 1.6)); return mix(c, sky(d / max(l, .001)), f); }
  vec3 lit(Surf s, vec3 w) {
    vec3 v = normalize(uEye - w), n = normalize(s.n); if (dot(n, v) < 0.) n = -n;
    float nv = max(dot(n, v), .001), r = clamp(1. - s.gloss, .07, 1.), fr = pow(1. - nv, 5.); vec3 f0 = mix(vec3(.04), s.col, s.metal), dif = s.col * (1. - s.metal), f = f0 + (max(vec3(1. - r), f0) - f0) * fr;
    vec3 all = dif * mix(uGround, uDome, n.y * .5 + .5) + sky(reflect(-v, n)) * f * mix(.25, 1., s.gloss) * (s.gloss + s.metal * .3);
    float nl = dot(n, uKey); vec3 h = normalize(uKey + v); all += uKeyCol * (dif * max(nl * .85 + .15, 0.) + f * ggx(max(dot(n, h), 0.), r) * max(nl, 0.) * .8);
    for (int i = 0; i < 4; i++) { vec3 l = uLamp[i].xyz - w; float d = length(l), a = max(1. - d / max(uLamp[i].w, .001), 0.); if (a > 0.) { l /= d; float x = max(dot(n, l) * .8 + .2, 0.); all += uLampCol[i] * a * a * (dif * x + f * ggx(max(dot(n, normalize(l + v)), 0.), r) * x * .6); } }
    all += s.col * s.sheen * pow(1. - nv, 2.5) * (uDome + uKeyCol * .6 + uLampCol[0] * .15);
    float b = ripple(w); return all * mix(s.ao, 1., .12) * (1. + b * 1.2) + s.col * s.glow * (1. + b * 1.8);
  }`;

/** The way a horse runs: iMix.x is how far through its stride it is, iMix.y how hard it runs. */
export const GALLOP = /* glsl */ `
  void about(inout vec3 p, inout vec3 n, vec3 c, float a) { mat2 m = rot(-a); p.yz = m * (p.yz - c.yz) + c.yz; n.yz = m * n.yz; }
  void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) {
    float s = m.x * 6.2832, g = m.y; int i = int(k + .5);
    if (i >= 2 && i <= 9) { int leg = i > 5 ? i - 4 : i; float o = leg == 2 ? 0. : leg == 3 ? .9 : leg == 4 ? 2.7 : 3.5, sw = sin(s + o); if (i > 5) about(p, n, uPiv[i], (leg < 4 ? 1. : -1.) * g * max(0., cos(s + o)) * 1.15); about(p, n, uPiv[leg], g * sw * .78); }
    else if (i == 1) about(p, n, uPiv[1], g * .14 * sin(s + .5) + (1. - g) * .05 * sin(uT * .9 + own)); else if (i == 10) about(p, n, uPiv[10], -g * (.55 + .2 * sin(s * 1. + 1.)));
    about(p, n, vec3(0., 1., 0.), g * .07 * sin(s + 1.2)); p.y += g * .16 * (.5 + .5 * sin(s + 2.2));
  }`;
/** Two wings, parts 1 and 2: iMix.x is where in the beat they are, iMix.y how wide. */
export const FLAP = /* glsl */ `
  void part(inout vec3 p, inout vec3 n, float k, inout vec4 m, float own) { int i = int(k + .5); if (i == 1 || i == 2) { float s = i == 1 ? -1. : 1.; vec3 c = uPiv[i]; float out_ = abs(p.x - c.x), a = s * m.y * (sin(m.x * 6.2832) * .62 + .12 - out_ * .10 * cos(m.x * 6.2832)); mat2 r = rot(a); p.xy = r * (p.xy - c.xy) + c.xy; n.xy = r * n.xy; } else p.y -= m.y * .05 * sin(m.x * 6.2832); }`;
