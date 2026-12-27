/**
 * What happens to the picture itself: echoes that keep zooming, mirrors, melting, tape, heat, wide glass,
 * and the tunnel between two songs. One pass; it copies straight through when nothing is on.
 */
import * as THREE from "three";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";
import type { FxId } from "../show/plan";
import type { Palette } from "./fixtures";
import { type Gaze, gaze } from "./gaze";
import { IRIS, NOISE } from "./glsl";
import { swallow } from "./hole";
import { pulse } from "./pulse";

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FRAG = /* glsl */ `
  uniform sampler2D tNow, tPrev, tOld; uniform float uGhost, uVeil, uBlur, uWhite, uInk, uT, uB, uKick, uAsp, uTrails, uKal, uMelt, uGlitch, uVhs, uHeat, uFish, uTun, uPull, uSize, uOut, uWorld, uDeep, uBass; uniform float uMask, uDoor, uKind; uniform vec2 uDoorAt; uniform sampler2D tShow; uniform vec2 uHoleAt; uniform vec3 uA, uB2, uC, uInkC; uniform float uOpen, uPart, uInto, uLook, uLid, uEyeS, uFace, uFold, uTurn, uClap, uFelt, uPark; uniform vec2 uEyeL, uEyeR; uniform vec4 uBand; varying vec2 vUv; ${NOISE} ${IRIS}
  /*short*/
  /* ASTROWORLD: the same way down is a ride at a fair. Gold hoops with bulbs that run round them on the beat, bunting, two rails, and a blue sky in between */
  vec3 park(vec3 was, float z, float th, float r, float ring, float lap, float near) {
    vec3 gold = vec3(1.0, 0.60, 0.13), sky = mix(vec3(0.05, 0.22, 0.62), vec3(0.75, 0.86, 1.0), smoothstep(0.45, 0.75, fbm(vec2(th * 2.2, z * 0.7)))); float turn = th / 6.28318 + 0.5, id = mod(floor(turn * 28.0), 4.0);
    vec3 c = mix(was, sky * (0.30 + 0.35 * near), 0.55); float hoop = exp(-pow(abs((ring - 0.5) * 7.0), 2.0)); c = mix(c, gold * (0.45 + 0.55 * pow(abs(cos(th * 2.0 + z)), 3.0)), hoop * 0.85);
    float bulb = smoothstep(0.42, 0.12, length(vec2((fract(turn * 28.0) - 0.5), (ring - 0.5) * 4.2))), lit = step(abs(id - mod(floor(uFelt * 2.0) + lap, 4.0)), 0.5); c += vec3(1.0, 0.86, 0.55) * bulb * (0.35 + 2.0 * lit + uKick);
    float flag = fract(turn * 20.0) - 0.5, down = (fract(ring + 0.22) - 0.02) * 4.0; float cloth = step(abs(flag), 0.42 * (1.0 - down)) * step(0.0, down) * step(down, 1.0); float w = mod(floor(turn * 20.0), 4.0); c = mix(c, w < 1.0 ? vec3(0.95, 0.12, 0.10) : w < 2.0 ? vec3(1.0, 0.72, 0.10) : w < 3.0 ? vec3(0.95) : vec3(0.10, 0.35, 0.95), cloth * 0.85);
    float side = abs(abs(th + 1.5708) - 0.34), tie = step(abs(th + 1.5708), 0.42) * smoothstep(0.12, 0.06, abs(fract(z * 3.0) - 0.5)); c = mix(c, vec3(0.42, 0.10, 0.06), tie * 0.9); return mix(c, vec3(1.0, 0.25, 0.12) * (0.7 + uKick), smoothstep(0.045, 0.020, side));
  }
  /* one eye. The lids are the light falling round the hole. rgb, and how much of what is behind it is gone */
  vec4 watching(vec2 p, float R, float kind, float lid, float look) {
    float x = p.x / (2.15 * R), H = 1.22 * R * lid * max(0.0, 1.0 - x * x), y = abs(p.y), in_ = smoothstep(H + 0.004, H - 0.004, y) * step(abs(x), 1.0); vec2 q = (p - vec2(look * R * 0.9, 0.0)) / R; float r = length(q);
    float vein = pow(abs(1.0 - abs(n2(vec2(atan(p.y, p.x) * 6.0, length(p) / R * 2.2 + uT * 0.15)) * 2.0 - 1.0)), 9.0); vec3 tone = mix(vec3(1.0, 0.62, 0.22), kind < 0.0 ? vec3(0.62, 0.42, 1.0) : vec3(1.0, 0.10, 0.05), abs(kind));
    vec3 c = mix(vec3(0.030, 0.018, 0.034), tone * 0.35, vein * 0.8) * smoothstep(1.0, 0.45, abs(x)); c = mix(c, iris(q, kind, 0.30, uFelt, uKick) * (0.95 + 0.45 * uKick), smoothstep(1.02, 0.98, r)); c += tone * exp(-pow(abs((r - 1.03) / 0.07), 2.0)) * 0.45; c *= in_ * (0.55 + 0.45 * smoothstep(H, H * 0.55, y));
    float away = max(0.0, y - H) / R, along = smoothstep(1.25, 0.75, abs(x)), flame = 0.35 + 0.9 * n2(vec2(p.x / R * 5.0 - uT * 1.6 * sign(p.y), away * 3.0 - uT * 1.1)); c += (tone * 0.8 + vec3(0.35, 0.25, 0.15)) * exp(-away * 9.0) * along * flame * (1.0 - in_) * (0.9 + 0.5 * uKick) * smoothstep(0.0, 0.2, lid) + (tone + 0.5) * exp(-pow(abs((y - H) / (0.035 * R + 0.001)), 2.0)) * along * 0.8 * smoothstep(0.0, 0.1, lid);
    return vec4(c, max(in_, exp(-away * 4.0) * along * 0.8 * smoothstep(0.0, 0.3, lid)));
  }
  /* through the hole: a tunnel lined with whatever the screens are showing. One ring of it goes past on every beat, and it opens on the kick */
  vec3 inside(vec2 q, float asp) {
    q *= 1.0 - 0.09 * uKick; float r = max(length(q), 0.004), z = 0.30 * (1.0 + 0.25 * uBand.x) / r + uDeep, a = atan(q.y, q.x) + 0.55 * sin(z * 0.45 + uDeep * 0.06) + uTurn * 3.14159 / uFold, fold = 6.28318 / uFold, f = abs(mod(a, fold) - fold * 0.5) / (fold * 0.5);
    float petal = 0.5 + 0.5 * cos(a * uFold + z * 3.0), deep = smoothstep(0.02, 0.30, r), ring = fract(z), lap = floor(z), near = 1.0 - abs(ring - 0.5) * 2.0;
    vec2 at = vec2(0.10 + 0.80 * f, 0.12 + 0.76 * abs(1.0 - 2.0 * fract(z * 0.25))); vec3 seen = texture2D(tShow, at).rgb, dye = mix(mix(uA, uB2, 0.5 + 0.5 * sin(lap * 2.1 + a)), uC, petal * petal * 0.6), oil = 0.5 + 0.5 * cos(6.28318 * (z * 0.11 + a / 6.28318 + uClap * 0.30 + vec3(0.0, 0.33, 0.67)));
    vec3 col = seen * (0.7 + 0.8 * near) * mix(vec3(1.0), oil * 1.5, 0.45) + mix(dye, oil, 0.35) * (0.10 + 0.55 * petal * near * near);
    col += (uC * 0.6 + dye) * exp(-pow(abs((ring - 0.5) * 9.0), 2.0)) * (0.25 + 1.3 * uKick + 0.7 * uClap);                                          // the ring that is the beat
    float rib = pow(abs(cos(a * uFold * 0.5)), 60.0); col += dye * rib * (0.35 + uBand.x * 1.5) * near;                                       // strings running the whole way down, and the bass on them
    vec2 cell = vec2(floor(a * 14.0), floor(z * 6.0)); col += (oil + 0.5) * step(0.93, h2(cell)) * smoothstep(0.5, 0.1, length(fract(vec2(a * 14.0, z * 6.0)) - 0.5)) * uBand.z * uBand.z * 3.0;   // the cymbals
    float th = atan(q.y, q.x), slot = floor((th / 6.28318 + 0.5) * 48.0), lane = abs(slot - 24.0) / 24.0, loud = (lane < 0.34 ? uBand.x : lane < 0.67 ? uBand.y : uBand.z) * (0.45 + 0.55 * n2(vec2(slot * 1.7, uB * 2.0))) + 0.25 * uKick * (1.0 - lane), gap = smoothstep(0.5, 0.36, abs(fract((th / 6.28318 + 0.5) * 48.0) - 0.5));
    col += mix(uC, oil, 0.35) * 1.5 * gap * smoothstep(0.150, 0.154, r) * smoothstep(0.156 + 0.13 * loud, 0.150 + 0.13 * loud, r) + (uC + 0.4) * exp(-pow(abs((r - 0.147) / 0.003), 2.0));   // and the sound itself, standing round the way out: low at one side, high at the other
    if (uPark > 0.001) col = mix(col, park(col, z, th, r, ring, lap, near), uPark);
    col = col * deep + (uC * 0.7 + vec3(1.0, 0.9, 0.8)) * exp(-r * r * 90.0) * (0.10 + 0.3 * uKick + 0.35 * uBand.w);
    float eyeR = 0.105 + 0.010 * uKick; vec2 e = q / eyeR; if (dot(e, e) < 1.0) col = iris(e, mod(floor(uFelt / 4.0), 2.0) + 1.0, 0.26, uFelt, uKick) * (0.9 + 0.5 * uKick);   // it is still watching: one eye for a bar, then the other
    return min(col, vec3(3.0));
  }
  /* deep colour however bright the screens are */
  vec3 rich(vec3 c) { float top = max(c.r, max(c.g, c.b)); c /= 1.0 + 0.75 * top; float lum = dot(c, vec3(0.35, 0.45, 0.2)); c = max(vec3(0.0), mix(vec3(lum), c, 1.9)); return c * c * 1.5 + c * 0.25; }
  /* the other places. A kaleidoscope of what the screens are showing, three deep, always coming towards you */
  vec3 mandala(vec2 q) {
    float r = max(length(q), 0.004), a = atan(q.y, q.x); vec3 c = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i), z = fract(uDeep * 0.125 + fi / 3.0), s = mix(3.4, 0.4, z), n = 6.0 + 2.0 * fi, fold = 6.28318 / n, turn = a + uDeep * 0.07 * (fi < 0.5 ? 1.0 : -1.0) + fi, f = abs(mod(turn, fold) - fold * 0.5); vec2 k = vec2(cos(f), sin(f)) * r * s;
      vec3 seen = texture2D(tShow, 0.04 + 0.92 * abs(fract(k * 0.5 + vec2(0.13, 0.31 + uDeep * 0.012)) * 2.0 - 1.0)).rgb, oil = 0.5 + 0.5 * cos(6.28318 * (r * s * 0.5 + fi * 0.21 - uDeep * 0.06 + vec3(0.0, 0.33, 0.67))), dye = i == 0 ? uA : i == 1 ? uB2 : uC;
      float edge = 0.75 + 0.28 * cos(turn * n), petal = exp(-pow(abs((r * s - edge) / 0.05), 2.0)) + 0.6 * exp(-pow(abs((r * s - edge * 0.55) / 0.03), 2.0)); c += (seen * (0.35 + 0.9 * oil) + mix(dye, oil, 0.35) * petal * (0.6 + 1.3 * uKick)) * sin(z * 3.14159);
    }
    return rich(c) + (uC * 0.6 + 0.3) * exp(-r * r * 160.0) * (0.2 + 0.6 * uKick);
  }
  /* the stage you just left, falling into itself for ever: one of it every four beats */
  vec3 echo(vec2 q) {
    float L = 1.38629, r = max(length(q), 0.003), l = log(r), a = atan(q.y, q.x) + l * 0.5 + uDeep * 0.05, z = l / L - uDeep * 0.25, f = fract(z), id = floor(z), far_ = exp((f - 1.0) * L) * 0.5; vec2 d = vec2(cos(a), sin(a)) / vec2(uAsp, 1.0) * 1.5;
    vec3 c = mix(texture2D(tNow, clamp(0.5 + d * far_, 0.002, 0.998)).rgb, texture2D(tNow, clamp(0.5 + d * far_ * 0.25, 0.002, 0.998)).rgb, smoothstep(0.72, 1.0, f)), oil = 0.5 + 0.5 * cos(6.28318 * (id * 0.27 + f * 0.27 + vec3(0.0, 0.33, 0.67)));
    c = min(c, vec3(4.0)); float lum = dot(c, vec3(0.35, 0.45, 0.2)); c = mix(c, lum * oil * 2.2, 0.6) * 1.35; return min(c + mix(uC, oil, 0.5) * exp(-pow(abs((f - 0.5) * 16.0), 2.0)) * (0.10 + 0.8 * uKick), vec3(3.0));
  }
  /* oil on water, with the stage somewhere underneath */
  vec3 liquid(vec2 q) {
    vec2 p = q * 1.5; float w1 = fbm(p * 1.3 + uT * 0.10), w2 = fbm(p * 1.5 + vec2(w1 * 2.8, -uT * 0.08) + uDeep * 0.05), h = w2 * 2.6 + length(q) * 0.5 - uDeep * 0.125; vec3 under = min(texture2D(tNow, clamp(vUv + (vec2(w1, w2) - 0.47) * 0.6, 0.002, 0.998)).rgb, vec3(3.0));
    vec3 oil = 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67))), dye = mix(mix(uA, uB2, smoothstep(0.3, 0.6, w1)), uC, smoothstep(0.45, 0.68, w2)); float line = pow(abs(cos(h * 12.0)), 26.0);
    return min(under * oil * 1.3 + mix(dye, oil, 0.4) * (0.12 + 0.75 * w2) + (uC * 0.6 + 0.35) * line * (0.25 + 0.9 * uKick), vec3(3.0));
  }
  void main() {
    vec2 uv = vUv, c = uv - 0.5; float r2 = dot(c, c);
    if (uFish > 0.001) uv = 0.5 + c * (1.0 + uFish * (r2 * 1.5 - 0.30));
    if (uMelt > 0.001) { float k = uMelt * 0.028; uv += vec2(sin(uv.y * 9.0 + uB * 0.8) + 0.5 * sin(uv.y * 23.0 - uB), cos(uv.x * 8.0 - uB * 0.7)) * k; uv.y += uMelt * 0.05 * pow(abs(n2(vec2(uv.x * 14.0, uB * 0.12))), 2.0); }
    if (uKal > 0.001) { vec2 q = (uv - 0.5) * vec2(uAsp, 1.0); float s = 6.28318 / 6.0, a = atan(q.y, q.x) + uB * 0.02, r = length(q); a = abs(mod(a, s) - s * 0.5) + 1.05; vec2 k = vec2(cos(a), sin(a)) * r / vec2(uAsp, 1.0) + 0.5; uv = mix(uv, abs(1.0 - abs(1.0 - k)), smoothstep(0.35, 0.65, uKal)); }
    if (uGlitch > 0.001) { float t = floor(uB * 2.0), row = floor(uv.y * (10.0 + 20.0 * h1(t))); float on = step(1.0 - uGlitch * 0.35, h2(vec2(row, t))); uv.x += (h2(vec2(row, t + 3.0)) - 0.5) * 0.16 * on * uGlitch; }
    if (uVhs > 0.001) uv.x += ((n2(vec2(uv.y * 60.0, uT * 14.0)) - 0.5) * 0.004 + smoothstep(0.06, 0.0, uv.y) * (n2(vec2(uv.y * 200.0, uT * 20.0)) - 0.5) * 0.1) * uVhs;
    vec2 gq = (vUv - uDoorAt) * vec2(uAsp, 1.0); float gr = max(length(gq), 1e-3), ga = atan(gq.y, gq.x), wide = length(vec2(uAsp, 1.0)) * 1.05, open_ = 0.0, rim = 0.0; bool going = uMask > 0.0005; float half_ = 4.0 * uMask * (1.0 - uMask);
    if (going) { // the way in, over whatever the cameras are showing
      if (uDoor < 1.5) { // his eyes, or the big screen: it all rushes at you, and it opens there
        float R = uMask * uMask * wide * 1.25, d = uDoor < 0.5 ? gr * (1.0 + 0.10 * (1.0 - uMask) * sin(ga * 3.0 + log(gr) * 7.0 - uT * 5.0)) : max(abs(gq.x) / 1.78, abs(gq.y)) * 1.35; uv = uDoorAt + (uv - uDoorAt) / (1.0 + uMask * 3.2);
        open_ = smoothstep(R, R * 0.93 - 0.004, d); rim = exp(-pow(abs((d - R) / (0.012 + 0.03 * uMask)), 2.0)) * (1.0 - uMask * uMask); if (uDoor < 0.5) rim += exp(-pow(abs((d - R * 1.5) / 0.12), 2.0)) * pow(abs(0.5 + 0.5 * cos(ga * 24.0 + log(gr) * 9.0 - uT * 6.0)), 5.0) * 0.5 * half_;
      } else if (uDoor < 2.5) { float n = fbm(gq * 2.4 + vec2(0.0, -uT * 0.25) + fbm(gq * 4.2 - uT * 0.1) * 0.9), th = mix(1.2, -0.45, uMask), e = n + 0.12 - gr * 0.2; open_ = smoothstep(th, th + 0.12, e); rim = 0.45 * smoothstep(th - 0.22, th, e) * (1.0 - open_); }
      else if (uDoor < 3.5) { float n = n2(vec2(uv.x * 13.0, 3.7)) * 0.6 + n2(vec2(uv.x * 37.0, 9.1)) * 0.4, line = 1.3 - uMask * 1.45 - 0.3 * n * smoothstep(0.0, 0.25, uMask) * (1.0 - smoothstep(0.85, 1.0, uMask)); open_ = smoothstep(line - 0.008, line + 0.008, vUv.y); rim = exp(-pow(abs((vUv.y - line) / 0.012), 2.0)) * 0.8; uv.y += (1.0 - uv.y) * uMask * (0.35 + 0.5 * n); }
      else { // the picture breaks, piece by piece
        vec2 g = gq * 3.6, i = floor(g), f = g - i, id = vec2(0.0); float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), s = o + vec2(h2(i + o), h2(i + o + 7.7)) - f; float d = dot(s, s); if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d; }
        float when = 0.03 + 0.62 * h2(id + 3.1) + 0.22 * min(1.0, gr), crack = 1.0 - smoothstep(0.0, 0.05, sqrt(d2) - sqrt(d1)); open_ = step(when, uMask); rim = crack * (0.35 + uKick) * half_; uv += (vec2(h2(id), h2(id + 1.3)) - 0.5) * 0.10 * smoothstep(when - 0.3, when, uMask);
      }
      if (uMask > 0.9995) { open_ = 1.0; rim = 0.0; }
    }
    vec2 hq = (vUv - uHoleAt) * vec2(uAsp, 1.0); float hr = max(length(hq), 1e-3), ha = atan(hq.y, hq.x), far_ = length(vec2(uAsp, 1.0)) * 0.78, hz = uSize * far_, lost = 0.0; bool hole_ = uPull + uSize > 0.001, burst = uOut > 0.0 && uOut < 1.0;
    if (hole_) {                                             // everything runs down the drain: nearer the hole is further out in the picture, and wound round it
      float sr = hr * (1.0 + uPull * uPull * 2.6) + uPull * 0.075 / (hr + 0.14), sa = ha + uPull * 1.05 / (hr + 0.24); vec2 q = vec2(cos(sa), sin(sa)) * sr / vec2(uAsp, 1.0) + (uv - vUv); uv = uHoleAt + q;
      vec2 e = max(-uv, uv - 1.0); lost = smoothstep(0.0, 0.05, max(e.x, e.y));
    }
    if (burst) uv -= hq / hr / vec2(uAsp, 1.0) * exp(-pow(abs((hr - uOut * far_ * 1.15) / 0.10), 2.0)) * 0.09;
    uv = clamp(uv, 0.001, 0.999); vec3 col = texture2D(tNow, uv).rgb;
    if (uBlur > 0.001) { col = vec3(0.0); for (int i = 0; i < 14; i++) col += min(texture2D(tNow, clamp(uv + vec2((float(i) - 6.5) / 14.0 * 0.34 * uBlur, 0.0), 0.001, 0.999)).rgb, 6.0); col /= 14.0; }   // the camera whips round
    if (uVhs > 0.001) { col = mix(col, vec3(texture2D(tNow, uv + vec2(0.004, 0.0)).r, col.g, texture2D(tNow, uv - vec2(0.004, 0.0)).b) * (0.94 + 0.06 * sin(uv.y * 900.0)), uVhs); }
    if (uHeat > 0.001) { float l = clamp(dot(col, vec3(0.4, 0.45, 0.15)) * 1.5, 0.0, 1.0); vec3 h = mix(mix(vec3(0.02, 0.0, 0.2), vec3(0.7, 0.0, 0.5), smoothstep(0.0, 0.3, l)), mix(vec3(1.0, 0.4, 0.0), vec3(1.0, 1.0, 0.7), smoothstep(0.55, 1.0, l)), smoothstep(0.25, 0.6, l)); col = mix(col, h, uHeat); }
    if (uTrails > 0.001) { vec2 d = (vUv - 0.5) * rot2(0.012) * (1.0 - 0.022 - uKick * 0.02); vec3 p = texture2D(tPrev, d + 0.5).rgb; if (!(p.r + p.g + p.b >= 0.0 && p.r + p.g + p.b < 60000.0)) p = vec3(0.0); p = mix(p, p.brg, 0.05); float lum = max(p.r, max(p.g, p.b)); p *= smoothstep(0.10, 0.55, lum) / (1.0 + max(0.0, lum - 0.8) * 0.8); col = max(col, p * (0.66 + 0.16 * uTrails) * smoothstep(0.0, 0.25, uTrails)); }  // only lights leave a trail, never faces
    if (going && open_ > 0.001) { vec2 q = gq * (1.0 + 0.05 * sin(uB * 0.4)); col = mix(col, uKind < 0.5 ? rich(inside(q, uAsp)) : uKind < 1.5 ? mandala(q) : uKind < 2.5 ? echo((vUv - 0.5) * vec2(uAsp, 1.0)) : rich(liquid(q)) * 1.15, open_); }
    if (going) col += (uDoor > 1.5 && uDoor < 2.5 ? mix(uA, vec3(0.6), 0.6) * 0.5 : uC * 0.7 + vec3(0.55, 0.5, 0.45)) * rim * 1.3;
    if (uWorld > 0.001) { vec2 q = hq * (1.0 + 0.05 * sin(uB * 0.4)); col = mix(col, uKind < 0.5 ? rich(inside(q, uAsp)) : uKind < 1.5 ? mandala(q) : uKind < 2.5 ? echo((vUv - 0.5) * vec2(uAsp, 1.0)) : rich(liquid(q)) * 1.15, uWorld); }
    if (hole_ || burst) {
      float lg = log(hr), arm = 0.5 + 0.5 * sin(ha * 5.0 + lg * 7.0 + uT * 5.0), thin = pow(abs(0.5 + 0.5 * sin(ha * 13.0 + lg * 17.0 + uT * 9.0)), 6.0);
      vec3 oil = 0.5 + 0.5 * cos(6.28318 * (lg * 0.55 + uT * 0.28 + ha / 6.28318 + vec3(0.0, 0.33, 0.67))), dye = mix(mix(uA, uB2, arm), uC, thin); vec3 beyond = mix(dye, oil, 0.45) * (0.10 + 0.55 * arm * arm + 0.9 * thin) * smoothstep(0.0, 0.35, hr);   // what is left where the picture was
      if (hole_) {
        float near = exp(-hr * 2.4) * uPull; col = mix(col, col * oil * 2.2 + dye * 0.10, clamp(near * 1.3, 0.0, 0.85)); col = mix(col, beyond, lost);
        float w = max(hz, 0.004), show_ = smoothstep(0.0, 0.05, uSize) * (1.0 - smoothstep(0.35, 0.9, uSize)) * (1.0 - uOpen); vec2 d = rot2(0.42) * hq; d.y *= 3.6; float dr = length(d) / w, da = atan(d.y, d.x);
        float disc = smoothstep(1.35, 1.75, dr) * smoothstep(6.2, 2.0, dr) * (0.55 + 0.45 * sin(dr * 7.0 - da * 2.0 - uT * 8.0)) * (1.0 + 0.75 * cos(da)); vec3 fire = mix(vec3(1.0, 0.86, 0.68), mix(uC, oil, 0.4), smoothstep(1.4, 4.2, dr)) * disc * (0.9 + uKick * 0.7) * show_;
        col += fire * step(0.0, d.y); col *= smoothstep(w * 0.97, w * 1.03, hr);                                                          // behind it, then the dark itself
        col += (uC * 0.6 + vec3(1.0, 0.86, 0.72)) * (exp(-pow(abs((hr - w * 1.07) / (w * 0.05 + 0.0015)), 2.0)) * 1.3 + exp(-pow(abs((hr - w * 1.30) / (w * 0.16 + 0.002)), 2.0)) * 0.35) * show_ + fire * step(d.y, 0.0);   // the ring of light, and what passes in front
      }
      if (uOpen > 0.001) {                                                                                                                // somebody is in there
        vec2 asp = vec2(uAsp, 1.0), at = vUv * asp, eL = mix(uHoleAt, uEyeL, uPart) * asp, eR = mix(uHoleAt, uEyeR, uPart) * asp; bool left = distance(at, eL) < distance(at, eR); vec2 p = at - (left ? eL : eR); float kind = left ? uPart : -uPart, R = mix(0.135 * uOpen, uEyeS, uPart), body = 1.0 - uFace * smoothstep(0.80, 1.0, uPart);
        vec4 w = watching(p, max(R, 0.001), kind, uLid, uLook); col = mix(col, w.rgb, w.a * body * (1.0 - uInto)) + w.rgb * (1.0 - w.a) * body * (1.0 - uInto); vec3 tone = left ? mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.10, 0.05), uPart) : mix(vec3(1.0, 0.62, 0.22), vec3(0.62, 0.42, 1.0), uPart);
        for (int i = 0; i < 2; i++) { vec2 o = at - (i == 0 ? eL : eR); col += (i == 0 ? vec3(1.0, 0.13, 0.05) : vec3(0.42, 0.24, 1.0)) * (exp(-length(o) / (R * 2.0)) * 0.24 + exp(-abs(o.y) / (R * 0.12)) * exp(-abs(o.x) / (R * 4.0)) * 0.40) * uPart * (0.35 + 0.8 * uKick); }                     // they burn, on the beat
        if (uInto > 0.001) {                                                                                                              // and then they are all there is
          float d1 = distance(at, eL), d2 = distance(at, eR), h = clamp(0.5 + 0.5 * (d2 - d1) / 0.25, 0.0, 1.0), d = mix(d2, d1, h) - 0.25 * h * (1.0 - h) * uInto, big = mix(R * 0.30, 1.9, uInto * uInto * uInto), wide = big * mix(3.2, 2.0, uInto); vec3 ir = mix(iris((at - eR) / wide, 2.0, big / wide, uFelt, uKick) * 0.8, iris((at - eL) / wide, 1.0, big / wide, uFelt, uKick), smoothstep(0.25, 0.75, h)); tone = mix(vec3(0.62, 0.42, 1.0), vec3(1.0, 0.10, 0.05), h);
          float streak = pow(abs(0.5 + 0.5 * cos(atan(p.y, p.x) * 30.0 + log(length(p) + 0.01) * 8.0 - uT * 9.0)), 5.0); col = mix(col, ir + tone * streak * 0.5 * smoothstep(big, wide, d), smoothstep(wide, wide * 0.82, d) * smoothstep(0.0, 0.10, uInto)); col *= smoothstep(big * 0.94, big, d); col += (tone + 0.35) * exp(-pow(abs((d - big) / (0.05 * big + 0.002)), 2.0)) * (1.0 - uInto);
        }
      }
      if (burst) { float R = uOut * far_ * 1.15; col = mix(col, beyond * 0.9, smoothstep(R - 0.03, R, hr)); col += mix(uC, oil, 0.5) * exp(-pow(abs((hr - R) / 0.035), 2.0)) * 1.2 * (1.0 - uOut); }
    }
    if (uTun > 0.0 && uTun < 1.0) {                          // out of one world and into the next
      vec2 q = (vUv - 0.5) * vec2(uAsp, 1.0); float r = max(length(q), 1e-3), a = atan(q.y, q.x), reach = length(vec2(uAsp, 1.0)) * 0.5;
      float hole = smoothstep(0.0, 0.42, uTun) * reach * 1.25, out_ = smoothstep(0.62, 1.0, uTun); out_ *= out_ * reach * 1.4;
      float bend = 1.0 + 0.2 * sin((a + 0.5 * log(r)) * 7.0); float n = uT * 2.2 - log(r / bend) / 0.35066, id = floor(n), f = fract(n), k = mod(id, 4.0);
      vec3 band = k < 1.0 ? uA : k < 2.0 ? uB2 : k < 3.0 ? uC : uA * 0.4; band = mix(band * (0.6 + 0.4 * f), vec3(0.03, 0.02, 0.05), smoothstep(0.07, 0.02, min(f, 1.0 - f))) * smoothstep(0.02, 0.4, r);
      float in_ = smoothstep(hole, hole - 0.03, r) * smoothstep(out_ - 0.03, out_, r); col = mix(col, band, in_);
      col += (uC * 0.6 + 0.4) * exp(-pow(abs((r - hole) / 0.02), 2.0)) * (1.0 - smoothstep(0.35, 0.45, uTun)) * 0.8;
    }
    if (uGhost > 0.001) col = mix(col, texture2D(tOld, 0.5 + (vUv - 0.5) * (1.0 - 0.05 * (1.0 - uGhost))).rgb, uGhost);       // the last shot, still there
    if (uInk > 0.001) { float l = dot(col, vec3(0.35, 0.45, 0.20)); col = mix(col, uInkC * l * 1.9 + vec3(1.0) * max(0.0, l - 1.1) * 0.5, uInk); }                    // everything in one colour
    if (uVeil > 0.001) {                                       // smoke across the lens
      vec2 q = vUv * vec2(uAsp, 1.0) * 2.2 + vec2(uT * 0.35, -uT * 0.6); float n = fbm(q + fbm(q * 1.7) * 1.4), k = smoothstep(1.0 - uVeil * 1.35, 1.35 - uVeil * 1.35, n * 0.9 + 0.1 + 0.25 * (1.0 - vUv.y));
      col = mix(col, mix(uA, uB2, n) * (0.10 + 0.22 * n) + 0.05 * n, max(k, smoothstep(0.75, 1.0, uVeil)));
    }
    col = mix(col, uC * 0.35 + 1.0, uWhite);
    gl_FragColor = vec4(col, 1.0);
  }`;

