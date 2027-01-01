// "Seus números em um só lugar": a globe where every city of Brazil, and then every
// county of the United States, lights up as a column that grows with its population
// (square root, so small towns still show).
//
// Data (assets/data/map.json) comes only from public sources: IBGE population
// estimates, the US Census Bureau, Natural Earth and kelvins/municipios-brasileiros.
//
// WebGL2, no libraries. Units: the card is 350 wide and 437.5 tall, as in the
// WhatsApp scene; y goes up from the middle of the card. Without WebGL2 the poster
// set in the CSS stays.
(function () {
  'use strict';
  const scene = document.querySelector('.globe');
  if (!scene) return;
  const canvas = scene.querySelector('canvas');
  const number = scene.querySelector('.case-text__number');
  const label = scene.querySelector('.case-text__label');

  // ---------- shaders ----------
  // Sphere: same light as the hero spheres (thin rim with a pale core, glow inside it),
  // in the NexOS colors
  const SKY_VS = `#version 300 es
  in vec2 q; void main(){ gl_Position = vec4(q, 0., 1.); }`;
  const SKY_FS = `#version 300 es
  precision highp float;
  uniform vec2 uHalf, uC, uRes; uniform float uR; uniform vec3 uGlow, uRim;
  out vec4 o;
  void main(){
    vec2 p = (gl_FragCoord.xy / uRes * 2. - 1.) * uHalf - uC;
    float d = length(p), sd = d - uR;
    float l = .5 + .5 * dot(p / max(d, 1e-3), normalize(vec2(-.25, 1.))); l *= l;
    float I = 1.35 * l * exp(-pow(sd / 1.1, 2.));
    float inside = 1. - smoothstep(-.6, .6, sd);
    I += inside * .5 * l * exp(min(sd, 0.) / (6. + uR * .05));
    I += (1. - inside) * .22 * l * exp(-max(sd, 0.) / 14.);
    vec3 col = mix(vec3(.039, .043, .063), vec3(.032, .05, .08), inside) + uGlow * min(I, 1.);
    col = mix(col, uRim, clamp((I - .5) * 1.3, 0., 1.));
    o = vec4(col, 1.);
  }`;
  // Columns: one capsule per place, from the ground to the top of the column
  const VS = `#version 300 es
  in vec2 q;                 // x: across, y: 0 at the ground, 1 at the top
  in vec3 aP;                // point on the unit sphere
  in vec3 aB;                // height 0..1, turn (0 first .. 1 last), lift above the ground
  uniform mat3 uM; uniform vec2 uHalf, uC;
  uniform float uR, uE, uSpan, uTall, uWide, uSoft, uLight;
  out vec2 vP; out float vL, vW, vOn, vFlash, vSee, vH, vTurn;
  void main(){
    vec3 v = uM * aP;
    float g = clamp((uE - aB.y) / uSpan, 0., 1.);
    float grow = 1. - pow(1. - g, 3.);
    vec2 a = v.xy * uR * (1. + aB.z) + uC;
    vec2 b = a + v.xy * uR * uTall * aB.x * grow * uLight;
    float L = length(b - a), w = uWide * (1. + .7 * aB.x) * uSoft;
    vec2 dir = L > .01 ? (b - a) / L : vec2(0., 1.);
    float s = mix(-w, L + w, q.y);
    vec2 pos = a + dir * s + vec2(dir.y, -dir.x) * w * q.x;
    vP = vec2(q.x * w, s); vL = L; vW = w; vH = aB.x; vTurn = aB.y;
    vOn = step(1e-4, g) * uLight; vFlash = 4. * g * (1. - g);
    // behind the horizon, unless it flies above it
    vSee = v.z > 0. ? smoothstep(0., .1, v.z + aB.z) : step(1., length(v.xy) * (1. + aB.z));
    gl_Position = vec4(pos / uHalf, 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 vP; in float vL, vW, vOn, vFlash, vSee, vH, vTurn;
  uniform vec3 uOff, uLow, uTop, uLow2, uTop2, uFlash; uniform float uSoft, uPx, uTrail, uHead, uGain;
  out vec4 o;
  void main(){
    float d = length(vec2(vP.x, vP.y - clamp(vP.y, 0., vL)));
    float a = uSoft > 1. ? pow(max(0., 1. - d / vW), 2.) * .22 * smoothstep(.08, .5, vH) * vOn
                         : smoothstep(uPx, -uPx, d - vW + uPx);
    float up = vL > .5 ? clamp(vP.y / vL, 0., 1.) : 0.;
    float far = smoothstep(.1, .9, vTurn);                // the color may change along the country
    vec3 lit = mix(mix(uLow, uLow2, far), mix(uTop, uTop2, far), up * smoothstep(.08, .7, vH)) + uFlash * vFlash;
    float trail = uTrail > 0. ? .3 + .9 * exp(-abs(uHead - vTurn) * 16.) : 1.;
    o = vec4(mix(uOff, lit, vOn) * a * vSee * trail * uGain, 1.);
  }`;

  const start = (data) => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return;
    const program = (vs, fs) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      });
      gl.bindAttribLocation(p, 0, 'q'); gl.bindAttribLocation(p, 1, 'aP'); gl.bindAttribLocation(p, 2, 'aB');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    const sky = program(SKY_VS, SKY_FS), col = program(VS, FS);
    if (!sky || !col) return;

    // ---------- data ----------
    const RAD = Math.PI / 180;
    const vec = (lon, lat) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
    const buffer = (array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW); return b; };
    const quad = buffer(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]));
    const full = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const layer = (rows) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      buffer(new Float32Array(rows.flat()));
      [1, 2].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, (i - 1) * 12); gl.vertexAttribDivisor(i, 1); });
      return { vao, n: rows.length };
    };
    const read = (text, size, row) => {
      const bin = atob(text), view = new DataView(Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer), n = bin.length / size;
      return Array.from({ length: n }, (_, i) => row(vec(view.getInt16(i * size, true) / 180, view.getInt16(i * size + 2, true) / 180), size > 4 ? view.getUint8(i * size + 4) / 255 : 0, i / n));
    };
    const cities = (text) => layer(read(text, 5, (p, h, turn) => [...p, h, turn, 0]));
    const line = (text) => layer(read(text, 5, (p, h) => [...p, 0, h, 0]));   // here the 5th byte is the drawing order
    const land = layer(read(data.land, 4, (p) => [...p, 0, 2, 0]));
    const br = cities(data.br), us = cities(data.us), brLine = line(data.brLine), usLine = line(data.usLine);
    // the flight, from Maceió to Jacksonville
    const A = vec(-35.735, -9.666), B = vec(-81.656, 30.332), angle = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
    const arc = layer(Array.from({ length: 260 }, (_, i) => {
      const s = i / 259, a = Math.sin((1 - s) * angle) / Math.sin(angle), b = Math.sin(s * angle) / Math.sin(angle);
      return [...A.map((v, k) => v * a + B[k] * b), 0, s, 0.2 * Math.sin(Math.PI * s)];
    }));

    // ---------- script, in seconds ----------
    const DURATION = 18.4;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const smooth = (v) => { const x = clamp(v); return x * x * x * (x * (x * 6 - 15) + 10); };
    const span = (t, a, b) => clamp((t - a) / (b - a));
    // camera: lon and lat at the center of the disc, radius, height of the center
    const WIDE = [-75, 9, 150, 34], BRAZIL = [-53.5, -52, 452, -236], USA = [-97.5, 0, 376, -190];
    const MOVES = [[0.2, 2.3, WIDE, BRAZIL], [6.4, 9, BRAZIL, USA], [12.8, 15, USA, WIDE]];
    const camera = (t) => {
      let cam = WIDE;
      MOVES.forEach(([a, b, from, to]) => { if (t >= a) { const k = smooth(span(t, a, b)); cam = from.map((v, i) => v + (to[i] - v) * k); } });
      const [lon, lat, r, y] = cam;
      // the flight pulls back a little; a slow drift keeps the scene alive (and closes the loop)
      const back = 1 - 0.3 * Math.sin(Math.PI * smooth(span(t, 6.4, 9)));
      return [lon + 2.2 * Math.sin(t / DURATION * Math.PI * 4), lat, r * back, y * back];
    };
    const PINK = { low: [0.56, 0.06, 0.38], top: [1, 0.68, 0.92], flash: [0.7, 0.6, 0.75] };
    const spread = (v) => v * v * (3 - 2 * v) * 0.6 + v * 0.4;
    const SPAN = 0.09;
    const LABELS = [[2.1, 6.7, 'brazil'], [8.6, 12.9, 'usa'], [13.1, 18, 'both']];   // data-* of the scene, already translated

    // ---------- one frame ----------
    let shownNumber = null, shownLabel = null;
    const caption = (t, a, b) => {
      const total = t < 7.6 ? a : t < 12.9 ? b : Math.round(b + a * smooth(span(t, 13.1, 14.7)));
      const text = total.toLocaleString(document.documentElement.lang, { useGrouping: 'always' });
      if (text !== shownNumber) number.textContent = shownNumber = text;
      const now = LABELS.find(([from, to]) => t >= from && t < to);
      const name = now && scene.dataset[now[2]];
      if (now && name !== shownLabel) label.textContent = shownLabel = name;
      const fade = (from, to) => clamp((t - from) / 0.35) * clamp((to - t) / 0.35);
      label.style.opacity = now ? fade(now[0], now[1]) : 0;
      // the number stays from the United States to the total
      number.style.opacity = t < 7.6 ? fade(2.1, 6.7) : fade(8.6, 18);
    };

    const half = [175, 218.75];
    const draw = (l, E, look) => {
      if (E <= 0 && !look.off) return;
      gl.uniform1f(col.u.uE, E); gl.uniform1f(col.u.uSpan, look.span || SPAN);
      gl.uniform1f(col.u.uWide, look.wide); gl.uniform1f(col.u.uLight, look.light ?? 1); gl.uniform1f(col.u.uGain, look.gain ?? 1);
      gl.uniform1f(col.u.uTrail, look.trail ? 1 : 0); gl.uniform1f(col.u.uHead, look.head || 0);
      gl.uniform3fv(col.u.uOff, look.off || [0, 0, 0]); gl.uniform3fv(col.u.uLow, look.low || [0, 0, 0]); gl.uniform3fv(col.u.uTop, look.top || look.low || [0, 0, 0]);
      gl.uniform3fv(col.u.uLow2, look.low2 || look.low || [0, 0, 0]); gl.uniform3fv(col.u.uTop2, look.top2 || look.top || look.low || [0, 0, 0]);
      gl.uniform3fv(col.u.uFlash, look.flash || [0.4, 0.5, 0.55]);
      gl.bindVertexArray(l.vao);
      (look.glow ? [5, 1] : [1]).forEach((soft) => { gl.uniform1f(col.u.uSoft, soft); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); });
    };
    const render = (t) => {
      const [lon, lat, R, y] = camera(t);
      const light = 1 - smooth(span(t, 17.7, 18.35));            // lights out, then the loop starts again
      const cl = Math.cos(lon * RAD), sl = Math.sin(lon * RAD), cp = Math.cos(lat * RAD), sp = Math.sin(lat * RAD);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(sky.p);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2fv(sky.u.uHalf, half); gl.uniform2f(sky.u.uC, 0, y); gl.uniform1f(sky.u.uR, R); gl.uniform2f(sky.u.uRes, canvas.width, canvas.height);
      gl.uniform3f(sky.u.uGlow, 0.01, 0.36, 0.62); gl.uniform3f(sky.u.uRim, 0.56, 0.91, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);   // screen: light over light
      gl.useProgram(col.p);
      // columns of the matrix: where the x, y and z axes of the globe go
      gl.uniformMatrix3fv(col.u.uM, false, [cl, -sp * sl, cp * sl, 0, cp, sp, -sl, -sp * cl, cp * cl]);
      gl.uniform2fv(col.u.uHalf, half); gl.uniform2f(col.u.uC, 0, y); gl.uniform1f(col.u.uR, R);
      gl.uniform1f(col.u.uTall, 0.32); gl.uniform1f(col.u.uPx, half[0] / canvas.width);
      const near = clamp((R - 150) / 250);                        // dots shrink with the globe
      const size = 0.62 + 0.38 * near;

      draw(land, 0, { wide: 1.15 * size, off: [0.12, 0.17, 0.22] });
      const eb = spread(span(t, 2, 5.6)) * (1 + SPAN), eu = spread(span(t, 8.5, 12)) * (1 + SPAN);
      const LINE = { wide: 0.75 * size, low: [0.34, 0.44, 0.52], span: 0.05, light, gain: 0.55 + 0.45 * near };
      draw(brLine, span(t, 1.3, 3.2) * 1.05, LINE);
      draw(usLine, span(t, 7.8, 9.8) * 1.05, LINE);
      const CITY = { wide: 0.95 * size, off: [0.09, 0.13, 0.18], glow: true, light, ...PINK };
      draw(br, eb, CITY);
      draw(us, eu, CITY);
      const fly = smooth(span(t, 6.7, 8.6));
      if (fly > 0) {
        const pulse = t > 13 ? ((t - 13) / 1.7) % 1.25 : fly;
        draw(arc, fly * 1.02, { wide: 1.05 * size, low: [0.56, 0.91, 1], span: 0.02, trail: true, head: pulse, light });
      }
      caption(t, Math.min(br.n, Math.floor(eb * br.n)), Math.min(us.n, Math.floor(eu * us.n)));
    };
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    };
    canvas.addEventListener('webglcontextlost', () => scene.classList.remove('is-live'));
    window.playCase(scene, { duration: DURATION, still: 16, measure, render });
    scene.classList.add('is-live');
  };

  // the data waits until the visitor is close
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    fetch('assets/data/map.json').then((r) => r.json()).then(start, () => {});   // no data: the poster stays
  }, { rootMargin: '900px' });
  io.observe(scene);
})();
