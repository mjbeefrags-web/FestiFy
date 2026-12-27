/**
 * Everybody on stage: the performer, the dancers, the giant (the performer again, forty metres tall, making
 * the same moves) and whoever climbs up out of the crowd. Bodies and moves come from Blender; here it is
 * decided who is where, doing what, on which beat. Each kind of body is one draw call.
 */
import * as THREE from "three";
import type { FormationId, MoveId } from "../show/plan";
import { drawingOf, isToy, loadStar, sheetsOf, type People, loadPeople, rowAt, type Shape, type StarId } from "./assets";
import type { FigureId } from "../show/figures";
import { DESK, rises } from "./desk";
import { TREE } from "./tree";
import { deckAt, type Guest, HOLD, invader, INVASION, MARK, place, type Spot } from "./choreo";
import { routine } from "./routine";
import { surfer, surfFor } from "./surfers";
import { BRINK, jumpAt, jumpers, JUMPS, type JumpId, jumpFor, landsAt, type Leap, plunge, plungeFor, plungeLands, PIT_FROM, pitRun, pitRunFor } from "./jumps";
import { beside, CREWS, stepAside, way } from "./roam";
import type { Palette } from "./fixtures";
import { IRIS, NOISE } from "./glsl";
import { bodyOf, CLOTH, fit, HEADS, poseTexture, SKIN } from "./people";
import { chase, flop, flopFor, flopLands, flopRoom, GAG, type Runner, saucer, slip } from "./gags";
import { type Bang, brawlBangs, brawlers, FALLOUT, leak, leakBangs, pairBangs, scrap, scrapFor, two, twoBangs, waltz } from "./scraps";
import { LANDS } from "./marks";
import { loadPicture } from "./pictures";

/** People on a stage this size need to be a little larger than life to read. */
const SIZE = 1.26;
const enum Role { Lead, Dancer, Guest, Giant }

