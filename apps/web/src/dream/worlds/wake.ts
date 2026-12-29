/** Not a song: the album cover itself, in the dark. The way in, the way out, and where you float while the player plays something from outside the dream. */
import * as THREE from "three";
import { lens, mix, step, type WorldDef } from "../draw/kit";

/** The cover's side, in metres, and how far off it is when it exactly fills the square the page left it in. */
export const COVER = 4;
export const blank = (): THREE.Texture => { const t = new THREE.DataTexture(new Uint8Array([60, 30, 50, 255]), 1, 1); t.needsUpdate = true; return t; };
/** `enter`: seconds since somebody clicked the cover (or -1). `fill`: how much of the screen's height the cover is to take when it starts. */
export const wakeCues = [{ t: 0, name: "the cover", set: { enter: -1, fill: .7, out: 0 } }];
export const wake = (cover: THREE.Texture): WorldDef => ({
  paints: {}, look: { bloom: .5, lift: "#000000" }, says: { uCover: cover, uPull: 0, uApart: 0 },
  glsl: /* glsl */ `
    vec3 cover(vec2 uv) { return texture2D(uCover, clamp(uv, .002, .998)).rgb; }
    float grey(vec2 uv) { return dot(cover(uv), vec3(.3, .6, .1)); }
    vec3 sky(vec3 d) { vec3 c = textureLod(uCover, vec2(atan(d.x, -d.z) * .16 + .5, d.y * .3 + .5), 6.).rgb; return c * c * .10 * smoothstep(-1., 1., d.y + .4) + vec3(1., .92, .9) * starry(d, 24., .16) * .5 * smoothstep(.2, 1., uApart); }`,
  build(kit) {
    kit.dome();
    // the picture, cut into sheets by how bright each bit of it is, like a stage set
    kit.sheet(1, 1, { copies: 9, clear: true, depth: true, order: 2, shape: `vec3 shape(vec2 uv, float i) { float k = i / (COPIES - 1.), side = h1(i + 3.) - .5; vec2 q = (uv - .5) * ${COVER.toFixed(1)}; float z = (k - 0.) * uApart * 5.5; q *= 1. + uApart * k * .9; q += vec2(side, h1(i + 8.) - .5) * uApart * k * 2.6; return vec3(q, z + i * .0006); }`,
      skin: /* glsl */ `void skin(inout Surf s) { float k = vI / (COPIES - 1.), g = smoothstep(.02, .95, mix(textureLod(uCover, vUv, 3.).g * .5 + textureLod(uCover, vUv, 3.).r * .5, grey(vUv), .5)); vec2 e = abs(vUv - .5) * 2.; float in_ = vI < .5 ? 1. : smoothstep(k * .92 - .05, k * .92 + .03, g); if (in_ < .02) discard;
        vec3 c = cover(vUv); s.col = vec3(0.); s.gloss = 0.; s.glow = 0.; s.alpha = in_; s.col = c; s.glow = 1. + .25 * uKick * k; s.ao = 0.; float edge = smoothstep(1., .985, max(e.x, e.y)); s.alpha *= edge; s.glow *= 1. - .5 * uApart * (1. - k); }` });
    kit.motes(900, { mote: `void mote(float i, vec4 s, inout vec3 p, inout float size, inout vec3 tail, inout vec4 c) { vec2 uv = s.xy; vec3 k = cover(uv); float a = max(uApart, 0.); p = vec3((uv - .5) * ${COVER.toFixed(1)}, 0.); vec3 way = vec3(s.z - .5, s.w - .5, 1.2 * s.x) * 9.; p += way * a * a * 1.4 + vec3(sin(uT * .4 + s.w * 30.), cos(uT * .33 + s.z * 30.), 0.) * .3 * a; size = .022 + .03 * s.w; c = vec4(k * 2.4 + .1, .9 * smoothstep(.02, .3, a)); }` });
    return ({ h, p, cam, aspect }) => {
      const e = p.enter, idle = e < 0, apart = idle ? .55 + .08 * Math.sin(h.t * .2) : step(1.2, 4.6, e) * 1.0 * (1 - p.out); kit.say("uApart", apart); kit.light([0, .2, 1], "#ffffff", 0, "#000", 0, "#000", 0, .002);
      const far = COVER / Math.max(.05, p.fill) / 2 / Math.tan(lens(cam.fov, aspect) * Math.PI / 360), go = idle ? 0 : step(1.6, 5.4, e) * (1 - p.out);
      cam.position.set(idle ? Math.sin(h.t * .13) * .9 : Math.sin(e * .9) * .12 * apart, idle ? Math.cos(h.t * .1) * .4 : 0, mix(idle ? 9 : far, 2.2, go * go)); cam.rotation.set(0, idle ? Math.sin(h.t * .13) * .09 : 0, 0);
    };
  },
});
