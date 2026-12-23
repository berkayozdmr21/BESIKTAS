/* Tüpraş Stadyumu gecesi: eliptik çanak, dalgalı tribün, kablolu çatı, Boğaz ve 42.684 koltuk ışığı */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth, V, M } = B;
  const CAP = 42684, TAN1 = Math.tan((26 * Math.PI) / 180), TAN2 = Math.tan((38 * Math.PI) / 180);
  const sg = Math.sign, D2 = 24.5, H2 = 1.2 + 21 * TAN1 + 3;
  /* süperelips halka: d = iç kenardan uzaklık */
  function ring(th, d) {
    const n = lerp(7, 2.25, clamp(d / 46)), a = 60.5 + d, b = 40.2 + d, c = Math.cos(th), s = Math.sin(th);
    return [a * sg(c) * Math.pow(Math.abs(c), 2 / n), b * sg(s) * Math.pow(Math.abs(s), 2 / n)];
  }
  /* dalga: kenar ortaları yüksek, köşeler alçak; Boğaz tarafı (z+) manzara için alçak */
  function wave(x, z) {
    const f = Math.atan2(z / 1, x / 1.35), w = 0.42 + 0.58 * Math.pow(Math.abs(Math.cos(2 * f)), 1.2);
    return w * lerp(1, 0.34, smooth(0.55, 0.95, Math.sin(f)));
  }
  const h1 = (d) => 1.2 + d * TAN1, h2 = (d) => H2 + (d - D2) * TAN2;

  function seats() {
    const rows = [];
    for (let i = 0; i < 26; i++) rows.push([0.6 + i * 0.8, 1]);
    for (let i = 0; i < 24; i++) rows.push([D2 + 0.4 + i * 0.84, 2]);
    const gen = (sp) => {
      const out = [];
      for (const [d, t] of rows) {
        const pts = []; let L = 0; for (let i = 0; i <= 900; i++) pts.push(ring((i / 900) * Math.PI * 2, d));
        let next = 0;
        for (let i = 0; i < 900; i++) {
          const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          while (next <= L + l) {
            const k = l ? (next - L) / l : 0, x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k);
            next += sp;
            if (t === 2 && d - D2 > 20.4 * wave(x, z)) continue;
            if (Math.abs((Math.atan2(z, x) * 14) / Math.PI % 1) < 0.035) continue; /* merdiven boşlukları */
            out.push(x, (t === 1 ? h1(d) : h2(d)) + 0.75, z);
          }
          L += l;
        }
      }
      return out;
    };
    let sp = 0.55, o = gen(sp); sp *= o.length / 3 / (CAP * 1.004); o = gen(sp);
    while (o.length / 3 < CAP) { sp *= 0.996; o = gen(sp); }
    const n = o.length / 3, r = B.rng(42684), ord = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const p = new Float32Array(CAP * 4), q = new Float32Array(CAP * 2);
    for (let i = 0; i < CAP; i++) { const j = ord[i] * 3; p.set([o[j], o[j + 1], o[j + 2], r()], i * 4); q.set([i / CAP, r()], i * 2); }
    return [p, q];
  }

  const PV = `
layout(location=0) in vec4 aP;layout(location=1) in vec2 aR;
uniform mat4 uVP;uniform float uFill,uTime,uPx,uLight,uJump;out float vB;
void main(){vec3 p=aP.xyz;float a=atan(p.z,p.x);
 float mw=pow(max(0.,sin(a-uTime*.9)),24.);
 p.y+=(abs(sin(uTime*(3.6+aR.y)+aP.w*6.28))*.35+mw*.9)*uJump;
 gl_Position=uVP*vec4(p,1.);
 float on=smoothstep(aR.x,aR.x+.012,uFill*1.012);
 float tone=aP.w<.44?.10:(aP.w<.62?.34:.82);tone*=.65+.5*aR.y;
 float fl=step(.9965,fract(sin(dot(vec2(floor(uTime*5.+aP.w*50.),aR.x*9999.),vec2(12.9898,78.233)))*43758.5453));
 vB=(tone*(.35+.65*uLight)*(1.+mw*.8)+fl*2.4)*on;
 gl_PointSize=on*clamp(uPx*.62/gl_Position.w,uPx*.0011,26.)*(1.+fl*.8);if(on<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
  const PF = `in float vB;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;o=vec4(vec3(vB)*(1.-r*.35),1.);}`;
  /* gövde: tribün betonu, cephe, çatı, zemin, su tek gölgelendiricide */
  const SV = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aK;uniform mat4 uVP;out vec3 vP,vN;out vec4 vK;
void main(){vP=aP;vN=aN;vK=aK;gl_Position=uVP*vec4(aP,1.);}`;
  const SF = B.glsl.noise + `
in vec3 vP,vN;in vec4 vK;out vec4 o;uniform vec3 uEye;uniform float uLight,uTime,uAlpha,uFog;
float line(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a*.5,w+a,abs(d));}
void main(){
 vec3 n=normalize(vN),v=normalize(uEye-vP);float c=0.,al=1.,k=vK.x;
 if(k<.5){ /* tribün */
  float r=fract(vK.y/.82);c=.022+.03*uLight*smoothstep(.1,.5,r);
 }else if(k<1.5){ /* cephe: kemer dizisi */
  float u=vK.y/6.4,h=vP.y;float cx=(fract(u)-.5)*6.4;
  float lv=h<13.5?0.:1.;float hb=lv<.5?1.2:15.2,ht=lv<.5?8.4:vK.z*.0+22.;float rr=2.1;
  float dA=max(abs(cx)-rr,-(h-hb));float top=length(vec2(cx,max(0.,h-ht)))-rr;float in_=max(dA,h>ht?top:-1.);in_=max(in_,h-(ht+rr));
  float aa=fwidth(cx)+fwidth(h);float ar=1.-smoothstep(-aa,aa,in_);
  float seed=h21(vec2(floor(u),lv));
  float up=exp(-max(0.,h)*.075)*(.55+.45*pow(abs(cos(cx*.49)),3.));
  float stone=.045+.30*up*(.25+.75*uLight);stone*=.9+.1*vn(vec2(u*20.,h*2.));
  float glow=(.38+.5*seed)*(.25+.75*uLight)*(.75+.25*smoothstep(ht,hb,h));glow*=1.-.5*line(cx,.06);
  c=mix(stone,glow,ar);c*=1.-.65*line(h-13.4,.25);
 }else if(k<2.5){ /* çatı zarı */
  float fr=abs(dot(n,v));float ribs=line((fract(vK.y*36.)-.5)*8.,.10);
  float inn=1.-vK.z;c=.055+uLight*(.10+.42*pow(inn,2.2))+ribs*.10;al=mix(.80,.60,fr);
 }else if(k<3.5){ /* saha */
  vec2 p=vP.xz;float st=step(.5,fract((p.x+52.5)/10.5));c=mix(.10,.185,st);c+=(vn(p*3.)-.5)*.03;
  vec2 q=abs(p);float w=.10;float L=0.;
  L=max(L,line(q.x-52.5,w)*step(q.y,34.1));L=max(L,line(q.y-34.,w)*step(q.x,52.6));L=max(L,line(p.x,w)*step(q.y,34.));
  L=max(L,line(length(p)-9.15,w));L=max(L,line(q.x-36.,w)*step(q.y,20.16));L=max(L,line(q.y-20.16,w)*step(36.,q.x)*step(q.x,52.5));
  L=max(L,line(q.x-47.,w)*step(q.y,9.16));L=max(L,line(q.y-9.16,w)*step(47.,q.x)*step(q.x,52.5));
  L=max(L,line(length(vec2(q.x-41.5,q.y))-9.15,w)*step(q.x,36.));
  float in2=step(q.x,56.)*step(q.y,37.);c=mix(.03,c,in2);c=c*(.12+.95*uLight)+L*.75*(.1+.9*uLight);
 }else if(k<4.5){ /* kara zemini */
  float d=length(vP.xz)/90.;c=.010+.035*uLight*exp(-max(0.,d-1.)*2.2);
 }else if(k<5.5){ /* Boğaz */
  float dist=length(uEye-vP);vec2 p=vP.xz;float t=uTime;
  float a=vn(vec2(p.x*.035,p.y*.16+t*.5))*vn(vec2(p.x*.11+t*.12,p.y*.33-t*.4));
  float col=pow(vn(vec2(p.x*.045,3.)),3.)+.5*pow(vn(vec2(p.x*.13,9.)),4.);
  float shore=smoothstep(560.,1150.,p.y)*.9+.55*exp(-abs(p.y-215.)*.02);
  float br=exp(-abs(p.x-760.)*.012)*.8;
  c=.012+smoothstep(.22,.62,a)*(col*shore*1.1+br*.35+.05);
 }else{ /* taş yapı: kuleler, cami */
  float d=clamp(dot(n,normalize(vec3(.4,.25,.8)))*.5+.5,0.,1.);c=(.05+.42*d*exp(-vP.y*.018))*vK.y;
 }
 float f=1.-exp(-length(uEye-vP)*uFog);c=mix(c,.018,f*step(k,4.6));
 o=vec4(vec3(c),al*uAlpha);}`;
  const GV = `layout(location=0) in vec4 aP;layout(location=1) in vec2 aR;uniform mat4 uVP;uniform float uPx,uTime,uLight,uMode;out float vB;out float vM;
void main(){gl_Position=uVP*vec4(aP.xyz,1.);vM=aR.x;
 if(aR.x<.5){float tw=.75+.25*sin(uTime*(1.+aR.y*3.)+aP.w*80.);vB=(.18+.9*aP.w*aP.w)*tw;gl_PointSize=clamp(uPx*mix(.9,2.2,aR.y)/gl_Position.w,1.3,max(2.6,uPx*.0042));vB*=1.25;}
 else{float on=smoothstep(aP.w*.6,aP.w*.6+.12,uLight);on*=1.-.5*step(.5,fract(on*3.))*step(on,.98);vB=on*.85;gl_PointSize=min(uPx*aR.y/gl_Position.w,uPx*.16);}}`;
  const GF = `in float vB;in float vM;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d);if(r>1.)discard;
 float a=vM<.5?(1.-r*r):(.9*exp(-r*r*70.)+.22*exp(-r*9.)+.05*(1.-r)*(1.-r)+.18*exp(-abs(d.y)*60.)*(1.-r)*(1.-r));o=vec4(vec3(vB*a),1.);}`;

  class Stadium {
    constructor() {
      const gl = (this.gl = B.gl);
      this.pp = B.program(PV, PF); this.sp = B.program(SV, SF); this.gp = B.program(GV, GF);
      const [p, q] = seats(); this.crowd = B.vao({ 0: { data: p, size: 4 }, 1: { data: q, size: 2 } });
      this.solid = this.mesh((g) => this.body(g)); this.roof = this.mesh((g) => this.roofMesh(g));
      /* çatı kabloları, köprü */
      const L = new B.Lines();
      for (let i = 0; i < 72; i++) { const a = this.roofPt((i / 72) * 6.2832, 0), b = this.roofPt((i / 72) * 6.2832, 1); L.seg(V.add(a, [0, 0.25, 0]), V.add(b, [0, 0.25, 0]), 0, 0.01, 0.4, 0.34); }
      for (const f of [0, 0.04, 0.5, 1]) { const r = []; for (let i = 0; i < 160; i++) r.push(V.add(this.roofPt((i / 160) * 6.2832, f), [0, 0.3, 0])); L.poly(r, 0, 0.01, f < 0.05 ? 1.2 : 0.6, f < 0.05 ? 0.9 : 0.45, true); }
      this.cables = L.build();
      const K = new B.Lines(), bx = 760, z0 = 235, z1 = 1100, tw = [330, 1010], dy = (z) => 58 + 7 * (1 - Math.pow((z - 670) / 440, 2));
      for (const s of [-13, 13]) {
        for (let i = 0; i < 40; i++) K.seg([bx + s, dy(lerp(z0, z1, i / 40)), lerp(z0, z1, i / 40)], [bx + s, dy(lerp(z0, z1, (i + 1) / 40)), lerp(z0, z1, (i + 1) / 40)], 0, 0.01, 1.4, 0.7);
        const cb = (z) => (z < tw[0] ? lerp(62, 160, (z - z0) / (tw[0] - z0)) : z > tw[1] ? lerp(160, 62, (z - tw[1]) / (z1 - tw[1])) : 72 + 88 * Math.pow((z - 670) / 340, 2));
        for (let i = 0; i < 90; i++) { const a = lerp(z0, z1, i / 90), b = lerp(z0, z1, (i + 1) / 90); K.seg([bx + s, cb(a), a], [bx + s, cb(b), b], 0, 0.01, 1.2, 0.85); if (a > tw[0] && a < tw[1]) K.seg([bx + s, cb(a), a], [bx + s, dy(a), a], 0, 0.01, 0.1, 0.22); }
        for (const z of tw) K.seg([bx + s, 0, z], [bx + s, 164, z], 0, 0.01, 2.6, 0.8);
      }
      for (const z of tw) for (const y of [60, 110, 160]) K.seg([bx - 13, y, z], [bx + 13, y, z], 0, 0.01, 1.6, 0.7);
      this.bridge = K.build();
      /* ışıklar */
      const r = B.rng(34), pt = [], rr = [];
      const push = (x, y, z, w, m, s) => { pt.push(x, y, z, w); rr.push(m, s); };
      /* şehir: sokak boyunca dizilen lambalar, tepeleri izler */
      const hillA = (x, z) => 3 + smooth(140, 900, Math.hypot(x, z)) * 95 * (0.7 + 0.3 * Math.sin(x * 0.008)), hillB = (x, z) => 4 + smooth(1140, 1900, z) * (70 + 60 * Math.sin(x * 0.0021 + 1) + 34 * Math.sin(x * 0.0062));
      const street = (x, z, a, n, gap, ok, hill) => { const w = r(), s = 0.25 + r() * 0.5; for (let k = 0; k < n; k++) { const px = x + Math.cos(a) * k * gap + (r() - 0.5) * 3, pz = z + Math.sin(a) * k * gap + (r() - 0.5) * 3; if (ok(px, pz) && r() < 0.9) push(px, hill(px, pz) + 2 + r() * 7, pz, clamp(w * 0.75 + r() * 0.3), 0, s + r() * 0.2); a += (r() - 0.5) * 0.05; } };
      const land = (x, z) => z < 196 && !(Math.abs(x) < 140 && z > -118 && z < 118) && !(x < 20 && x > -230 && z > 60);
      for (let i = 0; i < 430; i++) { const a = Math.PI * (0.93 + r() * 1.14), d = 150 + Math.pow(r(), 0.85) * 1500, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d + 90; street(x, z, (x * 0.0011 + z * 0.0007) * 2 + (r() < 0.5 ? 0 : 1.5708) + (r() - 0.5) * 0.3, 10 + Math.floor(r() * 26), 11 + r() * 7, land, hillA); }
      for (let i = 0; i < 300; i++) { const x = (r() - 0.5) * 4600, z = 1130 + Math.pow(r(), 1.6) * 1100; street(x, z, (r() < 0.6 ? 0 : 1.2) + (r() - 0.5) * 0.4, 12 + Math.floor(r() * 26), 15 + r() * 10, (a, b) => b > 1115, hillB); }
      for (let i = 0; i < 520; i++) push((r() - 0.5) * 2600, 4, 205 + r() * 8, r(), 0, 0.5 + r() * 0.5);
      for (let i = 0; i < 88; i++) { const a = this.roofPt((i / 88) * 6.2832, 0.035); push(a[0], a[1] - 0.7, a[2], r(), 1, 15 + 9 * (i % 2)); }
      this.lights = B.vao({ 0: { data: new Float32Array(pt), size: 4 }, 1: { data: new Float32Array(rr), size: 2 } }); this.nl = pt.length / 4;
    }
    roofPt(th, f) {
      const p = ring(th, lerp(1.5, 50, f)), w = wave(p[0], p[1]);
      return [p[0], lerp(25.5, 26.5 + 5 * w, f) + Math.sin(f * Math.PI) * 1.6, p[1]];
    }
    mesh(fn) {
      const P = [], N = [], K = [], I = [];
      const grid = (nu, nv, pos, info) => {
        const b = P.length / 3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
          const u = i / nu, v = j / nv, p = pos(u, v), a = pos(u + 1e-3, v), c = pos(u, v + 1e-3);
          P.push(...p); N.push(...V.norm(V.cross(V.sub(a, p), V.sub(c, p)))); K.push(...info(u, v, p));
          if (i < nu && j < nv) { const q = b + j * (nu + 1) + i; I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
        }
      };
      const add = (g, m, k) => { const b = P.length / 3; for (let i = 0; i < g.pos.length; i += 3) { P.push(...m([g.pos[i], g.pos[i + 1], g.pos[i + 2]])); N.push(g.nor[i], g.nor[i + 1], g.nor[i + 2]); K.push(...k); } g.idx.forEach((i) => I.push(b + i)); };
      fn({ grid, add });
      return B.vao({ 0: { data: new Float32Array(P), size: 3 }, 1: { data: new Float32Array(N), size: 3 }, 2: { data: new Float32Array(K), size: 4 } }, I);
    }
    body({ grid, add }) {
      const T = Math.PI * 2, at = (u, d, h) => { const p = ring(u * T, d); return [p[0], h, p[1]]; };
      const wv = (u, d) => { const p = ring(u * T, d); return wave(p[0], p[1]); };
      grid(200, 1, (u, v) => at(u, -0.4 + v * 0.4, v * 1.2), () => [0, 0, 0, 0]);
      grid(200, 8, (u, v) => at(u, v * 21.2, h1(v * 21.2)), (u, v) => [0, v * 21.2, 0, 0]);
      grid(200, 2, (u, v) => at(u, lerp(21.2, D2, v), lerp(h1(21.2), H2, v)), () => [0, 0.05, 0, 0]);
      grid(260, 8, (u, v) => { const d = D2 + v * 20.8 * wv(u, 40); return at(u, d, h2(d)); }, (u, v) => [0, v * 20.8, 0, 0]);
      grid(260, 1, (u, v) => { const d0 = D2 + 20.8 * wv(u, 40), d = lerp(d0, 48, v); return at(u, d, h2(d0) + v * 0.5); }, () => [0, 0.05, 0, 0]);
      let len = [0]; for (let i = 1; i <= 260; i++) { const a = ring(((i - 1) / 260) * T, 48), b = ring((i / 260) * T, 48); len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
      const scale = (Math.round(len[260] / 6.4) * 6.4) / len[260];
      grid(260, 6, (u, v) => { const p = ring(u * T, 48), h = 26 + 5 * wave(p[0], p[1]); return [p[0], v * h, p[1]]; }, (u) => [1, len[Math.min(260, Math.round(u * 260))] * scale, 0, 0]);
      grid(1, 1, (u, v) => [lerp(-62, 62, u), 0.02, lerp(-42, 42, v)], () => [3, 0, 0, 0]);
      grid(40, 40, (u, v) => [lerp(-3200, 3200, u), -0.3, lerp(-2600, 204, v)], () => [4, 0, 0, 0]);
      grid(60, 30, (u, v) => [lerp(-3200, 3200, u), -0.6, lerp(200, 1180, v)], () => [5, 0, 0, 0]);
      /* Eski Açık'tan kalan iki kule */
      const g = B.geo, tower = g.make(); g.box(tower);
      for (const z of [-21, 21]) {
        add(tower, (p) => [-113.5 + p[0] * 8, p[1] * 25, z + p[2] * 8], [6, 1.15, 0, 0]);
        add(tower, (p) => [-113.5 + p[0] * 9.6, 25 + p[1] * 1.4, z + p[2] * 9.6], [6, 1.6, 0, 0]);
        add(tower, (p) => [-113.5 + p[0] * 5, 26.4 + p[1] * 4, z + p[2] * 5], [6, 1.5, 0, 0]);
      }
      for (let i = -6; i <= 6; i++) add(tower, (p) => [-113.5 + p[0] * 0.5, p[1] * 11, i * 2.5 + p[2] * 0.4], [6, 1.3, 0, 0]);
      /* Dolmabahçe Camii: kubbe ve iki minare */
      const dome = g.lathe([[9, 0], [9, 13], [8.6, 14], [8.2, 17], [6.6, 20.5], [4, 23], [1, 24.4], [0.15, 25], [0.1, 28]], 28);
      const min = g.lathe([[1.5, 0], [1.3, 24], [2.2, 25], [2.2, 26.6], [1.1, 26.8], [1, 33], [1.35, 33.2], [0.1, 40]], 14);
      add(dome, (p) => [-150 + p[0], p[1], 188 + p[2]], [6, 1.5, 0, 0]);
      for (const s of [-13, 13]) add(min, (p) => [-150 + s + p[0], p[1], 180 + p[2]], [6, 1.7, 0, 0]);
      /* saat kulesi */
      const st = g.lathe([[4, 0], [3.8, 8], [3, 8.4], [2.9, 15], [2.3, 15.4], [2.1, 21], [1.5, 21.4], [1.2, 26], [0.1, 29]], 4);
      add(st, (p) => [-62 + p[0], p[1], 192 + p[2]], [6, 1.7, 0, 0]);
    }
    roofMesh({ grid }) { grid(260, 10, (u, v) => this.roofPt(u * Math.PI * 2, v), (u, v) => [2, u, v, 0]); }

    render(c, st) {
      const gl = this.gl, p = st.p, k = c.portrait;
      const cam = B.track([
        { t: 0, e: [-330, 150, -300], g: [90, 0, 120], f: 36 },
        { t: 0.2, e: [-250, 92, 120], g: [10, 8, 10], f: 34 },
        { t: 0.4, e: [-70, 80, 262], g: [0, 12, 0], f: 36 },
        { t: 0.6, e: [70, 128, 96], g: [-4, 0, 0], f: 40 },
        { t: 0.78, e: [30, 36, 18], g: [-24, 6, -20], f: 52 },
        { t: 1, e: [18, 2.6, 13], g: [-22, 14, -34], f: 62 },
      ], clamp(lerp(-0.0, 1, p)));
      const eye = V.add(cam.e, [c.mx * 6 * (1 - p * 0.8), c.my * 4 * (1 - p * 0.8), 0]);
      const vp = M.mul(M.persp(cam.f * (k ? 1.35 : 1), c.aspect, 0.5, 5200, k ? 0 : lerp(0.24, 0, smooth(0.6, 0.8, p)), k ? 0.24 : 0.06), M.look(eye, cam.g));
      const light = c.reduced ? 1 : smooth(0.0, 0.15, p + (st.enter - 1) * 0.05), fill = smooth(0.14, 0.42, p);
      this.fill = fill; const px = c.h / Math.tan((cam.f * Math.PI) / 360) / 2;
      gl.enable(gl.BLEND);
      B.use(this.sp, { uVP: vp, uEye: eye, uLight: light, uTime: c.time, uAlpha: 1, uFog: 0.00042 });
      gl.disable(gl.BLEND); gl.bindVertexArray(this.solid.v); gl.drawElements(gl.TRIANGLES, this.solid.n, this.solid.type, 0);
      B.use(this.pp, { uVP: vp, uFill: fill, uTime: c.time, uPx: px, uLight: light, uJump: smooth(0.5, 0.9, p) });
      gl.bindVertexArray(this.crowd.v); gl.drawArrays(gl.POINTS, 0, CAP);
      this.bridge.draw(vp, { col: [0.9, 0.9, 0.9], alpha: 0.8 });
      const glows = () => {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        B.use(this.gp, { uVP: vp, uPx: px, uTime: c.time, uLight: light });
        gl.bindVertexArray(this.lights.v); gl.drawArrays(gl.POINTS, 0, this.nl); gl.depthMask(true); gl.disable(gl.BLEND);
      };
      const inside = eye[1] < 26 && Math.hypot(eye[0], eye[2]) < 90; if (!inside) glows();
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      B.use(this.sp, { uVP: vp, uEye: eye, uLight: light, uTime: c.time, uAlpha: 1, uFog: 0.0004 });
      gl.bindVertexArray(this.roof.v); gl.drawElements(gl.TRIANGLES, this.roof.n, this.roof.type, 0);
      gl.depthMask(true); gl.disable(gl.BLEND);
      this.cables.draw(vp, { col: [1, 1, 1], alpha: 0.25 + 0.5 * light });
      if (inside) glows();
    }
  }
  B.Stadium = Stadium; B.CAP = CAP;
})();
