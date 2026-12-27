/**
 * The festival: builds the world and directs the show.
 *
 *   Three ways to be there: in the pit (you move), carried (hands-free), or watching (cameras).
 *
 *   ShowSource (the song's beats, now) ──ShowState──►  Festival.update()  ◄── ShowRunner (the song's cues)
 *        direct():   turns the cues that hold right now into light, screens, sky, dancers, crowd, fire
 *        rig/cameras/choreo: where each lamp, lens and dancer is on this beat (pure, tested)
 *        cosmos/screens/setpieces/dancers/wild: the things themselves
 *        post:       bloom, the picture effects, lens (fringe, vignette, grain)
 *   A song with no show file yet is played by ear (show/improvise.ts).
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { TheBand } from "./band";
import { Body, carryPoint, deckAt, NO_INPUT, PIT } from "./body";
import { Air } from "./weather";
import { Desk, DESK } from "./desk";
import { Hand } from "./hand";
import { watched } from "./gaze";
import { INSIDE, passage, type Passage } from "./passage";
import { released, stunt, type Stunt } from "./stunts";
import { LANDS_AT, tankAt } from "./hurl";
import { DOORS, journey, type Trip, WORLDS as PLACES } from "./trips";
import { Bag, bagFor, CHAOS, type ChaosId, duckAt, GAG, type Spirit, swell, turnedOver } from "./gags";
import { BRAWL, SCRAPS, whaleAt } from "./scraps";
import { Mischief } from "./mischief";
import { HEADS } from "./people";
import { BIG } from "../show/moments";
import { Tree } from "./tree";
import { STARES, TREE } from "./marks";
import { City, TUB } from "./city";
import { duel, duelPlan, type Duel, type DuelPlan } from "../show/duel";
import { type FigureId, isRodeo, lineup, mixVibes, type Vibe } from "../show/figures";
import { CONCEPT } from "../show/concepts";
import { improvise } from "../show/improvise";
import type { Cue as ShowCue, FormationId, LightId, LiveLook, MoveId, ScreenId, ShotId, SkyId, Treatment } from "../show/plan";
import type { Frame, ShowRunner } from "../show/runner";
import { type TransitionKind } from "../show/transitions";
import type { Feeling } from "../show/feeling";
import { stepsFor } from "../show/steps";
import { autoTreatment } from "../show/treatment";
import { CUT, duelShot, moment, stareShot, view, type View } from "./cameras";
import { edge, performs, theirs, MARK, SLAB, VICE } from "./choreo";
import { CREWS, roam, TURN } from "./roam";
import { Cutter, cutStyle, ember, fieldPulse, landing } from "./cuts";
import { Cosmos } from "./cosmos";
import { Crowd, FIELD_LAYER } from "./crowd";
import { Company } from "./dancers";
import { setFor, signFor, type SetChoice, type SetId } from "./sets";
import { Sign } from "./sign";
import { buildStage, mountainEyes, type StageBuild, Confetti, floorWash, Haze, Lasers, MovingHeads, Sky, softTexture, Strobes, type Palette } from "./fixtures";
import { FlameJets, lensPass, WetDeck } from "./look";
import { co2, Fireworks, gerb, Particles, pyro } from "./particles";
import { Psyche } from "./psyche";
import { Eye, type Picture, turnTo } from "./eye";
import { FlashGuard } from "./flashguard";
import { feltKick, HALF_TIME, lamp, realTime, searchSpot } from "./rig";
import { Screens } from "./screens";
import { SetPieces } from "./setpieces";
import { Swarm } from "./swarm";
import type { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { Word } from "./setlist";
import { loadPicture } from "./pictures";
import { Pace, Sharpness } from "./sharpness";
import { Warmer } from "./warm";
import type { Section, ShowState } from "./types";
import { Wild } from "./wild";

const WHITE = new THREE.Color(1, 0.97, 0.92);
const LASER = new THREE.Color(0x39ff88);

export type Quality = "ultra" | "high" | "medium" | "low";
/** pit: you walk, jump and push. carry: the crowd takes you round. watch: the director's cameras. */
export type Ride = "pit" | "carry" | "watch";
/** Things you should feel as well as see: phones buzz on these. */
export type Feel = "land" | "hit" | "drop" | "slam" | "fall";
export type Shot = "auto" | ShotId;
export type Cue = "pyro" | "fireworks" | "confetti" | "lasers" | "blackout" | "co2" | "drop" | "blackhole" | "dive" | "plunge" | "trip" | Stunt;
/** What it is lit in when it is rage, and when it opens. Mixed into the album's own colours, never instead of them. */
const HOT = { a: new THREE.Color("#ff2415"), b: new THREE.Color("#ff5a12"), c: new THREE.Color("#ff8a35") }, BLISS = { a: new THREE.Color("#ffa52e"), b: new THREE.Color("#ff4f93"), c: new THREE.Color("#22c7cf") };

export const WORLDS: Record<string, [string, string, string]> = {
  "Main Stage": ["#7a4dff", "#ff3d9a", "#ffb347"],
  "Neon Rave": ["#00e5ff", "#39ff88", "#e8ff3d"],
  Inferno: ["#ff3d1f", "#ff9d00", "#ffe066"],
  "Ice Palace": ["#3d7bff", "#9fe8ff", "#ffffff"],
  Sunset: ["#ff5e62", "#ff9966", "#ffd86b"],
};

// wet: reflection texture width for the glossy stage floor (0 = matte floor)
// swarm: side of the GPU particle texture (side² motes of light; 0 = off)
// screen: width of the picture on the back screen. feed: width of the live camera's picture.
const TIERS: Record<Quality, { crowd: number; heads: number; particles: number; confetti: number; bloom: boolean; dpr: number; haze: number; wet: number; lens: boolean; swarm: number; dancers: number; screen: number; feed: number; /** How far off (metres) people are still drawn in full, then in half detail. */ near: [number, number]; people: 0 | 1 }> = {
  ultra: { crowd: 7000, heads: 28, particles: 16000, confetti: 2000, bloom: true, dpr: 2, haze: 14, wet: 1024, lens: true, swarm: 256, dancers: 6, screen: 1024, feed: 640, near: [9, 26], people: 0 },
  high: { crowd: 4400, heads: 22, particles: 12000, confetti: 1400, bloom: true, dpr: 1.5, haze: 10, wet: 768, lens: true, swarm: 160, dancers: 6, screen: 768, feed: 512, near: [6, 17], people: 0 },
  medium: { crowd: 2600, heads: 16, particles: 8000, confetti: 900, bloom: true, dpr: 1, haze: 8, wet: 512, lens: true, swarm: 96, dancers: 6, screen: 512, feed: 384, near: [4.5, 12], people: 0 },
  low: { crowd: 1000, heads: 10, particles: 4000, confetti: 500, bloom: false, dpr: 0.75, haze: 4, wet: 0, lens: false, swarm: 0, dancers: 6, screen: 320, feed: 192, near: [2.6, 9], people: 1 },
};

const UP = new THREE.Vector3(0, 1, 0);
/** The angles the cameras on stage cut between for the screens. */
const FEED: ShotId[] = ["stage", "long", "orbit", "rail", "stage", "fisheye"];
/** Ideas that happen above the stage: the ring gets out of their way. */
const HIGH = ["giant", "rebirth", "ascension", "afterworld", "void", "collapse", "infinite"] as const;
const NOBODY: Frame = { fired: [], state: {}, active: [] };

export interface FestivalOptions { quality?: Quality; world?: string; photosafe?: boolean; ride?: Ride; gentle?: boolean }

export class Festival {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  private composer: EffectComposer;
  private guard = new FlashGuard();
  /** Watching: what the last pictures were like, how far that opened the lens, and who we turned to when there was nothing to see. */
  private eye = new Eye(); private eyeIn = 0; private iris = 1; private wide = 1; private bored = false; private surfAgain = 0; private stand: { id: string; shot: ShotId; at: number; n: number } | null = null;
  private bloom: UnrealBloomPass;
  private pal: Palette = { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color() };
  private palTarget: Palette = { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color() };
  private mixed: Palette = { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color() };
  private artTex: THREE.Texture | null = null;
  private artToken = 0;
  private tier: (typeof TIERS)[Quality]; private sharpness: Sharpness; private pace = new Pace(); private warmer: Warmer;
  private stage!: StageBuild;
  private screens!: Screens;
  private cosmos!: Cosmos;
  private company!: Company;
  /** The moves that belong to this song, and how it feels right now: 0..1 each, both at once when it is both. */
  private steps = stepsFor(0); private feeling: Feeling = "calm"; private fury = 0; private bliss = 0; private tint = new THREE.Color();
  /** What the ribbon says for a moment, in place of the words. */
  private card: { words: Word[]; left: number } | null = null; private moteIn = 0;
  private pieces!: SetPieces;
  private desk!: Desk; private tree!: Tree; private city!: City; private hand!: Hand; private air = new Air();
  /** Whose song it is, as a mood of its own: their colours, moves and weather. null: nobody we have a figure for. */
  private vibe: Vibe | null = null; private vibePal: Palette = { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color() };
  /** Rodeo: the fight for this song, where it is right now, and the beat of the last blow. */
  private rodeo = false; private bout: DuelPlan | null = null; private over: Duel | null = null; private blowAt = -1;
  /** Beats since the black hole closed over you (-1: it hasn't), whether this one is going to take you, and what that does to everything. */
  private trip = -1; private armed = false; private gone: Passage = passage(-1, 1); private among = false; private breathIn = 0;
  /** Off into the visuals by some other way (trips.ts): which, and the beat it began on. */
  private away: (Trip & { from: number }) | null = null; private trips = 0; private seed_ = 0;
  private wild!: Wild;
  /** The jokes going on, and how many seconds into each. Any number at once. */
  private chaos = new Map<ChaosId, number>(); private mischief!: Mischief; private bag = new Bag(Math.floor(Math.random() * 1e6)); private latest: ChaosId | null = null; private sneezed = false; private noises: string[] = []; private slaps = 0; private squabble = 9; private flung = 0; private wetAt: { x: number; y: number; z: number } | null = null;
  /** What to put on the screen for a moment. Set from outside. */ onSay: ((words: string) => void) | null = null;
  /** The song has had its trip. And how long it is, for the ones we play by ear. */
  private tripped = false; length = 0; private who: FigureId | null = null;
  /** They have just had the hardest one: would you like it again? */ asking = false;
  /** The dive nobody catches is being looked at from here; you are up there with them, 0..1 of the way through. */ private guest: { u: number; dur: number } | null = null;
  private psyche!: Psyche;
  private heads!: MovingHeads;
  private lasers!: Lasers;
  private strobes!: Strobes;
  private crowd!: Crowd;
  private confetti!: Confetti;
  private particles!: Particles;
  private fireworks!: Fireworks;
  private haze!: Haze;
  private sky!: Sky;
  private wash!: THREE.Mesh;
  private wet: WetDeck | null = null;
  private flames!: FlameJets;
  private sign = new Sign();
  /** Which stage is up; how far the giant head and the hands are out of the tunnel; the jaw. */
  private set: SetId = "ribcage"; private rise = 0; private hands = 0; private jaw = 0;
  private lens: ShaderPass | null = null;
  private kickNudge = 0;
  private band!: TheBand;
  // --- you
  readonly you = new Body();
  ride: Ride = "watch";
  /** Reduced motion: no shake, no roll, nobody throws you. */
  gentle = false;
  /** Times this drop has been run back: every one hits harder. */
  level = 0;
  /** Set from outside: vibrate the phone, count the streak. */
  onFeel: ((f: Feel) => void) | null = null;
  readonly keys = { ...NO_INPUT };
  private sinceLook = 99;
  private carried = 0.06;
  private toss = 0;
  private tossV = 0;
  private stoop = 0;
  private suck = -1; // seconds into being pulled up through the Band
  private riding = 0; // eases the camera between being you and watching
  private camFrom = new THREE.Vector3(0, 15, 74); // with no shot to come from, arrive over the heads at the back
  private camQ = new THREE.Quaternion();
  // --- the drop
  /** The song's show file, or null to play by ear. */
  show: ShowRunner | null = null;
  /** The cues in force this frame. */
  now: Frame = NOBODY;
  /** Every frame, after the cues are worked out: live sound and the control desk listen here. */
  onFrame: ((f: Frame) => void) | null = null;
  treatment: Treatment = autoTreatment("festi", 8);
  private ownColours = false;
  private drops = 0;
  private flood = 0;
  private darkFor = 0;
  private soloFor = 0;
  private lastFrame = performance.now();
  private holdFor = 0;
  private beatNow = 0;
  private bar = 2;
  private light: LightId = "low";
  private lightLevel = 0.5;
  private aims: { pan: number; tilt: number; inten: number; white: number }[] = [];
  private waveAt = -1;
  private voidness = 0;
  private swarm: Swarm | null = null;
  private groundMat!: THREE.MeshStandardMaterial;
  /** 0..1 bullet-time: the last beat before a drop freezes while the camera drifts round. */
  private bullet = 0;
  private bulletAngle = 0;
  private frozenBeat = 0;
  /** The set pieces, skies and picture effects (Settings). Off: a very good ordinary stage. */
  surreal = true;
  /** 0..1 flash of attention on an ad-lib: beams snap to centre stage, LED stutters. */
  private accent = 0;
  private lastAccent = -9;
  /** 18+: smoking, drinking and drugs, on stage and off, and what they do to the picture. Off unless somebody turns it on. */
  vice = false;
  /** 0..1 how far gone the performer is, and seconds of smoke left to let out. */
  private high = 0; private puffIn = 0;
  /** The crew a camera is following, and where it has got to; when the next smoke is due. */
  private crewNo = 0; private crewSpot = { x: -7, z: 2.4 }; private smokeIn = 0;
  /** A knock from something hard being hit. */
  private jolt = 0;
  /** Words round the Band. */
  lyrics = true;
  private look = new THREE.Vector3();
  private fwd = new THREE.Vector3(); private where = new THREE.Vector3();
  private tex = softTexture();
  photosafe: boolean;
  shot: Shot = "auto";

  // director state
  private master = 1; // overall light level (blackouts)
  private masterTarget = 1;
  private laserLevel = 0;
  private laserForce = 0;
  private strobe = 0;
  private flashes: number[] = [];
  private gerbTime = 0;
  private colorStep = 0;
  private cutId = ""; private viewKey = "";
  /** The join between one camera and the next, and how to go on looking through the old one until it is done. */
  private cutter = new Cutter<string>(); private through: () => View | null = () => null; private before: () => View | null = () => null; private lastView: View | null = null;
  /** 0..1 through the slow burn, 1 when there isn't one. */
  private burn = 1; private burnFor = 9;
  /** Seconds since the last drop landed, and whether this one may blow out. */
  private landed = 99; private blown = false;
  private cutAt = 0;
  private punch = 0;
  private shake = 0;
  private time = 0;
  private lastSection: Section | null = null;
  private progress = 0;
  /** 0..1 build-up tension before a known drop: camera creeps in, haze thickens, strobes speed up. */
  private tension = 0;
  private dpr = 1;
  /** Text describing the last thing the director did, for the lab HUD. */
  lastCue = "";

