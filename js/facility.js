/* Nevzat Demir Tesisleri: beyaz kâğıtta çizilen maket, kaydırdıkça dönen güneş ve antrenman */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth, V, M } = B;
  const PITCH = [[-63, -60], [63, -60], [-63, 64], [63, 64]]; /* saha merkezleri (x,z) */
  const BUILD = [ /* x,z,en,boy,yükseklik */
    [-52, 2, 58, 15, 11], [-52, 2, 30, 9, 14.5], [8, 3, 26, 14, 7.5], [58, 2, 44, 14, 9.5], [58, 2, 18, 8, 12.5], [98, 4, 14, 18, 5], [-104, 3, 16, 14, 5.5]];

  const VS = `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aI;layout(location=3) in vec4 aJ;
uniform mat4 uVP;uniform vec3 uSun;uniform float uShadow,uGrow;out vec3 vN,vW;out float vT;
void main(){float g=clamp(uGrow*1.6-length(aI.xz)/260.,0.,1.);g=1.-pow(1.-g,3.);
 float c=cos(aJ.w),s=sin(aJ.w);vec3 p=aP*aJ.xyz;p.y*=g;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aI.xyz;
 vec3 n=aN/aJ.xyz;vN=normalize(vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c));vT=aI.w;
 if(uShadow>.5){p.xz-=uSun.xz/uSun.y*p.y;p.y=.06;}
 vW=p;gl_Position=uVP*vec4(p,1.);}`;
  const FS = `in vec3 vN,vW;in float vT;out vec4 o;uniform vec3 uSun,uEye;uniform float uShadow,uNight,uKind;
void main(){vec3 paper=vec3(mix(.955,.90,uNight));
 if(uShadow>.5){o=vec4(paper*mix(.82,.90,uNight),1.);return;}
 vec3 n=normalize(vN),v=normalize(uEye-vW);float d=dot(n,uSun);float c;
 if(uKind<.5){c=mix(.80,.985,smoothstep(-.1,.35,d));}
 else if(uKind<1.5){float r=1.-abs(dot(n,v));float a=fwidth(r)*1.4;c=mix(.985,.80,smoothstep(.35,-.15,d));
  float hat=sin((vW.y*3.4+vW.x*1.2)*3.);c=mix(c,.45,smoothstep(.0,-.55,d)*step(.2,hat)*.5);c=mix(c,.08,smoothstep(.70-a,.80+a,r));}
 else{float r=1.-abs(dot(n,v));c=vT<.5?.05+.2*max(d,0.):mix(.99,.10,smoothstep(.52,.68,r));}
 o=vec4(vec3(c)*mix(1.,.94,uNight),1.);}`;
  const GVS = `layout(location=0) in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
  const GFS = B.glsl.noise + `in vec3 vP;out vec4 o;uniform float uNight,uGrow;uniform vec4 uC[4];
