// A small WebGL2 renderer. The camera never turns: like a painter with a ruler it only has one
// vanishing point, and its whole lens is a single number, k. Things at D days shrink by 1 / (1 + kD).

const COMMON = `#version 300 es
precision highp float; precision highp int;`;
const PLACE = `
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec4 col;
layout(location=3) in vec3 iPos; layout(location=4) in vec3 iScale; layout(location=5) in float iRot; layout(location=6) in vec3 iCol;
vec3 turn(vec3 v){float c=cos(iRot),s=sin(iRot);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 place(){return iPos+turn(pos*iScale);}`;
const LIT_V = COMMON + PLACE + `
uniform vec4 uCam; uniform vec4 uLens; uniform mat4 uSun; // cam: x, eye, z, k   lens: sx, sy, horizon, far
out vec3 vP; out vec3 vN; out vec3 vC; out vec4 vS; flat out int vM; out vec3 vL;
void main(){vec3 p=place(); vP=p; vN=normalize(turn(nor/iScale)); vL=pos; vC=col.r<0.?iCol*-col.r:col.rgb; vM=int(col.a+.5); vS=uSun*vec4(p,1.);
 float w=1.+uCam.w*(p.z-uCam.z), n=max(.04,1.-uCam.w*45.), f=1.+uCam.w*uLens.w;
 float A=(f+n)/(f-n), B=-2.*f*n/(f-n);
 gl_Position=vec4(uLens.x*(p.x-uCam.x), uLens.y*(p.y-uCam.y)+uLens.z*w, A*w+B, w);}`;
const LIT_F = COMMON + `
in vec3 vP; in vec3 vN; in vec3 vC; in vec4 vS; flat in int vM; in vec3 vL; out vec4 o;
uniform vec4 uCam; uniform vec3 uLight; uniform highp sampler2DShadow uMap; uniform float uWeek; uniform float uDark;
float tri(float x){return abs(fract(x*.5)-.5)*2.;}
vec2 triI(vec2 x){vec2 h=abs(fract(x*.5)-.5)-.25; return h*2.;}
float checks(vec2 p,vec2 w){w=max(w,vec2(.001)); vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w; return .5-.5*i.x*i.y;}
float line(float x,float at,float half_,float w){float d=abs(x-at)-half_; return 1.-smoothstep(-w*.5,w*.5,d);}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float arch(vec2 p,float hw,float top,float w){ // p.x from centre, p.y from sill
 float d=p.y<top?abs(p.x)-hw:length(vec2(p.x,p.y-top))-hw; if(p.y<0.)d=max(d,-p.y); return 1.-smoothstep(-w,w,d);}
void main(){
 vec3 n=normalize(vN), c=vC; float glow=0.;
 if(vM==1){ // pavement: one row of tiles is one day, a red band is a week
  vec2 p=vec2(vP.x+.5,vP.z), w=fwidth(p);
  float far=clamp(max(w.x,w.y)*1.2,0.,1.);
  float ck=checks(p,w);
  vec3 a=vec3(.93,.90,.87), b=vec3(.50,.62,.60);
  float vein=noise(p*3.+noise(p*7.)*2.); a*=.95+.07*vein; b*=.9+.18*vein;
  c=mix(a,b,ck*.9);
  vec2 q=fract(p)-.5; float dia=abs(q.x)+abs(q.y); float in_=1.-smoothstep(.17-w.x,.17+w.x,dia);
  c=mix(c,mix(vec3(.62,.20,.22),vec3(.93,.90,.87),ck),in_*(1.-far)*.85);
  float seam=max(line(fract(p.x),0.,.012,w.x),max(line(fract(p.x),1.,.012,w.x),max(line(fract(p.y),0.,.012,w.y),line(fract(p.y),1.,.012,w.y))));
  c=mix(c,vec3(.36,.36,.40),seam*.6*(1.-far));
  if(uWeek>0.){float z=mod(vP.z,uWeek); float b2=line(z,0.,.09,w.y)+line(z,uWeek,.09,w.y); c=mix(c,vec3(.58,.13,.17),clamp(b2,0.,1.)*step(abs(vP.x),7.5));}
 } else if(vM==2){ // painted palaces
  bool side=abs(n.x)>.5; if(abs(n.y)<.5){
   float u=side?vP.z:vP.x, H=vC.r; vec2 fw=vec2(fwidth(u),fwidth(vP.y)); float w=max(fw.x,fw.y)*.7, fade=1.-smoothstep(.25,.9,w);
   float seed=floor(vC.g*20.); c=seed<1.?vec3(.86,.66,.60):seed<2.?vec3(.90,.86,.78):seed<3.?vec3(.66,.76,.72):vec3(.84,.74,.66);
   float bay=2.; float x=mod(u,bay)-bay*.5;
   vec3 dark=vec3(.17,.20,.30), trim=vec3(.95,.93,.90);
   float m=0.,t=0.;
   if(vP.y<3.2){m=arch(vec2(x,vP.y),.72,1.7,w);t=arch(vec2(x,vP.y),.86,1.7,w);}
   else{float fl=mod(vP.y-3.6,2.5); m=arch(vec2(x,fl-.5),.36,.9,w); t=arch(vec2(x,fl-.42),.5,.95,w);}
   float corn=0.; corn=max(line(vP.y,3.35,.12,fw.y),line(mod(vP.y-3.6,2.5),2.44,.07,fw.y)*step(3.7,vP.y));
   vec3 base=c; c=mix(c,trim,max(t,corn)); c=mix(c,dark,m); c=mix(mix(base,dark,.22),c,fade);
  } else c=vec3(.60,.34,.30);
 } else if(vM==3){ // awning
  float s=step(.5,fract(vL.x*5.+.25)); c=mix(vec3(.96,.94,.90),vC,s);
 } else if(vM==4){glow=1.;}
 float d=dot(n,uLight);
 vec3 s=vS.xyz/vS.w*.5+.5; float sh=1.;
 if(all(greaterThan(s.xy,vec2(.002)))&&all(lessThan(s.xy,vec2(.998)))&&s.z<1.){sh=0.; float t=1./2048.; for(int i=0;i<4;i++){vec2 q=vec2(float(i&1)*1.6-.8,float(i>>1)*1.6-.8)*t; sh+=texture(uMap,vec3(s.xy+q,s.z-.0016-.0025*(1.-abs(d))));} sh*=.25;}
 float ao=abs(n.y)<.5?mix(.80,1.,smoothstep(0.,1.6,vP.y)):1.;
 vec3 lit=c*(vec3(.44,.50,.66)*ao*(.86+.14*n.y)+vec3(1.02,.90,.70)*max(d,0.)*sh*.88);
 lit=mix(lit,c,glow);
 float air=1.-exp(-max(0.,vP.z-uCam.z)*.0085); lit=mix(lit,vec3(.70,.80,.89),air*.72);
 o=vec4(lit*(1.-uDark),1.);}`;
