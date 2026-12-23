/* Çubuklu forma: 3D kumaş, sırtında oyuncunun adı ve numarası; önce diziliş, sonra tek forma */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth, V, M } = B;
  const FONT = '"Anybody", "Arial Narrow", Impact, sans-serif';
  const STRIPE = 0.235;

  /* ---- kalıp ---- */
  const bez = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
  const NK = [0.31, 1.3];
  const TOP = [...bez(NK, [0.72, 1.24], [1.0, 1.06], 8), ...bez([1.0, 1.06], [1.3, 0.92], [1.62, 0.4], 8).slice(1)];
  const CUFF = [1.25, 0.12];
  const SIDE = [...bez(CUFF, [1.06, 0.36], [0.94, 0.5], 6), ...bez([0.94, 0.5], [0.9, -0.4], [0.985, -1.4], 12).slice(1)];
  const HEM = bez([0.985, -1.4], [0.5, -1.47], [0, -1.47], 8);
  function outline(neckY) {
    const neck = bez([0, neckY], [0.27, neckY], NK, 10), R = [...neck, ...TOP.slice(1), ...SIDE, ...HEM.slice(1)];
    const L = R.slice(1, -1).reverse().map((p) => [-p[0], p[1]]);
    return { poly: [...R, ...L], neck: [...neck.slice().reverse().map((p) => [-p[0], p[1]]), ...neck.slice(1)] };
  }
  const mir = (l) => l.map((p) => [-p[0], p[1]]);
  const CLOSED = [TOP, SIDE, mir(TOP), mir(SIDE)], CUFFS = [[TOP[TOP.length - 1], CUFF], mir([TOP[TOP.length - 1], CUFF])];
  function near(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)); return [a[0] + dx * t, a[1] + dy * t]; }
  function dist(p, line, close) { let d = 9, q = p; const n = line.length - (close ? 0 : 1); for (let i = 0; i < n; i++) { const c = near(p, line[i], line[(i + 1) % line.length]), e = Math.hypot(p[0] - c[0], p[1] - c[1]); if (e < d) { d = e; q = c; } } return [d, q]; }
  function inside(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g); };
  function folds(x, y, s) {
    const a = Math.abs(x), arm = Math.hypot(a - 0.92, y - 0.42);
    let z = 0.055 * Math.exp(-arm * 2.1) * Math.sin(arm * 17 + Math.atan2(y - 0.42, a - 0.92) * 5 + s);
    z += 0.035 * smooth(-0.1, -1.4, y) * Math.sin(x * 10 + Math.sin(y * 2.2 + s) * 1.6 + s * 2);
    z += 0.05 * (vn(x * 2.6 + s * 7, y * 1.7 - x * 1.3) - 0.5) + 0.02 * (vn(x * 7 + s, y * 4 + x * 3) - 0.5);
    return z;
  }
  function build(step) {
    const P = [], N = [], K = [], I = [];
    for (const side of [1, -1]) {
      const { poly, neck } = outline(side > 0 ? 0.98 : 1.2), nx = Math.ceil(3.3 / step), ny = Math.ceil(2.85 / step), map = new Int32Array((nx + 1) * (ny + 1)).fill(-1), base = P.length / 3;
      const ins = new Uint8Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) ins[j * (nx + 1) + i] = inside([-1.65 + i * step, -1.5 + j * step], poly) ? 1 : 0;
      const vert = (i, j) => {
        const k = j * (nx + 1) + i; if (map[k] >= 0) return map[k];
        let p = [-1.65 + i * step, -1.5 + j * step]; if (!ins[k]) p = dist(p, poly, true)[1];
        const d = Math.min(...CLOSED.map((l) => dist(p, l)[0])), q = 1 - clamp(d / 0.62), t = (side > 0 ? 0.36 : 0.31) * Math.sqrt(Math.max(0, 1 - q * q));
        const w = clamp(d / 0.16), z = side * (t + folds(p[0], p[1], side) * w);
        P.push(p[0], p[1], z); K.push(side, dist(p, neck)[0], Math.min(dist(p, CUFFS[0])[0], dist(p, CUFFS[1])[0]), Math.abs(p[1] + 1.44));
        return (map[k] = P.length / 3 - 1);
      };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i; if (!(ins[a] | ins[a + 1] | ins[a + nx + 1] | ins[a + nx + 2])) continue;
        const v = [vert(i, j), vert(i + 1, j), vert(i, j + 1), vert(i + 1, j + 1)];
        if (side > 0) I.push(v[0], v[1], v[2], v[1], v[3], v[2]); else I.push(v[0], v[2], v[1], v[1], v[2], v[3]);
      }
    }
    const acc = new Float32Array(P.length);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], A = [P[a], P[a + 1], P[a + 2]], n = V.cross(V.sub([P[b], P[b + 1], P[b + 2]], A), V.sub([P[c], P[c + 1], P[c + 2]], A)); for (const k of [a, b, c]) { acc[k] += n[0]; acc[k + 1] += n[1]; acc[k + 2] += n[2]; } }
    for (let i = 0; i < acc.length; i += 3) N.push(...V.norm([acc[i], acc[i + 1], acc[i + 2]]));
    return B.vao({ 0: { data: new Float32Array(P), size: 3 }, 1: { data: new Float32Array(N), size: 3 }, 2: { data: new Float32Array(K), size: 4 } }, I);
  }

  /* ---- baskı ---- */
  function print(o, size) {
    const cv = document.createElement("canvas"); cv.width = cv.height = size; const c = cv.getContext("2d"), S = size / 3.4, X = (x) => (x + 1.7) * S, Y = (y) => size - (y + 1.7) * S;
    c.fillStyle = "#0b0b0b"; c.fillRect(0, 0, size, size); c.fillStyle = "#f1f1f1";
    for (let k = -8; k <= 8; k++) if (k % 2 !== 0) c.fillRect(X((k - 0.5) * STRIPE), 0, STRIPE * S, size);
    for (const sd of [1, -1]) { /* kollar: kol ekseni boyunca çubuk */
      c.save(); c.beginPath(); [[1.0, 1.09], [1.75, 0.45], [1.22, -0.05], [0.93, 0.5]].forEach((p, i) => c[i ? "lineTo" : "moveTo"](X(p[0] * sd), Y(p[1]))); c.closePath(); c.clip();
      c.fillStyle = "#0b0b0b"; c.fillRect(0, 0, size, size); c.translate(X(1.0 * sd), Y(0.8)); c.rotate(sd * 0.86); c.fillStyle = "#f1f1f1"; for (let k = -4; k <= 4; k++) if (k % 2 !== 0) c.fillRect(-size, (k - 0.5) * STRIPE * S * 0.9, size * 2, STRIPE * S * 0.9); c.restore();
    }
    c.textAlign = "center";
    if (o && o.no != null) {
      c.fillStyle = "#0b0b0b"; c.fillRect(X(-1.5 * STRIPE - 0.235), Y(0.98), (3 * STRIPE + 0.47) * S, 1.82 * S);
      c.fillStyle = "#f6f6f6"; c.textBaseline = "alphabetic"; c.save(); c.font = `800 ${0.27 * S}px ${FONT}`; const w = c.measureText(o.sirt).width, mx = 1.02 * S; c.translate(X(0), Y(0.6)); c.scale(Math.min(1, mx / w), 1); c.fillText(o.sirt, 0, 0); c.restore();
      c.save(); c.font = `900 ${1.28 * S}px ${FONT}`; const m = c.measureText(String(o.no)), h = m.actualBoundingBoxAscent || S; c.translate(X(0), Y(-0.62)); c.scale(Math.min(1, (0.98 * S) / m.width), (1.06 * S) / h); c.fillText(String(o.no), 0, 0); c.restore();
    } else if (o) { c.fillStyle = "#0b0b0b"; c.fillRect(X(0.5 * STRIPE), Y(0.72), STRIPE * S, 0.3 * S); c.fillStyle = "#f1f1f1"; c.font = `900 ${0.22 * S}px ${FONT}`; c.textBaseline = "middle"; c.fillText("1903", X(STRIPE), Y(0.57), STRIPE * S * 0.86); }
    return B.canvasTex(cv, null, { mip: true });
  }

  const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aK;uniform mat4 uVP,uM;uniform float uTime,uWind;out vec3 vN,vW,vO;out vec4 vK;
