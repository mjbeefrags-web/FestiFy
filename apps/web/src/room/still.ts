/** A picture that is alive: it breathes, leans with the pointer, leans in with the bass, and dissolves into the next one. */
const VERTEX = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}`;
const LOOK = `precision highp float;varying vec2 u;${NOISE}
uniform sampler2D x,y;uniform vec2 r,m,ax,ay;uniform float t,q,k;
vec3 look(sampler2D s,vec2 as,float zoom){
  vec2 c=u-.5;float sr=r.x/r.y,ir=as.x/as.y;c*=sr>ir?vec2(1.,ir/sr):vec2(sr/ir,1.);c*=zoom;
  float d=dot(texture2D(s,c+.5).rgb,vec3(.34));
  vec2 v=c+.5+m*(.008+d*.03)+vec2(sin(t*.5+c.y*7.),cos(t*.43+c.x*6.))*.0022*(1.+d*3.);
  float e=(.0012+q*.0035)*length(c)*2.;vec2 w=normalize(c+.0001);
  return vec3(texture2D(s,v+w*e).r,texture2D(s,v).g,texture2D(s,v-w*e).b);
}
void main(){
  float zo=.9-q*.022;vec3 A=look(x,ax,zo),B=look(y,ay,zo+.12*(1.-k)),c=B;
  if(k<1.){float d=fb(u*3.2+3.)*.55+dot(A,vec3(.2)),w=smoothstep(k*1.5-.25,k*1.5-.02,d+.02);c=mix(B,A,w)+w*(1.-w)*4.*step(.001,k)*B*.8;}
  c*=1.+q*.1;vec2 g=u-.5;c*=1.-dot(g,g)*.85;c+=(h(u*r+fract(t))-.5)*.02;gl_FragColor=vec4(c,1.);
}`;
const NAMES = ["x", "y", "r", "m", "ax", "ay", "t", "q", "k"] as const;
/** Seconds one place takes to become the next. */
const TURN = 1.4;

export interface Still { show(src: string): void; /** `bass` 0 to 1, slow and soft: nothing here may flash. */ draw(dt: number, bass: number, lean: { x: number; y: number }, calm: boolean): void; dispose(): void }

/** Null when there are no graphics to draw it with. */
export function openStill(canvas: HTMLCanvasElement): Still | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, LOOK]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, text); gl.compileShader(sh); gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(pr, n)])) as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
  const slots = [0, 1].map(() => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return { tex, as: [16, 9] };
  });
  let k = 1, t = 0, mx = 0, my = 0, turn = 0, gone = false, now = "";
  return {
    show(src) {
      if (src === now) return;
      now = src;
      const mine = ++turn, img = new Image();
      img.onload = () => {
        if (mine !== turn || gone) return;
        slots.reverse();
        gl.bindTexture(gl.TEXTURE_2D, slots[1].tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        slots[1].as = [img.width, img.height];
        k = 0;
      };
      img.src = src;
    },
    draw(dt, bass, lean, calm) {
      const sharp = Math.min(devicePixelRatio || 1, 1.25), w = Math.round(canvas.clientWidth * sharp), h = Math.round(canvas.clientHeight * sharp);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (!calm) { t += dt; mx += (lean.x - mx) * 0.05; my += (lean.y - my) * 0.05; }
      k = Math.min(1, k + dt / (calm ? 0.3 : TURN));
      gl.viewport(0, 0, w, h);
      slots.forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.tex); });
      gl.uniform1i(at.x, 0); gl.uniform1i(at.y, 1);
      gl.uniform2fv(at.ax, slots[0].as); gl.uniform2fv(at.ay, slots[1].as);
      gl.uniform2f(at.r, w, h); gl.uniform2f(at.m, mx, my);
      gl.uniform1f(at.t, t); gl.uniform1f(at.q, calm ? 0 : bass); gl.uniform1f(at.k, k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gone = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
