/* Çekirdek: matematik, WebGL2 yardımcıları, çizgi/örnekleme araçları ve son işlem (çubuklu geçiş, parlama, gren) */
(function () {
  "use strict";
  const B = (window.BJK = window.BJK || {});

  /* ---------- matematik ---------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  };
  const M = {
    persp(fovDeg, aspect, n, f, sx = 0, sy = 0) {
      const t = 1 / Math.tan((fovDeg * Math.PI) / 360), o = new Float32Array(16);
      o[0] = t / aspect; o[5] = t; o[8] = -sx; o[9] = -sy;
      o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f);
      return o;
    },
    look(e, t, up = [0, 1, 0]) {
      const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
        -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
    },
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
      return o;
    },
    /* öteleme * Y dönüşü * X dönüşü * Z dönüşü * ölçek */
    trs(p, ry = 0, rx = 0, rz = 0, s = 1) {
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
      const r = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
        -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
        sy * cx, -sx, cy * cx];
      return new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, r[3] * s, r[4] * s, r[5] * s, 0,
        r[6] * s, r[7] * s, r[8] * s, 0, p[0], p[1], p[2], 1]);
    },
  };
  const Q = {
    axis(a, ang) { const s = Math.sin(ang / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(ang / 2)]; },
    mul: (a, b) => [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
    rot(q, v) {
      const u = [q[0], q[1], q[2]], t = V.mul(V.cross(u, v), 2);
      return V.add(V.add(v, V.mul(t, q[3])), V.cross(u, t));
    },
    /* y ekseni d, z ekseni n olacak şekilde */
    basis(d, n) {
      const y = V.norm(d); let x = V.norm(V.cross(y, n)); const z = V.cross(x, y);
      const m00 = x[0], m11 = y[1], m22 = z[2], tr = m00 + m11 + m22;
      let q;
      if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
      else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
      else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
      else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
      return q;
    },
    euler(yaw, pitch, roll) {
      return Q.mul(Q.mul(Q.axis([0, 1, 0], yaw), Q.axis([1, 0, 0], pitch)), Q.axis([0, 0, 1], roll));
    },
  };
  /* anahtar kareli eğri (Catmull-Rom) */
  function track(keys, p) {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1].t) i++;
    const k1 = keys[i], k2 = keys[i + 1], k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u0 = clamp((p - k1.t) / (k2.t - k1.t)), u = u0 * u0 * (3 - 2 * u0) * 0.5 + u0 * 0.5;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
    const o = {};
    for (const n in k1) if (n !== "t") o[n] = Array.isArray(k1[n]) ? k1[n].map((_, j) => cr(k0[n][j], k1[n][j], k2[n][j], k3[n][j])) : cr(k0[n], k1[n], k2[n], k3[n]);
    return o;
  }
  Object.assign(B, { clamp, lerp, smooth, rng, V, M, Q, track });

  /* ---------- WebGL yardımcıları ---------- */
  let gl;
  const H = "#version 300 es\nprecision highp float;\nprecision highp int;\n";
  B.glsl = {
    noise: `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`,
    quat: `
vec4 qm(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`,
  };
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, H + s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh); console.error(log + "\n" + (H + s).split("\n").map((l, i) => i + 1 + ": " + l).join("\n"));
        throw new Error("Shader: " + log);
      }
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Program: " + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i), name = a.name.replace("[0]", "");
      u[name] = { l: gl.getUniformLocation(p, a.name), t: a.type };
    }
    return { p, u };
  }
  function use(pr, vals) {
    gl.useProgram(pr.p);
    let unit = 0;
    for (const k in vals) {
      const u = pr.u[k]; if (!u) continue;
      const v = vals[k];
      switch (u.t) {
        case gl.FLOAT: gl.uniform1f(u.l, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, unit++); break;
      }
    }
  }
  function buffer(data, dynamic) {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b;
  }
  /* attrs: {konum: {buf|data, size, div, stride, off}} */
  function vao(attrs, index) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    for (const loc in attrs) {
      const a = attrs[loc];
      if (a.data) a.buf = buffer(a.data, a.dyn);
      gl.bindBuffer(gl.ARRAY_BUFFER, a.buf);
      gl.enableVertexAttribArray(+loc);
      gl.vertexAttribPointer(+loc, a.size, gl.FLOAT, false, (a.stride || 0) * 4, (a.off || 0) * 4);
      if (a.div) gl.vertexAttribDivisor(+loc, a.div);
    }
    let n = 0, type = gl.UNSIGNED_SHORT;
    if (index) {
      const big = index.length && index.reduce((m, x) => (x > m ? x : m), 0) > 65535;
      type = big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(index) : new Uint16Array(index), gl.STATIC_DRAW);
      n = index.length;
    }
    gl.bindVertexArray(null);
    return { v, n, type, attrs };
  }
  function canvasTex(cv, tex, opt = {}) {
    tex = tex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (opt.mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const e = gl.getExtension("EXT_texture_filter_anisotropic");
      if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, opt.near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  /* geometri üreticileri: {pos:[], nor:[], idx:[]} */
  const geo = {
    make: () => ({ pos: [], nor: [], idx: [] }),
    lathe(profile, seg = 12, g = geo.make()) {
      const base = g.pos.length / 3;
      for (let i = 0; i < profile.length; i++) {
        const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
        const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
        for (let j = 0; j <= seg; j++) {
          const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
          g.pos.push(profile[i][0] * c, profile[i][1], profile[i][0] * s);
          g.nor.push((dy / l) * c, -dr / l, (dy / l) * s);
        }
      }
      for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < seg; j++) {
        const a = base + i * (seg + 1) + j, b = a + seg + 1;
        g.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
      return g;
    },
    box(g = geo.make()) { /* 1x1x1, taban y=0 */
      const f = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]];
      for (const [n, u] of f) {
        const r = V.cross(u, n), b = g.pos.length / 3;
        for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const p = V.mul(V.add(V.add(n, V.mul(r, a)), V.mul(u, c)), 0.5);
          g.pos.push(p[0], p[1] + 0.5, p[2]); g.nor.push(...n);
        }
        g.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      return g;
    },
  };
  /* piksel kalınlıklı çizgi kümesi */
  let lineProg, lineQuad;
  class Lines {
    constructor() { this.d = []; }
    /* t0..t1: çizilme zamanı, w: piksel kalınlığı, c: ton */
    seg(a, b, t0 = 0, t1 = 0.001, w = 1, c = 1) { this.d.push(a[0], a[1], a[2], b[0], b[1], b[2], t0, t1, w, c); return this; }
    poly(pts, t0 = 0, t1 = 0.001, w = 1, c = 1, close = false) {
      const p = close ? pts.concat([pts[0]]) : pts, n = p.length - 1;
      for (let i = 0; i < n; i++) this.seg(p[i], p[i + 1], lerp(t0, t1, i / n), lerp(t0, t1, (i + 1) / n) + 1e-4, w, c);
      return this;
    }
    build() {
      const data = new Float32Array(this.d); this.n = data.length / 10; this.d = null;
      if (!lineProg) {
        lineProg = program(`
layout(location=0) in vec2 aV;layout(location=1) in vec3 aA;layout(location=2) in vec3 aB;layout(location=3) in vec4 aT;
uniform mat4 uVP;uniform vec2 uRes;uniform float uReveal,uWidth;out float vC;out float vS;
void main(){float k=clamp((uReveal-aT.x)/max(aT.y-aT.x,1e-4),0.,1.);vec3 e=mix(aA,aB,k);
 vec4 a=uVP*vec4(aA,1.),b=uVP*vec4(e,1.);float n=.2;vC=aT.w;vS=aV.y;
 if(k<=0.||(a.w<n&&b.w<n)){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(a.w<n)a=mix(a,b,(n-a.w)/(b.w-a.w));if(b.w<n)b=mix(b,a,(n-b.w)/(a.w-b.w));
 vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes+1e-5);vec4 p=mix(a,b,aV.x);
 p.xy+=vec2(-d.y,d.x)*aV.y*(aT.z*uWidth+1.)/uRes*p.w;gl_Position=p;}`,
        `in float vC;in float vS;uniform vec3 uCol;uniform float uAlpha;uniform float uW;out vec4 o;
void main(){o=vec4(uCol*vC,uAlpha*(1.-smoothstep(.55,1.,abs(vS))));}`);
        lineQuad = buffer(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]));
      }
      const buf = buffer(data);
      this.vao = vao({ 0: { buf: lineQuad, size: 2 }, 1: { buf, size: 3, div: 1, stride: 10 }, 2: { buf, size: 3, div: 1, stride: 10, off: 3 }, 3: { buf, size: 4, div: 1, stride: 10, off: 6 } });
      return this;
    }
    draw(vp, o) {
      use(lineProg, { uVP: vp, uRes: [B.gfx.w, B.gfx.h], uReveal: o.reveal ?? 9, uWidth: (o.width ?? 1) * B.gfx.dpr, uCol: o.col, uAlpha: o.alpha ?? 1 });
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, o.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(this.vao.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
  }
  Object.assign(B, { program, use, buffer, vao, canvasTex, geo, Lines });

  /* ---------- ekran ve son işlem ---------- */
  const FS = `out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
  class Gfx {
    constructor(canvas) {
      this.canvas = canvas;
      gl = this.gl = B.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("WebGL2 yok");
      this.empty = gl.createVertexArray();
      this.quality = 1; this.dpr = 1;
      this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      this.comp = program(FS, B.glsl.noise + `
in vec2 vUv;out vec4 o;uniform sampler2D uA,uB;uniform float uT,uN,uBloomA,uBloomB,uFade;
uniform vec3 uBand,uBgA,uBgB;uniform vec4 uScA,uScB;uniform float uTopA,uTopB;
/* yazı altını sakinleştiren perde: x,y bitiş sınırı, z yumuşaklık, w miktar; tp üst menü şeridi */
vec3 sc(vec3 c,vec3 bg,vec4 s,float tp){float m=s.w*(1.-smoothstep(s.x-s.z,s.x,vUv.x))*(1.-smoothstep(s.y-s.z,s.y,vUv.y));return mix(c,bg,max(m,tp*smoothstep(.84,.955,vUv.y)));}
void main(){
 vec3 a=vec3(0),b=vec3(0);
 if(uT<=0.){o=vec4(sc(texture(uA,vUv).rgb,uBgA,uScA,uTopA),uBloomA);return;}
 if(uT>=1.){o=vec4(sc(texture(uB,vUv).rgb,uBgB,uScB,uTopB),uBloomB);return;}
 if(uFade>.5){o=vec4(mix(sc(texture(uA,vUv).rgb,uBgA,uScA,uTopA),sc(texture(uB,vUv).rgb,uBgB,uScB,uTopB),uT),mix(uBloomA,uBloomB,uT));return;}
 float x=vUv.x*uN,id=floor(x),f=x-id,odd=mod(id,2.),dir=odd*2.-1.;
 float c=abs(id-odd+1.-uN*.5)/(uN*.5);
 float t=clamp((uT-c*.38)/.62,0.,1.);
 float lead=smoothstep(0.,.62,t),fol=smoothstep(.38,1.,t);
 float g=odd<.5?1.-f:f;
 float aa=fwidth(x);
 float kL=smoothstep(-aa,aa,lead*(1.+2.*aa)-aa-g),kF=smoothstep(-aa,aa,fol*(1.+2.*aa)-aa-g);
 vec2 ua=vec2(vUv.x,vUv.y+lead*.07*dir),ub=vec2(vUv.x,vUv.y-(1.-fol)*.07*dir);
 vec3 col=mix(sc(texture(uA,ua).rgb,uBgA,uScA,uTopA),uBand,kL);
 col=mix(col,sc(texture(uB,ub).rgb,uBgB,uScB,uTopB),kF);
 o=vec4(col,mix(uBloomA*(1.-kL),uBloomB,kF));}`);
      this.bright = program(FS, `in vec2 vUv;out vec4 o;uniform sampler2D uS;uniform vec2 uPx;
void main(){vec3 s=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec4 t=texture(uS,vUv+d*uPx);float l=max(t.r,max(t.g,t.b));s+=t.rgb*t.a*smoothstep(.42,1.,l);}o=vec4(s*.25,1.);}`);
      this.blur = program(FS, `in vec2 vUv;out vec4 o;uniform sampler2D uS;uniform vec2 uD;