void main(){vec3 p=aP;float h=smoothstep(.9,-1.4,p.y),a=smoothstep(.9,1.6,abs(p.x))*.6;float w=(h*h+a)*uWind;
 float ph=p.x*2.4+p.y*1.6-uTime*2.3;p.z+=w*.085*sin(ph)+w*.04*sin(p.x*6.-uTime*3.1+p.y*2.);p.x+=w*.035*sin(uTime*1.3+p.y*1.5);
 vec3 n=aN;n.x-=w*.085*2.4*cos(ph)*sign(aK.x)*.8;vO=aP;vW=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*n;vK=aK;gl_Position=uVP*vec4(vW,1.);}`;
  const FS = `in vec3 vN,vW,vO;in vec4 vK;out vec4 o;uniform sampler2D uFront,uBack;uniform vec3 uEye;uniform float uDim;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float inn=step(dot(n,v),0.);if(inn>.5)n=-n;
 vec2 uv=(vec2(vO.x*vK.x,vO.y)+1.7)/3.4;vec3 t=vK.x>0.?texture(uFront,uv).rgb:texture(uBack,uv).rgb;
 float s=t.r;float col=1.-smoothstep(.055,.062,vK.y),cuf=1.-smoothstep(.07,.077,vK.z);s=mix(s,.05,max(col,cuf));
 float st=(1.-smoothstep(.004,.010,abs(vK.y-.075)))+(1.-smoothstep(.004,.010,abs(vK.w-.06)))+(1.-smoothstep(.004,.010,abs(vK.z-.095)));
 vec2 k=vO.xy*170.;float fw=max(fwidth(k.x),fwidth(k.y));float kn=(sin(k.x)*sin(k.y+sin(k.x*.5)*1.5))*(1.-smoothstep(.8,2.4,fw));
 vec3 K=normalize(vec3(.42,.62,.95)),R1=normalize(vec3(-.95,.35,-.35)),R2=normalize(vec3(.95,.1,-.45));
 float d=clamp(dot(n,K)*.85+.15,0.,1.);float fr=pow(1.-max(dot(n,v),0.),3.);
 float sp=pow(max(dot(n,normalize(K+v)),0.),18.);
 float alb=mix(.016,.86,s)*(1.+kn*.10);
 float c=alb*(.10+1.02*d*d)+sp*mix(.10,.05,s)*(1.+kn*.7)+fr*(.12+.75*clamp(dot(n,R1),0.,1.)+.75*clamp(dot(n,R2),0.,1.))*mix(.6,.8,s);
 c+=clamp(dot(n,R1),0.,1.)*mix(.035,.16,s)+clamp(dot(n,R2),0.,1.)*mix(.035,.16,s);
 c*=1.-.35*st*step(.3,s);c+=.03*st*step(s,.3);c*=mix(1.,.22,inn);o=vec4(vec3(c*uDim),1.);}`;
  const SPOT = [`out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,1.,1.);}`,
    `in vec2 vUv;out vec4 o;uniform vec2 uC;uniform float uA,uI;void main(){vec2 d=(vUv-uC)*vec2(uA,1.);float r=length(d);float c=.018+uI*(.17*exp(-r*r*5.5)+.05*exp(-r*2.2));o=vec4(vec3(c),1.);}`];

  class Jersey {
    constructor() {
      this.gl = B.gl; this.pr = B.program(VS, FS); this.spot = B.program(...SPOT); this.empty = this.gl.createVertexArray();
      this.hi = build(B.lite ? 0.032 : 0.02); this.lo = build(0.05); this.cache = {}; this.front = print({}, 1024);
      this.cur = this.next = 10; this.spin = 1; this.rot = 0; this.vel = 0; this.drag = false;
      const L = new B.Lines(), y = -1.75, w = 10.5, z0 = 8, z1 = -13; /* zemin çizgileri */
      L.poly([[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]], 0, 0.6, 1, 1, true).seg([-w, y, -2.5], [w, y, -2.5], 0.2, 0.7, 0.8);
      const q = []; for (let i = 0; i < 64; i++) q.push([Math.cos(i / 64 * 6.2832) * 2.8, y, -2.5 + Math.sin(i / 64 * 6.2832) * 2.8]); L.poly(q, 0.3, 0.8, 0.8, 1, true);
      for (const [z, s] of [[z0, -1], [z1, 1]]) { L.poly([[-5.4, y, z], [-5.4, y, z + s * 3.2], [5.4, y, z + s * 3.2], [5.4, y, z]], 0.3, 0.9, 0.8); }
      this.floor = L.build();
    }
    tex(no) { return this.cache[no] || (this.cache[no] = print(B.KADRO.find((k) => k.no === no), 1024)); }
    select(no, dir = 1) { if (no === this.next) return; if (this.spin < 0.5) this.next = no; else { this.cur = this.next; this.next = no; this.spin = 0; this.dir = dir; } this.tex(no); }
    draw(m, vp, eye, mesh, no, time, wind, dim) {
      const gl = this.gl; B.use(this.pr, { uVP: vp, uM: m, uTime: time, uWind: wind, uEye: eye, uDim: dim, uFront: this.front, uBack: this.tex(no) });
      gl.bindVertexArray(mesh.v); gl.drawElements(gl.TRIANGLES, mesh.n, mesh.type, 0);
    }
    render(c, st) {
      const gl = this.gl, k = c.portrait, s = smooth(0.2, 0.42, st.p), dt = c.dt;
      this.solo = s; this.spin = Math.min(1, this.spin + dt / 1.05);
      if (!this.drag) { this.vel *= Math.pow(0.03, dt); this.rot += this.vel * dt; const home = Math.round(this.rot / 6.2832) * 6.2832; this.rot += (home - this.rot) * (1 - Math.pow(0.25, dt)); }
      const e = this.spin, es = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2, shown = es < 0.5 ? this.cur : this.next;
      const sx = k ? 0 : lerp(0.32, 0.2, s), sy = k ? lerp(0.2, 0.43, s) : lerp(0.02, 0.12, s);
      gl.disable(gl.DEPTH_TEST); B.use(this.spot, { uC: [0.5 + sx * 0.5 * s, 0.52 + sy * 0.5], uA: c.aspect, uI: lerp(0.35, 1, s) }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
      const orbit = (1 - s) * (0.32 - st.p * 1.6) + c.mx * 0.06, far = k ? 1.75 : 1;
      const e0 = [Math.sin(orbit) * 20 * far, 7.2 * far + c.my * 0.5, Math.cos(orbit) * 20 * far - 2], e1 = [c.mx * 0.4, 0.15 + c.my * 0.3, k ? 14.6 : 8];
      const eye = V.lerp(e0, e1, s), tg = V.lerp([0, -0.6, -1.5], [0, -0.08, 0], s), vp = M.mul(M.persp(30, c.aspect, 0.3, 80, sx, sy), M.look(eye, tg));
      if (s < 1) this.floor.draw(vp, { col: [1, 1, 1], alpha: 0.4 * (1 - s), reveal: c.reduced ? 9 : st.enter + st.p * 4, width: 1 });
      B.DIZILIS.forEach(([no, x, z], i) => {
        const me = no === 10, f = me ? s : smooth(0, 1, clamp(s * 1.5 - i * 0.03)); if (!me && f >= 1) return;
        const land = c.reduced ? 1 : smooth(0, 1, clamp(st.enter * 1.6 + st.p * 6 - i * 0.09)), sw = Math.sin(c.time * 0.9 + i * 1.7) * 0.10;
        if (me) {
          const y = lerp((1 - land) * 9, 0, s) + Math.sin(c.time * 0.8) * 0.04, ang = Math.PI + sw * 0.9 + this.rot + es * Math.PI * 2 * (this.dir || 1) * (e < 1 ? 1 : 0) + s * (0.16 + c.mx * 0.25);
          this.draw(M.trs([lerp(x, 0, s), y, lerp(z, 0, s)], ang, s * c.my * 0.08, 0, lerp(0.98, 1.05, s)), vp, eye, this.hi, s > 0.02 ? shown : 10, c.time, 1, 1);
        } else {
          const out = f * f * 16; this.draw(M.trs([x + Math.sign(x || (i % 2 ? 1 : -1)) * out, (1 - land) * 9 + f * 3, z + out * 0.4], Math.PI + sw + f * 3, 0, f * 0.8, 0.98), vp, eye, this.lo, no, c.time + i * 3, 0.9, 1 - f * 0.6);
        }
      });
    }
  }
  B.Jersey = Jersey;
})();
