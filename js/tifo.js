/* Kapalı tribün: her koltukta bir karton, ziyaretçinin yazdığı koreografi ve bağırdıkça zıplayan tribün */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth, V, M, Q } = B;
  const VS = B.glsl.noise + `
layout(location=0) in vec2 aV;uniform mat4 uVP;uniform sampler2D uA,uB;uniform ivec2 uN;uniform float uFlip,uTime,uEn,uFlare,uIn;uniform vec2 uOrg;uniform vec3 uPtr;
out vec3 vC;out vec2 vQ;
void main(){int c=gl_InstanceID%uN.x,r=gl_InstanceID/uN.x;vec2 g=vec2(float(c)+.5,float(r)+.5)/vec2(uN);
 float s1=h21(vec2(c,r)),s2=h21(vec2(r,c)+7.3);
 float a=texelFetch(uA,ivec2(c,r),0).r,b=texelFetch(uB,ivec2(c,r),0).r;
 float d=length((g-uOrg)*vec2(1.6,.7));float e=clamp(uFlip*2.6-d*1.1-s1*.16,0.,1.);e=e*e*(3.-2.*e);
 float df=step(.12,abs(a-b));float ang=3.14159*e*df+(1.-df)*.7*sin(3.14159*e);
 float pw=exp(-pow(length((g-uPtr.xy)*vec2(2.4,1.))*5.5,2.))*uPtr.z;ang+=pw*1.15;
 float v=e<.5?a:b;
 float th=(g.x-.5)*1.62,R=62.+float(r)*.66;float gap=step(.5,1.)*0.;
 vec3 p=vec3(sin(th)*R,2.+float(r)*.50,-cos(th)*R);
 float jp=abs(sin(uTime*(5.+s2*1.6)+s1*6.28+g.x*9.))*uEn;float sway=sin(uTime*1.1+g.y*5.+g.x*3.)*.12*(1.-uEn);
 p.y+=jp*.62+pw*.7-(1.-smoothstep(s1*.6,s1*.6+.4,uIn))*1.4;p.x+=sway;
 vec2 q=aV*vec2(.225,.235);ang+=(s2-.5)*.22+jp*.35;
 vec3 rt=vec3(cos(th),0.,sin(th)),fw=vec3(-sin(th),0.,cos(th)),up=normalize(vec3(0.,1.,0.)+fw*.28);vec3 nn=cross(rt,up);
 vec3 w=p+rt*q.x+(up*cos(ang)+nn*sin(ang))*q.y;
 float lit=.50+.50*abs(cos(ang));float t=mix(.030,.90,v)*lit*(.84+.32*s2);t*=smoothstep(s1*.6,s1*.6+.4,uIn);
 t*=mix(.55,1.06,smoothstep(0.,.35,g.y))*(1.-.35*pow(abs(g.x-.5)*2.,2.));
 vec3 col=vec3(t);float fl=0.;for(int i=0;i<5;i++){vec2 f=vec2(.12+.19*float(i),.10+.10*float((i*3)%5)/4.);float k=length((g-f)*vec2(3.2,1.5));fl+=exp(-k*k*9.)*(.75+.25*sin(uTime*(11.+float(i)*3.)));}
 col+=uFlare*fl*vec3(1.05,.07,.05)*(.16+t);
 vC=col;vQ=aV;gl_Position=uVP*vec4(w,1.);}`;
  const FS = `in vec3 vC;in vec2 vQ;out vec4 o;void main(){vec2 a=abs(vQ);float e=smoothstep(1.,.86,max(a.x,a.y));o=vec4(vC*(.72+.28*e),1.);}`;
  const SV = `layout(location=0) in vec2 aV;uniform mat4 uVP;uniform vec3 uP,uR,uU;uniform vec2 uS;out vec2 vV;void main(){vV=aV;gl_Position=uVP*vec4(uP+uR*aV.x*uS.x+uU*aV.y*uS.y,1.);}`;
  const SF = B.glsl.noise + `in vec2 vV;out vec4 o;uniform float uTime,uA,uK;void main(){vec2 p=vV;float r=length(p*vec2(1.,.9)+vec2(0.,.35));
 float n=fbm(p*2.2+vec2(uK*9.,-uTime*.55))*1.3;float s=smoothstep(1.,.0,r)*smoothstep(.25,.95,n+.28*(1.-r));
 float core=exp(-dot(p-vec2(0.,-.62),p-vec2(0.,-.62))*160.)*(.8+.2*sin(uTime*31.+uK*7.));
 vec3 c=vec3(.95,.10,.06)*s*.34*(1.2-p.y*.5)+vec3(1.,.82,.74)*core*1.6+vec3(1.,.12,.08)*exp(-dot(p-vec2(0.,-.62),p-vec2(0.,-.62))*9.)*.32;o=vec4(c*uA,1.);}`;

  class Tifo {
    constructor() {
      const gl = (this.gl = B.gl); this.C = B.lite ? 200 : 216; this.R = B.lite ? 78 : 86;
      this.pr = B.program(VS, FS); this.sm = B.program(SV, SF);
      this.quad = B.vao({ 0: { data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), size: 2 } });
      this.cv = document.createElement("canvas"); this.cv.width = this.C; this.cv.height = this.R; this.x = this.cv.getContext("2d", { willReadFrequently: true });
      this.paint({ stripes: 9 }); this.ta = B.canvasTex(this.cv, null, { near: true }); this.tb = B.canvasTex(this.cv, null, { near: true });
      this.flip = 1; this.org = [0.5, 0.2]; this.en = 0; this.flare = 0; this.ptr = [0.5, 0.5, 0]; this.key = ""; this.queue = null;
    }
    paint(o) {
      const c = this.x, W = this.C, H = this.R, vw = innerWidth / innerHeight < 0.85 ? 0.57 : 1, cx = W / 2; /* dar ekranda görünen orta kısma yaz */ c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff";
      if (o.stripes) { const w = W / o.stripes; for (let i = 0; i < o.stripes; i += 2) c.fillRect(Math.round(i * w), 0, Math.round(w), H); return; }
      if (o.eagle) { this.eagle(); c.drawImage(this.ec, cx - (W * vw) / 2, (H * (1 - vw)) / 2, W * vw, H * vw); return; }
      const draw = (txt, x, w, col) => {
        c.save(); c.fillStyle = col; c.textBaseline = "alphabetic"; c.textAlign = "center"; c.font = '900 100px "Anybody", "Arial Black", Impact, sans-serif';
        const m = c.measureText(txt), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, th = H * 0.62, sx = Math.min((w * 0.92) / m.width, (th / h) * 1.15), sy = Math.min(th / h, sx * 3.2);
        c.translate(x + w / 2, H * 0.47 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * sy); c.scale(sx, sy); c.fillText(txt, 0, 0); c.restore();
      };
      if (o.half) { c.fillRect(W / 2, 0, W / 2, H); const hw = (W * vw) / 2; draw(o.half[0], cx - hw, hw, o.on === 1 ? "#000" : "#fff"); draw(o.half[1], cx, hw, o.on === 0 ? "#fff" : "#000"); return; }
      if (o.inv) { c.fillRect(0, 0, W, H); draw(o.text, cx - (W * vw) / 2, W * vw, "#000"); } else draw(o.text, cx - (W * vw) / 2, W * vw, "#fff");
    }
    /* kartal koreografisi: tüy sahnesinin kendisinden örneklenir */
    eagle() {
      if (this.ec) return; const gl = this.gl, G = B.gfx, w = this.C * 2, h = this.R * 2, t = G.target(w, h); G.begin(t, [0, 0, 0]);
      const po = { shape: "eagle", flap: 1, scale: 1.34, q: Q.euler(0, -1.36, 0), pos: [0, -0.35, 0] };
      B.feathers.draw(po, po, 0, { bg: [0, 0, 0], aspect: w / h, mx: 9, my: 9, time: 0, glide: 1, push: 0 }); G.end(t);
      const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); G.free(t);
      this.ec = document.createElement("canvas"); this.ec.width = w; this.ec.height = h; const c = this.ec.getContext("2d"), im = c.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, v = px[s] > 26 ? Math.min(255, 70 + px[s] * 1.15) : 0; im.data[d] = im.data[d + 1] = im.data[d + 2] = v; im.data[d + 3] = 255; } c.putImageData(im, 0, 0);
    }
    show(o, org) {
      const key = JSON.stringify(o); if (key === this.key) return; if (this.flip < 0.62) { this.queue = [o, org]; return; }
      this.key = key; [this.ta, this.tb] = [this.tb, this.ta]; this.paint(o); B.canvasTex(this.cv, this.tb, { near: true }); this.flip = 0; this.org = org || [0.5, 0.15];
    }
    render(c, st) {
      const gl = this.gl, k = c.portrait, p = st.p; this.flip = Math.min(1, this.flip + c.dt / (c.reduced ? 0.4 : 1.9));
      if (this.queue && this.flip >= 0.62) { const q = this.queue; this.queue = null; this.show(...q); }
      const e = c.reduced ? 1 : smooth(0, 0.55, p), eye = [lerp(-34, 0, e) + c.mx * 3, lerp(3, 15, e) + c.my * 2 + this.en * Math.sin(c.time * 23) * 0.12, lerp(-14, k ? 52 : 13, e)], tg = [lerp(18, 0, e), lerp(26, k ? 14 : 19, e), -70];
      const vp = M.mul(M.persp(k ? 62 : lerp(54, 50, e), c.aspect, 0.5, 400, 0, k ? 0.16 : 0.12), M.look(eye, tg));
      this.ptr[0] += ((c.mx * 0.5 * 1.08 + 0.5) - this.ptr[0]) * Math.min(1, c.dt * 7); this.ptr[1] += (clamp(c.my * 0.55 + 0.42) - this.ptr[1]) * Math.min(1, c.dt * 7); this.ptr[2] = c.hover ? 1 : this.ptr[2] * 0.95;
      gl.useProgram(this.pr.p); gl.uniform2i(gl.getUniformLocation(this.pr.p, "uN"), this.C, this.R);
      B.use(this.pr, { uVP: vp, uA: this.ta, uB: this.tb, uFlip: this.flip, uTime: c.time, uEn: this.en, uFlare: this.flare, uOrg: this.org, uPtr: this.ptr, uIn: c.reduced ? 1 : clamp(st.enter * 0.7 + p * 6) });
      gl.bindVertexArray(this.quad.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.C * this.R);
      if (this.flare > 0.01) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
        for (let i = 0; i < 5; i++) {
          const gx = 0.12 + 0.19 * i, gy = 0.1 + (0.1 * ((i * 3) % 5)) / 4, r = gy * this.R, th = (gx - 0.5) * 1.62, R = 61 + r * 0.66;
          B.use(this.sm, { uVP: vp, uP: [Math.sin(th) * R, 4 + r * 0.5 + 7.5, -Math.cos(th) * R + 1], uR: [Math.cos(th), 0, Math.sin(th)], uU: [0, 1, 0], uS: [10, 14], uTime: c.time, uA: this.flare, uK: i });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
    }
  }
  B.Tifo = Tifo;
})();