void main(){vec3 s=texture(uS,vUv).rgb*.227;s+=(texture(uS,vUv+uD*1.3846).rgb+texture(uS,vUv-uD*1.3846).rgb)*.3162;s+=(texture(uS,vUv+uD*3.2308).rgb+texture(uS,vUv-uD*3.2308).rgb)*.0703;o=vec4(s,1.);}`);
      this.last = program(FS, B.glsl.noise + `in vec2 vUv;out vec4 o;uniform sampler2D uS,uB1,uB2;uniform float uTime,uGrain;
void main(){vec3 c=texture(uS,vUv).rgb+texture(uB1,vUv).rgb*.75+texture(uB2,vUv).rgb*.95;
 float n=h21(gl_FragCoord.xy+fract(uTime*7.)*311.)-.5;c+=n*uGrain*(.35+.65*(1.-abs(c.g*2.-1.)));o=vec4(c,1.);}`);
      this.resize(true);
    }
    tex(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h };
    }
    target(w, h) {
      const r = this.tex(w, h);
      r.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, r.ms);
      r.c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r.c);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r.c);
      r.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r.d);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r.d);
      return r;
    }
    free(r) { if (!r) return; gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); if (r.ms) { gl.deleteFramebuffer(r.ms); gl.deleteRenderbuffer(r.c); gl.deleteRenderbuffer(r.d); } }
    resize(force) {
      const cw = innerWidth, ch = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.75) * this.quality;
      const w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
      if (!force && w === this.w && h === this.h) return;
      this.w = w; this.h = h; this.cw = cw; this.ch = ch; this.dpr = dpr; this.aspect = w / h;
      this.canvas.width = w; this.canvas.height = h;
      ["A", "B", "C", "b1", "b1x", "b2", "b2x"].forEach((k) => this.free(this[k]));
      this.A = this.target(w, h); this.B = this.target(w, h); this.C = this.tex(w, h);
      const q = (n) => [Math.max(2, Math.ceil(w / n)), Math.max(2, Math.ceil(h / n))];
      this.b1 = this.tex(...q(4)); this.b1x = this.tex(...q(4)); this.b2 = this.tex(...q(14)); this.b2x = this.tex(...q(14));
    }
    begin(r, bg) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.ms); gl.viewport(0, 0, r.w, r.h);
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    end(r) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.f);
      gl.blitFramebuffer(0, 0, r.w, r.h, 0, 0, r.w, r.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    pass(pr, dst, vals) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
      use(pr, vals); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    present(a, b, t, time, fade) {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const n = Math.max(4, Math.round(this.aspect * 5) * 2);
      const inv = 1 - Math.round(a.bg[0]);
      this.pass(this.comp, this.C, { uA: this.A.t, uB: b ? this.B.t : this.A.t, uT: b ? t : 0, uN: n, uFade: fade ? 1 : 0, uBand: [inv * 0.95, inv * 0.95, inv * 0.95],
        uBgA: a.bg, uBgB: (b || a).bg, uScA: a.scrim || [0, 0, 0, 0], uScB: (b || a).scrim || [0, 0, 0, 0], uTopA: a.top || 0, uTopB: (b || a).top || 0, uBloomA: a.bloom || 0, uBloomB: (b || a).bloom || 0 });
      this.pass(this.bright, this.b1, { uS: this.C.t, uPx: [1 / this.w, 1 / this.h] });
      const bl = (x, y, k) => { this.pass(this.blur, y, { uS: x.t, uD: [k / x.w, 0] }); this.pass(this.blur, x, { uS: y.t, uD: [0, k / x.h] }); };
      bl(this.b1, this.b1x, 1); bl(this.b1, this.b1x, 1.6);
      this.pass(this.blur, this.b2, { uS: this.b1.t, uD: [1 / this.b2.w, 0] });
      bl(this.b2, this.b2x, 1.2); bl(this.b2, this.b2x, 2);
      this.pass(this.last, null, { uS: this.C.t, uB1: this.b1.t, uB2: this.b2.t, uTime: time, uGrain: 0.045 });
    }
  }
  B.Gfx = Gfx;
})();
