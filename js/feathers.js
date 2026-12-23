/* Tüy sahnesi: binlerce tüyden kurulan kartal, aynı tüylerle yazılan yıllar */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth, V, M, Q } = B;
  const D2R = Math.PI / 180;

  const VS = B.glsl.quat + `
layout(location=0) in vec2 aV;
layout(location=1) in vec4 aPA;layout(location=2) in vec4 aQA;layout(location=3) in vec4 aMA;
layout(location=4) in vec4 aPB;layout(location=5) in vec4 aQB;layout(location=6) in vec4 aMB;
layout(location=7) in vec4 aS;
uniform mat4 uVP;uniform vec4 uQA,uQB,uTA,uTB;uniform float uMix,uTime,uFlapA,uFlapB,uPhase,uGlide,uDriftA,uDriftB,uPush;
uniform vec3 uRO,uRD;
out vec2 vV;out vec3 vN,vW;flat out vec4 vI;
void flap(inout vec3 p,inout vec4 q,float amt){
 float s=sign(p.x),ax=abs(p.x);
 float amp=mix(.62,.05,uGlide);
 float f1=(amp*sin(uPhase)+mix(.10,.16,uGlide))*amt,f2=(amp*.75*sin(uPhase-1.15)-mix(.10,.06,uGlide))*amt;
 float a1=f1*smoothstep(.12,.7,ax)*s,a2=f2*smoothstep(1.9,2.8,ax)*s;
 vec2 o=vec2(.28*s,.12);float c=cos(a1),n=sin(a1);
 vec2 d=p.xy-o;p.xy=o+vec2(d.x*c-d.y*n,d.x*n+d.y*c);
 vec2 w=vec2(2.05*s,0.);float cf=cos(f1*s),nf=sin(f1*s);w=o+vec2(w.x*cf,w.x*nf);
 c=cos(a2);n=sin(a2);d=p.xy-w;p.xy=w+vec2(d.x*c-d.y*n,d.x*n+d.y*c);
 float h=(a1+a2)*.5;q=qm(vec4(0.,0.,sin(h),cos(h)),q);
}
void drift(inout vec3 p,inout vec4 q,float amt){
 float t=uTime*(.35+aS.x*.5);
 vec3 r=p;r.y=mod(p.y-t*.9+8.,16.)-8.;r.x+=sin(t*1.3+aS.y*40.)*.8;r.z+=cos(t*1.1+aS.z*40.)*.6;
 float a=sin(t*1.3+aS.y*40.)*.9;p=mix(p,r,amt);q=mix(q,qm(vec4(0.,0.,sin(a*.5),cos(a*.5)),q),amt);
}
void main(){
 vec3 pa=aPA.xyz,pb=aPB.xyz;vec4 qa=aQA,qb=aQB;
 if(uFlapA>0.)flap(pa,qa,uFlapA);if(uFlapB>0.)flap(pb,qb,uFlapB);
 if(uDriftA>0.)drift(pa,qa,uDriftA);if(uDriftB>0.)drift(pb,qb,uDriftB);
 qa=qm(uQA,qa);qb=qm(uQB,qb);
 pa=qr(uQA,pa)*uTA.w+uTA.xyz;pb=qr(uQB,pb)*uTB.w+uTB.xyz;
 float e=clamp((uMix-aS.x*.5)/.5,0.,1.);e=e*e*(3.-2.*e);
 float tb=sin(3.14159*e);
 vec3 p=mix(pa,pb,e);
 float sw=tb*(1.2+aS.y*1.6);float c=cos(sw),n=sin(sw);
 p.xz=mix(p.xz,vec2(p.x*c-p.z*n,p.x*n+p.z*c),.55);
 p+=tb*(aS.yzw-.5)*vec3(5.,4.,5.);p.y+=tb*sin(uTime*.7+aS.z*6.28)*.4;
 if(dot(qa,qb)<0.)qb=-qb;
 vec4 q=normalize(mix(qa,qb,e));
 float ta=tb*(aS.w*8.-4.);q=qm(q,vec4(0.,sin(ta*.5),0.,cos(ta*.5)));
 vec3 d=p-uRO;d-=uRD*dot(d,uRD);float dl=length(d)+1e-4,ps=exp(-dl*dl*1.1)*uPush;
 p+=d/dl*ps*.75+vec3(0,0,ps*.5);
 float tw=ps*(aS.z*3.-1.5);q=qm(q,vec4(sin(tw*.5),0.,0.,cos(tw*.5)));
 float len=mix(aPA.w*uTA.w,aPB.w*uTB.w,e),wid=mix(aMA.x*uTA.w,aMB.x*uTB.w,e);
 float tone=mix(aMA.y,aMB.y,e),flex=mix(aMA.z*uFlapA,aMB.z*uFlapB,e);
 float cv=.10+.10*tb*aS.y-flex*(mix(.26,.05,uGlide)*-cos(uPhase-1.5)+.10);
 vec3 l=vec3(aV.x*wid*.5,aV.y*len,-aV.y*aV.y*len*cv-abs(aV.x)*wid*.10);
 vec3 nn=normalize(vec3(aV.x*.42,2.*cv*aV.y,1.));
 vW=p+qr(q,l);vN=qr(q,nn);vV=aV;
 vI=vec4(aS.x*97.+aS.y*13.,tone,mix(aMA.w,aMB.w,e),len/max(wid,1e-3));
 gl_Position=uVP*vec4(vW,1.);
}`;
  const FS = B.glsl.noise + `
in vec2 vV;in vec3 vN,vW;flat in vec4 vI;out vec4 o;
uniform vec3 uEye,uKey,uRim;uniform float uAlb,uSpec,uRimA,uAmb;uniform float uFog;uniform vec3 uBg;
void main(){
 float y=vV.y,ax=abs(vV.x);
 float wc=pow(sin(3.14159*clamp(y*.86+.10,0.,1.)),.62);
 float wf=smoothstep(-.02,.16,y)*mix(1.,.66,smoothstep(.42,.64,y)*step(1.5,vI.z))*sqrt(max(0.,1.-pow(max(0.,(y-.84)/.16),2.)));
 float w=vI.z>.5?wf:wc;
 float b=y*vI.w-ax*.62;
 float s=h11(floor(b*13.)+vI.x+(vV.x>0.?53.:0.));
 w*=1.-step(.84,s)*.32*smoothstep(.25,.8,y);
 float aa=fwidth(ax)*1.2+1e-4,al=clamp((w-ax)/aa+.5,0.,1.);
 if(al<.05)discard;
 vec3 v=normalize(uEye-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 float fr=b*62.,fw=fwidth(fr),br=(sin(fr)*.5)*(1.-smoothstep(1.2,3.,fw));
 n=normalize(n+vec3(br*.16*sign(vV.x),br*.10,0.));
 float dif=clamp((dot(n,uKey)+.25)/1.25,0.,1.);dif*=dif;
 vec3 h=normalize(uKey+v);float sp=pow(max(dot(n,h),0.),34.);
 float rm=pow(1.-abs(dot(n,v)),2.2)*(.25+.75*clamp(dot(n,uRim)+.2,0.,1.));
 float back=clamp(dot(-n,uRim),0.,1.);
 float ao=mix(.22,1.,smoothstep(0.,.8,y));
 float rh=1.-smoothstep(.02,.06,ax);
 float alb=uAlb*vI.y*(1.+br*.18)*(1.-.28*rh*step(.3,uAlb)+.6*rh*step(uAlb,.3));
 float c=alb*(uAmb+dif*1.05+back*.15)*ao+sp*uSpec*ao+rm*uRimA*ao;
 float fog=clamp((length(uEye-vW)-13.)*uFog,0.,1.);
 o=vec4(mix(vec3(c),uBg,fog),al);
}`;
  const HVS = B.glsl.quat + `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aC;
uniform mat4 uVP;uniform vec4 uQ,uT;uniform float uK;out vec3 vN,vW;out float vC;
void main(){vec3 c=vec3(0.,.12,1.75);vW=qr(uQ,mix(c,aP,uK))*uT.w+uT.xyz;vN=qr(uQ,aN);vC=aC;gl_Position=uVP*vec4(vW,1.);}`;
  const HFS = `in vec3 vN,vW;in float vC;out vec4 o;uniform vec3 uEye,uKey,uRim;uniform float uInv;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;
 float d=clamp(dot(n,uKey)*.6+.4,0.,1.),s=pow(max(dot(n,normalize(uKey+v)),0.),60.),r=pow(1.-abs(dot(n,v)),3.);
 float a=vC>.5?mix(.62,.30,uInv):.02;o=vec4(vec3(a*d+s*.9+r*.25*vC),1.);}`;

  /* ---- kartalın anatomisi ---- */
  const pw = (pts, x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
  const LEAD = [[0.1, 0.42], [0.8, 0.82], [1.5, 1.0], [2.15, 0.98], [2.6, 0.82], [3.0, 0.55], [3.4, 0.2]];
  const ANG = [[0.1, -8], [2.1, 12], [2.5, 28], [3.4, 80]];
  const CHORD = [[0.1, 1.1], [2.1, 0.98], [3.4, 0.42]];
  const RAD = [[-1.55, 0.08], [-1.2, 0.22], [-0.7, 0.38], [-0.1, 0.49], [0.45, 0.47], [0.85, 0.36], [1.1, 0.27], [1.3, 0.245], [1.5, 0.26], [1.68, 0.235], [1.82, 0.17], [1.92, 0.09]];
  const CY = [[-1.55, 0], [0.4, 0], [1.1, 0.07], [1.6, 0.13], [1.92, 0.1]];
  const BLEN = [[-1.5, 0.5], [0.2, 0.4], [0.9, 0.3], [1.3, 0.17], [1.6, 0.11], [1.9, 0.06]];

  function shape(n) { return { P: new Float32Array(n * 4), Q: new Float32Array(n * 4), M: new Float32Array(n * 4), n }; }
  function put(s, i, p, len, q, w, tone, flex, type) { s.P.set([p[0], p[1], p[2], len], i * 4); s.Q.set(q, i * 4); s.M.set([w, tone, flex, type], i * 4); }

  function eagle(N) {
    const r = B.rng(1903), s = shape(N); let i = 0;
    const add = (...a) => { if (i < N) put(s, i++, ...a); };
    for (const sd of [1, -1]) {
      const lens = [1.7, 1.82, 1.98, 2.14, 2.28, 2.38, 2.42, 2.36, 2.16, 1.8];
      for (let k = 0; k < 10; k++) { /* el uçları */
        const x = lerp(2.2, 3.3, k / 9), a = lerp(15, 86, Math.pow(k / 9, 0.92)) * D2R, z = pw(LEAD, x) - lerp(0.62, 0.1, k / 9);
        add([x * sd, 0.012 * k - 0.05, z], lens[k], Q.basis([Math.sin(a) * sd, 0.02, -Math.cos(a)], [0, 1, 0]), 0.44, 0.92 + r() * 0.12, 1, 2);
      }
      for (let k = 0; k < 14; k++) { /* kol telekleri */
        const x = lerp(0.32, 2.16, k / 13), a = pw(ANG, x) * D2R;
        add([x * sd, -0.05 - 0.004 * k, pw(LEAD, x) - 0.78], lerp(1.25, 1.52, k / 13), Q.basis([Math.sin(a) * sd, -0.03, -Math.cos(a)], [0, 1, 0]), 0.36, 0.86 + r() * 0.14, 0.45, 1);
      }
      for (const up of [1, -1]) for (let row = 0; row < 9; row++) { /* örtü tüyleri */
        const f = row / 8, len = lerp(0.2, 0.78, Math.pow(f, 1.1)), step = len * 0.2;
        for (let x = 0.14 + r() * step; x < 3.42; x += step * (0.8 + r() * 0.4)) {
          const a = (pw(ANG, x) + (r() - 0.5) * 9) * D2R, z = pw(LEAD, x) - pw(CHORD, x) * f * 0.78 + (r() - 0.5) * 0.04;
          const th = (0.13 * Math.pow(1 - f, 0.7) + 0.012) * lerp(1, 0.5, x / 3.4);
          const fw = Math.max(0, 1 - row / 2.4) * 0.95;
          add([x * sd, th * up + (r() - 0.5) * 0.012 - 0.02, z], len * (x > 2.6 ? 0.82 : 1), Q.basis([Math.sin(a) * sd, up * -0.05, -Math.cos(a)], [0, up, fw]), len * 0.44, 0.74 + r() * 0.3, 0.12 * f, 0);
        }
      }
      for (let k = 0; k < 90; k++) { /* omuz */
        const x = 0.12 + r() * 0.62, z = lerp(0.75, -0.75, r());
        add([x * sd, 0.33 - x * 0.34 + r() * 0.03, z], 0.46, Q.basis([0.12 * sd, -0.12, -1], [0.45 * sd, 1, 0]), 0.2, 0.75 + r() * 0.3, 0, 0);
      }
    }
    for (let k = 0; k < 12; k++) { /* kuyruk */
      const f = k / 11 - 0.5, a = f * 62 * D2R;
      add([f * 0.36, 0.02 - Math.abs(f) * 0.07 + (k % 2) * 0.008, -1.2], 1.55 - Math.abs(f) * 0.25, Q.basis([Math.sin(a), 0, -Math.cos(a)], [0, 1, 0]), 0.42, 0.95 + r() * 0.1, 0.25, 1);
    }
    for (let k = 0; k < 90; k++) {
      const f = r() - 0.5, up = k % 2 ? 1 : -1, a = f * 40 * D2R;
      add([f * 0.4, up * 0.1, -1.0 - r() * 0.35], 0.55, Q.basis([Math.sin(a), -0.04 * up, -Math.cos(a)], [0, up, 0]), 0.2, 0.8 + r() * 0.25, 0, 0);
    }
    const left = N - i;
    for (let k = 0; k < left; k++) { /* gövde, boyun, baş */
      const u = (k + r()) / left, z = lerp(-1.5, 1.9, Math.pow(u, 0.72)), t = r() * Math.PI * 2;
      const R = pw(RAD, z), dR = (pw(RAD, z + 0.05) - pw(RAD, z - 0.05)) / 0.1, len = pw(BLEN, z) * (0.85 + r() * 0.3);
      const nx = Math.cos(t), ny = Math.sin(t), n0 = V.norm([nx, ny, -dR]);
      const d = V.norm([nx * (-dR + 0.10) + (r() - 0.5) * 0.24, ny * (-dR + 0.10) + (r() - 0.5) * 0.24, -1]);
      add([nx * R * 0.98, ny * R * 0.9 + pw(CY, z), z + len * 0.4], len, Q.basis(d, n0), len * 0.46, 0.72 + r() * 0.34, 0, 0);
    }
    return s;
  }
  function digits(text, N, seed) {
    const r = B.rng(seed), s = shape(N), W = 1200, H = 520, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '900 420px "Anybody", "Arial Black", Impact, sans-serif';
    const tw = c.measureText(text).width, k = Math.min(1, (W - 40) / tw); c.translate(W / 2, H / 2 + 14); c.scale(k, 1); c.fillText(text, 0, 0);
    const px = c.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 128) pts.push(x, y);
    const S = 1 / 118, cnt = pts.length / 2;
    for (let i = 0; i < N; i++) {
      const j = Math.floor(r() * cnt), x = (pts[j * 2] + r() * 2 - W / 2) * S, y = -(pts[j * 2 + 1] + r() * 2 - H / 2) * S;
      const a = -Math.PI / 2 + Math.sin(x * 1.3 + seed) * 0.75 + Math.cos(y * 1.7 + x) * 0.55 + (r() - 0.5) * 0.5;
      const len = 0.2 + r() * 0.16, d = [Math.cos(a), Math.sin(a), 0.16 + r() * 0.25];
      put(s, i, [x - d[0] * len * 0.5, y - d[1] * len * 0.5, (r() - 0.5) * 0.42], len, Q.basis(d, [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7 + 0.2, 1]), len * 0.42, 0.7 + r() * 0.4, 0, 0);
    }
    return s;
  }
  function scatter(N) {
    const r = B.rng(7), s = shape(N);
    for (let i = 0; i < N; i++) {
      const far = i % 9 ? 2.4 : 1, q = Q.euler(r() * 6.28, r() * 6.28, r() * 6.28);
      put(s, i, [(r() - 0.5) * 22 * far, (r() - 0.5) * 16, (r() - 0.5) * 12 - (far > 1 ? 16 : 0)], 0.25 + r() * 0.4, q, 0.09 + r() * 0.1, 0.6 + r() * 0.4, 0, 0);
    }
    return s;
  }
  function hardParts() {
    const pos = [], nor = [], col = [], idx = [], g = B.geo;
    /* gaga: kıvrık eksen boyunca daralan halkalar */
    const rings = 14, seg = 12;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, z = 1.76 + 0.37 * Math.sin(t * 1.85), y = 0.135 + 0.045 * Math.sin(t * 2.4) - Math.pow(t, 2.4) * 0.21;
      const rx = 0.108 * Math.pow(1 - t, 0.7) + 0.004, ry = 0.135 * Math.pow(1 - t, 0.55) + 0.004, a = t * t * 1.5;
      for (let j = 0; j <= seg; j++) {
        const w = (j / seg) * 6.2832, cx = Math.cos(w), sy = Math.sin(w);
        pos.push(cx * rx, y + sy * ry * Math.cos(a), z + sy * ry * Math.sin(a)); nor.push(cx, sy * Math.cos(a), sy * Math.sin(a) + 0.2); col.push(1);
        if (i < rings && j < seg) { const b = i * (seg + 1) + j; idx.push(b, b + seg + 1, b + 1, b + 1, b + seg + 1, b + seg + 2); }
      }
    }
    for (const sd of [1, -1]) {
      const m = g.make(), pr = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 8; pr.push([Math.cos(a) * 0.052, Math.sin(a) * 0.052]); }
      g.lathe(pr, 12, m); const b = pos.length / 3;
      for (let i = 0; i < m.pos.length; i += 3) { pos.push(m.pos[i] + 0.182 * sd, m.pos[i + 1] + 0.2, m.pos[i + 2] + 1.72); nor.push(m.nor[i], m.nor[i + 1], m.nor[i + 2]); col.push(0); }
      m.idx.forEach((k) => idx.push(b + k));
    }
    return B.vao({ 0: { data: new Float32Array(pos), size: 3 }, 1: { data: new Float32Array(nor), size: 3 }, 2: { data: new Float32Array(col), size: 1 } }, idx);
  }

  class Feathers {
    constructor(N) {
      const gl = (this.gl = B.gl); this.N = N;
      this.pr = B.program(VS, FS); this.hp = B.program(HVS, HFS); this.hard = hardParts();
      const q = [], seg = 6; for (let i = 0; i <= seg; i++) q.push(-1, i / seg, 0, i / seg, 1, i / seg);
      this.quad = B.buffer(new Float32Array(q)); this.idx = [];
      for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; this.idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
      const r = B.rng(5), sd = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sd[i] = r();
      this.seed = B.buffer(sd); this.shapes = {}; this.vaos = {};
      this.add("eagle", eagle(N)); this.add("scatter", scatter(N));
      for (const y of ["1903", "1992", "2003", "2021"]) this.add(y, digits(y, N, +y));
    }
    add(k, s) { this.shapes[k] = { P: B.buffer(s.P), Q: B.buffer(s.Q), M: B.buffer(s.M) }; }
    vao(a, b) {
      const k = a + b; if (this.vaos[k]) return this.vaos[k];
      const A = this.shapes[a], C = this.shapes[b];
      return (this.vaos[k] = B.vao({ 0: { buf: this.quad, size: 2 }, 1: { buf: A.P, size: 4, div: 1 }, 2: { buf: A.Q, size: 4, div: 1 }, 3: { buf: A.M, size: 4, div: 1 },
        4: { buf: C.P, size: 4, div: 1 }, 5: { buf: C.Q, size: 4, div: 1 }, 6: { buf: C.M, size: 4, div: 1 }, 7: { buf: this.seed, size: 4, div: 1 } }, this.idx));
    }
    /* a,b: {shape, q, pos, scale, flap, drift} */
    draw(a, b, mix, c) {
      const gl = this.gl, dark = c.bg[0] < 0.5, eye = [0, 0, 13];
      const vp = M.mul(M.persp(34, c.aspect, 0.5, 90), M.look(eye, [0, 0, 0]));
      const th = Math.tan(17 * D2R), rd = V.norm([c.mx * th * c.aspect, c.my * th, -1]);
      const cyc = c.time * 0.16, glide = c.glide ?? smooth(0.35, 0.6, Math.sin(cyc * 6.28) * 0.5 + 0.5);
      const phase = c.time * 5.2, key = V.norm(dark ? [0.45, 0.75, 0.6] : [-0.4, 0.85, 0.45]), rim = V.norm(dark ? [-0.6, 0.35, -0.75] : [0.6, 0.5, -0.6]);
      const T = (o) => [o.pos[0], o.pos[1], o.pos[2], o.scale];
      B.use(this.pr, { uVP: vp, uQA: a.q, uQB: b.q, uTA: T(a), uTB: T(b), uMix: mix, uTime: c.time, uFlapA: a.flap || 0, uFlapB: b.flap || 0, uDriftA: a.drift || 0, uDriftB: b.drift || 0,
        uPhase: phase, uGlide: glide, uRO: eye, uRD: rd, uPush: c.push || 0, uEye: eye, uKey: key, uRim: rim, uBg: c.bg, uFog: 0.045,
        uAlb: dark ? 0.72 : 0.055, uSpec: dark ? 0.26 : 0.5, uRimA: dark ? 0.42 : 0.2, uAmb: dark ? 0.1 : 0.35 });
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      const v = this.vao(a.shape, b.shape); gl.bindVertexArray(v.v); gl.drawElementsInstanced(gl.TRIANGLES, v.n, v.type, 0, this.N);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      const e = a.shape === "eagle" ? [a, 1 - smooth(0.05, 0.5, mix)] : b.shape === "eagle" ? [b, smooth(0.6, 1, mix)] : null;
      if (e && e[1] > 0.01) {
        B.use(this.hp, { uVP: vp, uQ: e[0].q, uT: T(e[0]), uK: e[1], uEye: eye, uKey: key, uRim: rim, uInv: dark ? 0 : 1 });
        gl.bindVertexArray(this.hard.v); gl.drawElements(gl.TRIANGLES, this.hard.n, this.hard.type, 0);
      }
    }
  }

  /* ---- sahne duruşları ---- */
  const fit = (c, w) => Math.min(1, (2 * 13 * Math.tan(17 * D2R) * c.aspect) / w);
  const POSE = {
    hero(p, c) {
      const i = 1 - Math.pow(1 - clamp(c.intro), 3), k = fit(c, 11.5) * (c.portrait ? 1.45 : 1), s = Math.sin(c.time * 0.7);
      return { shape: "eagle", flap: 1, scale: k * lerp(1, 1.25, p),
        q: Q.euler(-0.42 + c.mx * 0.35 + s * 0.04, lerp(0.15, 0.78, i) - c.my * 0.22 - p * 0.3, 0.2 - c.mx * 0.28 + (1 - i) * 1.4 + p * 0.35),
        pos: [lerp(9, 0.25, i) + c.mx * 0.5, lerp(5, c.portrait ? 1.1 : 0.75, i) + s * 0.12 + c.my * 0.25, lerp(-55, 0, i) + p * 2] };
    },
    kara(p, c) {
      const k = fit(c, 10.5) * (c.portrait ? 1.25 : 0.94), s = Math.sin(c.time * 0.8);
      return { shape: "eagle", flap: 1, scale: k, q: Q.euler(0.85 + c.mx * 0.3 - p * 0.35, 0.62 - c.my * 0.2, -0.5 + s * 0.06 + p * 0.25),
        pos: [(c.portrait ? 0 : 1.9) + lerp(-0.9, 0.7, p), (c.portrait ? 1.5 : 0.55) + s * 0.12, 0] };
    },
    veda(p, c) {
      const k = fit(c, 11) * (c.portrait ? 1.3 : 0.95), s = Math.sin(c.time * 0.8), u = smooth(0.55, 1, p);
      return { shape: "eagle", flap: 1, scale: k, q: Q.euler(0.25 + c.mx * 0.3, lerp(-0.85, 0.5, smooth(0, 0.7, p)) - c.my * 0.15, -0.12 + s * 0.05 - c.mx * 0.2),
        pos: [0.2, lerp(c.portrait ? 1.6 : 1.0, 1.5, p) + s * 0.12 + u * 0.4, lerp(0, 1.4, p)] };
    },
  };
  const yil = (y) => (p, c) => {
    const k = fit(c, 13.2) * (c.portrait ? 1.18 : 0.96);
    return { shape: y, flap: 0, scale: k, q: Q.euler(lerp(0.42, -0.42, p) + c.mx * 0.3, -0.08 - c.my * 0.18, 0), pos: [c.portrait ? 0 : 1.5, c.portrait ? 1.7 : 1.15, 0] };
  };
  for (const y of ["1903", "1992", "2003", "2021"]) POSE["y" + y] = yil(y);
  const SC = (drift = 1) => ({ shape: "scatter", flap: 0, drift, scale: 1, q: [0, 0, 0, 1], pos: [0, 0, 0] });

  /* bölüm: önceki tüylü bölümden gelirse biçim değiştirir, yoksa dağınık tüylerden kurulur */
  B.featherShot = (name, prev, opt = {}) => ({
    ...opt,
    render(c, st) {
      const F = B.feathers, me = POSE[name](st.p, c);
      if (prev && st.enter < 1) return F.draw(POSE[prev](1, c), me, st.enter, c);
      if (st.enter < 1) return F.draw(SC(1), me, smooth(0.15, 1, st.enter) * 0.96, c);
      if (st.exit > 0 && !opt.keep) return F.draw(me, SC(1), st.exit * 0.75, c);
      F.draw(me, SC(1), 0, c);
    },
  });
  B.Feathers = Feathers;
})();