/**
 * Most of that program is places to go: the hole, the eyes, the doors, the tunnel. A graphics card pays for all of it even
 * when none of them is there, so there is a short one without them, for the rest of the time. It draws exactly the same.
 */
const PLACES = ["uMask", "uPull", "uSize", "uOut", "uWorld", "uOpen", "uTun"] as const;
export type Dials = Record<(typeof PLACES)[number], number>;
const SHORT = FRAG.replace("/*short*/", PLACES.map((p) => `#define ${p} 0.0`).join("\n"));
const between = (v: number) => v > 0 && v < 1;
/** Nothing is open: the short program will do. */
export const ordinary = (d: Dials): boolean => d.uMask + d.uPull + d.uSize + d.uWorld + d.uOpen <= 0 && !between(d.uOut) && !between(d.uTun);

type Dial = "uHole" | "uTrails" | "uKal" | "uMelt" | "uGlitch" | "uVhs" | "uHeat" | "uFish";
const DIAL: Record<Exclude<FxId, "none" | "tunnel">, Dial> = { trails: "uTrails", kaleido: "uKal", melt: "uMelt", glitch: "uGlitch", vhs: "uVhs", thermal: "uHeat", fisheye: "uFish", blackhole: "uHole" };
const DIALS = Object.values(DIAL);

