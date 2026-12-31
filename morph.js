/* Opening: page one is a whole raw chicken, page two is what it becomes.
   Scrolling from one to the other splits the chicken into four parts, and each part changes shape into its product. */
(() => {
  const intro = document.querySelector('.intro'), top = document.querySelector('.top'); if (!intro) return;
  const root = document.documentElement, setTop = () => { root.style.setProperty('--top', top.offsetHeight + 'px'); root.style.setProperty('--bar', intro.offsetTop - top.offsetHeight + 'px'); }; setTop(); addEventListener('resize', setTop);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || typeof MORPH_PICTURES === 'undefined') return; // both pages still show, without the effect
  const canvas = intro.querySelector('canvas'), page2 = intro.querySelector('.p2'), hen = intro.querySelector('.p1 img'), slots = [...intro.querySelectorAll('.p2 img')];
  const W = 900, H = 680, Q = 2.5, w = W / Q, h = H / Q, R = 64;
  // The part of the chicken each product comes from, traced along the joints of the photo (painted in this order), and how far it tips on the way
  const ITEMS = [
    { pic: 'pie', turn: -.14, cut: [[0, 0], [900, 0], [900, 680], [0, 680]] },
    { pic: 'eggs', turn: .16, cut: [[430, 370], [728, 210], [900, 250], [900, 680], [560, 680], [420, 500]] },
    { pic: 'drums', turn: .16, cut: [[428, 0], [440, 95], [510, 105], [580, 122], [598, 150], [602, 210], [545, 250], [520, 295], [492, 340], [478, 378], [560, 388], [640, 384], [698, 372], [718, 300], [728, 222], [780, 250], [900, 250], [900, 0]] },
    { pic: 'wings', turn: -.16, cut: [[436, 330], [453, 330], [461, 400], [456, 455], [440, 492], [470, 500], [530, 492], [590, 503], [600, 560], [540, 595], [480, 625], [400, 660], [290, 650], [278, 590], [295, 530], [316, 485], [336, 466], [352, 480], [380, 430], [405, 393]] }
  ];
  const words = ['.p1 h1', '.next', '.jump', '.p2 h2'].map(s => intro.querySelector(s));
  const byName = Object.fromEntries(slots.map(s => [s.dataset.pic, s]));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  let gl, photo, morph, pu, mu, quad, chicken, cur = 0, want = 0, raf = 0, ready = false, box, dpr;

  const PV = `attribute vec2 c; uniform vec2 res, at, size; varying vec2 v; void main(){ vec2 p = at + c * size; v = c * .5 + .5; gl_Position = vec4(p.x / res.x * 2. - 1., 1. - p.y / res.y * 2., 0., 1.); }`;
  const PF = `precision highp float; uniform sampler2D A; varying vec2 v; void main(){ gl_FragColor = texture2D(A, v); }`;
  const MV = `
    attribute vec2 c; uniform vec2 res, at, size; uniform float turn; varying vec2 n;
    void main(){ n = c * 1.3; vec2 q = n * size; float s = sin(turn), k = cos(turn); vec2 p = at + vec2(q.x * k - q.y * s, q.x * s + q.y * k); gl_Position = vec4(p.x / res.x * 2. - 1., 1. - p.y / res.y * 2., 0., 1.); }`;
  const MF = `
    precision highp float; varying vec2 n;
    uniform sampler2D A, B, SA, SB; uniform vec2 cA, hA, cB, hB; uniform float m, arc, px, time;
    // photo colour, spread a little past its own edge so the shape can grow
    vec3 colour(sampler2D t, vec2 u, float soft){
      vec4 c = texture2D(t, u, soft);
      c += (1. - c.a) * texture2D(t, u, 3.); c += (1. - c.a) * texture2D(t, u, 5.); c += (1. - c.a) * texture2D(t, u, 7.); c += (1. - c.a) * texture2D(t, u, 9.);
      return c.rgb / max(c.a, .001);
    }
    void main(){
      vec2 q = n + arc * .02 * vec2(sin(n.y * 4. + time), cos(n.x * 4. + time)), S = vec2(900., 680.);
      vec2 a = clamp((cA + q * hA) / S, 0., 1.), b = clamp((cB + q * hB) / S, 0., 1.);
      float da = (texture2D(SA, a).r - .5) * 128. / (hA.x + hA.y) * 2., db = (texture2D(SB, b).r - .5) * 128. / (hB.x + hB.y) * 2.;
      float start = 1. - smoothstep(0., .12, m), end = smoothstep(.85, 1., m), aa = 1.3 / px;
      float al = smoothstep(-aa, aa, mix(da, db, m) + start * 2. * aa) * mix(1., texture2D(A, a).a, start);
      al = mix(al, texture2D(B, b).a, end);
      if (al < .004) discard;
      float soft = 13. * m * (1. - m); // melt the two photos together instead of showing both at once
      gl_FragColor = vec4(mix(colour(A, a, soft), colour(B, b, soft), smoothstep(.25, .75, m)) * al, al);
    }`;

  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'c'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return [p, u];
  };
  const wrap = (min) => { for (const [q, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, q, v); };
  const picture = img => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 1024, 1024);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); wrap(gl.LINEAR_MIPMAP_LINEAR); return t;
  };
  const solid = img => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; return Uint8Array.from({ length: w * h }, (_, i) => d[i * 4 + 3] > 127 ? 1 : 0); };
  // Squared distance from every cell to the nearest cell where mask equals v
  const distance = (mask, v) => {
    const g = Float64Array.from(mask, m => m === v ? 0 : 1e9);
    const line = (n, o, st) => {
      const f = new Float64Array(n), s = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < n; i++) f[i] = g[o + i * st];
      let k = 0; z[0] = -1e18; z[1] = 1e18;
      for (let q = 1; q < n; q++) { let x; do { const r = s[k]; x = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (x <= z[k] && --k > -1); k++; s[k] = q; z[k] = x; z[k + 1] = 1e18; }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; g[o + q * st] = (q - s[k]) ** 2 + f[s[k]]; }
    };
    for (let i = 0; i < w; i++) line(h, i, w); for (let j = 0; j < h; j++) line(w, j * w, 1);
    return g;
  };
  // Shape of a mask as a "distance from the edge" picture, plus the box around it
  const shape = mask => {
    const out = distance(mask, 1), ins = distance(mask, 0), d = new Uint8Array(w * h); let f = Float32Array.from(out, (o, i) => Math.sqrt(ins[i]) - Math.sqrt(o)), g;
    for (let n = 0; n < 2; n++) for (const s of [1, w]) { g = f.slice(); for (let i = w; i < w * h - w; i++) f[i] = (g[i - s] + 2 * g[i] + g[i + s]) / 4; } // smooth the outline
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let i = 0; i < w * h; i++) {
      d[i] = clamp(.5 + f[i] * Q / (2 * R)) * 255;
      if (mask[i]) { const x = i % w, y = i / w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d); wrap(gl.LINEAR);
    return { tex: t, c: [(x0 + x1) / 2 * Q, (y0 + y1) / 2 * Q], h: [(x1 - x0) / 2 * Q, (y1 - y0) / 2 * Q] };
  };

  async function init() {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return false;
    const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = MORPH_PICTURES[n]; });
    const [bird, ...imgs] = await Promise.all(['chicken', ...ITEMS.map(i => i.pic)].map(load)), body = solid(bird);
    chicken = picture(bird);
    const paint = document.createElement('canvas'); paint.width = w; paint.height = h; const x = paint.getContext('2d', { willReadFrequently: true });
    const owner = new Uint8Array(w * h).fill(9);
    ITEMS.forEach((it, k) => {
      x.clearRect(0, 0, w, h); x.beginPath(); it.cut.forEach(([a, b]) => x.lineTo(a / Q, b / Q)); x.fill();
      const d = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) if (body[i] && d[i * 4 + 3] > 127) owner[i] = k;
    });
    ITEMS.forEach((it, k) => { it.a = shape(owner.map(o => o === k ? 1 : 0)); it.b = shape(solid(imgs[k])); it.tex = picture(imgs[k]); it.slot = byName[it.pic]; });
    [photo, pu] = program(PV, PF); [morph, mu] = program(MV, MF);
    gl.useProgram(morph); ['A', 'B', 'SA', 'SB'].forEach((n, i) => gl.uniform1i(mu[n], i));
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener('webglcontextlost', () => { ready = false; intro.classList.remove('live'); });
    return true;
  }

  function layout() {
    const c = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, innerWidth < 821 ? 2 : 1.5);
    const cw = Math.round(c.width * dpr), ch = Math.round(c.height * dpr); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const spot = el => { const r = el.getBoundingClientRect(); return { x: (r.left - c.left + r.width / 2) * dpr, y: (r.top - c.top + r.height / 2) * dpr, k: r.width / W * dpr }; };
    box = { hen: spot(hen), to: ITEMS.map(i => spot(i.slot)), run: page2.getBoundingClientRect().top + scrollY - top.offsetHeight };
  }
  const tex = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  function still(t, s) { gl.useProgram(photo); tex(0, t); gl.uniform2f(pu.res, canvas.width, canvas.height); gl.uniform2f(pu.at, s.x, s.y); gl.uniform2f(pu.size, W / 2 * s.k, H / 2 * s.k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  function draw(p) {
    words[0].style.opacity = words[1].style.opacity = words[2].style.opacity = clamp(1 - (p - .04) * 7); words[3].style.opacity = clamp((p - .62) * 5); // words step aside while the food moves
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (p <= .04) return still(chicken, box.hen);
    ITEMS.forEach((it, i) => {
      const t = clamp((p - .04 - i * .025) / .8), e = t * t * (3 - 2 * t), ex = (x => x * x * (3 - 2 * x))(clamp(t * 1.4)), to = box.to[i], A = it.a, B = it.b, H0 = box.hen;
      if (t >= 1) return still(it.tex, to);
      const arc = Math.sin(Math.PI * e), x0 = H0.x + (A.c[0] - W / 2) * H0.k, y0 = H0.y + (A.c[1] - H / 2) * H0.k, x1 = to.x + (B.c[0] - W / 2) * to.k, y1 = to.y + (B.c[1] - H / 2) * to.k;
      const sx = mix(A.h[0] * H0.k, B.h[0] * to.k, e), sy = mix(A.h[1] * H0.k, B.h[1] * to.k, e), m = clamp((e - .1) / .82);
      gl.useProgram(morph); tex(0, chicken); tex(1, it.tex); tex(2, A.tex); tex(3, B.tex);
      gl.uniform2f(mu.res, canvas.width, canvas.height); gl.uniform2f(mu.at, mix(x0, x1, ex), mix(y0, y1, e)); gl.uniform2f(mu.size, sx, sy);
      gl.uniform2fv(mu.cA, A.c); gl.uniform2fv(mu.hA, A.h); gl.uniform2fv(mu.cB, B.c); gl.uniform2fv(mu.hB, B.h);
      gl.uniform1f(mu.turn, arc * it.turn); gl.uniform1f(mu.m, m * m * (3 - 2 * m)); gl.uniform1f(mu.arc, arc); gl.uniform1f(mu.time, p * 5 + i); gl.uniform1f(mu.px, (sx + sy) / 2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  const tick = () => { raf = 0; if (!ready) return; cur = mix(cur, want, .35); if (Math.abs(cur - want) < .002) cur = want; draw(cur); if (cur !== want) raf = requestAnimationFrame(tick); };
  const update = () => { want = clamp(scrollY / box.run); if (ready && !raf && cur !== want) raf = requestAnimationFrame(tick); };
  // Let go between the two pages and it glides on to the one you were heading for
  let last = scrollY, down = true, held = false, rest = 0, jump = 0;
  const settle = () => { const p = scrollY / box.run; if (ready && !held && performance.now() > jump && p > .02 && p < .985) scrollTo({ top: down ? box.run : 0, behavior: 'smooth' }); };
  const wait = () => { clearTimeout(rest); rest = setTimeout(settle, 90); };
  const moved = () => { if (scrollY !== last) { down = scrollY > last; last = scrollY; } wait(); };
  const refit = () => { if (!ready) return; layout(); want = cur = clamp(scrollY / box.run); draw(cur); };

  init().then(ok => {
    if (!ok) return;
    ready = true; refit(); intro.classList.add('live');
    addEventListener('scroll', () => { update(); moved(); }, { passive: true });
    // A clicked link is already going somewhere, so leave it alone until it lands
    document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) jump = performance.now() + 2000; });
    addEventListener('wheel', () => { jump = 0; }, { passive: true });
    addEventListener('touchstart', () => { held = true; jump = 0; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(n => addEventListener(n, e => { held = e.touches.length > 0; wait(); }, { passive: true }));
    new ResizeObserver(refit).observe(intro); addEventListener('resize', refit); document.fonts && document.fonts.ready.then(refit);
  }).catch(e => { ready = false; console.warn('Opening effect off:', e.message); });
})();