const VERT = /* glsl */ `
  #define JOINTS 4
  ${SKIN}
  attribute vec4 aAt;    // where they stand, and which way they face
  attribute vec4 aBody;  // size (below zero: seen in a mirror), lying down (1 back, -1 front), who, role
  attribute vec4 aMove;  // the row they are on, the row they are leaving, how far across, what they hold
  varying vec3 vN; varying vec3 vW; varying vec3 vL; flat varying float vMat; varying float vAo; flat varying float vWho; flat varying float vRole;
  #ifdef STAR
  varying vec3 vR; uniform vec3 uSway;
  #endif
  #ifdef SCULPT
  attribute vec2 aSheet; varying vec2 vSheet; varying mat3 vTurn; flat varying float vFlag; uniform float uFly, uSpin;
  #endif
  void main() {
    vec3 rest = position * uFit.x, bent = normal, P, N;
    #ifdef STAR
    vR = normal;
    #ifdef SCULPT
    vSheet = aSheet; vFlag = aPaint.z;
    if (aPaint.x > 23.5 && aPaint.x < 24.5) {                  // every plait knows how far along it each point is: the ends fly, the roots stay, and what flies out also flies up
      // it swings from its root and keeps its length: turned about the root, further the further along it you are, and never through the skull
      float az = (aSheet.x * 2.0 - 1.0) * 3.14159, el = aSheet.y * 1.5708, id = fract(aSheet.x * 97.0 + aSheet.y * 31.0), run = aPaint.w / 255.0 * 0.32, free = smoothstep(0.015, 0.20, run);
      vec3 mid = vec3(0.0, 1.715, 0.0), dir = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), root = mid + dir * 0.105, out_ = normalize(vec3(dir.x, 0.0, dir.z) + 1e-4), round_ = vec3(out_.z, 0.0, -out_.x);
      vec3 pull = uSway * (3.0 + 1.4 * id) + out_ * uFly * (1.25 + 0.7 * id) + round_ * uSpin * (0.75 + 0.4 * id), axis = cross(vec3(0.0, -1.0, 0.0), pull); float by = length(axis);
      if (by > 1e-4) { axis /= by; by = min(by, 1.9) * free; float cb = cos(by), sb = sin(by); vec3 d = rest - root; float was = length(rest - mid);
        d = d * cb + cross(axis, d) * sb + axis * dot(axis, d) * (1.0 - cb); bent = bent * cb + cross(axis, bent) * sb + axis * dot(axis, bent) * (1.0 - cb); rest = root + d;
        vec3 o = rest - mid; float now = length(o); rest = mid + o * max(1.0, min(was, 0.118) / max(now, 1e-4)); }
    }
    #else
    if (aPaint.x > 23.5 && aPaint.x < 24.5) { float hang = max(0.0, 1.745 - rest.y) * 3.2; rest += uSway * hang * (0.75 + 0.5 * fract(rest.x * 61.0 + rest.z * 37.0)); }   // the hair follows a moment later
    #endif
    #endif
    rest = swollen(rest, aPaint.x, 1.0); posed(aMove.x, rest, bent, P, N);
    #ifdef SCULPT
    mat3 turning = turn;
    #endif
    if (aMove.z < 0.999) { vec3 Q, M; posed(aMove.y, rest, bent, Q, M); P = mix(Q, P, aMove.z); N = mix(M, N, aMove.z);
      #ifdef SCULPT
      turning = turning * aMove.z + turn * (1.0 - aMove.z);
      #endif
    }
    float mirror = sign(aBody.x); P.x *= mirror; N.x *= mirror;
    float role = aBody.w, a = -aBody.y * 1.5708, ca = cos(a), sa = sin(a); P.y -= 0.95 * abs(aBody.y);
    P.yz = vec2(ca * P.y - sa * P.z, sa * P.y + ca * P.z); N.yz = vec2(ca * N.y - sa * N.z, sa * N.y + ca * N.z);
    float c = cos(aAt.w), s = sin(aAt.w); P.xz = vec2(c * P.x + s * P.z, -s * P.x + c * P.z); N.xz = vec2(c * N.x + s * N.z, -s * N.x + c * N.z);
    #ifdef SCULPT
    vTurn = mat3(vec3(c, 0.0, -s), vec3(0.0, 1.0, 0.0), vec3(s, 0.0, c)) * mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, ca, sa), vec3(0.0, -sa, ca)) * turning;
    #endif
    vec3 w = P * abs(aBody.x) + aAt.xyz; vN = N; vW = w; vL = rest; vMat = aPaint.x; vAo = aPaint.y / 255.0; vWho = aBody.z; vRole = role + (role > 1.5 && role < 2.5 ? 0.4 * abs(aBody.y) : 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    // nobody stands against the lens: whoever is within arm's reach of the live camera steps out of its picture
    vec3 off = aAt.xyz - cameraPosition;
    if (dropped(aPaint.x, aMove.w) || (role > 0.5 && role < 2.5 && length(off.xz) < 1.8 && abs(off.y) < 2.6)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAG = /* glsl */ `
  uniform float uT, uKick, uLevel, uFlood, uHeat, uStrobe, uSolo, uNova; uniform vec3 uA, uB, uC;
  varying vec3 vN; varying vec3 vW; varying vec3 vL; flat varying float vMat; varying float vAo; flat varying float vWho; flat varying float vRole;
  ${NOISE} ${IRIS}
  ${CLOTH}
  #ifdef STAR
  varying vec3 vR; uniform sampler2D uArt; uniform vec3 uDye[27]; uniform float uEyes, uPour, uSink;
  /* where the drawing goes: four squares on one sheet. The same numbers as in art/festival/stars.py */
  vec4 drawn(float m) {
    vec3 r = normalize(vR); vec2 uv = vec2(-1.0); vec4 q;
    if (m < 0.5 && r.z > 0.15) { if (vL.y > 1.555 && abs(vL.x) < 0.11) uv = (vL.xy - vec2(-0.11, 1.555)) / 0.22 * 0.5 + vec2(0.0, 0.5); else if (vL.y > 1.12 && vL.y < 1.44 && abs(vL.x) < 0.16) uv = (vL.xy - vec2(-0.16, 1.12)) / 0.32 * 0.5; }
    else if ((m == 1.0 || m == 23.0) && vL.y > 0.95) {
      float s = vL.x > 0.0 ? 1.0 : -1.0, along = dot(vL - vec3(s * 0.19, 1.435, 0.0), vec3(s * 0.70711, -0.70711, 0.0));
      if (m == 1.0 && r.z > 0.2 && vL.y > 1.12 && vL.y < 1.44 && abs(vL.x) < 0.16) uv = (vL.xy - vec2(-0.16, 1.12)) / 0.32 * 0.5;
      else if (r.z < -0.2 && abs(vL.x) < 0.185 && (along < 0.08 || vL.y < 1.40) && vL.y < 1.46) uv = (vec2(-vL.x, vL.y) - vec2(-0.23, 1.00)) / 0.46 * 0.5 + 0.5;
      else if (along > 0.08 && dot(r, vec3(s * 0.70711, 0.70711, 0.0)) > 0.2) uv = vec2(0.5 + min(1.0, along / 0.50) * 0.5, (s < 0.0 ? 0.25 : 0.0) + 0.25 * clamp(0.5 + s * vL.z / 0.16, 0.0, 1.0));
    }
    vec2 fx = dFdx(vL.xy), fy = dFdy(vL.xy); return uv.x < 0.0 ? vec4(0.0) : textureLod(uArt, uv, max(0.0, log2(max(length(fx), length(fy)) * 2200.0) - 0.5));
  }
  #endif
  #ifdef SCULPT
  varying vec2 vSheet; varying mat3 vTurn; flat varying float vFlag; uniform sampler2D uSheet, uBumps, uShine; uniform vec4 uEye; uniform float uWatch, uFelt;
  /* his eyes when he is watching: the red one and the violet one, on the ball itself, so the lids still close over them */
  vec3 watching(vec3 was) { vec2 p = (vL.xy - vec2(sign(vL.x) * uEye.x, uEye.y)) / (uEye.w * 0.66); float r = length(p), k = vL.x < 0.0 ? 1.0 : 2.0; vec3 c = mix(was * 0.25 + (k < 1.5 ? vec3(0.10, 0.004, 0.0) : vec3(0.03, 0.015, 0.09)) * smoothstep(1.9, 0.9, r), iris(p, k, 0.28, uFelt, uKick) * (k < 1.5 ? 1.5 : 0.75) * (1.0 + uKick * 0.6), smoothstep(1.03, 0.97, r)); return mix(was, c, uWatch); }
  /* what one lamp does to a glossy thing: the colour it lights up, the shine on the paint, and the shine on the lacquer over it */
  vec3 lit(vec3 L, vec3 lamp, vec3 n, vec3 soft, vec3 v, vec3 base, float rough, float metal, float coat) {
    vec3 h = normalize(L + v); float nl = max(0.0, dot(n, L)), nh = max(0.0, dot(n, h)), a = max(0.03, rough * rough), a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
    float f = pow(max(0.0, 1.0 - dot(v, h)), 5.0), sh = max(0.0, dot(soft, h)), e = 0.0075, k = sh * sh * (e - 1.0) + 1.0; vec3 F = mix(vec3(0.045), base, metal);
    return lamp * nl * (base * (1.0 - metal) + (F + (1.0 - F) * f) * min(a2 / (d * d) * 0.25, 9.0) + coat * (0.05 + 0.95 * f) * min(e / (k * k) * 0.25, 14.0));
  }
  /* and the soft boxes, screens and beams it mirrors: broad, wet-looking patches */
  vec3 mirrored(vec3 r, float rough, vec3 front, vec3 a, vec3 b, vec3 top) {
    float w = 0.10 + rough * 0.5; return front * smoothstep(0.90 - w, 0.97, dot(r, normalize(vec3(0.25, 0.55, 0.8)))) + a * smoothstep(0.80 - w, 0.96, dot(r, normalize(vec3(-0.92, 0.25, 0.05)))) + b * smoothstep(0.80 - w, 0.96, dot(r, normalize(vec3(0.92, 0.25, 0.05)))) + top * smoothstep(0.75 - w, 0.98, r.y);
  }
  #endif
  void main() {
    #ifdef SCULPT
    {
      vec3 v = normalize(cameraPosition - vW), soft = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), n = soft, base = uDye[int(floor(vMat + 0.5))]; float m = floor(vMat + 0.5), rough = 0.42, metal = 0.0, shade = vAo, coat = 0.0; bool eyes = vFlag > 1.5;
      if (vFlag > 0.5) { base = texture2D(uSheet, vSheet).rgb; vec3 g = texture2D(uShine, vSheet).rgb; rough = g.r; shade = g.g * mix(1.0, vAo, 0.35); metal = g.b; n = normalize(vTurn * (texture2D(uBumps, vSheet).xyz * 2.0 - 1.0)) * (gl_FrontFacing ? 1.0 : -1.0); coat = m < 0.5 ? 0.85 : m == 23.0 ? 0.45 : 0.10; if (eyes) coat = 2.0; }
      else if (m == 25.0) { metal = 1.0; rough = 0.24; } else if (m == 24.0) { rough = 0.36; coat = 0.35; } else if (m == 7.0) { metal = 0.6; rough = 0.30; base = vec3(0.16); } else if (m == 11.0) { base = vec3(0.34, 0.50, 0.62); rough = 0.08; coat = 1.0; }
      bool huge = vRole > 2.5; float open = shade * (0.4 + 0.6 * shade), dusk = 1.0, burn = 0.0; vec3 a = uA, b = uB, k = mix(vec3(0.95, 0.90, 0.84), uC, 0.15), c;
      if (huge) {                                              // the other one of him, the size of a tower block: he comes up out of the smoke, and goes back into it
        float gas = fbm3(vW * 0.10 + vec3(0.0, -uT * 0.16, 0.0)), grit = h3(floor(vec3(gl_FragCoord.xy, 1.0))), there = smoothstep(uSink - 3.0, uSink + 9.0, vW.y + (gas - 0.5) * 11.0) * (1.0 - smoothstep(0.0, 1.0, uPour * 1.5 - gas * 0.5)); if (there < grit * 0.98 + 0.01) discard;
        // nearly black, and drawn by the light on his edges: cold blue from one side and above, a thin line of the show's own colour from the other, hardly anything from the front
        dusk = 0.35 + 0.65 * there; burn = 1.0 - there; vec3 cold = mix(uB, vec3(0.10, 0.28, 1.0), 0.80), warm = mix(uA, vec3(1.0, 0.34, 0.10), 0.55), moon = vec3(0.45, 0.62, 1.0); base *= eyes ? 1.0 : 0.62;
        c = lit(normalize(vec3(-0.35, 0.60, 0.72)), moon * 1.05, n, soft, v, base, rough, metal, coat * 0.45) + lit(normalize(vec3(-0.93, 0.30, -0.22)), cold * 7.5, n, soft, v, base, rough, metal, coat) + lit(normalize(vec3(0.95, 0.15, -0.28)), warm * 3.6, n, soft, v, base, rough, metal, coat * 0.8) + lit(normalize(vec3(0.10, 0.88, -0.45)), cold * 4.0, n, soft, v, base, rough, metal, coat) + base * vec3(0.10, 0.13, 0.24);
        float graze = pow(max(0.0, 1.0 - dot(n, v)), 4.0); c = c * open + mirrored(reflect(-v, n), rough, moon * 0.22, cold * 1.1, warm * 0.55, moon * 0.30) * (0.045 + 0.955 * graze) * (0.35 + coat) * open; c *= 1.0 + uKick * 0.30;
        c /= 1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 0.42) * 1.5; c = c * dusk + warm * burn * 0.30; if (eyes) c = watching(base * (1.25 + uKick * 0.5)) * dusk; gl_FragColor = vec4(c * max(uLevel, 0.6), 1.0); return;
      }
      float day = 1.0 - uFlood * 0.85, alone = 1.0 - uSolo * 0.7, kick = 0.75 + uKick * 0.6;
      c = lit(normalize(vec3(0.25, 0.70, 0.80)), k * 3.1 * day * mix(1.0, 1.35, uSolo), n, soft, v, base, rough, metal, coat) + lit(normalize(vec3(-0.90, 0.30, -0.05)), a * 6.5 * alone * kick, n, soft, v, base, rough, metal, coat) + lit(normalize(vec3(0.90, 0.30, -0.05)), b * 6.5 * alone * kick, n, soft, v, base, rough, metal, coat) + lit(normalize(vec3(0.0, 0.75, -0.75)), mix(uC, vec3(1.0), 0.4) * (3.0 + uFlood * 6.0) * kick, n, soft, v, base, rough, metal, coat) + base * 0.30;
      c = c * open + mirrored(reflect(-v, n), rough, k * 0.8 * day, a * 1.6 * alone * kick, b * 1.6 * alone * kick, mix(uC, vec3(1.0), 0.4) * 0.8) * mix(vec3(0.045 + 0.955 * pow(max(0.0, 1.0 - dot(n, v)), 4.5)), base, metal) * (0.30 + coat + metal) * open;
      float back = pow(max(0.0, 1.0 - dot(n, v)), 2.6); c += (mix(a, b, 0.5 + 0.5 * n.x) * back * uFlood * 0.6 + vec3(1.0, 0.42, 0.12) * (back * 0.7 + 0.10 * max(0.0, 0.5 - n.y)) * uHeat * 0.5 + vec3(0.8, 0.85, 1.0) * (base + back * 0.4) * uStrobe * 0.7 + vec3(0.55, 0.2, 1.0) * max(0.0, n.y) * uNova * 0.5) * shade;
      c /= 1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 0.55) * 1.1; vec3 off = (vL - vec3(sign(vL.x) * uEye.x, uEye.y, uEye.z)) / 0.016;
      if (eyes) c = mix(c, vec3(1.0, 0.94, 0.80) * (1.5 + uKick * 0.8), uEyes * 0.92 * (1.0 - uWatch)); if (eyes) c = watching(c); c += vec3(1.0, 0.72, 0.32) * exp(-dot(off, off) * 0.12) * uEyes * 0.35 * step(0.0, vL.z) + mix(uC, vec3(1.0, 0.8, 0.5), 0.5) * back * uPour * 2.2;
      gl_FragColor = vec4(c * (eyes ? max(uLevel, 0.8 * uWatch) : uLevel), 1.0); return;   // the lights can go out; his eyes don't
    }
    #endif
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float mat = floor(vMat + 0.5); bool visor = mat == 6.0, trim = mat == 5.0;
    #ifdef STAR
    vec4 ink = drawn(mat); vec3 dyed = mix(uDye[int(mat)], ink.rgb, ink.a); vec2 eye = vec2((abs(vL.x) - 0.032) / 0.0158, (vL.y - 1.689) / 0.0098); float lit = mat < 0.5 && vL.z > 0.03 ? smoothstep(1.25, 0.75, length(eye)) : 0.0;
    if (vRole > 2.5) {                                       // the other one of him, the size of a tower block: skin, but with the night showing through it
      float edge = pow(abs(1.0 - max(0.0, dot(n, v))), 2.4), gas = fbm3(vW * 0.10 + vec3(0.0, -uT * 0.16, 0.0)), grit = h3(floor(vec3(gl_FragCoord.xy, 1.0)));
      float there = smoothstep(uSink - 3.0, uSink + 9.0, vW.y + (gas - 0.5) * 11.0) * (1.0 - smoothstep(0.0, 1.0, uPour * 1.5 - gas * 0.5)); if (there < grit * 0.98 + 0.01) discard;
      vec3 cell = floor(vW * 1.1); float star = step(0.955, h3(cell)) * smoothstep(0.45, 0.0, length(fract(vW * 1.1) - 0.5)) * (0.5 + 0.5 * sin(uT * 3.0 + h3(cell) * 80.0));
      float under = max(0.0, dot(n, normalize(vec3(0.25, -0.55, 0.8)))), over = max(0.0, dot(n, normalize(vec3(-0.6, 0.6, 0.35)))); vec3 warm = mix(uA, vec3(1.0, 0.5, 0.22), 0.4);
      vec3 c = (dyed + 0.008) * (0.28 + under * 5.6 * warm + over * 5.5 * mix(uB, vec3(1.0), 0.6)) * (0.25 + 0.75 * vAo) * (1.0 + uKick * 0.35) + mix(uA, uC, 0.45) * edge * (1.1 + uKick * 0.8) * vAo + vec3(0.9, 0.9, 1.0) * star * 0.7 * (1.0 - under);
      c += pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.2, 0.1, 1.0)))), 18.0) * warm * 0.35 * vAo; c = mix(c, ink.rgb * (1.5 + uKick * 0.9), lit) + warm * (1.0 - there) * 0.5;
      gl_FragColor = vec4(c * max(uLevel, 0.55), 1.0); return;
    }
    #endif
    if (vRole > 2.5) {                                       // the giant: a night sky in the shape of a person
      float edge = pow(abs(1.0 - max(0.0, dot(n, v))), 2.4), gas = fbm3(vW * 0.09 + vec3(0.0, -uT * 0.12, 0.0));
      vec3 cell = floor(vW * 1.3); float star = step(0.94, h3(cell)) * smoothstep(0.45, 0.0, length(fract(vW * 1.3) - 0.5)) * (0.5 + 0.5 * sin(uT * 3.0 + h3(cell) * 80.0));
      vec3 k = mix(uA, uB, clamp(vW.y / 40.0, 0.0, 1.0));
      vec3 c = k * (0.015 + pow(abs(gas), 3.0) * 1.5 + edge * (0.5 + uKick * 0.6)) * (0.35 + 0.65 * vAo) + vec3(0.9, 0.9, 1.0) * star * 1.3 + mix(uC, vec3(1.0), 0.3) * (visor ? 0.9 + uKick : trim ? 0.4 : 0.0);
      gl_FragColor = vec4(c * uLevel * 0.9, 1.0); return;
    }
    bool lead = vRole < 0.5, guest = vRole > 1.5;
    float grain = n3(vL * 90.0) - 0.5; n = normalize(n + 0.10 * vec3(grain, n3(vL * 90.0 + 7.0) - 0.5, -grain));   // the weave
    bool cloak = mat == 1.0 || mat == 2.0 || mat == 14.0;    // and the folds it falls in
    if (cloak) { vec3 q = vec3(vL.x * 17.0, vL.y * 5.0, vL.z * 17.0); float f0 = n3(q); n = normalize(n + 0.75 * vec3(n3(q + vec3(0.35, 0.0, 0.0)) - f0, (n3(q + vec3(0.0, 0.35, 0.0)) - f0) * 0.6, n3(q + vec3(0.0, 0.0, 0.35)) - f0)); }
    bool vest = guest && vWho > 500.0 && mat > 0.5 && mat < 1.5;   // the one whose job it is to stop this
    vec3 cloth = vest ? (abs(vL.y - 1.18) < 0.035 || abs(vL.y - 1.04) < 0.035 ? vec3(0.26) : vec3(0.125, 0.175, 0.008)) : guest ? worn(mat, vWho) * 0.55 : mat < 0.5 ? skinTone(vWho) * 0.55 : mat == 3.0 ? mix(vec3(0.055), uC * 0.06, 0.4) : mat == 7.0 ? vec3(0.05) : mat == 15.0 ? vec3(0.005) : mat == 2.0 ? vec3(0.007) : mat == 4.0 ? vec3(0.008) : mat > 8.5 && mat < 13.5 ? worn(mat, vWho) * 0.6 : lead ? vec3(0.0085, 0.008, 0.0105) : vec3(0.012, 0.012, 0.016);
    #ifdef STAR
    if (mat != 7.0 && mat != 11.0) cloth = dyed; if (mat == 11.0) cloth = vec3(0.34, 0.50, 0.62);
    #endif
    // the helmets: gold and a red brush for the performer, dark bronze for the dancers, each crew with a brush of its own colour
    float crew = mod(vWho - 1.0, 3.0); vec3 brush = crew < 0.5 ? uA : crew < 1.5 ? uB : mix(uC, vec3(1.0), 0.35);
    if (!guest && mat == 17.0) cloth = lead ? vec3(0.30, 0.175, 0.040) : vec3(0.17, 0.112, 0.058);
    if (!guest && mat == 18.0) cloth = (lead ? vec3(0.50, 0.008, 0.012) : brush * 0.42 + 0.01) * (0.55 + 0.9 * n3(vec3(vL.x * 160.0, vL.y * 24.0, vL.z * 160.0)));
    float gloss = mat == 17.0 ? 3.2 : mat == 14.0 ? 0.28 : mat == 7.0 ? 1.6 : mat < 0.5 ? 0.5 : mat == 11.0 ? 1.5 : mat == 23.0 ? 1.1 : mat == 25.0 ? 3.4 : mat == 24.0 ? 0.55 : 0.07;
    float back = pow(abs(1.0 - max(0.0, dot(n, v))), lead || guest ? 2.2 : 3.2), open = vAo * (0.35 + 0.65 * vAo);
    vec3 up = normalize(vec3(0.0, 1.0, -0.9)), side = normalize(vec3(sin(vWho * 2.0) * 0.8, 0.5, 0.6)), front = normalize(vec3(0.2, 0.75, 0.8));
    float key = max(0.0, dot(n, front)) * (1.0 - uFlood * 0.9);
    vec3 lamp = mix(vec3(0.85, 0.88, 1.0), uC, 0.2);
    vec3 c = cloth * (0.25 + key * 3.4 * lamp * (lead ? mix(1.0, 1.4, uSolo) : mix(1.5, 0.12, uSolo))) * open;
    c += cloth * max(0.0, dot(n, side)) * uA * 7.0 * (1.0 - uSolo * 0.7) * open;
    if (guest) c += cloth * vec3(1.0, 0.93, 0.84) * clamp((vRole - 2.0) * 2.5, 0.0, 1.0) * (0.35 + 1.3 * max(0.0, dot(n, up)) + 0.8 * back) * vAo; // the follow spot finds whoever is up there
    c += lamp * pow(max(0.0, dot(n, normalize(front + v))), 38.0) * gloss * 0.22 * (1.0 - uFlood * 0.9) * (lead ? 1.0 : 1.0 - uSolo * 0.9) * vAo;
    c += mix(uA, uB, 0.5 + 0.5 * n.x) * back * smoothstep(-0.3, 0.6, dot(n, up) + 0.3) * (0.42 + uKick * 0.4 + uFlood * 0.9) * mix(1.0, lead ? 0.8 : 0.1, uSolo) * vAo;
    if (visor) c = uC * (0.45 + uKick * 1.1) * (lead ? 1.0 : 0.6);               // a strip of light instead of a face
    if (trim) c += (uC * 0.34 + 0.02) * (0.25 + key + uKick * 0.7) * (lead ? 1.0 : 0.7);
    c += vec3(1.0, 0.42, 0.12) * (back * 0.8 + 0.10 * max(0.0, 0.5 - n.y)) * uHeat * 0.5 + (mat == 17.0 ? cloth * (uA * pow(max(0.0, dot(reflect(-v, n), up)), 6.0) * 5.0 + uB * pow(max(0.0, dot(reflect(-v, n), side)), 8.0) * 3.0) * (lead ? 1.0 : 1.0 - uSolo * 0.9) : vec3(0.0)) + (mat == 18.0 ? cloth * (0.10 + uKick * 0.25) * (lead ? 1.6 : 1.0 - uSolo * 0.8) : vec3(0.0)) + vec3(0.8, 0.85, 1.0) * (key + back) * uStrobe * 0.35 + vec3(0.55, 0.2, 1.0) * max(0.0, n.y) * uNova * 0.7;
    #ifdef STAR
    c /= 1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 0.42) * 1.7;   // white shoes and pale skin stay a colour instead of a lamp
    c = mix(c, vec3(1.0, 0.94, 0.80) * (1.5 + uKick * 0.8), lit * uEyes * 0.92) + (vec3(1.0, 0.72, 0.32) * exp(-dot(eye, eye) * 0.10) * uEyes * 0.35 * step(0.03, vL.z) * (mat < 0.5 ? 1.0 : 0.0)) + mix(uC, vec3(1.0, 0.8, 0.5), 0.5) * back * uPour * 2.2;
    #endif
    if (mat == 9.0) c += vec3(1.0, 0.30, 0.05) * smoothstep(0.016, 0.004, distance(vL, EMBER)) * (1.6 + sin(uT * 5.0));
    if (vest) c += vec3(0.16, 0.21, 0.0) * vAo;   // you can see security in the dark, that is the point of security
    bool joke = guest && (vWho > 500.0 || abs(vWho - 333.0) < 0.5 || abs(vWho - 351.0) < 0.5 || abs(vWho - 369.0) < 0.5 || (vWho > 379.5 && vWho < 388.5));
    gl_FragColor = vec4(c * (joke ? max(uLevel, 0.8) : uLevel), 1.0);
  }`;

/** One person: what they are doing, what they were doing, and how far they have run. */
class Actor {
  clip = "still"; private was = "still"; private late = 0; private wasLate = 0; private mix = 1; private far = 0;
  x = 0; y = 0; z = 0; face = 0; size = 0; tip = 0; u = 0; hold = -1;
  constructor(public kind: string, readonly who: number, readonly role: Role) {}
  /** Change what they're doing: they get there in about a third of a second. */
  play(clip: string, late = 0): void { if (clip === this.clip && late === this.late) return; this.was = this.clip; this.wasLate = this.late; this.clip = clip; this.late = late; this.mix = 0; }
  /** The left half of a line dances it the other way round. */ mirrored = false;
  /** Their run goes by the beat, so that every step lands on one. */ marching = false;
  get lateness(): number { return this.late; }
  ran(metres: number): void { this.far += metres; }
  /** Beats a pose is held for. 0: smooth. Him and the other one of him move the way models do in a film made one picture at a time. */
  held = 0;
  step(dt: number, snap: boolean): void { this.mix = snap ? 1 : Math.min(1, this.mix + dt / 0.3); if (this.mix > 0.5) this.hold = HOLD[this.clip] ?? (this.role === Role.Lead && this.clip[1] === "." && (this.clip[0] === "a" || this.clip[0] === "b") ? 7 : -1); } // the performer never puts the microphone down
  private row(p: People, clip: string, beat: number, late = 0): number { beat = clip === "c.roll" ? Math.min(3.95, Math.max(0, beat - late)) : beat - late; if (this.held && clip !== "a.whip" && clip !== "g.whip") beat = Math.floor(beat / this.held + 0.02) * this.held;
    const m = p.moves[clip] ?? p.moves.still;
    return m.travel && !(this.marching && clip === "run") ? rowAt(m, (this.far / (m.travel * SIZE)) * m.beats) : rowAt(m, beat, this.u);
  }
  write(p: People, beat: number, at: Float32Array, body: Float32Array, move: Float32Array, i: number): void {
    const o = i * 4, k = this.mix * this.mix * (3 - 2 * this.mix);
    at[o] = this.x; at[o + 1] = this.y; at[o + 2] = this.z; at[o + 3] = this.face; body[o] = this.mirrored ? -this.size : this.size; body[o + 1] = this.tip; body[o + 2] = this.who; body[o + 3] = this.role;
    move[o] = this.row(p, this.clip, beat, this.late); move[o + 1] = k < 1 ? this.row(p, this.was, beat, this.wasLate) : move[o]; move[o + 2] = k; move[o + 3] = this.hold;
  }
  /** Where a point of the resting body is right now, in the world. */
  point(p: People, beat: number, bone: string, rest: [number, number, number]): THREE.Vector3 {
    const [x, y, z] = p.point(this.row(p, this.clip, beat, this.late), bone, rest), c = Math.cos(this.face), s = Math.sin(this.face);
    return new THREE.Vector3(this.x + (c * x + s * z) * this.size, this.y + y * this.size, this.z + (-s * x + c * z) * this.size);
  }
}

interface Troupe { kind: string; mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; at: THREE.InstancedBufferAttribute; body: THREE.InstancedBufferAttribute; move: THREE.InstancedBufferAttribute }
interface Act { move: string; until: number; x: number; z: number; face: number; from: number }
/** What can come of somebody getting up on the stage who shouldn't be there. */
export type StageGag = "chase" | "leak" | "two" | "waltz";
/** Which of the extras are the ones who fight in the crowd. */ const FIRST = 6;
/** What the one over the stage is doing, when they are in a fight. */
export interface Fight { /** The beat the big one's move counts from. */ late?: number; hero?: string | null; up: number; giant: string; eyes: number; pour: number; down: number }
interface Partner { a: Actor; x: number; z: number; face: number }
/** Twenty for the stage, three over the top of the crowd, three jumping. */
const INVADERS = 20, SURFERS = 5, LEAPERS = 3, GUESTS = INVADERS + SURFERS + LEAPERS;

export class Company {
  readonly group = new THREE.Group();
  /** Where the performer is standing, for the lights and cameras. */
  readonly hero = { x: MARK.x as number, y: 2.2, z: MARK.z as number, face: 0 };
  /** Metres the performer's platform is raised, set by the set pieces. */
  lift = 0;
  /** 0..1 how much they are flying: up at the top, held off the platform by nothing. */
  private flying = 0;
  /** 0..1 how far the giant has risen behind the stage. */
  giant = 0;
  /** Is there room for them behind the stage? Not where the mountain is. */
  colossal = true;
  /** A blow landed: on the slab, or on their own head. */
  onBlow: ((where: "wall" | "head") => void) | null = null;
  /** Get a body and its pictures ready before anybody sees it. Set by the festival. */
  ready: (body: THREE.Object3D, pictures?: THREE.Texture[]) => Promise<void> = () => Promise.resolve();
  private people: People | null = null; private troupes: Troupe[] = []; private mat: THREE.ShaderMaterial; private gone = false; private time = 0; private beat = 0;
  private star = new Actor("artist", 0, Role.Lead); private partners: Partner[] = [1, 2].map((i) => ({ a: new Actor("artist", 90 + i, Role.Lead), x: i === 1 ? 6 : -6, z: 2, face: 0 })); private dj = new Actor("dancer2", 77, Role.Dancer); private maestro: FigureId | null = null; private colossus = new Actor("artist", 0, Role.Giant); private dancers: Actor[]; private guests: Actor[];
  private spots: Spot[]; private from: Spot[]; private aside: { x: number; z: number }[]; private heights: number[]; private formation: FormationId = "off"; private moveSince = 0; private apart = 0; private shown = 0;
  private doing: Act | null = null; private invasion = -1; private invaders = 0; private seed = 1; private surfing: { seed: number; t: number; film: boolean; /** Which body is theirs until they are down. */ slot: number }[] = []; private leaps: Leap[] = []; private leapT = -1; private jumped = -1; private going: { way: JumpId; side: number; t: number } | null = null; private wantsIn: JumpId | null = null; private lastBlow = -1;
  /** Seconds into a run to the pit, or -1; and the ones who have a figure of their own, first one first. */
  private down = -1; private billed: FigureId[] = []; private stars = new Map<string, THREE.ShaderMaterial>(); private queue: { move: string; beats: number; x: number; z: number; face: number }[] = [];
  /** The jokes: seconds into each, or -1. Him on his back; a guard and a fan; a dive nobody catches; somebody going up in a light. */
  private slipT = -1; private stage: { id: StageGag; t: number } | null = null; private brawlT = -1; private pair: { t: number; kind: number; x: number; z: number; turn: number } | null = null; private sore = new Map<number, number>(); private flopT = -1; private flopSeed = 0; private takenT = -1; private extras = [["fan3", 333], ["fan1", 600], ["fan5", 351], ["fan2", 369], ["fan4", 610], ["fan6", 620], ["fan1", 380], ["fan2", 381], ["fan3", 382], ["fan4", 383], ["fan5", 384], ["fan6", 385], ["fan2", 386], ["fan5", 387]].map(([kind, who]) => new Actor(kind as string, who as number, Role.Guest));
  /** 0..1 how little holds them down. */ floating = 0; /** A move the giant is doing for a joke, and the beat it counts from. */ gag: { move: string; late: number } | null = null; /** Out of sight, under the floor. */ hidden = false; private popT = 9;
  /** The fight over the stage, or null. */ fight: Fight | null = null;
  /** 0..1 light in his eyes because he is tripping. */ daze = 0;
  /** 0..1 his eyes are the ones out of the black hole. The big one always has them. */ watch = 0; private felt = { value: 0 };
  /** 0..1 how much of the tree is up: the dancers go round it. */ tree = 0;
  private sway = new THREE.Vector3(); private swing = new THREE.Vector3(); private headWas: THREE.Vector3 | null = null; /** What pulls on the giant's hair. */ private heavy = new THREE.Vector3();

  constructor(readonly count: number, pal: Palette, private detail: 0 | 1 = 0) {
    this.dancers = Array.from({ length: count }, (_, i) => new Actor(Math.floor(i / 2) % 2 ? "dancer2" : "dancer", i + 1, Role.Dancer)); this.dancers.forEach((a, i) => { a.mirrored = i % 2 === 0; a.marching = true; });
    this.guests = Array.from({ length: GUESTS }, (_, i) => new Actor(`fan${(i % 6) + 1}`, 40 + i * 3, Role.Guest));
    this.spots = Array.from({ length: count }, (_, i) => place("off", i, count, 0)); this.from = this.spots.map((s) => ({ ...s })); this.heights = this.spots.map((s) => deckAt(s.z)); this.aside = this.spots.map(() => ({ x: 0, z: 0 }));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: {
      uPoses: { value: null }, uFit: { value: new THREE.Vector3() }, uA: { value: pal.a }, uB: { value: pal.b }, uC: { value: pal.c }, uKick: { value: 0 }, uLevel: { value: 1 }, uFlood: { value: 0 }, uHeat: { value: 0 }, uStrobe: { value: 0 }, uT: { value: 0 }, uSolo: { value: 0 }, uNova: { value: 0 }, uHeads: HEADS,
    } });
    void loadPeople().then((p) => { if (!this.gone) this.arrive(p); }).catch((e: unknown) => console.warn("The people didn't load.", e));
  }

  private arrive(p: People): void {
    this.people = p; this.mat.uniforms.uPoses.value = poseTexture(p); (this.mat.uniforms.uFit.value as THREE.Vector3).copy(fit(p));
    const everyone = this.everyone(), many = new Map<string, number>(); for (const a of everyone) many.set(a.kind, (many.get(a.kind) ?? 0) + 1);
    many.set("artist", 4); for (const [kind, n] of many) if (p.meshes[`${kind}.${this.detail}`]) this.hire(kind, p.meshes[`${kind}.${this.detail}`], n, this.mat);
    this.bill(this.billed, this.maestro);
  }
  private everyone(): Actor[] { return [this.star, ...this.partners.map((q) => q.a), this.colossus, this.dj, ...this.dancers, ...this.guests, ...this.extras]; }
  /** With pictures of their own, they come on once those are ready: until then somebody stands in. */
  private hire(kind: string, s: Shape, n: number, mat: THREE.ShaderMaterial, pictures: THREE.Texture[] = []): void {
    const g = bodyOf(s), attr = () => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), t = { kind, at: attr(), body: attr(), move: attr() };
    g.setAttribute("aAt", t.at); g.setAttribute("aBody", t.body); g.setAttribute("aMove", t.move);
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.layers.enable(1); // before the stage they hide; the live cameras see the company
    this.group.add(mesh); const on = () => { if (!this.gone) this.troupes.push({ mesh, ...t }); else g.dispose(); }, ready = this.ready(mesh, pictures);
    if (pictures.length) { mesh.visible = false; void ready.then(on); } else on();
  }

  /** Whose song it is: up to three with figures of their own. Nobody: the one with the helmet. Until a figure has arrived, that one stands in. */
  /** Stop motion, or not. */
  stopMotion(on: boolean): void { this.star.held = this.colossus.held = on ? 1 / 6 : 0; }

  bill(ids: readonly FigureId[], dj: FigureId | null = null): void {
    this.billed = [...ids]; this.maestro = dj; this.dj.kind = dj ?? "dancer2"; this.star.kind = ids[0] ?? "artist"; this.partners.forEach((q, i) => { q.a.kind = ids[i + 1] ?? "artist"; }); this.colossus.kind = ids[0] === "rodeo" ? "mind" : ids[0] ?? "artist";
    if (!this.people) return;
    for (const id of new Set<string>([...ids, ...(dj ? [dj] : []), ...(ids[0] === "rodeo" ? ["mind"] : [])])) if (!this.stars.has(id)) {
      const mat = new THREE.ShaderMaterial({ defines: isToy(id as StarId) ? { STAR: 1, SCULPT: 1 } : { STAR: 1 }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...this.mat.uniforms, uArt: { value: null }, uDye: { value: [] }, uSway: { value: id === "mind" ? this.heavy : this.sway }, uEyes: { value: 0 }, uPour: { value: 0 }, uSink: { value: -99 }, uSheet: { value: null }, uBumps: { value: null }, uShine: { value: null }, uEye: { value: new THREE.Vector4() }, uFly: { value: 0 }, uSpin: { value: 0 }, uWatch: { value: id === "mind" ? 1 : 0 }, uFelt: this.felt } }); this.stars.set(id, mat);
      const who = id as StarId, sheets = sheetsOf(who), pictures = sheets ? [sheets.colour, sheets.normal, sheets.gloss] : [drawingOf(who)];
      void Promise.all([loadStar(who), ...pictures.map(loadPicture)]).then(([s, ...art]) => {
        const maps = art; if (this.gone) { maps.forEach((t) => t.dispose()); return; } maps[0].colorSpace = THREE.SRGBColorSpace; maps.forEach((t) => { t.anisotropy = sheets ? 8 : 4; });
        if (sheets) { mat.uniforms.uSheet.value = maps[0]; mat.uniforms.uBumps.value = maps[1]; mat.uniforms.uShine.value = maps[2]; (mat.uniforms.uEye.value as THREE.Vector4).fromArray(s.eye ?? [0.036, 1.685, 0.11, 0.0154]); } else mat.uniforms.uArt.value = maps[0];
        const body = s; mat.uniforms.uDye.value = Array.from({ length: 27 }, (_, i) => new THREE.Vector3(...body.dye.slice(i * 3, i * 3 + 3))); this.hire(id, body.meshes[this.detail], 2, mat, maps);
      }).catch((e: unknown) => { this.stars.delete(id); console.warn("A performer didn't load.", e); });
    }
  }
  /** Somebody with a figure of their own is on: they sing, dance and fight. What the over-18 scenes show is for the nameless one. */
  get famous(): boolean { return this.billed.length > 0; }
  /** Close to the floor. */
  get crouched(): boolean { return ["a.low", "a.crawl", "a.slump", "kneel"].includes(this.star.clip); }
  /** Whoever is playing the desk is somebody. */
  get produced(): boolean { return this.maestro !== null; }
  /** Doing something that shouldn't be interrupted. */
  get busy(): boolean { return this.doing !== null || this.going !== null || this.wantsIn !== null || this.down >= 0 || this.led; }
  /** Drop whatever it was and come back to the middle of things. Not from out in the crowd. */
  settle(): void { if (!this.going && !this.wantsIn) { this.doing = null; this.queue = []; } }

  /** Change formation: they run there over four beats rather than appear. */
  go(f: FormationId, snap = false): void {
    if (f === this.formation && !snap) return;
    this.from = this.spots.map((s) => ({ ...s })); this.formation = f; this.moveSince = snap ? 99 : 0;
  }
  surf(seed: number, film = false): void { const slot = Array.from({ length: SURFERS }, (_, i) => i).find((i) => !this.surfing.some((w) => w.slot === i)); if (slot !== undefined) this.surfing.push({ seed, t: 0, film, slot }); }
  /** Somebody on their way over the top, for a camera to go with. */
  get riding(): { x: number; y: number; z: number; t: number } | null { const w = this.surfing.find((x) => x.film), g = w && surfer(w.seed, w.t); return g ? { x: g.x, y: g.y, z: g.z, t: w.t } : null; }
  /** One to three of them leave the stage, in a way nobody has just seen. */
  dive(seed: number, first?: JumpId): void { if (this.leapT >= 0) return; this.jumped = (first ? JUMPS.indexOf(first) : this.jumped + 1 + (Math.abs(seed) % 2)) % JUMPS.length; this.leaps = jumpers(seed, JUMPS[this.jumped]); this.leapT = 0; }
  get leaping(): { who: Leap; t: number } | null { return this.leapT >= 0 && this.leaps.length ? { who: this.leaps[0], t: this.leapT } : null; }
  /** The performer goes in: to the edge first, then off it. */
  plunge(way: JumpId): void { if (this.going || this.wantsIn) return; const side = this.hero.x < 0 ? -1 : 1; this.wantsIn = way; this.doing = { move: "a.spread", until: 99, from: -1, x: side * BRINK.x, z: BRINK.z, face: 0 }; }
  /** Off the lip on their own two feet, and into the middle of it. */
  run(): void { if (this.going || this.wantsIn || this.down >= 0) return; this.queue = []; this.doing = { move: "pit", until: 99, from: -1, x: PIT_FROM.x, z: PIT_FROM.z, face: 0.14 }; }
  /** In the pit right now, and where. */
  get pitted(): { x: number; z: number; t: number } | null { return this.down >= 0 && this.hero.y < 1 ? { x: this.hero.x, z: this.hero.z, t: this.down } : null; }
  /** One thing after another. */
  then(...acts: { move: string; beats: number; x: number; z: number; face: number }[]): void { const [a, ...rest] = acts; if (!a || this.doing || this.going || this.down >= 0) return; this.act(a.move, a.beats, a); this.queue = rest; }
  /** The hand they throw with. */
  palm(): THREE.Vector3 | null { return this.people ? this.star.point(this.people, this.beat, "hand.R", [-0.70, 0.98, 0.09]) : null; }
  get plunging(): { way: JumpId; side: number; t: number } | null { return this.going; }
  /** Who is lying on the crowd right now, so the people under them have their hands up. */
  readonly borne: { x: number; z: number }[] = [];
  /** Somebody has landed on them. */
  onSplash: ((x: number, z: number) => void) | null = null;
  /** Somebody has landed on nobody. */
  onThud: ((x: number, z: number) => void) | null = null;
  /** They come over the barrier. */
  invade(seed: number, howMany = 20): void { if (this.invasion >= 0) return; this.invasion = 0; this.seed = seed; this.invaders = Math.min(INVADERS, howMany); }
  get invaded(): number { return this.invasion; }
  /** The performer drops everything to go and do this, for so many beats from when they get there. */
  act(move: string, beats: number, at: { x: number; z: number; face: number } = { x: this.hero.x, z: this.hero.z, face: 0 }): void { this.doing = { move, until: beats, from: -1, x: at.x, z: at.z, face: at.face }; }
  /** Both feet out from under him. False: he is somewhere you can't slip. */
  slip(): boolean { if (this.going || this.wantsIn || this.down >= 0 || this.slipT >= 0) return false; this.doing = null; this.queue = []; this.slipT = 0; return true; }
  get slipping(): boolean { return this.slipT >= 0; }
  /** Somebody who shouldn't be up here is: one of the four things that can come of it. */
  trouble(id: StageGag): boolean { if (this.stage) return false; if (id === "leak" || id === "two") { if (this.going || this.wantsIn || this.down >= 0 || this.slipT >= 0) return false; this.doing = null; this.queue = []; } this.stage = { id, t: 0 }; return true; }
  /** There is somebody up here already. */ get troubled(): boolean { return this.stage !== null; }
  /** He is in the middle of one of those himself. */ get led(): boolean { const g = this.stage; return !!g && (g.id === "leak" ? leak(g.t).hero : g.id === "two" ? two(g.t).hero : null) !== null; }
  /** Where that has got to: the fan, or whoever is left. */
  get chasing(): { x: number; y: number; z: number; t: number } | null { const [a, b, c, d] = this.upHere(), g = a ?? b ?? c ?? d; return g && this.stage ? { x: g.x, y: g.y, z: g.z, t: this.stage.t } : null; }
  /** The fan, and up to three whose job it is. */
  private upHere(): (Runner | null)[] { const g = this.stage; if (!g) return [null, null, null, null]; if (g.id === "leak") { const q = leak(g.t); return [q.fan, ...q.guards]; } const q = g.id === "chase" ? chase(g.t) : g.id === "two" ? two(g.t) : waltz(g.t); return [q.fan, q.guard, null, null]; }
  /** What is coming out of one of them, and where it goes. */
  get spray(): ReturnType<typeof leak>["arc"] { return this.stage?.id === "leak" ? leak(this.stage.t).arc : null; }
  brawl(): void { this.brawlT = 0; this.pair = null; }
  /** Two people in the crowd disagree. */
  scrap(kind: number, at: { x: number; z: number; turn: number }): boolean { if (this.pair || this.brawlT >= 0) return false; this.pair = { t: 0, kind, ...at }; return true; }
  get scrapping(): { x: number; z: number; t: number } | null { return this.pair; }
  /** Something has landed: a fist, a bottle, a person. */
  onBang: ((kind: Bang["kind"], at: { x: number; y: number; z: number }, where: "stage" | "crowd") => void) | null = null;
  /** Heads that are still ringing. */ readonly dazed: { x: number; y: number; z: number; k: number }[] = [];
  flop(seed: number): void { if (this.flopT < 0) { this.flopT = 0; this.flopSeed = seed; } }
  get flopping(): { x: number; z: number; room: number; t: number } | null { const g = this.flopT >= 0 ? flop(Math.max(this.flopT, flopLands), this.flopSeed) : null; return g ? { x: g.x, z: g.z, room: flopRoom(this.flopT), t: this.flopT } : null; }
  abduct(): void { this.takenT = 0; }
  /** Up out of the floor. */
  pop(): void { if (this.hidden) { this.hidden = false; this.popT = 0; } }
  /** Metres off the ground, with nothing holding them down. */
  private hop(k: number): number { return this.floating < 0.001 ? 0 : this.floating * Math.abs(Math.sin(Math.PI * (this.time * 0.17 + k * 0.37))) ** 0.8 * (0.8 + 2.4 * ((k * 0.618) % 1)); }
  /** What the performer is in the middle of, once they've got there. */
  get acting(): string | null { return this.doing && !this.wantsIn && this.doing.from >= 0 && this.doing.move !== "pit" ? this.doing.move : null; }
  /** Where the smoke comes from. */
  ember(): THREE.Vector3 | null { return this.people ? this.star.point(this.people, this.beat, "hand.R", [-0.719, 0.889, 0.065]) : null; }
  /** A point of the giant, as big as he is just now: a hand, a foot, his mouth. */
  colossal_(bone: string, rest: [number, number, number]): THREE.Vector3 | null { return this.people && this.colossus.size > 0 ? this.colossus.point(this.people, this.beat, bone, rest) : null; }
  /** The two eyes of whoever is staring: his own right one first, and how big they are. null: somebody without a face that fine. */
  eyes(giant: boolean): { a: THREE.Vector3; b: THREE.Vector3; r: number } | null {
    const who = giant ? this.colossus : this.star, m = this.stars.get(who.kind); if (!this.people || who.size <= 0 || !m?.defines.SCULPT) return null; const e = m.uniforms.uEye.value as THREE.Vector4; if (!e.w) return null;
    const at = (s: number) => who.point(this.people!, this.beat, "head", [s * e.x, e.y, e.z + e.w * 0.8]); return { a: at(-1), b: at(1), r: e.w * who.size };
  }
  mouth(): THREE.Vector3 | null { return this.people ? this.star.point(this.people, this.beat, "head", [0, 1.62, 0.13]) : null; }

  update(o: { dt: number; beat: number; beats: number; kick: number; vocal: number; move: MoveId; /** Rage and euphoria at once: what the other two crews do. */ split: { hard: MoveId; soft: MoveId } | null; heroMove: string; /** Which way they face while they do it. null: out at everybody. */ heroFace?: number | null; /** What the others whose song it is are doing. */ partnerMove?: string; /** It is the loud part: whoever is on the desk lets go of it now and then. */ loud?: boolean; together?: boolean; heroAt: { x: number; z: number }; /** Metres a second they cover the stage at. */ pace: number; /** Up on the platform with nothing under them. */ fly: boolean; level: number; flood: number; heat: number; strobe: number; solo: number; nova: number; snap: boolean }): void {
    const { beat, dt } = o, u = this.mat.uniforms; this.beat = beat;
    u.uKick.value = o.kick; u.uLevel.value = Math.max(0.03, Math.min(1.25, o.level)); u.uFlood.value = o.flood; u.uHeat.value = o.heat; u.uStrobe.value = o.strobe; u.uNova.value = o.nova; u.uT.value = this.time += dt;
    u.uSolo.value += (o.solo - u.uSolo.value) * (1 - Math.exp(-dt / 0.2));

    // --- the performer: walks between marks, runs if it's far, always at a person's pace unless we've just jumped in the song
    if (o.snap) { this.stage = this.pair = null; this.brawlT = -1; this.sore.clear(); this.slipT = this.flopT = this.takenT = -1; this.doing = null; this.going = null; this.wantsIn = null; this.down = -1; this.queue = []; }
    this.borne.length = 0;
    const h = this.hero, s = this.star;
    const led = this.stage?.id === "leak" ? leak(this.stage.t).hero : this.stage?.id === "two" ? two(this.stage.t).hero : null;
    if (led) { // this one isn't on the running order: he does what the moment does with him, and runs there first if he has to
      const dx = led.x - h.x, dz = led.z - h.z, d = Math.hypot(dx, dz), most = dt * 10.5, late = d > most + 0.05 && d > 0.25, k = late ? most / d : 1; h.x += dx * k; h.z += dz * k; h.y = deckAt(h.z) + rises(h.x, h.z) + this.hop(1.7); this.flying = 0;
      const to = late ? Math.atan2(dx, dz) : led.face; h.face += Math.atan2(Math.sin(to - h.face), Math.cos(to - h.face)) * (1 - Math.exp(-dt / 0.07)); s.play(late ? "a.run" : led.clip); s.ran(d * k); s.u = led.u;
      s.x = h.x; s.y = h.y + (late ? 0 : led.y - deckAt(led.z)); s.z = h.z; s.face = h.face; s.size = this.hidden ? 0 : SIZE; s.tip = late ? 0 : led.tip; s.step(dt, false);
    } else if (this.down >= 0) this.ground(dt); else if (this.going) this.overboard(dt); else {
      const act = this.doing, fallen = this.slipT >= 0, goal = fallen ? h : act ?? o.heroAt, step = way(h, goal), dx = step.x - h.x, dz = step.z - h.z, d = Math.hypot(dx, dz), speed = act ? 5.2 : o.pace, pace = o.snap ? d : Math.min(d, dt * speed);
      if (d > 0.01) { h.x += (dx / d) * pace; h.z += (dz / d) * pace; }
      const walking = Math.hypot(goal.x - h.x, goal.z - h.z) > 0.25 && !o.snap;
      this.flying += ((o.fly && !walking && !act ? 1 : 0) - this.flying) * (1 - Math.exp(-dt / 1.4));
      h.y = deckAt(h.z) + rises(h.x, h.z) + (Math.abs(h.z - MARK.z) < 2.4 && Math.abs(h.x) < 2.6 ? this.lift + this.flying * (0.55 + Math.sin(this.time * 1.1) * 0.16) : 0) + this.hop(1.7);
      if (act && !walking) { if (act.from < 0) act.from = beat; if (act.move === "pit") { this.down = 0; this.doing = null; } else if (beat - act.from >= act.until || beat < act.from) { const next = this.queue.shift(); this.doing = null; if (next) this.act(next.move, next.beats, next); } }
      const turnTo = walking ? Math.atan2(dx, dz) : this.fight?.hero === "a.gaze" ? Math.atan2(LANDS.x - h.x, LANDS.z - h.z) : act ? act.face : o.heroFace ?? Math.sin(beat * 0.1) * 0.35; h.face += Math.atan2(Math.sin(turnTo - h.face), Math.cos(turnTo - h.face)) * (1 - Math.exp(-dt / (walking ? 0.1 : 0.2)));
      s.play(walking ? (speed > 3.6 ? "a.run" : "a.singwalk") : act ? act.move : this.flying > 0.3 && !this.fight?.hero ? "a.fly" : o.heroMove); if (walking) s.ran(pace);
      s.x = h.x; s.y = h.y; s.z = h.z; s.face = h.face; s.size = SIZE; s.tip = 0;
      if (fallen) { this.slipT += dt; const q = slip(this.slipT); if (this.slipT >= GAG.slip.seconds) this.slipT = -1; else { s.play(q.clip); s.tip = q.tip; s.y = h.y + q.y; } }
      if (this.hidden) s.size = 0; else if (this.popT < 1.1) { const u = this.popT / 1.1; this.popT += dt; s.play("a.spread"); s.y = h.y + 4 * 3.4 * u * (1 - u) - 1.6 * (1 - Math.min(1, u * 5)); }
      s.step(dt, o.snap);
      if (this.wantsIn && !walking) { this.going = { way: this.wantsIn, side: h.x < 0 ? -1 : 1, t: 0 }; this.wantsIn = null; this.doing = null; }
    }
    const walking = this.going === null && this.down < 0 && (s.clip === "a.run" || s.clip === "a.singwalk");
    const hit = Math.floor(beat + 0.04);
    if (hit !== this.lastBlow) { this.lastBlow = hit; if (!walking && (s.clip === "a.wall" || s.clip === "a.fists")) this.onBlow?.(s.clip === "a.wall" ? "wall" : "head"); }

    // --- the giant, behind the doors
    const up = this.giant * this.giant * (3 - 2 * this.giant), G = this.colossus;
    const F = this.fight, big = this.stars.get("mind"), pour = F ? F.pour : 0;
    if (F) { const r = F.up * F.up * (3 - 2 * F.up); const q = F.down, one = q >= 1 ? 1 - F.up : 0, land = deckAt(LANDS.z), away = Math.sin(Math.PI * q);
      G.play(F.giant, F.late ?? 0); G.x = (LANDS.x + (h.x - LANDS.x) * one) * q; G.z = -34 + 34 * q + (LANDS.z + (h.z - LANDS.z) * one) * q; G.y = (-52 + r * 44) * (1 - q) + land * q + away * 5; G.face = q >= 1 ? Math.sin(beat * 0.2) * 0.35 : 0; // shrinks as he falls: twice as small takes as long at any size
      G.size = this.colossal && F.up > 0.01 ? 24 * Math.pow(SIZE / 24, q) : 0; G.step(dt, o.snap); G.hold = q >= 1 && F.pour <= 0 ? 7 : -1; }
    else { if (this.gag) G.play(this.gag.move, this.gag.late); else G.play(walking ? "a.spread" : s.clip); G.x = 0; G.y = -36 + up * 34; G.z = -29; G.face = h.face * 0.4; G.size = this.colossal && this.giant > 0.01 ? 17.5 : 0; G.step(dt, o.snap); G.hold = s.hold; }
    if (big) { big.uniforms.uSink.value = F ? 5 - F.down * 104 : -99; big.uniforms.uPour.value = F && F.down >= 1 ? 1 - F.up : 0; }
    const own = this.stars.get(this.star.kind); this.felt.value = beat; if (own) { if (own !== big) own.uniforms.uWatch.value = this.watch; own.uniforms.uEyes.value = Math.max(F?.eyes ?? 0, this.daze); own.uniforms.uPour.value = pour; this.shaken(own, this.star.clip === "a.whip", beat, dt); }
    if (big) this.shaken(big, G.clip === "g.whip", beat, dt);

    // --- whoever else is on this song
    this.partners.forEach((q, i) => {
      const a = q.a; if (!this.billed[i + 1]) { a.size = 0; return; } const fresh = a.size === 0 || o.snap, to = beside(this.down >= 0 || this.going ? { x: 0, z: 4 } : o.heroAt, i, !!o.together), step = way(q, to), dx = step.x - q.x, dz = step.z - q.z, d = Math.hypot(dx, dz), pace = fresh ? d : Math.min(d, dt * Math.max(2.2, o.pace)), going = Math.hypot(to.x - q.x, to.z - q.z) > 0.3 && !fresh;
      if (d > 0.01) { q.x += (dx / d) * pace; q.z += (dz / d) * pace; } if (fresh) { q.x = to.x; q.z = to.z; }
      const want = going ? Math.atan2(dx, dz) : o.together ? Math.sign(h.x - q.x) * 0.5 : Math.sin(beat * 0.13 + i) * 0.3; q.face += Math.atan2(Math.sin(want - q.face), Math.cos(want - q.face)) * (1 - Math.exp(-dt / 0.15));
      a.play(going ? (o.pace > 3.6 ? "a.run" : "a.singwalk") : o.partnerMove ?? "a.stand"); if (going) a.ran(pace); a.x = q.x; a.y = deckAt(q.z) + rises(q.x, q.z) + this.hop(i + 4); a.z = q.z; a.face = q.face; a.size = SIZE; a.step(dt, fresh);
    });
    { const D = this.dj; D.play(o.loud && this.maestro && Math.floor(beat / 8 + 1e-6) % 3 === 2 ? "a.conduct" : "d.mix"); D.x = DESK.dj.x; D.y = DESK.y; D.z = DESK.dj.z; D.face = 0; D.size = SIZE * 1.02; D.step(dt, o.snap); D.hold = -1; }
    if (this.people) { // the hair: it wants to be where the head was
      const at = s.point(this.people, beat, "head", [0, 1.7, 0]), was = this.headWas ?? at, k = Math.max(dt, 1 / 240), c = Math.cos(-s.face), n = Math.sin(-s.face), wx = o.snap ? 0 : (was.x - at.x) / k, wz = o.snap ? 0 : (was.z - at.z) / k, wy = o.snap ? 0 : (was.y - at.y) / k;
      const pull = new THREE.Vector3(c * wx + n * wz, wy * 0.6, -n * wx + c * wz).multiplyScalar(0.085).clampLength(0, 0.32); for (let left = Math.min(dt, 0.1); left > 0; left -= 0.01) { const q = Math.min(0.01, left); this.swing.addScaledVector(pull.clone().sub(this.sway), 170 * q).multiplyScalar(Math.exp(-9 * q)); this.sway.addScaledVector(this.swing, q); } this.headWas = at;
    }

    // --- the dancers
    this.moveSince += o.beats; this.apart += ((F && (F.down > 0.05) && F.up > 0.02 ? 1 : 0) - this.apart) * (1 - Math.exp(-dt / 0.8)); if (o.snap) this.apart = F && F.down > 0.05 && F.up > 0.02 ? 1 : 0;
    const k = Math.min(1, this.moveSince / 4), e = k * k * (3 - 2 * k), off = this.formation === "off", crews = this.formation === "crews", room = this.lift > 0.3 ? 0 : 1.35;
    this.shown += ((off ? 0 : 1) - this.shown) * (1 - Math.exp(-dt / (off ? 0.8 : 0.15)));
    this.dancers.forEach((a, i) => {
      const to = place(this.formation, i, this.count, beat), f = this.from[i], p = this.spots[i], x0 = p.x, z0 = p.z;
      p.x = f.x + (to.x - f.x) * e; p.z = f.z + (to.z - f.z) * e;
      if (this.apart > 0.01) { const w = this.apart, s = (i % 2 ? 1 : -1); p.x += (s * (5.4 + (i % 5) * 0.95) - p.x) * w; p.z += (-0.4 + Math.floor(i / 2) % 4 * 1.25 - p.z) * w; } // to the sides: this is between the two of them
      const gone = Math.hypot(p.x - x0, p.z - z0), moving = (k < 0.96 && Math.hypot(to.x - f.x, to.z - f.z) > 0.8) || (crews && gone > dt * 0.6), q = this.aside[i], clear = stepAside(this.tree > 0.05 ? stepAside(p, TREE, 1.1 + this.tree * 0.9) : p, h, room), soft = 1 - Math.exp(-dt / 0.22);
      q.x += (clear.x - p.x - q.x) * soft; q.z += (clear.z - p.z - q.z) * soft; // out of the performer's way
      const want = moving && gone > 1e-4 ? Math.atan2(p.x - x0, p.z - z0) : to.face; p.face += Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)) * (o.snap ? 1 : 1 - Math.exp(-dt / 0.13));
      this.heights[i] += (deckAt(p.z) - this.heights[i]) * (1 - Math.exp(-dt / 0.12));
      const d = routine({ base: o.move, beat, i, n: this.count, crews: crews || this.formation === "ring", split: o.split }); a.play(moving ? (gone > dt * 2.4 ? "run" : "walk") : d.clip, moving ? 0 : d.lag); a.ran(gone); a.x = p.x + q.x; a.y = this.heights[i] + this.hop(i + 7); a.z = p.z + q.z; a.face = p.face; a.size = this.shown > 0.03 ? SIZE * 0.95 : 0; a.step(dt, o.snap);
    });

    // --- the ones who aren't supposed to be here: twenty for the stage, three over the top of the crowd, one off the end of the runway
    if (this.invasion >= 0 && (this.invasion += dt) > INVASION) this.invasion = -1;
    { const p = ((beat % 1) + 1) % 1, push = 0.55 + 1.35 * Math.max(0, 1 - p * 1.5) ** 2 * 1.5; this.surfing = this.surfing.filter((x) => (x.t += dt * push) < surfFor); } // they are passed on by the beat
    if (this.leapT >= 0) {
      const was = this.leapT; this.leapT += dt; for (const l of this.leaps) { const at = landsAt(l); if (was < at && this.leapT >= at) { const g = jumpAt(l, at); if (g) this.onSplash?.(g.x, g.z); } }
      if (this.leapT > Math.max(...this.leaps.map((l) => l.wait + jumpFor(l.way, l.from)))) this.leapT = -1;
    }
    this.guests.forEach((a, i) => {
      const n = i - INVADERS, w = this.surfing.find((x) => x.slot === n), l = this.leaps[n - SURFERS]; let g: Guest | null = null;
      if (n >= SURFERS) g = this.leapT >= 0 && l ? jumpAt(l, this.leapT) : null; else if (n >= 0) g = w ? surfer(w.seed, w.t) : null; else if (this.invasion >= 0 && i < this.invaders) g = invader(i, this.seed, this.invasion);
      if (!g) { a.size = 0; return; }
      const fresh = a.size === 0, tipped = Math.abs(a.tip - g.tip) > 0.5; if (g.tip) this.borne.push({ x: g.x, z: g.z }); if (g.clip === "run" && !fresh) a.ran(Math.hypot(g.x - a.x, g.z - a.z));
      a.play(g.clip, g.clip === "c.roll" ? (a.clip === "c.roll" ? a.lateness : beat) : 0); a.x = g.x; a.y = g.y + Math.abs(g.tip) * Math.sin(beat * Math.PI) * 0.06; a.z = g.z; a.tip = g.tip; a.u = g.u; a.size = Math.max(0.001, g.size) * (n >= SURFERS ? 1.1 : 1.02);
      a.face = fresh ? g.face : a.face + Math.atan2(Math.sin(g.face - a.face), Math.cos(g.face - a.face)) * (1 - Math.exp(-dt / 0.1)); a.step(dt, fresh || tipped || o.snap); // lying down is a different way up: there is nothing in between to show
    });

    // --- the jokes
    { const next = (t: number, end: number) => (t < 0 ? -1 : t + dt >= end ? -1 : t + dt), was = this.flopT; this.flopT = next(was, flopFor); this.takenT = next(this.takenT, GAG.ufo.seconds); if (was >= 0 && was < flopLands && this.flopT >= flopLands) { const g = flop(flopLands, this.flopSeed); if (g) this.onThud?.(g.x, g.z); }
      const bangs: { b: Bang; slot: number; where: "stage" | "crowd" }[] = [], crossed = (list: readonly Bang[], from: number, slot: number, where: "stage" | "crowd") => { for (const b of list) if (from < b.t && from + dt >= b.t) bangs.push({ b, slot: slot + b.to, where }); };
      const G = this.stage; if (G) { crossed(G.id === "leak" ? leakBangs : G.id === "two" ? twoBangs : [], G.t, 0, "stage"); G.t += dt; if (G.t >= GAG[G.id].seconds) this.stage = null; }
      if (this.brawlT >= 0) { crossed(brawlBangs, this.brawlT, FIRST, "crowd"); this.brawlT = next(this.brawlT, GAG.brawl.seconds); }
      const P = this.pair; if (P) { crossed(pairBangs(P.kind), P.t, FIRST, "crowd"); P.t += dt; if (P.t >= scrapFor) this.pair = null; }
      const [fan, g1, g2, g3] = this.upHere(), who: (Runner | Guest | null)[] = [fan, g1, this.flopT >= 0 ? flop(this.flopT, this.flopSeed) : null, this.takenT >= 0 ? saucer(this.takenT).taken : null, g2, g3, ...(this.brawlT >= 0 ? brawlers(this.brawlT) : this.pair ? scrap(this.pair.t, this.pair.kind, this.pair) : [])];
      this.extras.forEach((a, i) => { const g = who[i]; if (!g) { a.size = 0; return; } const fresh = a.size === 0; if (g.tip && g.y > 1.4 && g.y < 2.4 && g.z > 8) this.borne.unshift({ x: g.x, z: g.z }); if (!fresh && this.people?.moves[g.clip]?.travel) a.ran(Math.hypot(g.x - a.x, g.z - a.z)); a.play(g.clip); a.x = g.x; a.y = g.y; a.z = g.z; a.tip = g.tip; a.u = g.u; a.size = Math.max(0.001, g.size) * 1.14; a.face = fresh ? g.face : a.face + Math.atan2(Math.sin(g.face - a.face), Math.cos(g.face - a.face)) * (1 - Math.exp(-dt / 0.08)); a.step(dt, fresh || o.snap); const hold = (g as Runner).hold; if (hold !== undefined) a.hold = hold; });
      for (const { b, slot, where } of bangs) { const a = this.extras[slot]; if (b.kind === "punch" || b.kind === "smash") this.sore.set(slot, FALLOUT); this.onBang?.(b.kind, { x: a.x, y: a.y + (b.kind === "thud" ? 0.2 : 1.85), z: a.z }, where); }
      this.dazed.length = 0; for (const [slot, left] of this.sore) { const a = this.extras[slot], now = left - dt; if (now <= 0 || a.size < 0.1) { this.sore.delete(slot); continue; } this.sore.set(slot, now); const l = Math.min(1, Math.abs(a.tip)), way = -Math.sign(a.tip || 1) * 1.95 * l; this.dazed.push({ x: a.x + Math.sin(a.face) * way, y: a.y + 2.25 * (1 - l) + 0.75 * l, z: a.z + Math.cos(a.face) * way, k: now / FALLOUT }); }
    }

    if (!this.people) return; const cast = this.everyone(), here = new Set(this.troupes.map((t) => t.kind));
    for (const t of this.troupes) {
      let n = 0; const room = (t.at.array as Float32Array).length / 4;
      cast.forEach((a) => { if (a.size > 0.002 && n < room && (here.has(a.kind) ? a.kind : "artist") === t.kind) a.write(this.people!, beat, t.at.array as Float32Array, t.body.array as Float32Array, t.move.array as Float32Array, n++); });
      t.mesh.geometry.instanceCount = n; t.mesh.visible = n > 0; t.at.needsUpdate = t.body.needsUpdate = t.move.needsUpdate = true;
    }
  }
  /** On the floor with everybody else. */
  private ground(dt: number): void {
    this.down += dt; const g = pitRun(this.down), h = this.hero, s = this.star; if (!g || this.down >= pitRunFor) { this.down = -1; return; }
    s.play(g.clip); if (g.clip === "a.run") s.ran(Math.hypot(g.x - h.x, g.z - h.z)); h.x = g.x; h.y = g.y; h.z = g.z; h.face += Math.atan2(Math.sin(g.face - h.face), Math.cos(g.face - h.face)) * (1 - Math.exp(-dt / 0.1));
    s.x = h.x; s.y = h.y; s.z = h.z; s.face = h.face; s.u = g.u; s.tip = 0; s.size = SIZE; s.step(dt, false);
  }
  /** Off the edge, over the crowd on their hands, and back. */
  private overboard(dt: number): void {
    const p = this.going!, was = p.t; p.t += dt; const g = plunge(p.t, p.way, p.side), h = this.hero, s = this.star, down = plungeLands(p.way);
    if (!g || p.t >= plungeFor(p.way)) { this.going = null; s.tip = 0; return; }
    if (was < down && p.t >= down) this.onSplash?.(g.x, g.z);
    if (g.tip) this.borne.unshift({ x: g.x, z: g.z });
    const tipped = s.tip !== g.tip; s.play(g.clip); if (g.clip === "a.run") s.ran(Math.hypot(g.x - h.x, g.z - h.z));
    h.x = g.x; h.y = g.y; h.z = g.z; h.face = tipped ? g.face : h.face + Math.atan2(Math.sin(g.face - h.face), Math.cos(g.face - h.face)) * (1 - Math.exp(-dt / 0.08));
    s.x = h.x; s.y = h.y; s.z = h.z; s.face = h.face; s.tip = g.tip; s.u = g.u; s.size = SIZE; s.step(dt, tipped);
  }
  /** The middle of one of the crews, for a camera to follow. */
  get line(): { x: number; z: number } | null { if (this.formation === "crews" || this.formation === "off" || !this.dancers.length) return null; let x = 0, z = 0; for (const a of this.dancers) { x += a.x / this.dancers.length; z += a.z / this.dancers.length; } return { x, z }; }
  crew(which: number): { x: number; z: number } {
    let x = 0, z = 0, n = 0; this.dancers.forEach((a, i) => { if (i % CREWS === which % CREWS) { x += a.x; z += a.z; n++; } }); return n && this.shown > 0.2 ? { x: x / n, z: z / n } : { x: this.hero.x, z: this.hero.z };
  }
  /** The plaits, while a head goes from side to side: out from it, and always a moment behind. */
  private shaken(m: THREE.ShaderMaterial, on: boolean, beat: number, dt: number): void {
    const p = beat % 8, whip = on ? Math.max(0, Math.min(1, (p - 1.05) / 0.8)) * (1 - Math.max(0, Math.min(1, (p - 7.35) / 0.6))) : 0, u = m.uniforms, turn = Math.cos(Math.PI * 2 * (p - 0.12));
    u.uFly.value += (whip * (0.42 + 0.30 * Math.abs(turn)) - (u.uFly.value as number)) * Math.min(1, dt * 12); u.uSpin.value += (whip * -0.95 * turn - (u.uSpin.value as number)) * Math.min(1, dt * 24);
  }
  dispose(): void { this.gone = true; this.troupes.forEach((t) => t.mesh.geometry.dispose()); this.mat.dispose(); this.stars.forEach((m) => { for (const k of ["uArt", "uSheet", "uBumps", "uShine"]) (m.uniforms[k].value as THREE.Texture | null)?.dispose(); m.dispose(); }); }
}