const DEPTH_V = COMMON + PLACE + `uniform mat4 uSun; void main(){gl_Position=uSun*vec4(place(),1.);}`;
const DEPTH_F = COMMON + `void main(){}`;
const SKY_V = COMMON + `out vec2 v; void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.; gl_Position=vec4(v,.99999,1.);}`;
const SKY_F = COMMON + `in vec2 v; out vec4 o; uniform float uH; uniform float uT; uniform float uAsp; uniform float uDark;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){float y=(v.y-uH); vec3 c=mix(vec3(.78,.85,.89),vec3(.13,.30,.60),pow(clamp(y/1.25,0.,1.),.62));
 vec2 p=vec2(v.x*uAsp*1.5+uT*.006,y*5.5); float cl=smoothstep(.54,.80,fbm(p))*smoothstep(.05,.3,y)*.75; c=mix(c,vec3(.97,.95,.92),cl);
 float hill=.05+.07*noise(vec2(v.x*uAsp*1.7+3.,1.))+.02*noise(vec2(v.x*uAsp*7.,4.)); c=mix(c,vec3(.48,.62,.74),1.-smoothstep(hill-.004,hill+.004,y));
 float h2=.02+.05*noise(vec2(v.x*uAsp*2.3+11.,2.)); c=mix(c,vec3(.40,.55,.62),1.-smoothstep(h2-.004,h2+.004,y));
 if(y<0.)c=vec3(.66,.74,.79); o=vec4(c*(1.-uDark),1.);}`;