  constructor(private canvas: HTMLCanvasElement, opts: FestivalOptions = {}) {
    this.photosafe = opts.photosafe ?? true;
    this.ride = opts.ride ?? "watch";
    this.gentle = opts.gentle ?? false;
    this.tier = TIERS[opts.quality ?? "high"];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.dpr = this.targetDpr();
    this.sharpness = new Sharpness(this.dpr);
    this.renderer.setPixelRatio(this.dpr);
    this.scene.fog = new THREE.FogExp2(0x05040a, 0.0065);
    this.setWorld(opts.world ?? "Main Stage");
    this.pal.a.copy(this.palTarget.a); this.pal.b.copy(this.palTarget.b); this.pal.c.copy(this.palTarget.c);
    this.warmer = new Warmer(this.renderer, this.scene, this.camera);
    this.build();
    this.camera.layers.enable(FIELD_LAYER);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.45, 0.5);
    // a broken pixel must stay one pixel: the blur would spread it over half the picture
    const high = this.bloom.materialHighPassFilter;
    high.fragmentShader = high.fragmentShader.replace("float v = luminance", "if (!(texel.r + texel.g + texel.b >= 0.0 && texel.r + texel.g + texel.b < 60000.0)) texel = vec4(0.0);\n\t\t\tfloat v = luminance");
    this.bloom.enabled = this.tier.bloom;
    this.composer.addPass(this.bloom);
    this.psyche = new Psyche(this.pal);
    this.psyche.calm = this.gentle;
    this.composer.addPass(this.psyche);
    if (this.tier.lens) {
      this.lens = lensPass();
      this.composer.addPass(this.lens);
    }
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.guard);
    this.resize();
    this.psyche.prepare(this.renderer);
    for (const g of [this.stage.group, this.sign.group, this.desk.group, this.tree.group, this.city.group, this.hand.group, this.crowd.group]) this.warmer.watch(g); // these arrive later
    void this.warmer.warm(this.scene);
  }

  private build(): void {
    const s = this.scene;
    const air = new THREE.HemisphereLight(0x5a4a90, 0x050408, 0.6);
    s.add(air);
    const back = new THREE.DirectionalLight(0xffffff, 0.8);
    back.position.set(0, 20, -30); // rim light from the stage onto the crowd's backs
    s.add(back);
    for (const l of [air, back]) l.layers.enable(1); // layer 1 is what the cameras on stage can see
    this.sky = new Sky(this.pal);
    this.cosmos = new Cosmos(this.pal);
    s.add(this.sky.mesh, this.cosmos.dome, this.cosmos.water);
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0x07060b, roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    s.add(ground);
    this.wash = floorWash(this.tex);
    s.add(this.wash);
    this.stage = buildStage(this.pal, s.fog as THREE.FogExp2);
    s.add(this.stage.group);
    if (this.tier.wet) {
      this.wet = new WetDeck(this.stage, this.tier.wet);
      s.add(this.wet.mesh);
      this.wet.hide(this.cosmos.dome); // the floor mirrors the stage, not the sky: half the work
    }
    this.flames = new FlameJets(this.stage);
    s.add(this.flames.group);
    this.flames.group.traverse((o) => o.layers.enable(1));
    this.band = new TheBand(this.pal);
    s.add(this.band.group);
    if (typeof document !== "undefined") void document.fonts?.load('900 100px "Anybody"').then(() => { this.band.refresh(); this.sign.refresh(); }).catch(() => {});
    if (this.tier.swarm && this.renderer.capabilities.isWebGL2) {
      this.swarm = new Swarm(this.renderer, this.tier.swarm);
      s.add(this.swarm.points);
    }
    this.screens = new Screens(this.renderer, this.pal, { width: this.tier.screen, feed: this.tier.feed });
    s.add(this.screens.group, this.sign.group);
    this.stage.picture(this.screens.picture);
    this.company = new Company(this.tier.dancers, this.pal, this.tier.people);
    this.company.ready = (body, pictures) => this.warmer.warm(body, pictures);
    this.company.onSplash = (x, z) => { this.crowd.shove(x, z); this.jolt = 0.8; };
    this.company.onThud = (x, z) => { this.jolt = 1.1; this.noises.push("thud"); this.crowd.shove(x, z); };
    this.company.onBlow = (where) => { if (where === "wall") this.stage.blow(); this.jolt = where === "wall" ? 1 : 0.5; };
    s.add(this.company.group);
    this.desk = new Desk(this.pal, () => this.screens.picture, s.fog as THREE.FogExp2); this.tree = new Tree(this.pal); this.city = new City(this.pal); this.hand = new Hand(this.pal);
    s.add(this.desk.group, this.tree.group, this.city.group, this.hand.group);
    this.heads = new MovingHeads(this.tier.heads, this.stage);
    s.add(this.heads.group);
    this.heads.group.traverse((o) => o.layers.enable(1));
    this.aims = this.heads.heads.map(() => ({ pan: 0, tilt: 1.4, inten: 0, white: 0 }));
    this.lasers = new Lasers(14, this.stage.trussY - 4);
    s.add(this.lasers.group);
    this.strobes = new Strobes(this.stage);
    s.add(this.strobes.group);
    this.crowd = new Crowd(this.tier.crowd, this.pal, s.fog as THREE.FogExp2, this.tier.near);
    s.add(this.crowd.group);
    this.pieces = new SetPieces(this.pal, this.crowd, this.tier.crowd >= 2600);
    s.add(this.pieces.group);
    this.confetti = new Confetti(this.tier.confetti);
    s.add(this.confetti.mesh);
    this.particles = new Particles(this.tier.particles);
    s.add(this.particles.points);
    this.fireworks = new Fireworks(this.particles);
    this.wild = new Wild(this.pal, this.particles, this.tex);
    s.add(this.wild.group);
    this.mischief = new Mischief(this.pal); this.mischief.ready = (o) => this.warmer.warm(o); this.mischief.onSmash = (x, y, z) => this.shards(x, y, z);
    this.mischief.onProps = (shape, paint) => { const g = shape("beach"); this.wild.beachWear(g, paint({ uFit: g.userData.fit as number, uGlow: 0.05, uDim: 0.75 })); };
    this.company.onBang = (kind, at, where) => this.bang(kind, at, where);
    s.add(this.mischief.group);
    this.haze = new Haze(this.tex, this.tier.haze);
    s.add(this.haze.group);
  }

  /** "show" = each song in the colours of its own show. */
  setWorld(name: string): void {
    this.ownColours = name === "show";
    const w = this.ownColours ? this.treatment.palette : WORLDS[name] ?? WORLDS["Main Stage"];
    this.palTarget.a.set(w[0]);
    this.palTarget.b.set(w[1]);
    this.palTarget.c.set(w[2]);
  }

  /** The stage for this album: its own if it has one, unless somebody chose. */
  setAlbum(album: string | null | undefined, choice: SetChoice = "auto", artist = "", title = ""): void {
    const who = lineup(artist, title); this.who = who.stage[0] ?? null; const all = [...who.stage, ...(who.dj ? [who.dj] : [])]; this.vibe = mixVibes(all); this.company.bill(who.stage, who.dj);
    if (this.vibe) { const [a, b, c] = this.vibe.palette; this.vibePal.a.set(a); this.vibePal.b.set(b); this.vibePal.c.set(c); }
    this.rodeo = isRodeo(artist, album); this.company.stopMotion(this.rodeo); if (this.rodeo) { this.tree.prepare(); this.city.prepare(); } this.city.wreck.clear(); this.box();
    const id = setFor(album, choice), there = id === "summit"; if (there) this.sign.say(signFor(album));
    if (id === this.set) return;
    this.set = id; this.stage.use(id); this.screens.use(id); this.sign.group.visible = there; this.flames.wall = there; this.company.colossal = !there; this.rise = this.hands = 0;
  }

  /** The next song's show. null: nothing analysed yet, so play it by ear in this treatment. */
  play(show: ShowRunner | null, treatment: Treatment = show?.plan.treatment ?? this.treatment): void {
    if (show && this.show) show.adopt(this.show);
    this.show = show; this.box();
    if (show) this.steps = show.plan.steps;
    this.treatment = treatment;
    if (this.ownColours) this.setWorld("show");
    this.screens.prepare(treatment.screens);
    this.screens.look(treatment.live as LiveLook);
    this.screens.seed((treatment.universe.length * 0.137) % 1);
  }

  /** Is there a fight tonight? Only on that record, and only once we know how the song goes. */
  private box(): void { this.bout = this.rodeo && this.surreal && this.show ? duelPlan(this.show.plan) : null; if (!this.bout) this.over = null; }

  /** Leave one song's world for the next one's. */
  change(kind: TransitionKind): void {
    this.lastCue = `Transition: ${kind}`;
    if (kind === "tunnel") this.psyche.travel();
    else if (kind === "blackout") { this.master = 0; this.darkFor = 1.1; }
    else if (kind === "silence") { this.master = 0; this.darkFor = 0.6; this.soloFor = 2.6; }
    else if (kind === "afterglow") this.holdFor = 6;
    else if (kind === "ember") this.kindle(9);
  }

  /** Black, two red lamps, then fire. */
  private kindle(seconds: number): void { this.burn = 0; this.burnFor = seconds; this.master = 0; this.lastCue = "Slow burn out of the dark"; }

  /**
   * Light the show in the album's colours (CSS colours from tint.ts: main, accent, deep).
   * Stage light must glow, so dark or grey cover colours are pushed bright and saturated.
   */
  setColors(css: string[]): void {
    this.ownColours = false;
    const parse = (v: string) => {
      const n = v.match(/[\d.]+/g)?.map(Number);
      return n && n.length >= 3 && !v.startsWith("#") ? new THREE.Color(n[0] / 255, n[1] / 255, n[2] / 255) : new THREE.Color(v || "#7a4dff");
    };
    const glow = (c: THREE.Color, l: number, minSat: number) => {
      const hsl = { h: 0, s: 0, l: 0 };
      c.getHSL(hsl);
      return c.setHSL(hsl.h, Math.max(minSat, hsl.s), l);
    };
    const [a, b, d] = [parse(css[0]), parse(css[1] ?? css[0]), parse(css[2] ?? css[0])];
    this.palTarget.a.copy(glow(a, 0.55, 0.65));
    this.palTarget.b.copy(glow(b, 0.6, 0.7));
    // third colour: a warm white-ish highlight derived from the deep tone
    this.palTarget.c.copy(glow(d, 0.6, 0.6)).lerp(new THREE.Color(1, 0.9, 0.8), 0.12);
  }

  /** The album cover, for the screens (null = none). */
  setArt(url: string | null): void {
    const token = ++this.artToken;
    if (!url) { this.screens.art(null); return; }
    void loadPicture(url).then((tex) => {
      if (token !== this.artToken) { tex.dispose(); return; }
      tex.colorSpace = THREE.SRGBColorSpace;
      this.artTex?.dispose();
      this.artTex = tex;
      this.screens.art(tex);
    }).catch(() => { if (token === this.artToken) this.screens.art(null); });
  }

  private targetDpr(): number {
    return Math.min(devicePixelRatio, this.tier.dpr);
  }

  resize(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.composer.setPixelRatio(this.dpr);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.particles.setViewport(h * this.dpr);
    this.swarm?.setViewport(h * this.dpr);
  }

  /** Fire an effect by hand (FX pads), or from the director. */
  cue(c: Cue): void {
    const { width, deckY, lipZ } = this.stage;
    const pal = [this.pal.a, this.pal.b, this.pal.c];
    switch (c) {
      case "pyro":
        for (const x of [-0.42, -0.25, -0.08, 0.08, 0.25, 0.42]) pyro(this.particles, x * width, deckY, lipZ, 0.6);
        this.flames.fire();
        this.lastCue = "🔥 Pyro row";
        break;
      case "co2":
        for (const x of [-0.35, -0.15, 0.15, 0.35]) co2(this.particles, x * width, deckY, lipZ - 1);
        this.lastCue = "💨 CO₂ jets";
        break;
      case "fireworks":
        for (let i = 0; i < 4; i++) this.fireworks.launch((Math.random() - 0.5) * 90, -25 - Math.random() * 30, pal[i % 3].clone().lerp(new THREE.Color(1, 1, 1), 0.15));
        this.lastCue = "🎆 Fireworks";
        break;
      case "confetti":
        for (const sx of [-1, 0, 1]) this.confetti.burst(Math.floor(this.confetti.capacity / 4), sx * width * 0.4, deckY + 1, lipZ, pal);
        this.lastCue = "🎊 Confetti cannons";
        break;
      case "lasers":
        this.laserForce = 4;
        this.lastCue = "⟋ Lasers";
        break;
      case "blackout":
        this.master = 0;
        this.lastCue = "⬛ Blackout";
        break;
      case "blackhole":
        { const to = 4 - (((this.beatNow % 4) + 4) % 4), more = Math.max(0, Math.ceil(4.5 / this.bar - to / 4)); this.open((to / 4 + more) * this.bar); } // it closes on the first beat of a bar, and there is time to be stared at
        this.lastCue = "🕳 Black hole";
        break;
      case "dive":
        this.company.dive(Math.round(this.time * 7)); this.lastCue = "Stage dive";
        break;
      case "plunge":
        if (this.company.hero.z < 12 && this.pieces.lift < 0.2) { this.company.plunge(this.steps.jump); this.lastCue = "The singer goes in"; }
        break;
      case "trip": this.leave(); break;
      case "desk": case "pit": case "lip": case "toss": case "shake":
        this.act(c); break;
      case "drop":
        this.land(null);
        break;
    }
  }

  /** The hole opens, somebody in it opens an eye, and whatever is up there takes you with it after `fall` seconds. */
  private open(fall: number): void {
    if (this.psyche.absorbing) return; const beats = Math.max(2, Math.round((fall / this.bar) * 4)); this.psyche.absorb(fall, beats); this.armed = !this.gentle && this.trip < 0;
    this.stareBeats = beats; this.stareAt = this.beatNow + beats;
  }
  /** Who the two eyes belong to in this one: the giant, the mountain, whoever is on stage, or nobody (they hang in the air). */
  private staring: "giant" | "mountain" | "hero" | null = null; /** The beat it closes on, how many beats it is open for, and the beat they stopped. */ private stareAt = 0; private stareBeats = 8; private stareFrom = 0;
  private stares(half: number): void {
    const way = this.psyche.way, on = way >= 0 && watched(way, this.stareBeats); if (!on) { this.staring = null; return; }
    const O = this.over; if (O && O.phase !== "stirs" && O.phase !== "fight") { this.staring = null; return; }
    if (!this.staring) {
      this.stareFrom = this.beatNow; this.staring = this.set === "summit" ? "mountain" : O && O.up > 0.8 ? "giant" : this.company.eyes(false) && this.pieces.lift < 0.3 ? "hero" : null;
      const c = this.company; if (this.staring && !c.busy && this.pieces.lift < 0.3 && c.hero.z < 12) c.act("a.gaze", Math.max(1, (this.stareAt - this.beatNow) * half), { x: c.hero.x, z: c.hero.z, face: 0 });
    }
    if (O && this.staring === "giant") this.over = { ...O, giant: "g.stare", hero: null, blow: null, late: Math.max(this.stareFrom, this.stareAt - 7.3 / half) * half };
  }
  /** Their two eyes in the world just now, his right one first. */
  private eyesNow(): { a: THREE.Vector3; b: THREE.Vector3; r: number } | null {
    return this.staring === "mountain" ? mountainEyes(this.time, this.rise, 0) : this.staring ? this.company.eyes(this.staring === "giant") : null;
  }

  /** Something the performer gets up to. */
  private act(what: Stunt): void {
    const c = this.company, side = c.hero.x < 0 ? -1 : 1; if (c.busy || this.pieces.lift > 0.3 || c.hero.z > 13) return;
    if (what === "pit") c.run();
    else if (what === "desk") c.then({ move: "a.whip", beats: 8, x: DESK.x, z: DESK.z, face: 0 }, { move: "a.jump", beats: 8, x: DESK.x, z: DESK.z, face: 0 }, { move: "a.spread", beats: 4, x: DESK.x, z: DESK.z, face: 0 });
    else if (what === "lip") c.then({ move: "a.edge", beats: 8, ...edge(side) }, { move: "a.edge", beats: 8, ...edge(-side) });
    else if (what === "toss") c.then({ move: "a.toss", beats: 8, x: side * 4.6, z: 6, face: side * 0.1 }, { move: "a.toss", beats: 8, x: side * -4.6, z: 6, face: side * -0.1 });
    else c.then({ move: "a.whip", beats: 16, x: side * 2.2, z: 5.6, face: 0 }, { move: "a.throw", beats: 8, x: side * 2.2, z: 6.2, face: 0 }, { move: "a.rock", beats: 8, x: side * 2.2, z: 6.2, face: 0 }); // what he does after it in the film, too
    this.lastCue = { pit: "Into the pit", desk: "Up on the DJ's desk", lip: "Front row", toss: "Something for the crowd", shake: "Losing their head" }[what];
  }

  /** Go: now if it is on the bar, or on the next beat, and back on the first beat of a bar either way. */
  private leave(): void {
    if (this.away || this.gentle || this.trip >= 0 || this.armed || this.psyche.absorbing) return; const from = Math.ceil(this.beatNow), n = this.trips++;
    this.away = { door: DOORS[(n * 2) % DOORS.length], world: PLACES[(n * 3) % PLACES.length], beats: 8 + ((4 - (from % 4)) % 4), from };
    if (this.away.door === "eyes" && this.vibe && !this.company.busy && !this.over?.hero && this.pieces.lift < 0.3) this.company.act("a.trance", 4);
    this.lastCue = { eyes: "Through his eyes", screen: "Into the screen", smoke: "Into the smoke", melt: "It all runs", shatter: "It breaks" }[this.away.door];
  }

  /** A new song: nothing has been run back yet. Until its show arrives it is played by ear. */
  newSong(seed: number): void { this.away = null; this.tripped = false; this.asking = false; this.length = 0; this.chaos.clear(); this.latest = null; this.company.gag = null; this.company.hidden = false; this.seed_ = Math.abs(Math.round(seed)) % 97; this.trip = -1; this.armed = false; this.blowAt = -1; this.drops = 0; this.level = 0; this.card = null; this.steps = stepsFor(Math.abs(Math.round(seed))); }

  /** How hard this one hits, 0..1. The first drop leaves room for the ones after it. */
  private get rage(): number { return Math.min(1, 0.4 + this.level * 0.2 + (this.drops - 1) * 0.08); }

  /** The first beat of a drop. What it looks like comes from the cues; this is the weight behind it. */
  private land(s: ShowState | null): void {
    this.drops++;
    this.bullet = 0;
    this.darkFor = 0;
    const held = this.psyche.absorbing; this.psyche.release();
    this.master = 1.25 * (this.show?.master ?? 1); // the person at the desk has the last word
    this.punch = 1;
    this.burn = 1; this.landed = 0; this.blown = !held && !this.gentle && this.surreal && this.drops % 2 === 1 && this.canFlash(this.time);
    this.swarm?.explode();
    this.onFeel?.("drop");
    this.lastCue = "Drop";
    // Run back enough times, every drop also brings the fire.
    if (this.level >= 2) this.wall();
    if (s && this.ride === "carry" && !this.gentle) this.tossV = 6 + this.rage * 3.5;
  }

  /** One of the ten big ideas begins. */
  private begin(c: ShowCue): void {
    if (c.kind === "lift" || !this.surreal) return;
    const idea = CONCEPT[c.kind as keyof typeof CONCEPT];
    if (!idea) return;
    this.lastCue = `${idea.name}: ${idea.does}`;
    switch (c.kind) {
      case "portal": this.band.swallow(this.bar * 3); if (!this.gentle && this.ride !== "watch") this.suck = 0; break;
      case "earthquake": if (this.ride !== "watch") this.band.slam(this.bar * 3); this.crowd.shove(PIT.x, PIT.z); break;
      case "collapse": this.gerbTime = 2; this.cosmos.lightning(); break;
      case "rebirth": this.cosmos.supernova(); break;
      case "ritual": for (const z of [16, 26, 36]) for (const x of [-3.2, 3.2]) pyro(this.particles, x, 1.5, z, 0.3); break;
    }
  }

  private wall(): void {
    this.cue("pyro");
    this.cue("fireworks");
    for (const z of [16, 24, 32, 40]) for (const x of [-3.2, 3.2]) pyro(this.particles, x, 1.5, z, 0.25 + this.rage * 0.35);
    this.gerbTime = 2.5;
  }

  private canFlash(now: number): boolean {
    this.flashes = this.flashes.filter((t) => now - t < 1);
    if (this.photosafe && this.flashes.length >= 3) return false; // WCAG 2.3.1: at most 3 flashes a second
    this.flashes.push(now);
    return true;
  }

  // ------------------------------------------------------------------ director

  private direct(s: ShowState): void {
    const sec = s.section, dt = s.dt;
    const progress = this.progress = s.sectionBars ? Math.min(1, (s.sectionBar + s.barPhase) / s.sectionBars) : 0;
    const start = s.sectionStart || sec !== this.lastSection;
    this.lastSection = sec;
    this.bar = 240 / (s.bpm || 126);
    const f = this.now = this.show ? this.show.update(s.t) : improvise(this.treatment, { section: sec, sectionBar: s.sectionBar, sectionBars: s.sectionBars, beat: s.beat, start, drops: this.drops });
    if (start && sec === "drop" && s.playing) this.land(s);
    if (this.surreal && start && sec === "intro" && s.playing && s.t < 1 && s.sectionBars >= 4 && this.treatment.light === "fire" && this.burn >= 1) this.kindle(Math.min(9, s.sectionBars * this.bar * 0.7));

    // --- one-off cues
    for (const c of f.fired) {
      if (c.lane === "stage") this.begin(c);
      else if (c.lane === "wild") this.happen(c, s);
      else if (c.lane === "pyro") {
        if (c.kind === "flames") { this.cue("pyro"); if (this.rage > 0.7) this.gerbTime = 1.2; }
        else if (c.kind === "sparks") this.gerbTime = 1.6;
        else this.cue(c.kind as Cue);
      }
    }

    // --- what nobody could plan for: every drop is either a stage invasion or a head through the slab, and in the quiet parts, if you've allowed it…
    const on = (kind: string) => f.active.find((a) => a.cue.lane === "wild" && a.cue.kind === kind), full = f.active.some((a) => a.cue.lane === "wild" && BIG.has(a.cue.kind));
    if (s.playing && s.onBar && this.surreal && this.vibe && this.trip < 0 && !full) {
      // theirs: the desk, the pit, the front row, water. In a fight only between the rounds, and never so late that they miss how it ends
      const o = this.over, free = !o || (o.phase === "fight" && (!this.bout?.merge || this.bout.merge - s.t > 34)), n = sec === "drop" ? this.drops : Math.floor((s.bar - s.sectionBar) / 8), what = free ? stunt(sec, s.sectionBar, n, this.vibe.heat) : null; if (what) this.act(what);
    }
    if (s.playing && s.onBar && s.bar % 3 === 1 && (sec === "drop" || sec === "chorus" || sec === "build" || (sec === "verse" && s.energy > 0.5))) this.company.surf(Math.floor(s.bar / 3) + this.seed_, s.bar % 36 === 13); // there is always somebody up there
    if (s.playing && s.t < 2 && !f.active.some((a) => a.cue.kind === "blackhole")) this.tripped = false; // from the top
    if (!this.show && !this.tripped && this.length > 60 && s.playing && s.onBar && s.t >= this.length / 2 - 6) { this.tripped = true; if (this.surreal && s.t < this.length * 0.66) this.cue("blackhole"); } // by ear: once, in the middle
    if (s.playing && s.onBar && this.surreal) {
      if (sec === "drop" && s.sectionBar === 4 && !full && this.trip < 0) { if (this.drops % 2) this.company.invade(this.drops * 31 + s.bar); else this.rampage(); }
      if (this.vice && s.sectionBar === 2 && (sec === "break" || sec === "intro" || sec === "outro" || (sec === "verse" && s.bar % 2 === 0))) this.indulge(s.bar);
    }

    // --- light. "dark" is the two beats before a drop; the rig also goes out under the void.
    const L = f.state.light, dark = L?.kind === "dark";
    this.light = this.soloFor > 0 ? "single" : (L?.kind as LightId) ?? "low";
    this.lightLevel = L?.level ?? 0.4;
    this.masterTarget = dark ? 0.03 : 0.5 + this.lightLevel * 0.55;
    if (this.show) this.masterTarget *= this.show.master;
    const known = sec === "build" && s.scripted ? s.toDrop : null;
    const lastBeat = sec === "build" && s.sectionBar === s.sectionBars - 1 && s.onBeat && s.beat % 4 === 3;
    if (lastBeat && s.playing) {
      // bullet-time on the very last beat: freeze, drift round, then the drop hits
      if (s.scripted && !this.gentle && this.surreal) { this.bullet = 1; this.frozenBeat = s.beat + s.beatPhase; }
    }
    if (s.onBar) this.colorStep++;

    // --- strobes: only where the light cue is about the kick, and the roll up to a drop everybody can feel coming
    if (sec === "drop" && s.onBeat && (this.light === "pulse" || this.light === "chase" || s.sectionBar === 0) && this.canFlash(this.time)) this.strobe = 0.5 + this.lightLevel * 0.5;
    this.tension += ((known !== null ? Math.max(0, 1 - known / 16) : 0) - this.tension) * (1 - Math.exp(-dt / 0.4));
    if (known !== null && known > 0.5 && known <= 4 && s.onBeat && !dark && this.canFlash(this.time)) this.strobe = 0.35;

    // --- ad-libs: a one-shot answer from the rig (at most one every 1.2 s)
    if (s.accent && this.time - this.lastAccent > 1.2) {
      this.lastAccent = this.time;
      this.accent = 1;
      if (sec === "drop" || sec === "chorus") this.flames.fire(0.55, [2, 3]);
    }

    // --- how it feels
    this.feeling = (f.state.mood?.kind as Feeling) ?? "calm";
    const hot = this.feeling === "rage" || this.feeling === "both" ? 1 : 0, open = this.feeling === "euphoria" || this.feeling === "both" ? 1 : 0;
    this.fury += (hot - this.fury) * (1 - Math.exp(-dt / 0.5)); this.bliss += (open - this.bliss) * (1 - Math.exp(-dt / 0.7));

    // --- the crowd
    const C = f.state.crowd?.kind ?? "bounce", ease = (from: number, to: number, k: number) => from + (to - from) * (1 - Math.exp(-dt / k));
    this.crowd.gesture = this.vibe && Math.floor(s.bar / 8) % 3 !== 2 ? this.vibe.crowd[Math.floor(s.bar / 8) % this.vibe.crowd.length] : this.steps.crowd;
    const near = this.company.acting === "a.edge" || this.company.acting === "a.toss", O = this.over?.phase;
    this.crowd.feel(this.darkFor > 0 || !s.playing ? "wait" : this.gone.back && this.gone.high > 0.25 ? "jump" : near ? "reach" : O === "trance" || O === "clap" ? "lights" : O === "down" ? "hands" : O === "raps" ? "jump" : C);
    this.crowd.crouch = ease(this.crowd.crouch, C === "down" ? 1 : this.duck, C === "down" ? 0.5 : this.duck ? 0.14 : 0.08);
    const size = 2.6 + this.rage * 3;
    this.crowd.pit = C === "rise" && progress > 0.35 ? size * Math.min(1, (progress - 0.35) * 2) : C === "down" ? size : C === "pit" ? size * 0.75 : C === "both" ? size * 0.5 : 0;
    const call = on("callpit"), calling = call && call.cue.t + call.cue.dur - s.t > 0.3; if (calling) this.crowd.pit = Math.max(this.crowd.pit, size * 1.25 * Math.min(1, call.u * 6)); this.crowd.three = !!on("threepits"); if (this.crowd.three && !calling && C !== "down") this.crowd.pit = Math.max(this.crowd.pit, size * 0.7);
    this.crowd.churn = calling ? 0 : this.crowd.three ? Math.max(0.8, this.rage) : C === "pit" ? this.rage : C === "both" ? this.rage * 0.7 : 0;
    this.crowd.lightsOn = ease(this.crowd.lightsOn, C === "lights" ? 1 : 0, 1.2);
    if (this.waveAt >= 0) { this.waveAt += dt / 3.2; if (this.waveAt > 1) this.waveAt = -1; }
    this.crowd.wave = this.waveAt < 0 ? -99 : 74 - this.waveAt * 74;
    if (s.playing && s.onBeat && !this.gentle && this.crowd.churn > 0.35 && s.beat % 4 === 0 && this.crowd.fellFor > 3.6) { const a = s.beat * 2.4; this.crowd.topple(PIT.x + Math.cos(a) * size, PIT.z - 5 + Math.sin(a) * size, 2.4); } // somebody always goes down in there
    const stay = on("popup"); if (stay) this.company.hidden = true; else this.company.pop();
    const mine = on("yours"); this.guest = mine && !this.gentle && this.surreal && this.trip < 0 ? { u: mine.u, dur: mine.cue.dur } : null; this.asking = !!on("again");
    if (on("takeover")) this.masterTarget *= 0.72;
    for (const kind of this.noises.splice(0)) f.fired.push({ id: `joke-${kind}`, lane: "sound", kind, t: s.t, dur: 2, level: 1, why: "A joke makes a noise." });
    if (s.onBeat && s.kick > 0.5) this.kickNudge = Math.min(1, s.kick);
    this.onFrame?.(f);
  }

  /** One of the things nobody planned. */
  private happen(c: ShowCue, s: ShowState): void {
    const seed = Math.round(c.t * 10), busy = this.company.busy, story = this.over && this.over.phase !== "stirs" && this.over.phase !== "fight";
    if ((busy || story) && ["slab", "fists", "edge", "plunge", "indulge", "bow"].includes(c.kind) && (c.kind !== "bow" || busy)) return; // one thing at a time
    if (c.kind === "surfer") { this.company.surf(seed, true); this.company.surf(seed + 1); }
    else if (c.kind === "invade") this.company.invade(seed);
    else if (c.kind === "slab") this.rampage();
    else if (c.kind === "fists") this.rampage(true);
    else if (c.kind === "gag") { if (!this.chaos.size) this.cause(); return; } // one at a time, unless you are the one pressing
    else if (c.kind === "slip" || c.kind === "chase" || c.kind === "two" || c.kind === "leak") { if (this.chaos.size || !this.roomFor(c.kind)) return; this.start(c.kind); return; }
    else if (c.kind === "flop") this.company.flop(seed);
    else if (c.kind === "callpit") { if (!busy && this.pieces.lift < 0.3 && this.company.hero.z < 12) this.company.act("c.point", 8, { x: 4.6, z: 6.1, face: Math.atan2(PIT.x - 4.6, PIT.z - 11) }); }
    else if (c.kind === "takeover") { const line = s.words?.map((w) => w.word) ?? ["HEY", "HEY", "HEY", "HEY"]; this.card = { left: c.dur, words: line.map((word) => ({ word: word.toUpperCase(), t0: 0, t1: 0 })) }; if (!busy && this.pieces.lift < 0.3) this.company.act("a.spread", 4); }
    else if (["popup", "island", "again", "yours", "threepits"].includes(c.kind)) { /* these hold for a while: direct() looks at them every frame */ }
    else if (c.kind === "desk" || c.kind === "pit" || c.kind === "toss") this.act(c.kind);
    else if (c.kind === "indulge") { if (this.vice) this.indulge(seed); else return; }
    else if (c.kind === "edge") { if (this.company.hero.z < 12 && this.pieces.lift < 0.5) this.company.act("a.edge", 16, edge(seed % 2 ? 1 : -1)); else return; }
    else if (c.kind === "dive") this.company.dive(seed, this.company.leaping ? undefined : this.steps.jump);
    else if (c.kind === "plunge") { if (this.company.hero.z < 14 && this.pieces.lift < 0.3) this.company.plunge(this.steps.jump); else return; }
    else if (c.kind === "title") { const p = this.show?.plan; if (!p?.show) return; const words = `${p.show.no}/${p.show.of}  ${p.title}`.split(" ").filter(Boolean); this.card = { left: c.dur, words: words.map((word) => ({ word, t0: 0, t1: 0 })) }; }
    else if (c.kind === "open") { if (this.surreal && this.burn >= 1) this.kindle(Math.min(9, c.dur)); }
    else if (c.kind === "bow") { this.company.act("a.bow", 16, { x: 0.4, z: 5.7, face: 0 }); this.cue("confetti"); }
    else if (c.kind === "meteor") this.cosmos.comet(seed);
    else if (c.kind === "wave") this.waveAt = 0;
    else if (c.kind === "blackhole") {
      if (!this.surreal || (this.bout?.merge && Math.abs(c.t + c.dur - this.bout.merge) < this.bar)) return; // that drop is already spoken for: two become one on it
      if (this.tripped) return; this.tripped = true; this.open(c.dur);
    }
    else this.wild.go(c.kind, seed);
    this.lastCue = c.why;
  }

  /** Head to the slab. Out on the runway it's too far to run, so they take it out on themself. */
  private rampage(fists = false): void {
    if (this.vibe && (this.vibe.heat < 0.6 || this.who === "seventeen")) { this.act(this.vibe.heat < 0.6 ? "lip" : "shake"); return; } // not everybody's kind of joke
    if (this.company.busy) return; if (!fists && this.company.hero.z < 12 && this.pieces.lift < 0.5) this.company.act("a.wall", 12, SLAB); else this.company.act("a.fists", 12);
  }

  // ------------------------------------------------------------------ chaos

  /** Is there room for this one just now? */
  private roomFor(id: ChaosId): boolean {
    const c = this.company, up = this.pieces.lift > 0.25, O = this.over, story = !!O && O.phase !== "stirs" && O.phase !== "fight";
    if (this.chaos.has(id)) return false;
    if (id === "flip") return !this.gentle;
    if (id === "sneeze") return this.surreal && c.colossal && !story && !(O && O.up < 0.8);
    if (id === "slip") return !c.busy && !c.slipping && !up && !c.hidden && !story && c.hero.z < 13;
    if (id === "left") return !c.busy && !up && !c.hidden && !O && !this.now.active.some((a) => a.cue.lane === "stage");
    if (id === "chase" || id === "waltz") return c.invaded < 0 && !c.troubled;
    if (id === "leak" || id === "two") return c.invaded < 0 && !c.troubled && !c.busy && !up && !c.hidden && !story && c.hero.z < 13 && !c.slipping && (this.vibe?.heat ?? 1) >= 0.6 && this.who !== "seventeen"; // not everybody's kind of joke
    if (id === "brawl") return !c.flopping;
    return true;
  }
  /** Something ridiculous, now. Which one, or null while you are somewhere else entirely. */
  cause(id?: ChaosId): ChaosId | null {
    if (this.trip >= 0 && !this.gone.back) return null;
    const got = id ?? this.bag.draw(new Set(CHAOS.filter((x) => !this.roomFor(x))), bagFor(this.spirit)); if (this.chaos.has(got) && !id) return null; this.start(got); return got;
  }
  /** Which of the two moods this song is in. */
  get spirit(): Spirit { return this.show?.plan.spirit ?? "rage"; }
  /** A bottle, in pieces. */
  private shards(x: number, y: number, z: number): void { this.noises.push("smash"); const r = () => Math.random() - 0.5; for (let i = 0; i < 42; i++) { const w = i % 3 ? 0.35 : 1; this.particles.spawn({ x, y, z, vx: r() * 7, vy: 1 + Math.random() * 4.5, vz: r() * 7, r: 0.25 * w, g: 0.95 * w, b: 0.42 * w, life: 0.5 + Math.random() * 0.6, size: 0.07 + Math.random() * 0.10, gravity: -11, drag: 0.4, flicker: true }); } }
  /** Something has landed on somebody. */
  private bang(kind: "punch" | "smash" | "thud" | "swing", at: { x: number; y: number; z: number }, where: "stage" | "crowd"): void {
    const r = () => Math.random() - 0.5, me = this.camera.position, near = Math.hypot(me.x - at.x, me.z - at.z) < 9; if (kind === "smash") { this.shards(at.x, at.y + 0.2, at.z); this.onFeel?.("hit"); return; }
    this.noises.push(kind); if (kind === "punch") { this.jolt = Math.max(this.jolt, where === "stage" ? 0.9 : near ? 0.5 : 0); this.onFeel?.("hit"); for (let i = 0; i < 16; i++) this.particles.spawn({ ...at, vx: r() * 9, vy: r() * 7, vz: r() * 9, r: 0.8, g: 0.7, b: 0.4, life: 0.22, size: 0.22, gravity: 0, drag: 3 }); }
    if (kind === "thud") { this.jolt = Math.max(this.jolt, where === "stage" ? 1 : near ? 0.5 : 0); for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2; this.particles.spawn({ ...at, vx: Math.cos(a) * 3, vy: 0.4 + Math.random(), vz: Math.sin(a) * 3, r: 0.05, g: 0.045, b: 0.04, life: 0.9, size: 0.5, gravity: 0.2, drag: 2.5, grow: 1.6 }); } }
  }
  private start(id: ChaosId): void {
    this.chaos.set(id, 0); this.latest = id; this.onSay?.(GAG[id].say); this.lastCue = GAG[id].say; this.noises.push(id); this.onFeel?.("hit"); const c = this.company;
    if (id === "slip") { this.wetAt = { x: c.hero.x + 1.0, y: c.hero.y, z: c.hero.z + 0.5 }; c.slip(); } else if (id === "chase" || id === "leak" || id === "two" || id === "waltz") c.trouble(id); else if (id === "brawl") { c.brawl(); this.flung = 0.8; } else if (id === "ufo") c.abduct(); else if (id === "balls") this.wild.go("beach", Math.floor(this.time * 7)); else if (id === "sneeze") this.sneezed = false;
    else if (id === "left") c.act("a.gaze", 99, { x: 3.8, z: 5.6, face: Math.PI + 0.6 });
  }
  /** Everything the jokes do to the world this frame. */
  private jokes(s: ShowState, dt: number, beat: number): void {
    const at = (id: ChaosId) => this.chaos.get(id) ?? -1, c = this.company;
    for (const [id, t] of this.chaos) { if (t + dt >= GAG[id].seconds) { this.chaos.delete(id); if (id === "left" && c.acting === "a.gaze") c.settle(); if (id === "sneeze") c.gag = null; if (this.latest === id) this.latest = [...this.chaos.keys()].at(-1) ?? null; } else this.chaos.set(id, t + dt); }
    HEADS.value = Math.max(0, at("heads") < 0 ? 0 : swell(at("heads"), GAG.heads.seconds) * (1.5 + s.kick * 0.25));
    const soft = (id: ChaosId) => { const t = at(id); return t < 0 ? 0 : Math.min(1, t / 1.5, (GAG[id].seconds - t) / 1.5); };
    c.floating = this.crowd.floating = soft("moon"); this.crowd.effects = soft("effects");
    if (at("blizzard") >= 0 && Math.floor((at("blizzard") - dt) / 1.3) !== Math.floor(at("blizzard") / 1.3)) { this.cue("confetti"); if (at("blizzard") < 2) this.cue("co2"); }
    if (at("sneeze") >= 0) {
      const t = at("sneeze"); if (t > 1.6 && !c.gag) c.gag = { move: "g.breathe", late: beat }; const O = this.over; if (O && c.gag) this.over = { ...O, giant: "g.breathe", hero: null, blow: null, late: c.gag.late };
      if (c.gag && !this.sneezed && (beat - c.gag.late > 4.8 || t > 6.6)) {
        this.sneezed = true; this.jolt = 2; this.noises.push("achoo"); this.onFeel?.("slam"); this.crowd.topple(0, 9, 27); const m = c.colossal_("head", [0, 1.62, 0.13]), r = () => Math.random() - 0.5; if (!c.busy) c.slip();
        if (m) for (let i = 0; i < 260; i++) { const v = 24 + Math.random() * 22, a = r() * 0.9; this.particles.spawn({ x: m.x, y: m.y, z: m.z, vx: Math.sin(a) * v, vy: -8 - Math.random() * 13, vz: Math.cos(a) * v, r: 0.13, g: 0.16, b: 0.13, life: 2.2, size: 0.7 + Math.random(), gravity: 2, drag: 0.6, grow: 1.7 }); }
      }
    }
    this.mischief.update(dt, this.time, { duck: at("duck"), ufo: at("ufo"), moon: at("moon"), whale: at("whale"), lanterns: at("lanterns"), dazed: c.dazed, wet: at("slip") >= 0 ? this.wetAt : null, kick: s.kick, vocal: s.vocal, big: this.ride === "pit" && this.trip < 0, eye: this.camera.position });
    const F = this.mischief.found, me = this.camera.position; if (F && this.ride === "pit" && Math.hypot(F.x - me.x, F.z - me.z) < 1.9) { this.mischief.take(); this.start("duck"); this.onSay?.("You found the duck"); }
    this.scraps(s, dt); const lies = c.flopping, U = at("ufo"), row = c.scrapping, soften = (t: number, T: number) => Math.max(0, Math.min(1, t / 0.4, (T - t) / 0.8)); this.crowd.gap(lies && lies.room > 0.05 ? lies : at("brawl") >= 0 ? { ...BRAWL, room: 4.1 * soften(at("brawl"), GAG.brawl.seconds) } : row ? { x: row.x, z: row.z, room: 1.7 * soften(row.t, 10.6) } : U > 2.3 && U < 7.4 ? { x: 9, z: 25, room: 2.6 } : null);
    if (this.vice && this.crowd.smokers.length) for (let i = 0; i < 3; i++) if (Math.random() < dt * 16) { const [x, y, z] = this.crowd.smokers[Math.floor(Math.random() * this.crowd.smokers.length)], r = () => Math.random() - 0.5; for (let k = 0; k < 4; k++) this.particles.spawn({ x: x + r() * 0.2, y, z, vx: r() * 0.7, vy: 0.5 + Math.random() * 0.5, vz: -0.4 + r() * 0.6, r: 0.055, g: 0.06, b: 0.055, life: 2.6, size: 0.24, gravity: -0.05, drag: 0.8, grow: 1.5 }); }
  }
  /** Fists, bottles and worse: what flies about while people fall out, and a pair of them falling out near you every now and then in a hard song. */
  private scraps(s: ShowState, dt: number): void {
    const c = this.company, r = () => Math.random() - 0.5, B = this.chaos.get("brawl") ?? -1, A = c.spray;
    if (A) for (let i = 0; i < 5; i++) { const T = 0.42, u = Math.random() * dt; this.particles.spawn({ x: A.from.x, y: A.from.y, z: A.from.z, vx: (A.to.x - A.from.x) / T + r() * 0.35, vy: (A.to.y - A.from.y) / T + 4.9 * T + r() * 0.3, vz: (A.to.z - A.from.z) / T + r() * 0.35, r: 0.85, g: 0.62, b: 0.04, life: T + u, size: 0.10, gravity: -9.8, drag: 0 }); if (i === 0) this.particles.spawn({ ...A.to, vx: r() * 1.6, vy: 0.9 + Math.random(), vz: r() * 1.6, r: 0.6, g: 0.45, b: 0.05, life: 0.3, size: 0.08, gravity: -9.8 }); }
    if (B >= 0 && B < 8.5 && (this.flung -= dt) < 0) { this.flung = 0.55 + Math.random() * 0.7; const a = Math.random() * 6.28; this.mischief.toss({ x: BRAWL.x + Math.cos(a) * 11, y: 2.3, z: BRAWL.z + 4 + Math.sin(a) * 9 }, { x: BRAWL.x + r() * 6, y: 1.8, z: BRAWL.z + r() * 6 }); }
    if (!s.playing || this.spirit !== "rage" || this.trip >= 0 || this.rage < 0.45 || B >= 0 || c.flopping || (this.now.state.crowd?.kind ?? "") === "lights") return; this.squabble -= dt; if (this.squabble > 0) return;
    this.squabble = 14 + Math.random() * 14; const Y = this.you, pit = this.ride === "pit", side = r() * 3.4, far = 4.6 + Math.random() * 2.2, x = pit ? Y.x - Math.sin(Y.yaw) * far + Math.cos(Y.yaw) * side : PIT.x + r() * 9, z = pit ? Y.z - Math.cos(Y.yaw) * far - Math.sin(Y.yaw) * side : PIT.z - 5 + r() * 8;
    if (z > 12.5 && z < 60) c.scrap(Math.floor(Math.random() * SCRAPS), { x, z, turn: Math.random() * 6.28 });
  }
  /** Two people falling out in the crowd: over the heads of whoever is watching them. */
  private row(): (View & { id: string }) | null { const q = this.company.scrapping; if (!q || q.t < 0.2 || q.t > 6.2) return null; const a = 0.6 + q.t * (this.gentle ? 0.03 : 0.12); return { id: "a row", pos: [q.x + Math.sin(a) * 3.9, 2.95, q.z + Math.cos(a) * 3.9], look: [q.x, 1.05, q.z], fov: 50, roll: 0, shake: this.gentle ? 0 : 0.05, fish: 0, among: false }; }
  /** Running alongside somebody who is running, from the front of the stage. */
  private after(q: { x: number; y: number; z: number }, t: number): { look: [number, number, number]; view: View; t: number } { const look: [number, number, number] = [q.x * 0.94, q.y + 1.15, q.z]; return { look, t, view: { pos: [q.x * 0.72, q.y + 2.0, q.z + 8.2], look, fov: 46, roll: 0, shake: this.gentle ? 0 : 0.06, fish: 0, among: false } }; }
  /** What there is to look at in the newest joke: where, and from where. */
  private seen(): { look: [number, number, number]; view: View; t: number } | null {
    const id = this.latest, t = id ? this.chaos.get(id) ?? -1 : -1, c = this.company, h = c.hero; const of = (pos: [number, number, number], look: [number, number, number], fov: number) => ({ look, t, view: { pos, look, fov, roll: 0, shake: 0.03, fish: 0, among: false } });
    const f = c.flopping; if (f && f.t < 5.6) return of([f.x + 3.2, 3.4, f.z + 4.4], [f.x, 0.7, f.z], 48);
    if (!id || t < 0) return null;
    switch (id) {
      case "duck": { const d = duckAt(t); return of([1.5, 6.5, 7], [d.x, 4.5, d.z], 50); }
      case "ufo": return t < 10 ? of([1, 3.6, 13], [9, 8.2, 25], 68) : null;
      case "moon": return t < 9 ? of([20, 3.9, 34], [-27, 31, -14], 72) : null;
      case "sneeze": return this.sneezed ? of([5, 6.5, -1], [-3, 0.5, 21], 66) : of([6, 3.4, 10], [0, 13.5, -9], 62);
      case "slip": return of([h.x + 1.8, h.y + 1.0, h.z + 3.6], [h.x, h.y + 0.6, h.z], 50);
      case "chase": { const q = c.chasing; return q ? this.after(q, t) : null; }
      case "waltz": { const q = c.chasing; return q ? of([q.x * 0.6 + 1, 4.3, 12.2], [q.x * 0.9, q.y + 1.1, q.z], 46) : null; }
      case "leak": { const q = c.chasing, D = deckAt(2); return !q ? null : t < 4.7 ? of([-4.6 + t * 0.12, D + 1.5, 5.6], [-0.7, D + 1.05, 1.8], 44) : q && t < 9 ? this.after(q, t) : q ? of([-3.6, D + 2.2, 9.6], [Math.max(-9, q.x) * 0.9 - 0.6, D + 0.6, 3.2], 50) : null; }
      case "two": { const q = c.chasing, D = deckAt(2); return !q ? null : t < 3.9 ? this.after(q, t) : t < 8.2 ? of([1.7, D + 1.45, 6.6], [0.8, D + 1.15, 2.0], 42) : of([1.8, D + 1.9, 10.6], [2.2, D + 1.1, 2.0], 54); }
      case "brawl": { const a = 0.75 + t * 0.09; return of([BRAWL.x + Math.sin(a) * 6.6, 3.5, BRAWL.z + Math.cos(a) * 6.6], [BRAWL.x, 1.1, BRAWL.z], 50); }
      case "whale": { const w = whaleAt(t); return w && t < 15 ? of([12, 3.4, 47], [w.x * 0.75 + 2, w.y * 0.8, w.z], 72) : null; }
      case "lanterns": return of([17, 3.2, 52], [5, 7 + t * 0.55, 14], 66);
      case "left": return of([8.5, 3.6, 13.5], [1.6, 4.6, 4], 58);
      case "balls": return of([11, 6.2, 40], [11, 4.2, 22], 52);
      case "heads": return Math.floor(t / 3) % 2 ? of([0.5, 2.9, 10.8], [4, 1.7, 16], 58) : of([h.x + 0.5, h.y + 1.9, h.z + 3.1], [h.x, h.y + 2.0, h.z], 52);
      case "effects": return of([7, 3.4, 15], [11, 1.8, 23], 55);
      default: return null;
    }
  }
  /** You, up on the stage with them, and then off it: where your head is, and how far round you have been turned (0 at the stage, 1 at the crowd). */
  private upThere(): { x: number; y: number; z: number; round: number; on: number } | null {
    const g = this.guest; if (!g) return null; const t = g.u * g.dur, left = g.dur - t, sm = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); }, h = this.company.hero, Y = this.you, up = sm(t / 1.4), off = 1 - Math.max(0, Math.min(1, left / 1.5));
    const s = { x: h.x + 1.25, y: h.y + 1.95, z: Math.min(6.2, h.z + 0.4) }, x = Y.x + (s.x - Y.x) * up, z = Y.z + (s.z - Y.z) * up, y = 1.68 + (s.y - 1.68) * up + Math.sin(up * Math.PI) * 2.2;
    return { x: x + (Y.x - x) * off, y: y + (1.68 - y) * off * off + 4 * 2.6 * off * (1 - off), z: z + (Y.z - z) * off, round: sm((t - 0.7) / 1.1) * (1 - sm((1.5 - left) / 1.5)), on: Math.min(1, t / 0.2, left / 0.2) };
  }

  /** 18+. The performer stops to have something, and the picture goes with them. */
  private indulge(seed: number): void {
    if (this.pieces.lift > 0.2 || this.company.famous) return; // not up there, and never somebody with a face: theirs is the music
    const v = VICE[((seed % VICE.length) + VICE.length) % VICE.length];
    this.company.act(v.move, v.beats, v);
    this.lastCue = "18+ scene";
  }

  /** Smoke from what they're holding, and what they breathe out. */
  private smoke(dt: number, beat: number): void {
    const what = this.company.acting, on = what !== null && what.startsWith("x.");
    const to = on && this.vice ? 1 : 0; this.high = Math.max(0, Math.min(1, this.high + (to ? dt / 6 : -dt / 22)));
    if (!this.vice) this.high = 0;
    this.puffIn -= dt; if (what !== "x.smoke" || this.puffIn > 0) return;
    this.puffIn = 0.07; const p = ((beat % 8) + 8) % 8, out = p > 4.4 && p < 6.6, at = out ? this.company.mouth() : this.company.ember(); if (!at) return;
    const f = this.company.hero.face, r = () => Math.random() - 0.5;
    for (let i = 0; i < (out ? 4 : 1); i++) this.particles.spawn({ x: at.x, y: at.y, z: at.z, vx: out ? Math.sin(f) * 1.5 + r() * 0.6 : r() * 0.1, vy: out ? 1 + r() * 0.5 : 0.5, vz: out ? Math.cos(f) * 1.5 + r() * 0.6 : r() * 0.1, r: 0.05, g: 0.05, b: 0.058, life: out ? 1.8 : 1.2, size: out ? 0.32 : 0.07, gravity: 0.25, drag: 1.6, grow: out ? 1.8 : 1.2 });
  }

  /** Pick a camera yourself, or "auto" to follow the show. */
  setShot(shot: Shot): void { this.shot = shot; }
  /** The camera on air. */
  get onAir(): ShotId { return this.shot !== "auto" ? this.shot : (this.now.state.camera?.kind as ShotId) ?? "foh"; }

  // ------------------------------------------------------------------ frame

  update(s: ShowState): void {
    const dt = Math.min(0.1, s.dt), step = this.pace.tick(dt), clock = performance.now(), real = realTime(dt, clock - this.lastFrame);
    this.lastFrame = clock;
    this.time += dt;
    const t = this.time;
    if (this.bout) { const D = this.over = duel(this.bout, s.t, (s.beat + s.beatPhase) * (s.bpm > HALF_TIME ? 0.5 : 1)); if (D.phase === "trance" || D.phase === "down" || D.phase === "raps") this.company.settle(); }
    this.direct(s);
    if (this.over && (this.over.phase === "trance" || this.over.phase === "clap")) { this.light = "single"; this.masterTarget *= 0.62; }
    if (this.staring) { this.light = "single"; this.masterTarget *= 0.42; }
    if (this.darkFor > 0) { this.darkFor -= real; this.masterTarget = 0; }
    this.soloFor = Math.max(0, this.soloFor - (this.darkFor > 0 ? 0 : real));
    this.holdFor = Math.max(0, this.holdFor - real);
    if (s.playing && this.darkFor <= 0) this.burn = Math.min(1, this.burn + dt / this.burnFor);
    const fire = ember(this.burn), burning = this.burn < 1;
    if (burning) { this.masterTarget *= fire.level; this.light = "silhouette"; }
    this.landed += dt;
    const hit = this.blown && s.section === "drop" ? landing(this.landed, this.bar, 1) : { white: 0, ink: 0 };
    const f = this.now, big = this.surreal ? 1 : 0;
    this.flood += ((this.light === "silhouette" ? 1 : 0) - this.flood) * (1 - Math.exp(-dt / 0.15));
    this.laserForce = Math.max(0, this.laserForce - dt);
    this.master += (this.masterTarget - this.master) * (1 - Math.exp(-dt / (this.masterTarget < this.master ? 0.05 : 0.35)));
    this.strobe *= Math.pow(0.5, dt / 0.04);
    const e = s.energy, k = feltKick(s.kick, s.beat, s.bpm), M = Math.max(0, this.master);
    const sec = s.section;
    const progress = this.progress;
    const fade = 1 - Math.exp(-dt / (this.fury + this.bliss > 0.1 ? 0.45 : 1.2));
    { // the album's colours, pulled hot by rage and gold by euphoria. When it's both, half the lamps are one and half the other
      const R = this.fury, E = this.bliss, w = this.tint, X = this.vibe ? 0.5 : 0, V = this.vibePal, base = this.palTarget, to = X ? this.mixed : base; if (X) { to.a.copy(base.a).lerp(V.a, X); to.b.copy(base.b).lerp(V.b, X); to.c.copy(base.c).lerp(V.c, X); }
      this.pal.a.lerp(w.copy(to.a).lerp(HOT.a, R * 0.55).lerp(BLISS.a, E * (1 - R) * 0.8), fade);
      this.pal.b.lerp(w.copy(to.b).lerp(HOT.b, R * (1 - E) * 0.55).lerp(BLISS.b, E * 0.8), fade);
      this.pal.c.lerp(w.copy(to.c).lerp(HOT.c, R * (1 - E) * 0.4).lerp(BLISS.c, E * 0.65), fade);
    }
    const pal = [this.pal.a, this.pal.b, this.pal.c];

    this.accent *= Math.pow(0.5, dt / 0.15);
    const b = s.beat + s.beatPhase, half = s.bpm > HALF_TIME ? 0.5 : 1, passed = b - this.beatNow, jumped = Math.abs(passed) > 2;
    this.beatNow = b; if (big && !this.gentle) this.stares(half); this.jokes(s, dt, b * half); this.company.watch += ((this.staring ? 1 : 0) - this.company.watch) * (1 - Math.exp(-dt / 0.12));

    // --- the big ideas running now
    const want: Partial<Record<keyof typeof CONCEPT, number>> = {};
    let rise = 0; const D = this.over, story = D !== null && D.phase !== "stirs" && D.phase !== "fight" && (D.phase !== "merged" || D.tree < 0.99);
    for (const { cue } of f.active) if (cue.lane === "stage") { if (cue.kind === "lift") rise = cue.level; else if (big) want[cue.kind as keyof typeof CONCEPT] = cue.level; }
    const bless = this.chaos.get("sneeze") ?? -1, leaving = this.chaos.get("left") ?? -1; if (bless >= 0 && bless < 7.6 && big && !D) want.giant = 1; const gone = leaving > 1 && leaving < 6.4;
    if (D) { delete want.giant; if (story) { rise = 0; for (const x of Object.keys(want)) delete want[x as keyof typeof CONCEPT]; } } // there is only room for one story up there
    this.pieces.update({ t, dt, beat: b, kick: k, level: M, px: this.canvas.height * 0.9, calm: this.gentle, want, rise: gone ? 1 : rise, aboard: gone || (!this.company.led && Math.hypot(this.company.hero.x - MARK.x, this.company.hero.z - MARK.z) < 0.4), parted: this.over ? this.over.up * 0.9 : 0, screens: this.screens });
    const lifted = rise > 0 || !!want.ascension || !!want.void;
    this.voidness = this.pieces.level.void;
    this.stage.group.rotation.z = this.pieces.rock;

    // --- the sky
    const cosmos = this.cosmos;
    cosmos.sky = big ? (f.state.sky?.kind as SkyId) ?? "night" : "night";
    if (D && D.phase !== "merged") cosmos.sky = "hole"; else if (D) cosmos.sky = "galaxy";
    cosmos.flood = this.pieces.level.afterworld;
    if (cosmos.sky === "storm" && s.onBar && s.bar % 4 === 1 && this.canFlash(t)) cosmos.lightning();
    cosmos.update(t, dt, { beat: b, kick: this.gentle ? k * 0.3 : k, bass: s.bass, level: 0.35 + 0.65 * Math.min(1, M), stars: 1 });

    // --- the screens, and the cameras on stage that feed them
    this.screens.set(burning ? "fire" : (f.state.screen?.kind as ScreenId) ?? "cover");
    const feedAt = Math.floor(b / 8), feedShot = FEED[((feedAt % FEED.length) + FEED.length) % FEED.length], hero = this.company.hero;
    const fv = view(feedShot, { since: (b / 8 - feedAt) * 8 * (60 / (s.bpm || 126)), beat: s.beat, phase: s.beatPhase, energy: e, hero, seed: feedAt, gentle: this.gentle, tall: false, crew: this.company.crew(feedAt), line: this.company.line }), fc = this.screens.feedCam;
    fc.position.set(...fv.pos); fc.up.set(0, 1, 0); fc.lookAt(fv.look[0], fv.look[1], fv.look[2]);
    if (fc.fov !== fv.fov) { fc.fov = Math.min(80, fv.fov); fc.updateProjectionMatrix(); }
    this.screens.update({ t, dt, step, beat: b, kick: k, bass: s.bass, energy: e, vocal: s.vocal, calm: this.gentle,
      bright: Math.min(1.15, M) * (0.55 + (f.state.screen?.level ?? 0.5) * 0.55) * (1 - this.voidness * 0.97) * (1 + this.accent * 0.25) * (1 + this.flood * 0.35) * (1 - Math.min(1, this.pieces.lift / 5) * 0.62) }, this.scene, true);

    // --- the company
    const [formation, move] = (f.state.dancers?.kind ?? "off:still").split(":") as [FormationId, MoveId];
    this.company.go(formation, jumped);
    // all over the stage, except when the platform wants them: then they are on it in time
    const soon = sec === "build" && s.scripted && s.toDrop !== null && s.toDrop <= 2.2, beatIn = s.sectionBar * 4 + s.beat % 4, round = Math.floor(b / 16) * 2.1;
    const heroAt = D && (D.phase === "raps" || (D.phase === "down" && D.hero === "a.gaze") || (D.phase === "merged" && D.up > 0)) ? { ...STARES } : story ? { x: TREE.x + 2.5, z: TREE.z + 3.3 } : D?.hero && !lifted ? { x: Math.max(-6, Math.min(6, hero.x)), z: Math.max(1.5, hero.z) } : this.now.active.some((a) => a.cue.kind === "island" && a.cue.lane === "wild") && s.playing ? { x: 0, z: 46 } : lifted || soon || (this.pieces.lift > 0.2 && leaving < 0) || !s.playing ? { x: MARK.x, z: MARK.z } : formation === "ring" ? { x: Math.sin(round) * 2.4, z: 46 + Math.cos(round) * 2.4 } : roam(sec, beatIn, this.drops + s.bar - s.sectionBar);
    const far = Math.hypot(heroAt.x - hero.x, heroAt.z - hero.z), pace = sec === "drop" || lifted || far > 12 ? 5.2 : soon ? 3.4 : sec === "chorus" ? 2.6 : 1.9;
    if (this.pieces.climbing > 0.4 && (this.smokeIn -= dt) <= 0) { // cold smoke pours out from under it
      this.smokeIn = 0.05; const a = Math.random() * Math.PI * 2, r = 2.6;
      for (let i = 0; i < 3; i++) { const w = a + i * 2.1; this.particles.spawn({ x: MARK.x + Math.sin(w) * r, y: this.stage.deckY + 0.2, z: MARK.z + Math.cos(w) * r, vx: Math.sin(w) * 4.5, vy: 0.5 + Math.random(), vz: Math.cos(w) * 4.5, r: 0.05, g: 0.056, b: 0.07, life: 1.9, size: 1.1, gravity: 0.1, drag: 1.7, grow: 2.4 }); }
    }
    this.company.lift = this.pieces.lift; this.company.fight = D; this.company.tree = D?.tree ?? 0;
    this.city.update({ t, dt, up: D && this.set !== "summit" ? Math.min(1, D.up * 1.9) * (1 - D.down) : 0, kick: k, level: M, calm: this.gentle }); this.titan(dt, b * half, step);
    this.tree.update({ t, grow: this.set === "summit" ? 0 : D?.tree ?? 0, kick: k, level: M }); this.desk.update({ beat: b * half, kick: k, level: M * (1 - this.voidness) });
    const onBeat = Math.floor(b * half + 1e-6); if (D?.blow && s.playing && onBeat !== this.blowAt) { this.blowAt = onBeat; this.lands(D.blow); }
    if (this.vibe && s.playing && big) this.air.update(dt, this.vibe.weather, b, e, (p) => this.particles.spawn(p));
    this.company.giant = this.pieces.level.giant;
    const solo = this.light === "single" ? 1 : Math.min(0.7, this.pieces.lift / 8);
    this.company.update({ dt, beat: b * half, beats: Math.max(0, Math.min(2, passed)), kick: k, vocal: s.vocal, move, split: this.feeling === "both" ? { hard: this.steps.second, soft: this.steps.soft } : null, heroFace: story ? 0.1 : D?.hero === "a.swing" ? 2.5 * Math.sign(this.company.hero.x || 1) : D?.hero ? 0.4 * Math.sign(-this.company.hero.x || 1) : null, loud: s.playing && (sec === "drop" || sec === "chorus"), together: sec === "chorus" || sec === "drop",
      partnerMove: s.playing && this.vibe ? theirs(sec, beatIn + 8, this.drops + 1, this.steps, this.vibe) : "a.stand", heroMove: s.playing && D?.hero ? D.hero : s.playing && this.vibe ? theirs(sec, beatIn, this.drops + s.bar - s.sectionBar, this.steps, this.vibe) : s.playing ? performs(sec, beatIn, this.rage, this.drops + s.bar - s.sectionBar, this.steps, this.feeling) : "a.stand", heroAt, pace, fly: lifted && this.pieces.lift > 2.5, level: M, flood: this.flood, heat: Math.min(1, this.flames.heat + this.pieces.level.ritual * 0.7),
      strobe: this.strobe, solo, nova: cosmos.glow, snap: jumped });
    { const q = this.chaos.get("duck") ?? -1, d = q > 0.5 ? duckAt(q) : null; this.crowd.carry(d ? [...[[-3, -2], [3, -2], [-3, 3], [3, 3]].map(([x, z]) => ({ x: d.x + x, z: d.z + z })), ...this.company.borne] : this.company.borne); }
    this.smoke(dt, b); this.throws(b * half, (b - passed) * half, s.playing);
    if (this.card && (this.card.left -= dt) <= 0) this.card = null;
    if (big && this.bliss > 0.2 && s.playing && (this.moteIn -= dt) <= 0) { // it hangs in the air over everybody: gold, going up
      this.moteIn = 0.03; const r = Math.random;
      for (let i = 0; i < (this.gentle ? 1 : 3); i++) this.particles.spawn({ x: (r() - 0.5) * 46, y: 0.6 + r() * 3.5, z: 3 + r() * 46, vx: (r() - 0.5) * 0.5, vy: 0.7 + r() * 1.1, vz: (r() - 0.5) * 0.5, r: 0.95 * this.bliss, g: 0.58 * this.bliss, b: 0.2 * this.bliss, life: 4 + r() * 2, size: 0.07 + r() * 0.07, gravity: 0.03, drag: 0.25, grow: 0 });
    }

    // --- moving heads: the light cue says what they're doing, rig.ts says where that points each one
    { const Y = this.you, me = this.ride === "pit" ? { x: Y.x, y: Y.y, z: Y.z, fx: -Math.sin(Y.yaw), fz: -Math.cos(Y.yaw), up: Y.y > 0.02 || this.swing > 0 } : null; this.swing = Math.max(0, this.swing - dt); this.wild.update(t, dt, { level: M, kick: k, you: me }); if (this.wild.hits !== this.slaps) { this.slaps = this.wild.hits; this.onFeel?.("hit"); this.noises.push("boing"); } }
    const n = this.heads.heads.length, ctx = { beat: s.beat, phase: s.beatPhase, kick: k, energy: e, progress, bar: s.bar };
    const slew = 1 - Math.exp(-dt / (this.gentle ? 0.25 : 0.08));
    for (const h of this.heads.heads) {
      const i = h.i, a = this.aims[i], hunting = this.wild.search > 0 && (i === 1 || i === n - 2);
      const q = lamp(hunting ? "search" : this.light, i, n, ctx);
      const aim = hunting ? "crowd" : this.pieces.lift > 1.5 && i % 4 === 1 ? "hero" : q.aim; // a few beams go up with them
      if (aim) {
        const [tx, tz] = aim === "hero" ? [hero.x, hero.z] : searchSpot(i < n / 2 ? 0 : 1, b), y = h.yoke.position;
        const dx = tx - y.x, dy = (aim === "hero" ? hero.y + 1 : 1.6) - y.y, dz = tz - y.z;
        q.pan = Math.atan2(dx, dz); q.tilt = Math.acos(Math.max(-1, Math.min(1, -dy / Math.hypot(dx, dy, dz)))); if (hunting) q.inten = 1.2;
      }
      if (burning) { if (i === 1 || i === n - 2) { q.inten = Math.max(q.inten * fire.rest, fire.lamps * 2.2 / Math.max(0.25, M)); q.white = false; } else q.inten *= fire.rest; }
      if (this.holdFor <= 0) { a.pan += Math.atan2(Math.sin(q.pan - a.pan), Math.cos(q.pan - a.pan)) * slew; a.tilt += (q.tilt - a.tilt) * slew; }
      a.inten += (q.inten * (this.holdFor > 0 ? this.holdFor / 6 : 1) - a.inten) * (1 - Math.exp(-dt / 0.04));
      a.white += ((q.white || hunting ? 1 : 0) - a.white) * slew;
      h.yoke.rotation.order = "YXZ";
      h.yoke.rotation.set(-a.tilt, a.pan * (1 - this.accent * 0.6), 0);
      const col = (h.mat.uniforms.uColor.value as THREE.Color).copy(pal[(i + this.colorStep) % 3]).lerp(WHITE, a.white * 0.85);
      const out = (a.inten + this.accent * 0.3) * (0.55 + this.lightLevel * 0.55) * (1 - this.voidness * (q.aim === "hero" ? 0 : 1));
      h.mat.uniforms.uIntensity.value = out * Math.min(1.2, M) * 0.95;
      h.mat.uniforms.uTime.value = t;
      h.lensMat.color.copy(col).multiplyScalar(0.12 + Math.min(1, out * M));
    }

    // --- lasers: four shapes, all of them over people's heads
    const LC = f.state.laser, shape = this.laserForce > 0 ? "burst" : LC?.kind ?? "off";
    this.laserLevel += ((shape === "off" ? 0 : this.laserForce > 0 ? 1 : 0.35 + (LC?.level ?? 0) * 0.65) - this.laserLevel) * (1 - Math.exp(-dt / 0.15));
    const L = this.laserLevel * M * (1 - this.voidness);
    this.lasers.mat.opacity = Math.min(1, L * (0.55 + 0.35 * k * (shape === "burst" ? 1 : 0.4)));
    this.lasers.mat.color.copy(this.colorStep % 2 ? this.pal.c : LASER);
    const ln = this.lasers.beams.length;
    this.lasers.beams.forEach((beam, i) => {
      const w = i / (ln - 1) - 0.5, a = (i / ln) * Math.PI * 2;
      const [yaw, up] = shape === "sheet" ? [w * 1.9, -0.015 + Math.sin(b * 0.4) * 0.03]
        : shape === "tunnel" ? [Math.cos(a + b * 0.2) * (0.42 - progress * 0.3), -0.12 + Math.sin(a + b * 0.2) * (0.3 - progress * 0.22)]
        : shape === "burst" ? [w * 1.6 + Math.sin(b * 0.78) * 0.35, -0.1 + Math.sin(b * 1.57 + i * 0.45) * 0.13]
        : [w * 1.2 + Math.sin(b * 0.39) * 0.3, -0.1 + Math.sin(b * 0.78) * 0.07];
      beam.rotation.order = "YXZ";
      beam.rotation.set(up, yaw, 0);
      beam.visible = L > 0.01;
    });

    // Strobes, floor wash, haze, sky
    this.strobes.mat.opacity = this.strobe * (1 - this.voidness);
    const wm = this.wash.material as THREE.MeshBasicMaterial;
    wm.color.copy(pal[this.colorStep % 3]);
    wm.opacity = (0.04 + e * 0.07 + k * 0.08 * (sec === "drop" ? 1 : 0.3)) * Math.min(1, M) * (1 - this.voidness);
    this.haze.mat.color.copy(pal[(this.colorStep + 1) % 3]);
    this.haze.mat.opacity = (0.014 + e * 0.012 + this.strobe * 0.025 + this.tension * 0.025 + this.flood * 0.05) * Math.max(0.3, Math.min(1, M));
    this.haze.update(t);
    this.sky.mat.uniforms.uGlow.value = (e * M + (sec === "drop" ? 0.4 : 0)) * (cosmos.sky === "empty" ? 0 : 1);

    // Pyro sparkler fountains along the lip right after a drop
    if (this.gerbTime > 0) {
      this.gerbTime -= dt;
      if (step) for (const x of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) gerb(this.particles, x * this.stage.width, this.stage.deckY, this.stage.lipZ + 0.5);
    }

    // Wet stage: glossier under the drop, flames light it up too
    this.wet?.update(t, (0.45 + e * 0.25 + (sec === "drop" ? 0.15 : 0)) * Math.min(1.1, M + this.flames.heat * 0.5));
    this.flames.update(t, dt);
    // The mountain: eyes over the edge in the build, all the way out for the drop, the jaw on the voice
    const there = this.set === "summit", loud = sec === "drop" || sec === "chorus" || this.pieces.level.giant > 0.3, ease = (now: number, to: number, slow: number) => now + (to - now) * (1 - Math.exp(-dt / slow));
    if (s.playing) this.rise = ease(this.rise, there ? (loud || this.staring ? 1 : sec === "build" ? 0.72 : 0) : 0, loud ? 0.55 : 1.9);
    if (s.playing) this.hands = ease(this.hands, there && loud ? 1 : 0, loud ? 0.8 : 1.4);
    this.jaw = ease(this.jaw, loud && !this.staring ? Math.min(1, s.vocal * 1.1 + k * 0.35) : 0, 0.07);
    if (there) this.sign.update({ beat: b, kick: k, level: Math.min(1.1, M) * (1 - this.voidness * 0.9) });
    this.stage.update({ t, dt, rise: this.rise, hands: this.hands, jaw: this.jaw, map: (loud ? 0.75 : sec === "build" ? 0.6 : 0.3) * (1 - this.voidness), lava: loud ? 1 : sec === "build" ? 0.35 + this.tension * 0.5 : 0.12, beat: b * half, bass: s.bass, kick: k, level: M, heat: Math.min(1, this.flames.heat), flood: this.flood, strobe: this.strobe, fog: (this.scene.fog as THREE.FogExp2).density, dust: this.vice });
    this.band.update({ t, dt, songT: s.t, energy: e, kick: k, sway: Math.sin(s.beat + s.beatPhase), tension: this.tension, level: Math.min(1.15, M + 0.1) * (1 - this.voidness * 0.9), words: this.card ? this.card.words : this.lyrics ? s.words : null, still: this.gentle, away: !this.card && ((this.over !== null && this.over.up > 0.1) || (there && sec === "drop") || HIGH.some((c) => this.pieces.level[c] > 0.2 || want[c])) }); // on the mountain it makes room for the sign
    if (this.band.impact > 0.98) {
      this.onFeel?.("slam");
      this.crowd.shove(PIT.x, PIT.z);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; co2(this.particles, PIT.x - 4 + Math.cos(a) * 22, 0.2, 29 + Math.sin(a) * 22); }
    }

    // GPU swarm: drifting motes; a vortex above the stage through the build; burst on the drop
    this.swarm?.update(t, dt * (1 - this.bullet * 0.95), {
      vortex: sec === "build" ? Math.max(progress * progress, this.tension) : 0,
      energy: e, a: this.pal.a, b: this.pal.b,
      alpha: (0.3 + e * 0.45 + (sec === "build" ? progress * 0.3 : 0)) * Math.min(1, M + 0.2),
    });

    // Crowd, particles, confetti (slowed to a crawl in bullet-time)
    const slow = 1 - this.bullet * 0.92;
    const fdt = dt * slow;
    this.crowd.update({
      t, dt, beat: (this.bullet > 0.5 ? this.frozenBeat : b) * half, beats: Math.max(0, Math.min(2, passed)),
      glow: Math.min(1.2, M) * (this.surreal && sec === "drop" && !this.blown && s.sectionBar >= 2 && s.sectionBar < 6 ? fieldPulse(b) : 1) * (0.6 + e * 0.95) * (1 - this.voidness * 0.8) + cosmos.glow * 0.7, flood: this.flood, heat: Math.min(1, this.flames.heat + this.wild.heat * 0.35 + this.pieces.level.ritual * 0.4), strobe: this.strobe, fog: (this.scene.fog as THREE.FogExp2).density * 1.6,
    });
    this.fireworks.update(fdt);
    this.particles.update(fdt, step);
    this.confetti.update(fdt, t);

    this.crowd.vice = this.vice;
    // --- through a door on the stage, into the visuals, and back on the one
    const J = journey(this.away ? b - this.away.from : -1, this.away?.beats ?? 8);
    if (this.away) {
      if (jumped || (!J.on && b >= this.away.from)) this.away = null;
      else if (b - this.away.from >= this.away.beats && b - passed - this.away.from < this.away.beats) { this.punch = 0.7; this.onFeel?.("drop"); this.flames.fire(0.5, [1, 4]); }
    }
    this.psyche.mask = J.mask; if (this.away) { this.psyche.door = DOORS.indexOf(this.away.door); this.psyche.kind = PLACES.indexOf(this.away.world); }
    this.company.daze += ((this.away?.door === "eyes" && J.after < 0.5 ? 1 : 0) - this.company.daze) * (1 - Math.exp(-dt / 0.4));
    // --- through the hole and out the other side
    if (this.armed && this.psyche.closed) { this.armed = false; this.trip = 0; } else if (this.trip >= 0) { const was = this.trip; this.trip = jumped ? -1 : this.trip + Math.max(0, passed); if (was < INSIDE && this.trip >= INSIDE) { this.psyche.emerge(); this.onFeel?.("drop"); this.lastCue = "Out the other side"; this.chaos.set("heads", 0); this.noises.push("heads"); } }
    const G = this.gone = passage(this.trip, 1); if (this.trip >= 0 && !G.world && !G.back) this.trip = -1;
    this.psyche.world = this.trip >= 0 && !G.back ? 1 : 0; if (this.psyche.world) this.psyche.kind = this.seed_ % PLACES.length; // every song has its own place in there this.psyche.felt = b * half; this.psyche.band.set(s.bass, s.mid, s.treble, s.vocal); this.psyche.park = this.set === "summit" ? 1 : 0; this.psyche.bass = s.bass; this.psyche.show = this.screens.picture;
    if (this.crowd.toysUp > 0.4) for (const [x, y, z] of this.crowd.flares) if (Math.random() < dt * 7) this.particles.spawn({ x: x + (Math.random() - 0.5) * 0.3, y, z, vx: 0.5 + Math.random() * 0.5, vy: 1.1 + Math.random() * 0.7, vz: (Math.random() - 0.5) * 0.4, r: 0.16, g: 0.018, b: 0.012, life: 3.2, size: 0.5, gravity: 0.1, drag: 0.7, grow: 2.2 });
    if (this.ride === "watch") this.watchCamera(s, dt); else { this.psyche.fish = 0; Object.assign(this.psyche.join, { keep: false, ghost: 0, veil: 0, blur: 0 }); this.yourCamera(s, dt); }
    if (G.high > 0.01 && G.back && !this.gentle) { const w = G.high; this.camera.fov *= 1 + 0.05 * w * Math.sin(b * 0.5); this.camera.updateProjectionMatrix(); this.camera.rotateZ(0.05 * w * Math.sin(b * 0.31)); }
    { const over = this.chaos.get("flip") ?? -1; if (over >= 0 && !this.gentle) this.camera.rotateZ(turnedOver(over, GAG.flip.seconds)); }
    this.puff(dt, G, t, k); this.crowd.sort(this.camera);

    // --- what happens to the picture
    const P = this.psyche;
    for (const x of ["trails", "kaleido", "melt", "glitch", "vhs", "thermal", "fisheye", "blackhole"] as const) P.want[x] = 0;
    if (big) for (const { cue, u } of f.active) if (cue.lane === "fx") P.want[cue.kind as "trails"] = cue.level * Math.min(1, (1 - u) * 6);
    if (big && !this.gentle) P.want.trails = Math.max(P.want.trails ?? 0, this.bliss * (0.2 - this.fury * 0.08)); // it runs together when it opens
    if (this.high > 0.02) {
      const w = this.high * (0.75 + 0.25 * Math.sin(b * 0.39)), more = (x: "trails" | "melt" | "kaleido", v: number) => { P.want[x] = Math.max(P.want[x] ?? 0, v); };
      more("trails", w * 0.75); more("melt", w * 0.5); if (this.high > 0.7) more("kaleido", (this.high - 0.7) * 0.6);
    }
    if (big && G.back && G.high > 0.02 && !this.gentle) { P.want.trails = Math.max(P.want.trails ?? 0, G.high * 0.85); P.want.melt = Math.max(P.want.melt ?? 0, G.high * 0.6); P.want.kaleido = Math.max(P.want.kaleido ?? 0, (G.high - 0.86) * 1.2); }
    { // the hole hangs over the stage: where that is in this shot, or the middle if you are looking the other way
      const at = this.where.set(0, this.set === "summit" ? 12 : 15, -8).project(this.camera), seen = at.z < 1 && Math.abs(at.x) < 0.7 && Math.abs(at.y) < 0.7;
      P.holeAt.set(seen ? at.x * 0.5 + 0.5 : 0.5, seen ? at.y * 0.5 + 0.5 : 0.56);
      const E = this.eyesNow(), wide = this.camera.aspect; let own = false; // the two it turns into: on whoever is staring if you can see their face, over the stage if you can't
      if (E) {
        const far = E.a.distanceTo(this.camera.position), size = E.r * 0.66 / (2 * far * Math.tan((this.camera.fov * Math.PI) / 360)), a = E.a.project(this.camera), c = E.b.project(this.camera); own = size > 0.026 && a.x < c.x && [a, c].every((p) => p.z < 1 && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9);
        if (own) { P.eyeL.set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5); P.eyeR.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5); P.eyeSize = size; }
      }
      if (!own) { const x = Math.min(0.30, 0.36 / wide), y = Math.max(0.3, Math.min(0.72, P.holeAt.y)), m = Math.max(x + 0.02, Math.min(0.98 - x, P.holeAt.x)); P.eyeL.set(m - x, y); P.eyeR.set(m + x, y); P.eyeSize = Math.min(0.12, x * wide * 0.36); }
      P.onFace = own ? 1 : 0; if (P.seen && P.seen.part > 0) P.holeAt.lerp(at.set((P.eyeL.x + P.eyeR.x) / 2, (P.eyeL.y + P.eyeR.y) / 2, 0) as unknown as THREE.Vector2, P.seen.part);
    }
    if (big && J.after > 0) { P.want.trails = Math.max(P.want.trails ?? 0, J.after * 0.8); P.want.melt = Math.max(P.want.melt ?? 0, J.after * 0.45); }
    if (this.away) { // where the door is in this shot
      const h = this.company.hero, d = this.away.door, his = this.over && this.over.up > 0.8 && this.over.down < 0.1 ? this.company.colossal_("head", [0, 1.68, 0.12]) : null, at = this.where; if (d === "screen") at.set(0, 13, -9); else if (his) at.copy(his); else at.set(h.x, h.y + (d === "smoke" ? 2.0 : 2.12), h.z + 0.1);
      at.project(this.camera); const seen = d !== "melt" && d !== "shatter" && at.z < 1 && Math.abs(at.x) < 0.85 && Math.abs(at.y) < 0.85; const o = b - this.away.from, sm = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); }, k = Math.max(1 - sm((o - (this.away.beats >= 12 ? 4 : 2)) / 2), sm((o - this.away.beats + 3) / 1.5)); // once you are in there it is all round you
      P.doorAt.set(0.5 + (seen ? at.x * 0.5 * k : 0), 0.5 + (seen ? at.y * 0.5 * k : 0));
    }
    P.white = hit.white; P.ink = Math.max(hit.ink, burning ? fire.ink * 0.9 : 0);
    if (burning) P.inkColour.setRGB(1, 0.09, 0.03); else { const h = { h: 0, s: 0, l: 0 }; this.pal.a.getHSL(h); P.inkColour.setHSL(h.h, 1, 0.5); }
    P.tick(dt, t, b, k, real);

    // keep colour in the drop: bloom glows, it does not white out
    this.bloom.strength = 0.45 + e * 0.2 + (sec === "drop" ? k * 0.15 : 0) + this.strobe * 0.15;
    if (this.lens) {
      const lu = this.lens.uniforms;
      if (step) lu.uTime.value = t; // the grain
      lu.uAberr.value = this.gentle ? 0 : (sec === "drop" ? 0.008 + k * 0.012 : 0.005) + this.punch * 0.03;
      lu.uVignette.value = 0.85 + this.tension * 0.3;
      lu.uGrain.value = 0.02;
      lu.uFlash.value = this.punch > 0.9 && !this.gentle ? (this.punch - 0.9) * 2 : 0;
      lu.uWarm.value = this.flames.heat * 0.12 * M;
    }
    this.guard.enabled = this.photosafe; this.guard.tick(dt); this.psyche.step = step;
    this.composer.render(dt); this.watchful(dt);
    this.adapt(dt);
  }

  /** Watching is only worth it when there is something to see: open the lens in the dark, and remember when a picture is empty. */
  private watchful(dt: number): void {
    if (this.ride === "watch") { this.eyeIn += dt; if (this.eyeIn >= 0.12) { const age = this.eyeIn, key = this.viewKey; this.eyeIn = 0; void this.guard.peek(this.renderer).then((p: Picture | null) => { if (!p) { this.eyeIn += age; return; } if (key !== this.viewKey) return; const e = this.eye.see(p, Math.min(0.5, age)); this.wide = e.lift; this.bored = e.bored && this.trip < 0 && !this.away; }); } } else this.wide = 1;
    this.iris += (this.wide - this.iris) * (1 - Math.exp(-dt / 0.15)); this.renderer.toneMappingExposure = 0.9 * this.iris;
  }
  /** Whose turn it is in front of the camera: a view of the whole place is held for a few seconds, and then it is somebody; a picture with nothing in it is left at once. */
  private whose(id: string, shot: ShotId, since: number, s: ShowState): { id: string; shot: ShotId; since: number } | null {
    const t = this.time, S = this.stand, slow = this.spirit === "beauty" || this.gentle ? 0.6 : 1, o = { hidden: this.company.hidden, pit: this.crowd.churn > 0.35 }; if (S && S.id !== id) this.stand = null;
    const on = this.stand, held = on ? t - on.at : 0, tired = this.bored && (on ? held > 1.3 : since > 0.9); if (tired) this.bored = false;
    const next = !tired && !s.onBeat ? null : on ? (tired || held * slow > 5.5 ? turnTo("wide", 99, on.n + 1, o) : null) : this.pieces.lift > 0.5 && !tired ? null : turnTo(tired ? "wide" : shot, tired ? 99 : since * slow, Math.floor(this.beatNow / 4), o);
    if (next) this.stand = { id, shot: next, at: t, n: (on?.n ?? Math.floor(this.beatNow / 4)) + (on ? 1 : 0) }; const now = this.stand; return now ? { id: `${id}>${now.n}${now.shot}`, shot: now.shot, since: t - now.at } : null;
  }

  /** A blow lands, up there or down here: everybody feels it. */
  private lands(by: "giant" | "hero"): void {
    const h = this.company.hero, r = () => Math.random() - 0.5; this.jolt = by === "giant" ? 1 : 0.6; this.onFeel?.("hit");
    if (by === "giant") { this.crowd.shove(h.x, 14); this.flames.fire(0.5, [1, 4]); if ((this.blowAt % 8 === 2 || CUT(this.blowAt)) && this.canFlash(this.time)) { this.cosmos.lightning(); this.strobe = 0.6; } }
    const what = this.over?.giant ?? "", G = this.company, limb = by !== "giant" ? null : what === "g.smash" ? G.colossal_("hand.R", [-0.70, 0.95, 0.04]) : what === "g.stamp" ? G.colossal_("foot.L", [0.10, 0.05, 0.06]) : what === "g.kick" ? G.colossal_("foot.R", [-0.10, 0.05, 0.06]) : null;
    const wide = limb ? [limb.x, limb.y, limb.z] as const : undefined; if (limb) this.city.hit(limb.x < 0 ? 0 : 1, [limb.x * 1.12, limb.y, limb.z]); // out to the side: a building
    if (by === "giant") { const deep = what === "g.slam" || what === "g.stamp"; this.city.shake(deep ? 1 : 0.6); if (deep) this.quakes(); }
    const [x, y, z] = wide ?? (by === "giant" ? [h.x, h.y + 0.2, h.z - 1] : [h.x * 0.4, 13, -14]);
    if (wide) for (let i = 0; i < 120; i++) { const v = 3 + Math.random() * 8, a = r() * 2.4; this.particles.spawn({ x: x + r() * 3, y: y + r() * 5, z: z + r() * 3, vx: Math.sign(x) * v * Math.cos(a), vy: 1 + Math.random() * 7, vz: 2 + Math.random() * 6 + r() * 4, r: 0.16, g: 0.13, b: 0.12, life: 2.6, size: 0.12 + Math.random() * 0.4, gravity: 9.8, drag: 0.2 }); }
    for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9; this.particles.spawn({ x: x + r(), y, z: z + r(), vx: Math.cos(a) * v, vy: 2 + Math.random() * 7, vz: Math.sin(a) * v * 0.7, r: 1.2, g: 0.42 + Math.random() * 0.3, b: 0.10, life: 0.8 + Math.random(), size: by === "giant" ? 0.08 : 0.16, gravity: 9, drag: 0.8, flicker: true }); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; this.particles.spawn({ x, y, z, vx: Math.cos(a) * 6, vy: 0.6, vz: Math.sin(a) * 6, r: 0.06, g: 0.05, b: 0.05, life: 1.6, size: 0.9, gravity: 0.1, drag: 2.2, grow: 2.4 }); }
  }
  /** The ground goes: everybody is thrown up, and the dust comes out of it. */
  private quakes(): void {
    this.jolt = 1.7; for (const x of [-14, 0, 14]) for (const z of [12, 26, 40]) this.crowd.shove(x, z);
    for (let i = 0; i < 150; i++) { const r = () => Math.random() - 0.5; this.particles.spawn({ x: r() * 60, y: 0.1, z: 8 + Math.random() * 44, vx: r() * 2, vy: 2 + Math.random() * 6, vz: r() * 2, r: 0.075, g: 0.062, b: 0.052, life: 1.4 + Math.random(), size: 0.3 + Math.random() * 0.7, gravity: 5, drag: 0.9, grow: 0.8 }); }
  }
  /** What the big one is up to between blows: the tank off its tower and over everybody's heads; the smoke, in and out. */
  private titan(dt: number, beat: number, step: boolean): void {
    const D = this.over, p = ((beat % 8) + 8) % 8, G = this.company, r = () => Math.random() - 0.5, T = this.city.tub, on = D?.phase === "fight" && D.down === 0; let home = true; this.duck = 0;
    if (on && D.giant === "g.hurl") {
      const L = G.colossal_("hand.L", [0.70, 0.95, 0.04]), R = G.colossal_("hand.R", [-0.70, 0.95, 0.04]);
      if (L && R) {
        const mid = L.add(R).multiplyScalar(0.5); if (p < 4) this.hands_.copy(mid); else mid.copy(this.hands_.y > 5 ? this.hands_ : mid); mid.y += 2.4;
        const q = tankAt(p, TUB, mid); T.makeRotationX(q.spin).setPosition(q.x, q.y, q.z); if (!q.size) T.scale(this.none); home = false; this.grown = 0; this.duck = p > 4.1 && p < 6.0 ? 1 : 0;
        if (q.flying && step) for (let i = 0; i < 3; i++) this.particles.spawn({ x: q.x + r() * 4, y: q.y + r() * 4, z: q.z + r() * 4, vx: r() * 2, vy: r() * 2, vz: 4, r: 0.10, g: 0.09, b: 0.085, life: 1.6, size: 0.25 + Math.random() * 0.5, gravity: 5, drag: 0.6, grow: 0.6 }); // bits of the tower come with it
        if (p < 4) this.crashed = false; else if (!this.crashed && p >= LANDS_AT) { // and down behind the last of them
          this.crashed = true; this.quakes(); this.onFeel?.("hit"); this.flames.fire(0.6, [0, 5]);
          for (let i = 0; i < 220; i++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 15; this.particles.spawn({ x: q.x + r() * 5, y: 1 + Math.random() * 3, z: q.z + r() * 5, vx: Math.cos(a) * v, vy: 3 + Math.random() * 14, vz: Math.sin(a) * v, r: 0.17, g: 0.13, b: 0.10, life: 2.8, size: 0.14 + Math.random() * 0.6, gravity: 9.8, drag: 0.15 }); }
          for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2; this.particles.spawn({ x: q.x, y: 0.8, z: q.z, vx: Math.cos(a) * 15, vy: 1.5 + Math.random() * 4, vz: Math.sin(a) * 15, r: 0.075, g: 0.066, b: 0.06, life: 3.4, size: 2.0, gravity: 0.15, drag: 1.3, grow: 3.2 }); }
        }
      }
    }
    if (home) this.grown = Math.min(1, this.grown + dt / 1.5);
    if (home) T.makeScale(this.grown, this.grown, this.grown).setPosition(TUB.x, TUB.y, TUB.z);
    if (on && D.giant === "g.breathe") {
      const m = G.colossal_("head", [0, 1.60, 0.14]); this.lung += dt * (p > 1.2 && p < 3.0 ? 220 : p > 4.7 && p < 7.0 ? 150 : 0);
      if (m) for (; this.lung >= 1; this.lung--) {
        if (p < 4) { const x = r() * 40, z = 8 + Math.random() * 30, life = 1.5 + Math.random() * 0.5; this.particles.spawn({ x, y: 2.4, z, vx: (m.x - x) / life, vy: (m.y - 2.4) / life, vz: (m.z - z) / life, r: 0.09, g: 0.095, b: 0.105, life, size: 1.0, gravity: 0, drag: 0, grow: 0.2 }); } // up off the crowd and in
        else { const a = r() * 0.9 + Math.sin(beat * 0.8) * 0.25, v = 19 + Math.random() * 9; this.particles.spawn({ x: m.x, y: m.y, z: m.z, vx: Math.sin(a) * v, vy: -4 - Math.random() * 6, vz: Math.cos(a) * v, r: 0.085, g: 0.088, b: 0.10, life: 4.5, size: 1.6, gravity: 0.05, drag: 0.42, grow: 2.6 }); }
      }
    }
    if (on && D.giant === "g.stare" && p > 0.4 && p < 7.4) this.master *= 1 - 0.15 * Math.min(1, (p - 0.4) * 2); // the lights go down with him
  }
  private swing = 0; private lung = 0; private crashed = false; private duck = 0;
  private hands_ = new THREE.Vector3(); private none = new THREE.Vector3(1e-4, 1e-4, 1e-4); private grown = 1;
  /** Balls of light: one in his hand while his arm goes back, and out over the front rows on the beat. */
  private throws(beat: number, was: number, playing: boolean): void {
    if (this.company.acting !== "a.toss" || !playing) { this.wild.hold(null); return; } const at = this.company.palm(); if (!at) return;
    if (released(was, beat)) this.wild.toss(at, this.company.hero.face); else { const u = (((beat - 1) % 2) + 2) % 2; this.wild.hold(u > 0.7 ? at : null); }
  }
  /** Your own hand, when you are standing in it and the 18+ scenes are on: up, a long pull, and out over everybody's heads. */
  private puff(dt: number, g: Passage, t: number, kick: number): void {
    const yours = this.vice && g.back && (this.ride !== "watch" || this.among); this.hand.update(this.camera, yours ? g.hand : 0, t, this.gentle ? 0 : kick); if (!yours) return;
    const o = this.trip - INSIDE, out = (o > 9.5 && o < 13) || (o > 29.5 && o < 33); this.breathIn -= dt; if (!out || this.breathIn > 0) return; this.breathIn = 0.03;
    const f = this.camera.getWorldDirection(this.fwd), c = this.camera.position, r = () => Math.random() - 0.5;
    for (let i = 0; i < 2; i++) this.particles.spawn({ x: c.x + f.x * 0.6 + r() * 0.05, y: c.y + f.y * 0.6 - 0.16, z: c.z + f.z * 0.6 + r() * 0.05, vx: f.x * 2.2 + r() * 0.5, vy: f.y * 2.2 + 0.25 + r() * 0.3, vz: f.z * 2.2 + r() * 0.5, r: 0.05, g: 0.05, b: 0.058, life: 2.2, size: 0.12, gravity: 0.12, drag: 1.2, grow: 1.6 });
  }

  /** Turn your head: drag, mouse or stick. Radians. */
  turn(dYaw: number, dPitch: number): void { this.sinceLook = 0; this.you.look(dYaw, dPitch); }

  /** Through your own eyes, on your feet or on their hands. */
  private yourCamera(s: ShowState, dt: number): void {
    const { you, camera } = this, t = this.time;
    const wild = s.section === "drop" && this.darkFor <= 0;
    this.sinceLook += dt;
    this.punch *= Math.pow(0.5, dt / 0.35);
    this.kickNudge *= Math.pow(0.5, dt / 0.12);
    const ev = you.step(dt, this.ride === "pit" ? this.keys : NO_INPUT, { energy: s.energy, kick: s.kick, beatPhase: s.beatPhase, onBeat: s.onBeat, wild: wild && this.ride === "pit", light: this.company.floating, gentle: this.gentle });
    this.keys.jump = this.keys.push = false;
    if (ev.pushed) { this.swing = 0.35; if (this.gentle) this.crowd.shove(you.x, you.z); else { this.crowd.topple(you.x, you.z, 4.2); this.noises.push("shove"); } }
    if (ev.landed) this.onFeel?.("land");
    if (ev.hit) this.onFeel?.("hit");
    if (ev.fell) this.onFeel?.("fall");

    // Leave the view alone for a while and your head drifts back to the show.
    if (this.sinceLook > 5 && !this.gentle) {
      const k = 1 - Math.exp(-dt / 2.2);
      const want = Math.atan2(this.camera.position.x, this.camera.position.z);
      const d = Math.atan2(Math.sin(want - you.yaw), Math.cos(want - you.yaw));
      you.yaw += d * k;
      you.pitch += (0.24 + this.tension * 0.14 - this.band.fall * 0.1 - you.pitch) * k;
    }

    const joke = this.seen(); if (joke && joke.t < 2.6 && this.sinceLook > 0.5 && !this.gentle) { // look! over there
      const k = 1 - Math.exp(-dt / 0.3), dx = joke.look[0] - you.x, dz = joke.look[2] - you.z, d = Math.atan2(-dx, -dz) - you.yaw; you.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; you.pitch += (Math.max(-0.5, Math.min(0.9, Math.atan2(joke.look[1] - 1.7, Math.hypot(dx, dz)))) - you.pitch) * k;
    }
    const beat = Math.pow(Math.max(0, Math.sin(s.beatPhase * Math.PI)), 2);
    const still = this.gentle ? 0 : 1;
    let roll = you.roll;
    if (this.ride === "carry") {
      // about two and a half minutes there and back
      this.carried = (this.carried + dt * (0.0045 + s.energy * 0.003) * (1 - this.bullet)) % 1;
      const p = carryPoint(this.carried);
      this.tossV -= 9.8 * dt;
      this.toss = Math.max(0, this.toss + this.tossV * dt);
      if (this.toss === 0) this.tossV = 0;
      camera.position.set(p.x, 2.42 + this.toss + (Math.sin(t * 1.3) * 0.06 + beat * s.energy * 0.12) * still, p.z);
      roll += (Math.sin(t * 0.7) * 0.07 + Math.sin(t * 1.9) * 0.025) * still;
      this.crowd.you({ x: p.x, z: p.z, room: 0.95, lift: this.toss < 0.6 ? 1 : 0.4 });
    } else {
      const bob = beat * (0.02 + s.energy * 0.05) * still;
      const eye = 1.68 - this.crowd.crouch * 0.5 * still - you.down * 1.1;
      camera.position.set(you.x, eye + you.y + bob, you.z);
      roll += you.down * 0.5 + Math.sin(t * 0.8) * 0.012 * still;
      this.crowd.you({ x: you.x, z: you.z, room: 1 - you.down * 0.4, lift: you.down });
    }

    let pitch = you.pitch + you.down * 0.7;
    // Pulled up through the Band and set down in another world.
    if (this.suck >= 0) {
      this.suck += dt / 2.4;
      const u = Math.min(1, this.suck), up = Math.pow(Math.sin(u * Math.PI), 1.4);
      camera.position.lerp(this.band.group.position, up * 0.9);
      pitch += (1.35 - pitch) * up;
      roll += u * (1 - u) * 1.6;
      if (u >= 1) this.suck = -1;
    }
    const G = this.upThere(); let round = 0; if (G) { camera.position.set(G.x, G.y + beat * 0.05, G.z); round = G.round * Math.PI; }
    this.shake = this.gentle ? 0 : (wild ? s.kick * (0.02 + this.rage * 0.035) : 0) + this.band.impact * 0.22;
    camera.position.x += (Math.random() - 0.5) * this.shake;
    camera.position.y += (Math.random() - 0.5) * this.shake;
    // Coming in from the cameras, glide down to your own eyes.
    this.riding = Math.min(1, this.riding + dt / (this.gentle ? 0.01 : 1.6));
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch * (1 - round / Math.PI), you.yaw + round, roll);
    if (this.riding < 1) {
      const k = this.riding * this.riding * (3 - 2 * this.riding);
      const to = camera.quaternion.clone();
      camera.position.lerpVectors(this.camFrom, camera.position, k);
      camera.quaternion.slerpQuaternions(this.camQ, to, k);
    }
    const tall = camera.aspect < 0.8 ? 14 : 0; // phones held upright need to see more up and down
    camera.fov = (this.ride === "carry" ? 76 : 70) + tall - this.punch * 9 * still - this.tension * 7 * still + you.y * 5 * still;
    camera.updateProjectionMatrix();
    if (this.bullet > 0 && s.section !== "build") this.bullet = 0;
  }

  /** The cameras round the site, cut by the show or picked by hand. Every angle is a function in cameras.ts. */
  private watchCamera(s: ShowState, dt: number): void {
    const { camera } = this, t = this.time, calm = this.gentle, drop = s.section === "drop";
    const cue = this.now.state.camera; let shot = this.onAir; const id = this.shot === "auto" ? `${cue?.id}${shot}` : shot;
    if (id !== this.cutId) { this.cutId = id; this.cutAt = t; }
    let since = this.shot === "auto" && this.show && cue ? Math.max(0, s.t - cue.t) : t - this.cutAt;
    // something is always going on somewhere, but nothing takes the camera off the performer while they are going up
    const c = this.company, O = this.over, beat = (s.beat + s.beatPhase) * (s.bpm > HALF_TIME ? 0.5 : 1), auto = this.shot === "auto", bout = auto && O ? duelShot(O, beat, c.hero, calm) : null;
    // you come round standing in the middle of them, facing the stage; that is where you stay until your head clears
    const back = auto && this.trip >= 0 && this.trip < INSIDE + (O ? 12 : 36) ? { ...view("pit", { since: Math.max(0, this.trip - INSIDE) * 0.4, beat: s.beat, phase: s.beatPhase, energy: s.energy, hero: c.hero, seed: 1, gentle: calm, tall: camera.aspect < 0.8 }), id: "back among them" } : null; this.among = back !== null;
    const acting = c.acting === "a.jump" || c.acting === "a.spread" ? "a.whip" : c.acting; // one shot for everything on the desk
    // on the way in, whatever it is you are going through is what you are looking at
    const A = this.away, into = A && auto && this.beatNow >= A.from && (this.beatNow < A.from + (A.beats >= 12 ? 4 : 2) || (this.beatNow >= A.from + A.beats - 2 && this.beatNow < A.from + A.beats)), his = O && O.up > 0.8 && O.down < 0.1, eyeing = { since: 1.5 + (this.beatNow - (A?.from ?? 0)) * 0.3, beat: s.beat, phase: s.beatPhase, energy: s.energy, hero: c.hero, seed: 1, gentle: calm, tall: camera.aspect < 0.8 };
    const gate = into && !c.plunging && !c.pitted && (A.door === "eyes" || A.door === "smoke") ? { ...(his ? { ...view("long", eyeing), pos: [2, 9.5, 2] as [number, number, number], look: [0, 31, -32] as [number, number, number], fov: 40 } : view("close", eyeing)), id: "going in" } : into && A.door === "screen" ? { ...view("foh", eyeing), fov: 38, id: "going in" } : null;
    const E = auto ? this.eyesNow() : null, stare = E ? stareShot([E.a.x, E.a.y, E.a.z], [E.b.x, E.b.y, E.b.z], 1 - (this.stareAt - this.beatNow) / Math.max(1, this.stareAt - this.stareFrom), calm) : null;
    const joke = auto && !(O && O.phase !== "fight" && O.phase !== "stirs") ? this.seen() : null, G = auto ? this.upThere() : null, mine: (View & { id: string }) | null = G && G.on > 0.99 && G.round > 0.02 ? { pos: [G.x, G.y, G.z], look: [G.x * 0.4 + 2, G.y + 0.6 - 3.2 * G.round, G.z + 14], fov: 74, roll: 0, shake: 0.05, fish: 0, among: false, id: "you, up there" } : null;
    const extra = stare ?? (O && O.phase !== "fight" ? bout : null) ?? back ?? gate ?? mine ?? (joke ? { ...joke.view, id: `joke ${this.latest ?? "flop"}${this.latest === "heads" ? Math.floor(joke.t / 3) : this.sneezed ? "!" : ""}` } : null) ?? (auto && shot !== "soar" ? moment({ acting, invasion: c.invaded, leap: c.leaping, plunge: c.plunging, pitted: c.pitted, surf: this.viewKey === "over the top" || t > this.surfAgain ? c.riding : null, hero: c.hero, gentle: calm }) : null) ?? bout ?? (auto && shot !== "soar" ? this.row() : null);
    if (extra?.id === "over the top") this.surfAgain = t + 32; // the same ride again and again is wallpaper
    const sub = auto && !extra ? this.whose(id, shot, since, s) : null; if (sub) { shot = sub.shot; since = sub.since; }
    const seed = cue ? Math.round(cue.t * 3) : 0, key = extra ? extra.id : sub?.id ?? id, at = t - since, on = shot;
    // the crew that has just settled is the one that stays longest; if it does leave, go with it
    if (key !== this.viewKey) { this.crewNo = (Math.max(0, Math.floor(this.beatNow / TURN)) + 2) % CREWS; for (let i = 1; i < CREWS && this.pieces.lift > 1 && Math.abs(c.crew(this.crewNo).x) < 4; i++) this.crewNo = (this.crewNo + 1) % CREWS; /* not the one behind the platform while it is up */ this.crewSpot = c.crew(this.crewNo); }
    const q = c.crew(this.crewNo), near = 1 - Math.exp(-dt / 0.5); this.crewSpot.x += (q.x - this.crewSpot.x) * near; this.crewSpot.z += (q.z - this.crewSpot.z) * near;
    // how this camera becomes the next one; until the join is made, keep looking through the old one
    this.stoop += ((this.company.crouched ? 0.8 : 0) - this.stoop) * (1 - Math.exp(-dt / 0.35)); // down with whoever goes down
    const look = () => view(on, { since: this.time - at, beat: s.beat, phase: s.beatPhase, energy: s.energy, hero: { ...this.company.hero, y: this.company.hero.y - this.stoop }, seed, gentle: calm, tall: camera.aspect < 0.8, crew: this.crewSpot, line: c.line });
    if (key !== this.viewKey) { this.viewKey = key; this.before = this.through; this.eye.cut(); this.bored = false; }
    const now = extra ?? look(), last = this.lastView; this.through = extra ? () => last : look;
    const join = this.cutter.step(key, this.shot !== "auto" || extra || !s.playing ? "cut" : cutStyle({ section: s.section, first: s.sectionBar < 1, energy: s.energy, seed, gentle: calm }), dt);
    const v = join.shot === key ? now : this.before() ?? now; this.lastView = v;
    Object.assign(this.psyche.join, { keep: join.keep, ghost: join.ghost, veil: join.veil, blur: join.blur });
    this.riding = 0;
    this.punch *= Math.pow(0.5, dt / 0.6);
    this.kickNudge *= Math.pow(0.5, dt / 0.12);
    this.psyche.fish = v.fish;
    camera.position.set(...v.pos);
    this.look.set(...v.look);
    this.crowd.you(v.among ? { x: v.pos[0], z: v.pos[2], room: 0.9, lift: 0 } : c.pitted ? { x: c.hero.x, z: c.hero.z, room: 1.5, lift: 0 } : null);
    // a person is holding it: slow drift, plus a knock on the kick
    this.jolt *= Math.exp(-dt / 0.12);
    const w = v.shake, knock = calm ? 0 : this.jolt * 0.05 + (drop ? s.kick * (0.03 + w * 0.8) : 0) + this.band.impact * 0.3;
    camera.position.x += (Math.sin(t * 1.7) + Math.sin(t * 3.1 + 1) * 0.5) * w + (Math.random() - 0.5) * knock;
    camera.position.y += (Math.sin(t * 2.3 + 2) + Math.sin(t * 4.1) * 0.4) * w * 0.7 + (Math.random() - 0.5) * knock;
    if (v.among && !calm) camera.position.y += Math.pow(Math.max(0, Math.sin(s.beatPhase * Math.PI)), 2) * (0.04 + s.energy * 0.1) * (drop ? 1.6 : 1) - this.crowd.crouch * 0.6;
    this.fwd.subVectors(this.look, camera.position).normalize();
    camera.position.addScaledVector(this.fwd, (calm ? 0.05 : v.fov < 20 ? 0 : 0.22) * this.kickNudge);
    camera.fov = v.fov * (1 - this.punch * (calm ? 0.05 : 0.16) - this.tension * (calm ? 0.05 : 0.12));
    // bullet-time: swing round the stage while everything hangs in the air
    if (this.bullet > 0.01 && !calm) {
      this.bulletAngle += dt * 0.5 * this.bullet;
      const off = camera.position.clone().sub(this.look);
      off.applyAxisAngle(UP, this.bulletAngle);
      camera.position.copy(this.look).add(off);
    } else this.bulletAngle = 0;
    if (this.bullet > 0 && s.section !== "build") this.bullet = 0;
    camera.updateProjectionMatrix();
    camera.lookAt(this.look);
    if (join.swing) camera.rotateY(join.swing);
    camera.rotateZ(v.roll);
    this.camFrom.copy(camera.position);
    this.camQ.copy(camera.quaternion);
  }

  /** Dynamic resolution: softer when frames are slow, so it stays smooth, and sharper again when they recover. */
  private adapt(dt: number): void {
    if (!this.sharpness.tick(dt)) return;
    this.dpr = this.sharpness.ratio;
    this.renderer.setPixelRatio(this.dpr);
    this.resize();
  }

  get pixelRatio(): number { return this.dpr; }

  dispose(): void {
    this.warmer.dispose();
    this.particles.dispose();
    this.wet?.dispose();
    this.band.dispose(); this.sign.dispose(); this.desk.dispose(); this.tree.dispose(); this.city.dispose();
    this.screens.dispose();
    this.company.dispose(); this.crowd.dispose(); this.stage.dispose();
    this.psyche.dispose(); this.mischief.dispose(); HEADS.value = 0;
    this.swarm?.dispose();
    this.composer.dispose(); this.guard.dispose();
    this.renderer.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
    });
  }
}