void main(){float paper=mix(.955,.90,uNight);float c=paper;vec2 p=vP.xz;
 for(int i=0;i<4;i++){vec2 q=p-uC[i].xy;vec2 a=abs(q);if(a.x<56.&&a.y<37.5){float st=step(.5,fract((q.x+52.5)/10.5));float g=smoothstep(0.,1.,uGrow*2.2-float(i)*.25-(q.x+56.)/160.);c=mix(c,paper*mix(.905,.95,st),g);}}
 float d=length(p*vec2(1.,1.15))/270.;c=mix(c,paper,smoothstep(.8,1.,d));o=vec4(vec3(c),1.);}`;

  class Facility {
    constructor() {
      const gl = (this.gl = B.gl), g = B.geo;
      this.pr = B.program(VS, FS); this.gp = B.program(GVS, GFS);
      const G = 900; this.ground = B.vao({ 0: { data: new Float32Array([-G, 0, -G, G, 0, -G, -G, 0, G, G, 0, G]), size: 3 } });
      const inst = (geo, a, dyn) => {
        const buf = B.buffer(new Float32Array(a), dyn);
        const v = B.vao({ 0: { data: new Float32Array(geo.pos), size: 3 }, 1: { data: new Float32Array(geo.nor), size: 3 }, 2: { buf, size: 4, div: 1, stride: 8 }, 3: { buf, size: 4, div: 1, stride: 8, off: 4 } }, geo.idx);
        v.count = a.length / 8; v.buf = buf; return v;
      };
      this.boxes = inst(g.box(), BUILD.flatMap(([x, z, w, d, h]) => [x, 0, z, 0, w, h, d, 0]));
      /* ağaçlar: orman, tesisin çevresinde sıklaşır */
      const r = B.rng(145), T = [], sph = []; for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 7; sph.push([Math.cos(a), Math.sin(a) + 1]); }
      const clear = (x, z) => PITCH.some(([a, b]) => Math.abs(x - a) < 61 && Math.abs(z - b) < 43) || BUILD.some((b) => Math.abs(x - b[0]) < b[2] / 2 + 5 && Math.abs(z - b[1]) < b[3] / 2 + 5) || (Math.abs(z + 2 - 14) < 4 && Math.abs(x) < 130) || Math.abs(z - (128 + x * 0.12)) < 9;
      const n = B.lite ? 1100 : 2300;
      for (let k = 0; T.length < n * 8 && k < n * 9; k++) {
        const a = r() * 6.2832, d = Math.pow(r(), 0.62) * 285, x = Math.cos(a) * d * 1.12, z = Math.sin(a) * d * 0.98; if (clear(x, z)) continue;
        const inside = Math.abs(x) < 126 && Math.abs(z) < 108; if (inside && r() < 0.55) continue;
        const s = (inside ? 1.7 : 2.4) + r() * 2.2; T.push(x, 0, z, 1, s, s * (0.9 + r() * 0.8), s, r() * 6);
      }
      this.trees = inst(g.lathe(sph, B.lite ? 9 : 12), T);
      this.agents = new Float32Array(90 * 8); this.balls = new Float32Array(10 * 8);
      this.men = inst(g.lathe([[0.01, 0], [0.42, 0.02], [0.42, 1.15], [0.36, 1.35], [0.12, 1.42], [0.24, 1.55], [0.27, 1.72], [0.2, 1.9], [0.01, 1.98]], 9), this.agents, true);
      this.ball = inst(g.lathe([[0.01, 0], [0.3, 0.12], [0.42, 0.42], [0.3, 0.72], [0.01, 0.84]], 8), this.balls, true);
      this.lines();
    }
    lines() {
      const L = new B.Lines(), y = 0.12;
      PITCH.forEach(([cx, cz], i) => {
        const t = 0.05 + i * 0.08, P = (x, z) => [cx + x, y, cz + z], rect = (x0, z0, x1, z1, a, b, w = 0.7) => L.poly([P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)], a, b, w, 1, true);
        rect(-52.5, -34, 52.5, 34, t, t + 0.3, 1.1); L.seg(P(0, -34), P(0, 34), t + 0.2, t + 0.3, 0.7);
        const arc = (x, a0, a1, r, a, b) => { const q = []; for (let k = 0; k <= 40; k++) { const w = lerp(a0, a1, k / 40); q.push(P(x + Math.cos(w) * r, Math.sin(w) * r)); } L.poly(q, a, b, 0.7); };
        arc(0, 0, 6.2832, 9.15, t + 0.22, t + 0.42);
        for (const s of [-1, 1]) {
          rect(s * 52.5, -20.16, s * 36, 20.16, t + 0.25, t + 0.42); rect(s * 52.5, -9.16, s * 47, 9.16, t + 0.3, t + 0.42);
          const w = 0.926; arc(s * 41.5, s > 0 ? Math.PI - w : -w, s > 0 ? Math.PI + w : w, 9.15, t + 0.34, t + 0.44);
          const gp = [[s * 52.5, 0.1, -3.66], [s * 52.5, 2.6, -3.66], [s * 52.5, 2.6, 3.66], [s * 52.5, 0.1, 3.66]].map((q) => [cx + q[0], q[1], cz + q[2]]); L.poly(gp, t + 0.4, t + 0.5, 1.2);
          const bk = gp.map((q, k) => [q[0] + s * 2, k === 1 || k === 2 ? 1.9 : 0.1, q[2]]); L.poly(bk, t + 0.42, t + 0.5, 0.4); for (const k of [1, 2]) L.seg(gp[k], bk[k], t + 0.45, t + 0.5, 0.4);
        }
      });
      for (const [x, z, w, d, h] of BUILD) {
        const a = 0.32, e = 0.05, q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([p, r]) => [x + p + sgn(p) * e, z + r + sgn(r) * e]);
        L.poly(q.map((p) => [p[0], h + 0.05, p[1]]), a + 0.2, a + 0.45, 0.9, 1, true); q.forEach((p) => L.seg([p[0], 0, p[1]], [p[0], h + 0.05, p[1]], a, a + 0.25, 0.9));
        const fl = Math.floor(h / 3.4); for (let f = 1; f <= fl; f++) L.poly(q.map((p) => [p[0], (h * f) / (fl + 0.35), p[1]]), a + 0.3, a + 0.6, 0.25, 1, true);
        const nw = Math.floor(w / 4); for (let k = 1; k < nw; k++) for (const s of [0, 2]) { const px = x - w / 2 + (w * k) / nw, pz = q[s][1]; L.seg([px, 0, pz], [px, h, pz], a + 0.35, a + 0.6, 0.1); }
      }
      /* yol, eşyükselti eğrileri */
      for (const o of [-6, 0, 6]) { const q = []; for (let k = 0; k <= 30; k++) { const x = lerp(-420, 420, k / 30); q.push([x, 0.1, 128 + x * 0.12 + o]); } L.poly(q, 0.1, 0.7, o ? 0.9 : 0.2); }
      L.poly([[-128, 0.1, 9], [128, 0.1, 9]], 0.3, 0.6, 0.4); L.poly([[-128, 0.1, 15], [118, 0.1, 15], [128, 0.1, 40], [128, 0.1, 137]], 0.3, 0.7, 0.4);
      const r = B.rng(9); for (let c = 0; c < 9; c++) { const R = 236 + c * 24, q = [], a = r() * 6, b = r() * 6; for (let k = 0; k <= 120; k++) { const w = (k / 120) * 6.2832, m = R * (1 + 0.05 * Math.sin(w * 3 + a + c * 0.25) + 0.035 * Math.sin(w * 5 + b + c * 0.2)); q.push([Math.cos(w) * m * 1.25, 0.05, Math.sin(w) * m]); } L.poly(q, 0.05 + c * 0.05, 0.6 + c * 0.05, 0.1); }
      this.ink = L.build();
      function sgn(x) { return Math.sign(x); }
    }
    /* antrenman: her saha ayrı çalışma */
    train(t) {
      const A = this.agents, S = this.balls; let i = 0, b = 0; A.fill(0); S.fill(0);
      const man = (c, x, z, tone, hop = 0) => { if (i < 90) A.set([c[0] + x, hop, c[1] + z, tone, 1.55, 1.55, 1.55, 0], i++ * 8); };
      const ball = (c, x, z, h = 0) => { if (b < 10) S.set([c[0] + x, h, c[1] + z, 0, 1.3, 1.3, 1.3, 0], b++ * 8); };
      const hash = (k) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
      const hop = (k) => Math.abs(Math.sin(t * 9 + k * 1.7)) * 0.22;
      { /* 11'e 11 yerleşim */
        const c = PITCH[0], X = [[-46, 0], [-26, -22], [-30, -8], [-30, 8], [-26, 22], [-12, -7], [-10, 8], [8, -22], [6, 0], [8, 22], [20, 0]], Y = [[46, 0], [30, 20], [33, 7], [33, -7], [30, -20], [18, 20], [20, 6], [20, -6], [18, -20], [4, 7], [2, -8]];
        const T = 1.15, k = Math.floor(t / T), f = smooth(0, 0.72, (t / T) % 1), pick = (n) => 1 + Math.floor(hash(n) * 10), P = X[pick(k)], N = X[pick(k + 1)];
        const bx = lerp(P[0], N[0], f), bz = lerp(P[1], N[1], f);
        X.forEach((p, j) => man(c, p[0] + (j ? bx * 0.28 : 2) + Math.sin(t * 0.6 + j) * 1.2, p[1] + bz * 0.22 + Math.cos(t * 0.5 + j * 2) * 1.2, 0, hop(j)));
        Y.forEach((p, j) => man(c, p[0] + (j ? bx * 0.34 - 8 : -1), p[1] + bz * 0.36 + Math.sin(t * 0.7 + j * 1.3), 1, hop(j + 4)));
        ball(c, bx * 1.28, bz * 1.22, Math.sin(f * Math.PI) * 0.8);
      }
      for (const [ox, oz, sd] of [[-28, -12, 1], [2, 13, 2], [30, -12, 3]]) { /* rondo: 8'e 2 */
        const c = [PITCH[1][0] + ox, PITCH[1][1] + oz], T = 0.62, k = Math.floor(t / T + sd * 0.3), f = smooth(0, 0.85, (t / T + sd * 0.3) % 1);
        const at = (n) => { let a = 0; for (let q = 0; q <= 5; q++) a += 2 + Math.floor(hash(n - q + sd * 91) * 5); return a % 8; };
        const pos = (j) => [Math.cos((j / 8) * 6.2832) * 9.5, Math.sin((j / 8) * 6.2832) * 9.5], P = pos(at(k)), N = pos(at(k + 1)), bx = lerp(P[0], N[0], f), bz = lerp(P[1], N[1], f);
        for (let j = 0; j < 8; j++) { const p = pos(j); man(c, p[0] + Math.sin(t * 2 + j) * 0.3, p[1], 0, hop(j) * 0.6); }
        const L = [lerp(P[0], N[0], smooth(0, 1, f * 0.7)), lerp(P[1], N[1], smooth(0, 1, f * 0.7))]; man(c, L[0] * 0.5 + 1, L[1] * 0.5 + 1, 1, hop(1)); man(c, L[0] * 0.28 - 2, L[1] * 0.28 - 1.4, 1, hop(2)); ball(c, bx, bz);
      }
      { /* bitiricilik */
        const c = PITCH[2]; man(c, 50.5, Math.sin(t * 1.4) * 2.2, 1, hop(3));
        for (let j = 0; j < 7; j++) { const T = 7, u = ((t * 1.25 + j) % T) / T; let x, z; if (u < 0.2) { const f = u / 0.2; x = lerp(8, 35, f); z = lerp(-9, 0, f); } else if (u < 0.62) { const f = (u - 0.2) / 0.42; x = lerp(35, 6, f); z = lerp(0, 22, Math.sin(f * Math.PI) * 0.8) - f * 9; } else { x = lerp(6, 8, (u - 0.62) / 0.38); z = -9 - (1 - (u - 0.62) / 0.38) * 4; } man(c, x, z, 0, u < 0.62 ? hop(j) : 0); }
        const u = (t * 1.25) % 1, side = hash(Math.floor(t * 1.25)) > 0.5 ? 1 : -1; if (u < 0.55) ball(c, lerp(12, 33, u / 0.55), lerp(-8, 0, u / 0.55)); else { const f = (u - 0.55) / 0.3; ball(c, lerp(33, 53.8, clamp(f)), side * lerp(0, 2.9, clamp(f)), Math.sin(clamp(f) * 2) * 1.9); }
      }
      { /* akademi: slalom hatları */
        const c = PITCH[3]; for (let l = 0; l < 4; l++) for (let j = 0; j < 5; j++) { const u = (t * 0.13 + j / 5 + l * 0.07) % 1, go = u < 0.5, f = go ? u * 2 : 2 - u * 2; man(c, lerp(-34, 34, f), -21 + l * 14 + (go ? Math.sin(f * 40) * 1.7 : 4.6), l % 2, hop(j + l)); if (go && j === 0 && l < 3) ball(c, lerp(-34, 34, f) + 1.4, -21 + l * 14 + Math.sin(f * 40 + 0.5) * 1.7); }
      }
      this.men.count = i; this.ball.count = b;
      const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.men.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A); gl.bindBuffer(gl.ARRAY_BUFFER, this.ball.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S);
    }
    render(c, st) {
      const gl = this.gl, p = st.p, k = c.portrait; this.train(c.time);
      const cam = B.track([
        { t: 0, e: [-40, 330, 330], g: [0, 0, 10], f: 36 },
        { t: 0.24, e: [-190, 150, 150], g: [-20, 0, -5], f: 34 },
        { t: 0.48, e: [22, 38, 8], g: [62, 0, -62], f: 38 },
        { t: 0.57, e: [14, 44, 14], g: [60, 0, -62], f: 38 },
        { t: 0.65, e: [-10, 112, 118], g: [6, 0, 0], f: 38 },
        { t: 0.74, e: [-22, 38, 128], g: [-40, 0, 60], f: 38 },
        { t: 0.82, e: [-14, 42, 132], g: [-40, 0, 60], f: 38 },
        { t: 1, e: [150, 210, 260], g: [0, 0, 5], f: 38 },
      ], p);
      const eye = V.add(cam.e, [c.mx * 10, 0, c.my * -8]);
      const vp = M.mul(M.persp(cam.f * (k ? 1.4 : 1), c.aspect, 2, 2200, k ? 0 : 0.26, k ? 0.22 : 0.04), M.look(eye, cam.g));
      const day = lerp(0.12, 0.9, p), sun = V.norm([Math.cos(day * Math.PI) * 1.25, Math.max(0.24, Math.sin(day * Math.PI)), 0.42]);
      const grow = c.reduced ? 1 : clamp(st.enter * 0.35 + p * 5), night = smooth(0.82, 1, p);
      const U = { uVP: vp, uSun: sun, uEye: eye, uNight: night, uGrow: smooth(0.1, 1, grow) };
      gl.disable(gl.BLEND);
      gl.useProgram(this.gp.p); gl.uniform4fv(this.gp.u.uC.l, new Float32Array(PITCH.flatMap((q) => [q[0], q[1], 0, 0]))); B.use(this.gp, { uVP: vp, uNight: night, uGrow: grow });
      gl.depthMask(false); gl.bindVertexArray(this.ground.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
      const set = [[this.boxes, 0], [this.trees, 1], [this.men, 2], [this.ball, 2]];
      gl.depthMask(false); for (const [m, kd] of set) { B.use(this.pr, { ...U, uShadow: 1, uKind: kd, uGrow: kd === 2 ? 9 : U.uGrow }); gl.bindVertexArray(m.v); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, m.count); } gl.depthMask(true);
      this.ink.draw(vp, { col: [0.05, 0.05, 0.05], alpha: 0.9, reveal: grow * 1.1, width: k ? 0.8 : 1 });
      for (const [m, kd] of set) { B.use(this.pr, { ...U, uShadow: 0, uKind: kd, uGrow: kd === 2 ? 9 : U.uGrow }); gl.bindVertexArray(m.v); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, m.count); }
      this.ink.draw(vp, { col: [0.05, 0.05, 0.05], alpha: 0.9, reveal: grow * 1.1, width: k ? 0.8 : 1 });
    }
  }
  B.Facility = Facility;
})();