const STRIDE = 10;
export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.canvas = canvas; this.meshes = {}; this.lists = {};
    this.lit = this.program(LIT_V, LIT_F); this.depth = this.program(DEPTH_V, DEPTH_F); this.sky = this.program(SKY_V, SKY_F);
    this.map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    for (const [a, b] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + a], gl[b]);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.empty = gl.createVertexArray(); gl.enable(gl.DEPTH_TEST);
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  mesh(name, tris) { // tris: flat list of pos3 nor3 col4
    const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tris), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    [[3, 3, 0], [4, 3, 12], [5, 1, 24], [6, 3, 28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, o); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null); this.meshes[name] = { vao, ib, count: tris.length / 10, size: 0 }; this.lists[name] = { a: new Float32Array(STRIDE * 64), n: 0 };
  }
  // What the last frame was made of
  count() { let things = 0, triangles = 0; for (const k in this.lists) { things += this.lists[k].n; triangles += this.lists[k].n * this.meshes[k].count / 3; } return { things, triangles }; }
  begin() { for (const k in this.lists) this.lists[k].n = 0; }
  add(name, x, y, z, sx, sy = sx, sz = sx, rot = 0, r = 1, g = 1, b = 1) {
    const l = this.lists[name]; if ((l.n + 1) * STRIDE > l.a.length) { const a = new Float32Array(l.a.length * 2); a.set(l.a); l.a = a; }
    const o = l.n++ * STRIDE, a = l.a, d = Math.abs, e = 1e-4;
    if (d(a[o] - x) < e && d(a[o + 1] - y) < e && d(a[o + 2] - z) < e && d(a[o + 3] - sx) < e && d(a[o + 4] - sy) < e && d(a[o + 5] - sz) < e && d(a[o + 6] - rot) < e && d(a[o + 7] - r) < e && d(a[o + 8] - g) < e && d(a[o + 9] - b) < e) return; // it hasn't moved
    l.moved = true; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = sx; a[o + 4] = sy; a[o + 5] = sz; a[o + 6] = rot; a[o + 7] = r; a[o + 8] = g; a[o + 9] = b;
  }
  sunMatrix(cx, z0, z1, half, dir) { // orthographic view from the sun over the part of the piazza in use
    const cz = (z0 + z1) / 2, f = dir.map(v => -v), up = [0, 1, 0], n = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const r = n(X(f, up)), u = X(r, f), c = [cx, 0, cz], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let hx = 0, hy = 0, hz = 0; for (const x of [-half, half]) for (const y of [0, 15]) for (const z of [z0 - cz, z1 - cz]) { const p = [x, y, z]; hx = Math.max(hx, Math.abs(dot(p, r))); hy = Math.max(hy, Math.abs(dot(p, u))); hz = Math.max(hz, Math.abs(dot(p, f))); }
    return new Float32Array([r[0] / hx, u[0] / hy, f[0] / hz, 0, r[1] / hx, u[1] / hy, f[1] / hz, 0, r[2] / hx, u[2] / hy, f[2] / hz, 0, -dot(c, r) / hx, -dot(c, u) / hy, -dot(c, f) / hz, 1]);
  }
  // Paints only when something moved. A still street costs a slow cloud tick, and nothing at all once `rest` is set.
  draw(cam, { week = 7, time = 0, dark = 0, rest = false, shadows = true } = {}) {
    const gl = this.gl, { width: W, height: H } = this.canvas, L = cam.light, was = this.last;
    let moved = !was; for (const k in this.lists) { const l = this.lists[k]; if (l.moved || l.n !== l.shown) moved = true; }
    const now = [cam.x, cam.z, cam.half ?? 15, cam.reach ?? 46, cam.back ?? 7, cam.eye, cam.k * 50, cam.wide, cam.horizon, W, H, week, dark, +shadows], off = (i, j) => !was || now.slice(i, j).some((v, q) => Math.abs(v - was.now[i + q]) > 1e-4);
    const shade = moved || off(0, 5) || off(13); if (!shade && !off(5) && (rest || Math.abs(time - was.time) < .09)) return false;
    this.last = { now: shade || off(5) ? now : was.now, time };
    for (const k in this.lists) { const l = this.lists[k], m = this.meshes[k]; if (!l.n || !l.moved) { l.shown = l.n; continue; } l.moved = false; l.shown = l.n; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); const need = l.n * STRIDE; if (m.size < l.a.length) { gl.bufferData(gl.ARRAY_BUFFER, l.a, gl.DYNAMIC_DRAW); m.size = l.a.length; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.a, 0, need); }
    const sun = this.sunMatrix(cam.x, cam.z - (cam.back ?? 7), cam.z + (cam.reach ?? 46), cam.half ?? 15, L);
    const all = skip => { for (const k in this.lists) if (this.lists[k].n && k !== skip) { gl.bindVertexArray(this.meshes[k].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.meshes[k].count, this.lists[k].n); } };
    if (shade) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.depth.p); gl.uniformMatrix4fv(this.depth.u.uSun, false, sun); if (shadows) all('floor'); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.lit.u; gl.useProgram(this.lit.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.uniform1i(u.uMap, 0); gl.uniformMatrix4fv(u.uSun, false, sun);
    gl.uniform4f(u.uCam, cam.x, cam.eye, cam.z, cam.k); gl.uniform4f(u.uLens, 2 / cam.wide, 2 / cam.wide * W / H, cam.horizon, 260); gl.uniform3fv(u.uLight, L); gl.uniform1f(u.uWeek, week); gl.uniform1f(u.uDark, dark); all();
    gl.useProgram(this.sky.p); gl.uniform1f(this.sky.u.uH, cam.horizon); gl.uniform1f(this.sky.u.uT, time); gl.uniform1f(this.sky.u.uAsp, W / H); gl.uniform1f(this.sky.u.uDark, dark); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); gl.bindVertexArray(null); return true;
  }
}
// World point to screen pixels, and screen pixels back to a spot on the ground.
export function project(cam, x, y, z, W, H) { const w = 1 + cam.k * (z - cam.z), a = W / H; return { x: (1 + 2 / cam.wide * (x - cam.x) / w) / 2 * W, y: (1 - (2 / cam.wide * a * (y - cam.eye) / w + cam.horizon)) / 2 * H, w }; }
export function ground(cam, px, py, W, H) { const nx = px / W * 2 - 1, ny = 1 - py / H * 2, a = W / H, w = 2 / cam.wide * a * -cam.eye / (ny - cam.horizon); if (!(w > 0) || w > 60) return null; return { x: cam.x + nx * w * cam.wide / 2, z: cam.z + (w - 1) / cam.k }; }
