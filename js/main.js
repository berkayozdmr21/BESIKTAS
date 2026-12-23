/* Yönetmen: kaydırmayı sahnelere çevirir, yazıları açar, kadro ve tribün etkileşimlerini yürütür */
(function () {
  "use strict";
  const B = window.BJK, { clamp, lerp, smooth } = B, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");
  B.lite = innerWidth < 760 || (navigator.deviceMemory && navigator.deviceMemory < 4);

  /* ---- başlıkları sözcüklere böl ---- */
  $$(".kare h2, .soz > span").forEach((h) => {
    let s = 0;
    [...h.childNodes].forEach((n) => {
      if (n.nodeType !== 3) return; const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((w) => { if (!w.trim()) { if (w) f.append(" "); return; } const o = document.createElement("span"), i = document.createElement("span"); o.className = "k"; o.style.setProperty("--s", s++); i.textContent = w; o.append(i); f.append(o); });
      n.replaceWith(f);
    });
  });
  $$(".dev span").forEach((e, i) => e.style.setProperty("--i", i));
  $$(".acilis i").forEach((e, i) => e.style.setProperty("--i", i));

  const blocks = $$("[data-ara]").map((el) => { const [a, b] = el.dataset.ara.split(" ").map(Number); return { el, a, b, sec: el.closest("section") }; });
  const secs = $$("section[data-shot]").map((el) => ({ el, name: el.dataset.shot }));
  const links = $$(".ust nav a").map((a) => ({ a, el: $(a.getAttribute("href")) }));
  let Y = scrollY, H = innerHeight;
  function measure() { H = innerHeight; secs.forEach((s) => { s.top = s.el.offsetTop; s.h = s.el.offsetHeight; }); links.forEach((l) => (l.top = l.el.offsetTop)); fitTitle(); }

  /* ---- dev başlık: imlece yakın harf genişler, diğerleri daralır ---- */
  const letters = $$(".dev span"), title = $(".dev"); let centers = [], wd = letters.map(() => 78), base = 78;
  function fitTitle() {
    base = innerWidth < 760 ? 62 : 78; letters.forEach((l) => (l.style.fontStretch = base + "%")); wd.fill(base); title.style.fontSize = "";
    const avail = title.clientWidth, sum = letters.reduce((a, l) => a + l.offsetWidth, 0), fs = parseFloat(getComputedStyle(title).fontSize);
    title.style.fontSize = Math.min((fs * avail * 0.985) / sum, innerHeight * 0.62) + "px"; const sp = $(".spot"), f2 = parseFloat(title.style.fontSize); title.style.bottom = innerHeight - (sp.offsetTop - f2 * 0.2 - 10) + "px"; centers = letters.map((l) => l.offsetLeft + title.offsetLeft + l.offsetWidth / 2);
  }
  function kinetic(dt, t) {
    const x = (ctx.mx * 0.5 + 0.5) * innerWidth, g = centers.map((c, i) => (ctx.touch || !ctx.moved ? 0.5 + 0.5 * Math.sin(t * 1.1 - i * 0.7) : Math.exp(-Math.pow((x - c) / (innerWidth * 0.13), 2)))), m = g.reduce((a, b) => a + b, 0) / g.length;
    letters.forEach((l, i) => { const to = clamp(base + (g[i] - m) * (base > 70 ? 52 : 20), 50, 150); wd[i] += (to - wd[i]) * Math.min(1, dt * 6); l.style.fontStretch = wd[i].toFixed(1) + "%"; });
  }

  /* ---- ortak bağlam ---- */
  const ctx = (B.ctx = { time: 0, dt: 0.016, mx: 0, my: 0, tx: 0, ty: 0, intro: 0, push: 0, reduced: reducedMQ.matches });
  addEventListener("pointermove", (e) => { ctx.tx = (e.clientX / innerWidth) * 2 - 1; ctx.ty = 1 - (e.clientY / innerHeight) * 2; ctx.moved = true; ctx.touch = e.pointerType === "touch"; ctx.live = performance.now(); }, { passive: true });
  reducedMQ.addEventListener("change", () => (ctx.reduced = reducedMQ.matches));

  /* ---- sahneler ---- */
  const K = 0.018, W = 0.955, dark = [K, K, K], light = [W, W, W];
  const corner = (a) => () => (ctx.portrait ? [9, 0.62, 0.24, a] : [0.64, 0.72, 0.28, a]);
  const shots = {
    hero: B.featherShot("hero", null, { bg: dark, bloom: 0.35, keep: true }),
    y1903: B.featherShot("y1903", "hero", { bg: dark, bloom: 0.3, link: true, sc: corner(0.8) }),
    kara: B.featherShot("kara", null, { bg: light, bloom: 0, sc: corner(0.8) }),
    y1992: B.featherShot("y1992", null, { bg: dark, bloom: 0.3, sc: corner(0.8) }),
    y2003: B.featherShot("y2003", "y1992", { bg: dark, bloom: 0.3, link: true, sc: corner(0.8) }),
    y2021: B.featherShot("y2021", "y2003", { bg: dark, bloom: 0.3, link: true, sc: corner(0.8) }),
    stat: { bg: [0.02, 0.02, 0.02], bloom: 0.8, top: 0.8, sc: corner(0.9), render: (c, s) => B.stadium.render(c, s) },
    tesis: { bg: light, bloom: 0, top: 0.96, sc: corner(0.95), render: (c, s) => B.facility.render(c, s) },
    kadro: { bg: dark, bloom: 0.25, top: 0.7, sc: () => (ctx.portrait ? [9, 0.5, 0.16, 0.85] : cur.p < 0.3 ? [0.62, 0.72, 0.28, 0.85] : [9, 0.2, 0.12, 0.6]), render: (c, s) => B.jersey.render(c, s) },
    tribun: { bg: [0.01, 0.01, 0.01], bloom: 0.42, top: 0.7, sc: () => (ctx.portrait ? [9, 0.52, 0.16, 0.97] : cur.p < 0.5 ? [0.62, 0.62, 0.28, 0.93] : [9, 0.34, 0.12, 0.98]), render: (c, s) => B.tifo.render(c, s) },
    veda: B.featherShot("veda", null, { bg: light, bloom: 0, keep: true }),
  };

  /* ---- kadro ---- */
  const nums = $("#numaralar"), order = [], btn = {}; let locked = false, shownNo = null;
  for (const g of "KDOF") {
    const d = document.createElement("div"), t = document.createElement("span"), r = document.createElement("div"); t.textContent = B.GRUP[g]; d.append(t, r);
    B.KADRO.filter((k) => k.grup === g).sort((a, b) => a.no - b.no).forEach((k) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = k.no; b.setAttribute("aria-label", `${k.no}, ${k.ad}`); b.setAttribute("aria-pressed", "false"); b.onclick = () => pick(k.no, true); btn[k.no] = b; order.push(k.no); r.append(b);
    }); nums.append(d);
  }
  function pick(no, user) {
    if (user) locked = true; if (no === shownNo) return; const k = B.KADRO.find((p) => p.no === no), dir = order.indexOf(no) >= order.indexOf(shownNo) ? 1 : -1; if (btn[shownNo]) btn[shownNo].setAttribute("aria-pressed", "false");
    shownNo = no; btn[no].setAttribute("aria-pressed", "true"); if (B.jersey) B.jersey.select(no, dir);
    const h = $("#oAd"); h.textContent = ""; let s = 0; h.setAttribute("aria-label", k.ad);
    k.ad.split(" ").forEach((w, i) => { if (i) h.append(" "); const o = document.createElement("span"); o.style.display = "inline-block"; o.setAttribute("aria-hidden", "true"); [...w].forEach((c) => { const e = document.createElement("span"); e.className = "h"; e.style.setProperty("--s", s++); e.textContent = c; o.append(e); }); h.append(o); });
    $("#oBilgi").textContent = `${B.GRUP[k.grup]}, ${k.no} numara. ${k.ulke}, ${k.yas} yaşında.`; $("#oNot").textContent = k.not || "";
  }
  const stepBy = (d) => pick(order[(order.indexOf(shownNo) + d + order.length) % order.length], true);
  $("#onceki").onclick = () => stepBy(-1); $("#sonraki").onclick = () => stepBy(1);
  addEventListener("keydown", (e) => { if (cur.name !== "kadro" || e.target.matches("input")) return; if (e.key === "ArrowRight") stepBy(1); if (e.key === "ArrowLeft") stepBy(-1); });
  let drag = null; /* formayı çevir */
  addEventListener("pointerdown", (e) => { if (cur.name === "kadro" && cur.p > 0.36 && !e.target.closest("button,a,input") && e.pointerType === "mouse") { drag = e.clientX; B.jersey.drag = true; document.body.style.cursor = "grabbing"; e.preventDefault(); } });
  addEventListener("pointermove", (e) => { if (drag === null) return; const d = ((e.clientX - drag) / innerWidth) * 9; drag = e.clientX; B.jersey.rot += d; B.jersey.vel = d * 40; });
  const undrag = () => { if (drag !== null) { drag = null; B.jersey.drag = false; document.body.style.cursor = ""; } }; addEventListener("pointerup", undrag); addEventListener("pointercancel", undrag);
  const STARS = [10, 1, 12, 4, 19, 28];

  /* ---- tribün ---- */
  let own = null, hold = false, energy = 0, pulse = 0, timer = 0;
  const showOwn = (o, org) => { own = o; B.tifo.show(o, org); };
  $("#koreo").addEventListener("submit", (e) => { e.preventDefault(); clearInterval(timer); const v = $("#yazi").value.trim().toLocaleUpperCase("tr"); if (!v) { $("#yazi").focus(); return; } showOwn({ text: v }, [0.15, 0.1]); pulse = 0.55; $("#yazi").blur(); });
  $$("[data-koreo]").forEach((b) => (b.onclick = () => {
    clearInterval(timer); const k = b.dataset.koreo;
    if (k === "kartal") { showOwn({ eagle: 1 }); pulse = 0.35; }
    if (k === "cubuklu") { showOwn({ stripes: 9 }); pulse = 0.35; }
    if (k === "karsilikli") { let n = 0; const go = () => { const on = n % 2; showOwn({ half: ["SİYAH", "BEYAZ"], on }, [on ? 1 : 0, 0.3]); pulse = 0.6; sound(0.8, on ? 0.75 : -0.75); if (++n >= 6) { clearInterval(timer); setTimeout(() => showOwn({ text: "BEŞİKTAŞ" }), 1700); } }; go(); timer = setInterval(go, 1700); }
  }));
  const bagir = $("#bagir"), press = (v) => (e) => { if (e.type === "keydown" && e.repeat) return; if (e.key && e.key !== " " && e.key !== "Enter") return; if (e.cancelable) e.preventDefault(); hold = v; if (!v) return; audio(); try { bagir.setPointerCapture(e.pointerId); } catch (err) { /* klavye veya yapay olay */ } };
  bagir.addEventListener("pointerdown", press(true)); bagir.addEventListener("keydown", press(true));
  for (const t of ["pointerup", "pointercancel", "lostpointercapture", "keyup", "blur"]) bagir.addEventListener(t, press(false)); bagir.addEventListener("contextmenu", (e) => e.preventDefault());

  /* ses: süzülmüş gürültüden tribün uğultusu; yalnız düğmeye basınca */
  let ac, gain, pan, filt;
  function audio() {
    if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const n = ac.sampleRate * 4, buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.0299; b1 = 0.963 * b1 + w * 0.075; b2 = 0.57 * b2 + w * 0.153; d[i] = (b0 + b1 + b2) * 0.5 * (0.8 + 0.2 * Math.sin((i / n) * 6.2832 * 9 + ch)); } }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; gain = ac.createGain(); gain.gain.value = 0; pan = ac.createStereoPanner(); const mix = ac.createGain(); filt = [];
    for (const [f, q, g] of [[320, 1.2, 1], [620, 2.4, 1.1], [1080, 3.2, 0.75], [2500, 2.5, 0.28]]) { const b = ac.createBiquadFilter(), v = ac.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; v.gain.value = g; src.connect(b).connect(v).connect(mix); filt.push([b, f]); }
    const cp = ac.createDynamicsCompressor(); mix.connect(gain).connect(pan).connect(cp).connect(ac.destination); src.start();
  }
  function sound(v, p) { audio(); if (!ac) return; const t = ac.currentTime; pan.pan.setTargetAtTime(p, t, 0.05); burst = v; }
  let burst = 0, dbShown = 62; const dbEl = $("#db"), seatEl = $("#koltuk"), fmt = new Intl.NumberFormat("tr-TR");
  function crowd(dt, on) {
    if (!on) hold = false;
    energy = hold ? Math.min(1, energy + dt / 2.6) : Math.max(0, energy - dt / 1.6); pulse = Math.max(0, pulse - dt * 0.55); burst = Math.max(0, burst - dt * 1.1);
    const T = B.tifo; T.en = Math.max(smooth(0, 1, energy) * (ctx.reduced ? 0.3 : 1), pulse); T.flare += ((energy > 0.72 ? 1 : 0) - T.flare) * Math.min(1, dt * (energy > 0.72 ? 3 : 1.4));
    bagir.style.setProperty("--e", energy.toFixed(3)); const db = 62 + 70 * Math.pow(energy, 0.62); dbShown = energy >= 0.999 ? 132 : db + (energy > 0 ? Math.sin(ctx.time * 19) * 0.8 : 0); const s = String(Math.min(132, Math.round(dbShown))); if (dbEl.textContent !== s) dbEl.textContent = s;
    if (ac && gain) { const v = Math.max(energy * 0.55, burst * 0.4); gain.gain.setTargetAtTime(v, ac.currentTime, 0.06); if (hold) pan.pan.setTargetAtTime(0, ac.currentTime, 0.1); filt.forEach(([b, f], i) => b.frequency.setTargetAtTime(f * (1 + energy * 0.22 + 0.05 * Math.sin(ctx.time * (1.3 + i))), ac.currentTime, 0.1)); }
  }

  /* ---- kare döngüsü ---- */
  const cur = (B.cur = { i: 0, p: 0, name: "hero" }); let gfx, last = 0, t0 = 0, slow = 0, cnt = 0;
  function director() {
    let i = 0; while (i < secs.length - 1 && Y >= secs[i + 1].top - 0.5) i++;
    const s = secs[i], n = secs[i + 1], en = n ? clamp((Y + H - n.top) / H) : 0; cur.i = i; cur.name = s.name; cur.p = clamp((Y - s.top) / Math.max(1, s.h - H)); cur.t = en; return [s, n, en];
  }
  function text(near) {
    for (const b of blocks) {
      const i = secs.findIndex((s) => s.el === b.sec), s = secs[i]; let on = false;
      if (i === cur.i) on = cur.p >= b.a && (cur.p < b.b || b.b >= 1) && cur.t < 0.55; else if (i === cur.i + 1) on = b.a === 0 && cur.t > 0.62;
      if (on !== b.on) { b.on = on; b.el.classList.toggle("acik", on); }
    }
    const mid = Y + H * 0.5; let act = null; for (const l of links) if (l.top <= mid) act = l; if (cur.name === "veda" || cur.name === "hero") act = null; for (const l of links) { const on = l === act; if (on !== l.on) { l.on = on; on ? l.a.setAttribute("aria-current", "true") : l.a.removeAttribute("aria-current"); } }
  }
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), raw = now - last; last = now;
    ctx.dt = dt; ctx.time += dt * (ctx.reduced ? 0.25 : 1); ctx.intro = ctx.reduced ? 1 : clamp((now - t0) / 2600);
    ctx.mx += (ctx.tx - ctx.mx) * Math.min(1, dt * 4.5); ctx.my += (ctx.ty - ctx.my) * Math.min(1, dt * 4.5);
    ctx.push += ((now - (ctx.live || -1e4) < 1400 && !ctx.reduced ? 1 : 0) - ctx.push) * Math.min(1, dt * 3);
    const d = scrollY - Y; Y = Math.abs(d) < 0.4 || ctx.reduced ? scrollY : Y + d * Math.min(1, dt * 9);
    gfx.resize(); ctx.aspect = gfx.aspect; ctx.h = gfx.h; ctx.portrait = gfx.aspect < 0.85;
    const [s, n, t] = director(); draw(s, n, t);
    text(); if (s.name === "hero") kinetic(dt, ctx.time);
    if (s.name === "stat" && B.stadium.fill != null) { const v = fmt.format(Math.round(clamp(B.stadium.fill * 1.012) * B.CAP)); if (seatEl.textContent !== v) seatEl.textContent = v; }
    if (s.name === "kadro") { if (!locked) pick(cur.p < 0.44 ? 10 : STARS[Math.min(STARS.length - 1, Math.floor(((cur.p - 0.44) / 0.56) * STARS.length))]); } else locked = false;
    const tr = s.name === "tribun"; ctx.hover = tr && now - (ctx.live || -1e4) < 900 && !ctx.touch; crowd(dt, tr);
    if (tr) { if (cur.p < 0.24) { own = null; B.tifo.show({ stripes: 9 }); } else if (cur.p < 0.38) { own = null; B.tifo.show({ eagle: 1 }); } else if (cur.p < 0.52) { own = null; B.tifo.show({ text: "ÇARŞI" }); } else if (!own) B.tifo.show({ text: "BEŞİKTAŞ", inv: 1 }); }
    root.classList.toggle("duz", tr && t <= 0 && cur.p > 0.02);
    /* yavaş makinede çözünürlüğü kademeli düşür */
    if (raw < 120) { slow += raw; if (++cnt >= 50) { const a = slow / cnt; if (a > 25 && gfx.quality > 0.5) gfx.quality = Math.max(0.5, gfx.quality * 0.84); slow = cnt = 0; } }
  }
  function draw(s, n, t) {
    const one = (rt, name, st) => { const sh = shots[name]; ctx.bg = sh.bg; sh.scrim = sh.sc ? sh.sc() : null; gfx.begin(rt, sh.bg); sh.render(ctx, st); gfx.end(rt); return sh; };
    if (t <= 0) return gfx.present(one(gfx.A, s.name, { p: cur.p, enter: 1, exit: 0 }), null, 0, ctx.time);
    if (shots[n.name].link) return gfx.present(one(gfx.A, n.name, { p: 0, enter: t, exit: 0 }), null, 0, ctx.time);
    const a = one(gfx.A, s.name, { p: 1, enter: 1, exit: t }), b = one(gfx.B, n.name, { p: 0, enter: t, exit: 0 }); gfx.present(a, b, t, ctx.time, ctx.reduced);
  }
  B.step = (time, y) => { if (y != null) { scrollTo({ top: y, behavior: "instant" }); Y = scrollY; } last = time - 16; frame(time); };
  B.at = (name, p) => { const s = secs.find((q) => q.name === name); return s.top + p * (s.h - H); };

  /* ---- açılış ---- */
  const nap = () => new Promise((r) => setTimeout(r, 0)), bar = (v) => $("#acilis").style.setProperty("--y", v);
  async function start() {
    bar(0.12); try { await Promise.race([Promise.all(["900 100px Anybody", "800 100px Anybody", "400 16px 'Schibsted Grotesk'"].map((f) => document.fonts.load(f, "BEŞİKTAŞ1903ğı"))), new Promise((r) => setTimeout(r, 3500))]); } catch (e) { /* yedek yazı tipiyle devam */ }
    measure();
    try {
      gfx = B.gfx = new B.Gfx($("#sahne")); bar(0.3); await nap(); B.feathers = new B.Feathers(B.lite ? 5200 : 8600); bar(0.5); await nap(); B.stadium = new B.Stadium(); bar(0.68); await nap(); B.facility = new B.Facility(); bar(0.8); await nap();
      B.jersey = new B.Jersey(); B.DIZILIS.concat(STARS.map((n) => [n])).forEach(([n]) => B.jersey.tex(n)); bar(0.94); await nap(); B.tifo = new B.Tifo(); B.tifo.eagle(); bar(1);
    } catch (e) { console.error(e); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/duz.css"; document.head.append(l); root.classList.add("hazir"); pick(10); return; }
    await new Promise((r) => setTimeout(r, 380)); pick(10); root.classList.add("hazir"); last = t0 = performance.now(); ctx.time = 3.4; B.ready = true;
    const loop = (n) => { frame(n); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  addEventListener("resize", measure); $("#sahne").addEventListener("webglcontextlost", () => location.reload());
  start();
})();