export class Psyche extends Pass {
  private mat: THREE.ShaderMaterial; private short: THREE.ShaderMaterial; private quad: FullScreenQuad; private prev: THREE.WebGLRenderTarget; private keep: THREE.WebGLRenderTarget;
  /** What the show wants, 0..1 each. */
  readonly want: Partial<Record<FxId, number>> = {};
  /** The lens the current camera has on. */
  fish = 0;
  private tun = 1;
  /** The black hole: seconds since it opened (none: -1), and how long it has to eat everything. */
  private holeT = -1; private fall = 3;
  /** Where on the picture it is, 0..1 from the bottom left. */
  readonly holeAt = new THREE.Vector2(0.5, 0.56);
  /** The join between two cameras, set every frame by whoever is cutting. See cuts.ts. */
  readonly join = { keep: false, ghost: 0, veil: 0, blur: 0 };
  /** 0..1 blown out, and 0..1 everything in `inkColour`. */
  white = 0; ink = 0; readonly inkColour = new THREE.Color();
  private old: THREE.WebGLRenderTarget; private copy: THREE.ShaderMaterial;
  /** Whether what the trails are made of moves on this frame. See Pace. */
  step = true;
  /** Reduced motion: only the still ones (colour, not movement). */
  calm = false;

  constructor(pal: Palette) {
    super();
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.prev = new THREE.WebGLRenderTarget(4, 4, o); this.keep = new THREE.WebGLRenderTarget(4, 4, o); this.old = new THREE.WebGLRenderTarget(4, 4, o);
    this.copy = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: "uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv); }", uniforms: { t: { value: null } }, depthTest: false, depthWrite: false });
    const u: Record<string, THREE.IUniform> = { tNow: { value: null }, uMask: { value: 0 }, uDoor: { value: 0 }, uKind: { value: 0 }, uDoorAt: { value: this.doorAt }, tPrev: { value: this.prev.texture }, tOld: { value: this.old.texture }, uGhost: { value: 0 }, uVeil: { value: 0 }, uBlur: { value: 0 }, uWhite: { value: 0 }, uInk: { value: 0 }, uInkC: { value: this.inkColour }, uT: { value: 0 }, uB: { value: 0 }, uKick: { value: 0 }, uAsp: { value: 1 }, uTun: { value: 1 }, uPull: { value: 0 }, uSize: { value: 0 }, uOut: { value: 0 }, uWorld: { value: 0 }, uDeep: { value: 0 }, uBass: { value: 0 }, tShow: { value: null }, uHoleAt: { value: this.holeAt }, uOpen: { value: 0 }, uPart: { value: 0 }, uInto: { value: 0 }, uLook: { value: 0 }, uLid: { value: 0 }, uEyeS: { value: 0.11 }, uFace: { value: 0 }, uFold: { value: 8 }, uTurn: { value: 0 }, uClap: { value: 0 }, uFelt: { value: 0 }, uPark: { value: 0 }, uEyeL: { value: this.eyeL }, uEyeR: { value: this.eyeR }, uBand: { value: this.band }, uA: { value: pal.a }, uB2: { value: pal.b }, uC: { value: pal.c } };
    for (const d of DIALS) u[d] = { value: 0 };
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false });
    this.short = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHORT, uniforms: u, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.mat);
    this.enabled = false;
  }
  /** Travel through the tunnel into the next song. */
  travel(): void { if (!this.calm) this.tun = 0; }
  /** Tripping out, by way of something on the stage: how far in, which door and what is behind it (trips.ts), and where the door is on the picture. */
  mask = 0; door = 0; kind = 0; readonly doorAt = new THREE.Vector2(0.5, 0.5);
  /** Inside it: 0..1 how much of the picture that is, the bass, and the picture on the walls. */
  world = 0; bass = 0; show: THREE.Texture | null = null;
  /** Somebody looks out of it. How many beats it is open for, what they are doing (gaze.ts), and where on the picture the two eyes go: how big, and whether they are somebody's own. */
  private watchFor = 0; seen: Gaze | null = null; readonly eyeL = new THREE.Vector2(); readonly eyeR = new THREE.Vector2(); eyeSize = 0.11; onFace = 0;
  /** Bass, middle, top and voice, 0..1; the beat people move to; and whether the way through is a fairground. */
  readonly band = new THREE.Vector4(); felt = 0; park = 0;
  /** 0..1 of the way from opening to closing; -1: it isn't there. */
  get way(): number { return this.holeT >= 0 && this.holeT < this.fall ? this.holeT / this.fall : -1; }
  /** It has everything: the moment it closes. */
  get closed(): boolean { return this.holeT >= this.fall; }
  /** Out the other side: the next world opens from the middle. */
  emerge(): void { if (!this.calm) this.holeT = this.fall; }
  /** Open the black hole. Everything is inside it after `fall` seconds, and then the next world bursts out. */
  absorb(fall: number, beats = 0): void { if (!this.calm && !this.absorbing) { this.holeT = 0; this.fall = Math.max(0.6, fall); this.watchFor = beats; } }
  /** The drop landed: let go now, whatever the clock says. */
  release(): void { if (this.holeT >= 0 && this.holeT < this.fall) this.holeT = this.fall; }
  get absorbing(): boolean { return this.holeT >= 0; }
  get travelling(): number { return this.tun; }

  tick(dt: number, t: number, beat: number, kick: number, real = dt): void {
    const u = this.mat.uniforms; let on = false;
    for (const [fx, d] of Object.entries(DIAL) as [FxId, Dial][]) {
      let to = this.want[fx] ?? 0; if (d === "uFish") to = Math.max(to * 0.6, this.fish); if (this.calm && d !== "uHeat") to = 0;
      u[d].value += (to - u[d].value) * (1 - Math.exp(-dt / (to > u[d].value ? 0.08 : 0.4))); if (u[d].value < 0.003 && !to) u[d].value = 0; on ||= u[d].value > 0;
    }
    if (d_cut(this.fish, u.uFish.value)) u.uFish.value = this.fish; // a camera cut changes the glass at once
    this.tun = Math.min(1, this.tun + real / 4.2); u.uTun.value = this.tun; u.uT.value = t; u.uB.value = beat; u.uKick.value = kick;
    if (this.holeT >= 0) this.holeT += real;
    const h = swallow(this.holeT, this.fall), stay = u.uHole.value; if (!h.on) this.holeT = -1;
    const g = this.seen = this.watchFor > 0 && this.way >= 0 ? gaze(this.way, this.watchFor) : null; u.uOpen.value = g?.open ?? 0; u.uPart.value = g?.part ?? 0; u.uInto.value = g?.into ?? 0; u.uLook.value = g?.look ?? 0; u.uLid.value = g?.lid ?? 0; u.uEyeS.value = this.eyeSize; u.uFace.value = this.onFace;
    if (g) { h.pull = (h.pull + (0.06 - h.pull) * g.part) * (1 - g.into) + g.into * g.into; h.size *= 1 - Math.min(1, g.open * 2) * (this.way < 0.97 ? 1 : 0); } // it holds its breath while they look at you
    const p = pulse(this.felt); u.uFold.value = p.fold; u.uTurn.value = p.turn; u.uClap.value = p.clap; u.uFelt.value = this.felt; u.uPark.value = this.park;
    u.uPull.value = Math.max(h.pull, stay * 0.34); u.uSize.value = Math.max(h.size, stay * 0.085 * (1 + kick * 0.3)); u.uOut.value = h.on ? h.out : 0; on ||= h.on;
    u.uWorld.value = this.calm ? 0 : this.world; u.uDeep.value = p.travel; u.uMask.value = this.calm ? 0 : this.mask; u.uDoor.value = this.door; u.uKind.value = this.kind; on ||= this.mask > 0; u.uBass.value = this.bass; u.tShow.value = this.show; on ||= this.world > 0;
    const j = this.join; u.uGhost.value = j.ghost; u.uVeil.value = j.veil; u.uBlur.value = j.blur; u.uWhite.value = this.white; u.uInk.value = this.ink;
    this.enabled = on || this.tun < 1 || j.keep || j.ghost + j.veil + j.blur + this.white + this.ink > 0.001;
  }
  setSize(w: number, h: number): void { this.old.setSize(w, h); this.prev.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); this.keep.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); this.mat.uniforms.uAsp.value = w / Math.max(1, h); }
  /** Have both programs ready, so that neither the first trail nor the first hole makes the picture stutter. */
  prepare(r: THREE.WebGLRenderer): void {
    const flat = new THREE.PlaneGeometry(2, 2), all = new THREE.Group(), to = r.getRenderTarget(); all.add(new THREE.Mesh(flat, this.short), new THREE.Mesh(flat, this.mat));
    r.setRenderTarget(this.prev); void r.compileAsync(all, new THREE.OrthographicCamera()).catch(() => undefined).then(() => flat.dispose()); r.setRenderTarget(to);
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget): void {
    const u = this.mat.uniforms, places = Object.fromEntries(PLACES.map((p) => [p, u[p].value as number])) as Dials, mat = ordinary(places) ? this.short : this.mat;
    u.tNow.value = read.texture; u.tPrev.value = this.prev.texture; this.quad.material = mat;
    if (this.join.keep) { this.copy.uniforms.t.value = read.texture; this.quad.material = this.copy; r.setRenderTarget(this.old); this.quad.render(r); this.quad.material = mat; }
    if (u.uTrails.value > 0) { if (this.step) { r.setRenderTarget(this.keep); this.quad.render(r); [this.prev, this.keep] = [this.keep, this.prev]; } u.tPrev.value = this.keep.texture; }
    r.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(r);
  }
  dispose(): void { this.prev.dispose(); this.keep.dispose(); this.old.dispose(); this.copy.dispose(); this.mat.dispose(); this.short.dispose(); this.quad.dispose(); }
}
const d_cut = (want: number, now: number) => Math.abs(want - now) > 0.4;
