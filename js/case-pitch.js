// "Trocker": computer vision over a real play. The video runs with an ellipse on the grass
// under every player; it freezes at the shot, and each ellipse becomes a numbered dot that
// slides to its place on a map of the pitch seen from above. The dots go back along their
// tracks, the play runs again, a heat map shows; then the dots return to the players and
// the video goes on.
//
// Footage: "Goal play in a semi-professional soccer game", Mixkit (Stock Video Free
// License), https://mixkit.co/free-stock-video/goal-play-in-a-semi-professional-soccer-game-43499/
// Everything measured from it was worked out once, offline, and is in assets/data/play.json:
// the camera of every frame and the tracks in meters. Nothing is detected in the browser.
//
// WebGL2, no libraries, plus a 2D canvas on top for the numbers, dots and lines. World units
// are meters: x across the pitch, y along it (0 is the halfway line), z up. Screen units are
// the ones of the other scenes, 350 x 437.5. Without WebGL2 the poster stays.
(function () {
  'use strict';
  const scene = document.querySelector('.pitch');
  if (!scene) return;
  const [canvas, ink] = scene.querySelectorAll('canvas'), video = scene.querySelector('video');
  const number = scene.querySelector('.case-text__number');
  const label = scene.querySelector('.case-text__label');

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (v) => { const x = clamp(v); return x * x * x * (x * (x * 6 - 15) + 10); };
  const between = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // ---------- shader ----------
  // One picture: the video, with the ring and the trail painted on its grass, or the map
  const VS = `#version 300 es
  layout(location=0) in vec2 q; out vec2 vN; void main(){ vN = q; gl_Position = vec4(q, 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 vN; out vec4 o;
  uniform vec3 uE, uR, uU, uF; uniform vec2 uK, uO;      // camera of the frame: eye, right, up, front, half size of the view at 1 m, how far off center
  uniform sampler2D uReal, uHeat; uniform vec4 uRings[6]; uniform vec3 uTrail[40], uView; uniform int uSteps; uniform float uTrace, uMap, uHot, uDim;
  uniform vec4 uPitch, uArea, uGoal; uniform vec2 uArc;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
  float line(float d){ float p = fwidth(d); return clamp((max(.06, p * .75) - abs(d)) / p + .5, 0., 1.); }

  // the last meters the 10 ran and a ring under each player; "key" keeps the paint off the players
  vec3 paint(vec2 g, vec3 c, float key){
    if (uSteps > 1) {
      float best = 1e9, pace = 0., old = 1.;
      for (int i = 0; i < uSteps - 1; i++) {
        vec2 a = uTrail[i].xy, b = uTrail[i + 1].xy - a, p = g - a; float k = clamp(dot(p, b) / max(dot(b, b), 1e-5), 0., 1.), d = length(p - b * k);
        if (d < best) { best = d; pace = mix(uTrail[i].z, uTrail[i + 1].z, k); old = (float(i) + k) / 39.; }
      }
      float fr = max(fwidth(best), 1e-4);
      c = mix(c, mix(vec3(.2, .82, .66), vec3(.99, .8, .2), pace), key * uTrace * (1. - old) * (.9 * smoothstep(fr, -fr, best - .055) + .3 * smoothstep(.3, .03, best)));
    }
    for (int i = 0; i < 6; i++) {
      float q = length(g - uRings[i].xy), fr = max(fwidth(q), 1e-4), size = i == 0 ? .5 : .45, thick = i == 0 ? .042 : .032;
      c = mix(c, uRings[i].w < .5 ? vec3(.99, .78, .16) : vec3(.24, .84, .7), key * uRings[i].z * (smoothstep(fr, -fr, abs(q - size) - thick) + .22 * smoothstep(size, size * .3, q)));
    }
    return c;
  }
  vec3 filmed(){
    vec3 rd = normalize(uF + (vN.x - uO.x) * uK.x * uR + (vN.y - uO.y) * uK.y * uU), c = texture(uReal, vec2(vN.x, -vN.y) * .5 + .5).rgb;
    vec2 g = uE.xy + rd.xy * (rd.z < -1e-4 ? min(-uE.z / rd.z, 1e4) : 1e4);
    return length(g - uE.xy) < 45. ? paint(g, c, smoothstep(.0, .07, c.g - max(c.r, c.b))) : c;
  }
  vec3 ramp(float h){                                                          // yellow, orange, red
    vec3 c = mix(vec3(.86, .9, .2), vec3(1., .8, .1), smoothstep(.12, .4, h));
    c = mix(c, vec3(1., .47, .07), smoothstep(.38, .68, h));
    return mix(c, vec3(.9, .13, .08), smoothstep(.66, .96, h));
  }
  vec3 above(){
    vec2 g = vN * vec2(.8, 1.) * uView.z + uView.xy, a = abs(g);
    // grass, mown in stripes
    float band = smoothstep(-.07, .07, sin(g.y * 3.14159 / (uPitch.y / 6.))), across = smoothstep(-.1, .1, sin(g.x * 3.14159 / (uPitch.x / 3.)));
    vec3 c = mix(vec3(.205, .53, .13), vec3(.315, .665, .195), band * .82 + across * .18);
    c *= 1. + .11 * (noise(g * vec2(11., 15.)) - .5) + .07 * (noise(g * vec2(3.1, 4.7) + 9.) - .5) + .1 * (noise(g * .45) - .5);
    float in_ = step(a.x, uPitch.x) * step(a.y, uPitch.y);
    c *= mix(.86, 1., in_);
    // heat map, under the lines
    float h = texture(uHeat, g / (2. * uPitch.xy) + .5).r * uHot;
    c = mix(c, ramp(h), in_ * smoothstep(.05, .34, h) * .9);
    // lines of the pitch
    vec2 m = vec2(g.x, a.y); float edge = uPitch.y;
    float w = max(line(box(g, uPitch.xy)), max(line(g.y) * step(a.x, uPitch.x), line(length(g) - uPitch.z)));
    w = max(w, max(line(box(m - vec2(0., edge - uArea.y * .5), vec2(uArea.x, uArea.y * .5))), line(box(m - vec2(0., edge - uArea.w * .5), vec2(uArea.z, uArea.w * .5)))));
    w = max(w, line(length(m - vec2(0., edge - uArc.x)) - uArc.y) * step(m.y, edge - uArea.y));
    float spot = min(length(m - vec2(0., edge - uArc.x)), length(g)), px = fwidth(g.y); w = max(w, smoothstep(.17 + px, .17 - px, spot));
    c = mix(c, vec3(.97, 1., .95), w * .94);
    // the goal: net and posts
    vec2 n = g - vec2(uGoal.x, uGoal.y + uGoal.w * .5); float net = box(n, vec2(uGoal.z, uGoal.w * .5));
    vec2 k = abs(fract(n / .37) - .5) * .37;
    c = mix(c, vec3(1.), step(net, 0.) * (.16 + .34 * smoothstep(.05, .0, .185 - max(k.x, k.y))));
    c = mix(c, vec3(1.), max(line(net) * .7, smoothstep(px, -px, box(n + vec2(0., uGoal.w * .5), vec2(uGoal.z, .06)) - .06)));
    return c * (1.05 - .16 * dot(vN * .7, vN * .7));
  }
  void main(){
    vec3 c = uMap < 1. ? filmed() : vec3(0.);
    if (uMap > 0.) c = mix(c, above(), uMap);
    o = vec4(c * uDim, 1.);
  }`;

  const start = ([play, still]) => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return;
    const pen = ink.getContext('2d');
    const { fps, freeze, count, pitch, cams, crops, lens, people, ball } = play;
    const [WIDE, LONG] = pitch.half, [G, , D, GX, GY] = pitch.goal, STAR = 0, KEEPER = 1;

    // ---------- script, in seconds ----------
    const V = freeze / fps, GO = [V + 1.1, V + 2.4], REWIND = [V + 2.75, V + 4.4], REPLAY = [V + 4.55, V + 6.9], HEAT = V + 7.05, BACK = [V + 8.5, V + 9.7];
    const R = BACK[1] + 0.05, DURATION = R + (count - 1 - freeze) / fps;
    const settle = (v) => (v < 0.8 ? v : v - (v - 0.8) ** 2 / 0.4) / 0.9;      // steady, then slows down to a stop
    // instant of the play shown at each moment, in seconds of the video
    const clock = (t) => {
      if (t < REWIND[0]) return Math.min(t, V);
      if (t < REPLAY[0]) return V * (0.5 + 0.5 * Math.cos(Math.PI * span(t, ...REWIND)));
      if (t < R) return V * settle(span(t, ...REPLAY));
      return V + t - R;
    };

    // ---------- who is where ----------
    const at = (list, f) => { const n = clamp(f, 0, count - 1), i = Math.min(Math.floor(n), count - 2), k = n - i; return between(list[i], list[i + 1], k); };
    const seen = (p, f) => p.seen.some(([a, b]) => f >= a && f <= b);
    // stretches in which he is followed: hidden behind someone for less than half a second still counts
    people.forEach((p) => { p.runs = []; p.seen.forEach(([a, b]) => { const last = p.runs[p.runs.length - 1]; if (last && a - last[1] < 12) last[1] = b; else p.runs.push([a, b]); }); });
    const run = (p, f) => p.runs.find(([a, b]) => f >= a && f <= b);

    // ---------- buffers and textures ----------
    const p = gl.createProgram(), u = {};
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const texture = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return x; };
    const picture = (x, source) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const frozen = texture(), moving = texture();
    picture(frozen, still); picture(moving, still);
    // where the play happened: every player at every frame, blurred
    const heat = texture(), CELL = 0.4, HW = Math.round(2 * WIDE / CELL), HH = Math.round(2 * LONG / CELL), map = new Float32Array(HW * HH);
    people.forEach((p, i) => p.track.forEach(([x, y], f) => {
      if (f > freeze || i === KEEPER || (i !== STAR && !seen(p, f))) return;
      const cx = (x + WIDE) / CELL, cy = (y + LONG) / CELL, r = 1.15 / CELL, far = Math.ceil(r * 3);
      for (let j = Math.max(0, Math.floor(cy) - far); j < Math.min(HH, cy + far); j++) for (let k = Math.max(0, Math.floor(cx) - far); k < Math.min(HW, cx + far); k++) map[j * HW + k] += Math.exp(-((k + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (2 * r * r));
    }));
    const top = Math.max(...map);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, HW, HH, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(map, (v) => 255 * Math.pow(v / top, 0.6)));
    // ---------- video ----------
    // While it plays it leads: the scene's time is the time of the picture on screen
    let fresh = false, onScreen = -1, blocked = false, again = null, waiting = 0, without = false;
    if (video.requestVideoFrameCallback) {
      const got = (_, meta) => { fresh = true; onScreen = meta.mediaTime; video.requestVideoFrameCallback(got); if (again) again(); };
      video.requestVideoFrameCallback(got);
    }
    video.addEventListener('seeked', () => { fresh = true; onScreen = video.currentTime; if (again) again(); });
    const HALF = 0.5 / fps;
    const seek = (to) => { if (!video.seeking && Math.abs(video.currentTime - to) > HALF) video.currentTime = to; };
    const roll = (want, playing) => {
      if (Math.abs(video.currentTime - want) > 0.25) seek(want + HALF);
      if (!playing || blocked) { if (!video.paused) video.pause(); seek(want + HALF); return want; }
      if (video.paused) video.play().catch((e) => { if (e.name === 'NotAllowedError') blocked = true; });
      if (!video.requestVideoFrameCallback) { fresh = true; onScreen = video.currentTime; }
      return video.seeking || video.readyState < 3 ? want - 0.02 : Math.max(want - 0.1, video.currentTime);
    };

    // ---------- from meters to the screen ----------
    // through the camera that filmed the frame, or straight from above
    const cam = {}, CROP = 1.25, VIEW = [0, 10.2, 20.6], M = 218.75 / VIEW[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const film = (f) => {
      const c = at(cams, f), [x0, y0, w] = at(crops, f), F = c.slice(3, 6), l = Math.hypot(...F);
      cam.E = c.slice(0, 3); cam.F = F.map((v) => v / l);
      const r = c.slice(6, 9), k = dot(r, cam.F), q = r.map((v, i) => v - k * cam.F[i]), m = Math.hypot(...q);
      cam.R = q.map((v) => v / m); cam.U = cross(cam.R, cam.F);
      cam.K = [w / 2 / lens, w * CROP / 2 / lens]; cam.O = [(960 - x0) / w * 2 - 1, 1 - (540 - y0) / (w * CROP) * 2];
    };
    const project = (p) => {
      const v = [p[0] - cam.E[0], p[1] - cam.E[1], (p[2] || 0) - cam.E[2]], w = Math.max(0.05, dot(v, cam.F));
      return [175 + 175 * (dot(v, cam.R) / w / cam.K[0] + cam.O[0]), 218.75 - 218.75 * (dot(v, cam.U) / w / cam.K[1] + cam.O[1])];
    };
    const above = ([x, y]) => [175 + (x - VIEW[0]) * M, 218.75 - (y - VIEW[1]) * M];

    // ---------- ellipses, dots and lines ----------
    const INK = ['#F7C52C', '#3CC4A4'], TRACK = ['#FFE08A', '#B4F5E6'], WHITE = '#FFFFFF', NIGHT = '#07110F', SHADE = 'rgb(8 44 6)';
    const path = (points) => { pen.beginPath(); points.forEach((p, i) => (i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1]))); };
    const tag = (text, x, y, size, color) => {
      pen.font = `500 ${size}px Poppins, sans-serif`;
      const w = pen.measureText(text).width + size * 0.8, h = size * 1.4;
      pen.beginPath(); pen.roundRect(x, y - h, w, h, 3.5); pen.fillStyle = color; pen.fill();
      pen.fillStyle = NIGHT; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, x + w / 2, y - h / 2 + 0.6);
      return w;
    };
    // the number at the player's feet, under the ellipse
    const RING = (p) => p === people[STAR] ? 0.5 : 0.45, SIZE = (p) => p === people[STAR] ? [11, 12] : [8, 9];
    const feet = (p, f) => { const [x, y] = at(p.track, f), r = RING(p), q = project([x, y]); return [q[0], Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => project([x + r * Math.cos(i * 0.785), y + r * Math.sin(i * 0.785)])[1]))]; };
    const chip = (p, x, y, size, back, front) => {               // centered at x, y
      pen.font = `500 ${size}px Poppins, sans-serif`; pen.textAlign = 'center'; pen.textBaseline = 'middle';
      const w = pen.measureText(p.number).width + size * 0.8, h = size * 1.4;
      if (back > 0) { pen.globalAlpha = back; pen.fillStyle = INK[p.team]; pen.beginPath(); pen.roundRect(x - w / 2, y - h / 2, w, h, 3.5); pen.fill(); }
      pen.globalAlpha = front; pen.fillStyle = NIGHT; pen.fillText(p.number, x, y + 0.6);
    };
    // a player on the map: a dot with the number, dashed while the camera does not see him
    const disc = (p, x, y, alpha, known) => {
      const mine = p === people[STAR], [r, size] = SIZE(p);
      pen.globalAlpha = alpha * 0.35; pen.fillStyle = SHADE; pen.beginPath(); pen.arc(x, y + 1, r + 1, 0, 7); pen.fill();
      pen.beginPath(); pen.arc(x, y, r, 0, 7);
      pen.globalAlpha = alpha * (known ? 1 : 0.45); pen.fillStyle = INK[p.team]; pen.fill();
      pen.globalAlpha = alpha; pen.strokeStyle = WHITE; pen.lineWidth = mine ? 2.4 : 1.6;
      if (!known) pen.setLineDash([2.5, 2.5]);
      pen.stroke(); pen.setLineDash([]);
      chip(p, x, y, size, 0, alpha);
    };
    // from the ellipse on the grass (k = 0) to the dot on the map (k = 1), point by point
    const token = (p, k) => {
      const mine = p === people[STAR], on = at(p.track, freeze), to = above(on), [r, size] = SIZE(p);
      if (!run(p, freeze)) { if (k > 0.6) disc(p, to[0], to[1], span(k, 0.6, 1), false); return; }
      const go = smooth(span(k, 0.08, 1)), low = feet(p, freeze), first = mine ? 13 : 9.5, ring = [];
      for (let i = 0; i < 40; i++) { const c = Math.cos(i * Math.PI / 20), s = Math.sin(i * Math.PI / 20); ring.push(between(project([on[0] + RING(p) * c, on[1] + RING(p) * s]), [to[0] + r * c, to[1] - r * s], go)); }
      path(ring); pen.closePath();
      pen.globalAlpha = span(k, 0.12, 0.6); pen.fillStyle = INK[p.team]; pen.fill();
      pen.globalAlpha = span(k, 0, 0.1); pen.lineWidth = mine ? mix(3, 2.4, k) : mix(2, 1.6, k); pen.strokeStyle = INK[p.team]; pen.stroke();
      pen.globalAlpha = span(k, 0.3, 0.8); pen.strokeStyle = WHITE; pen.stroke();
      const middle = project(on), under = (1 - smooth(span(k, 0.08, 0.6))) * (low[1] + 3 + first * 0.7 - middle[1]);
      chip(p, mix(middle[0], to[0], go), mix(middle[1], to[1], go) + under, mix(first, size, go), 1 - span(k, 0.15, 0.5), 1);
    };
    const beside = (b, f) => {                                   // the ball next to the dot of who has it, never over the number
      people.forEach((p) => {
        const q = above(at(p.track, f)), far = SIZE(p)[0] + 3.5, d = [b[0] - q[0], b[1] - q[1] - 4], l = Math.hypot(...d);
        if (Math.hypot(b[0] - q[0], b[1] - q[1]) < far) b = [q[0] + d[0] / l * far, q[1] + d[1] / l * far];
      });
      return b;
    };
    const shown = (p, f, t) => { const r = run(p, f); return r ? clamp((f - r[0] + 1) / 5) * (r[1] < count - 1 ? clamp((r[1] - f + 1) / 4) : 1) * clamp((t - 0.2) / 0.35) : 0; };
    const overlay = (t, f, k) => {
      const scale = ink.width / 350, star = people[STAR];
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, 350, 438);
      pen.lineCap = pen.lineJoin = 'round';
      if (k <= 0) {
        people.forEach((p, i) => {
          const a = shown(p, f, t);
          if (a <= 0) return;
          const low = feet(p, f), size = i === STAR ? 13 : 9.5;
          chip(p, low[0], low[1] + 3 + size * 0.7, size, a, a);
        });
        // off camera: which side the followed player is on
        if (!seen(star, f)) {
          const p = project(at(star.track, f)), y = clamp(p[1] - 40, 90, 250), a = 0.65 + 0.35 * Math.sin(t * 7);
          pen.globalAlpha = a; const w = tag(star.number, 350 - 40, y + 9, 13, INK[0]);
          pen.fillStyle = INK[0]; path([[314 + w, y - 5], [321 + w, y], [314 + w, y + 5]]); pen.fill();
        }
      }
      if (t > V && t < GO[1]) {                                  // the shot, over the frozen frame
        const shot = clamp((t - V) / 0.3) * (1 - span(k, 0, 0.3));
        for (let n = 4; n < ball.shot.length; n++) { pen.globalAlpha = shot * 0.8 * n / ball.shot.length; pen.strokeStyle = WHITE; pen.lineWidth = 0.5 + 2.6 * n / ball.shot.length; path([project(ball.shot[n - 1]), project(ball.shot[n])]); pen.stroke(); }
      }
      if (k > 0 && k < 1) {
        const from = project(ball.shot[ball.shot.length - 1]), to = beside(above(at(ball.track, freeze)), freeze), b = between(from, to, smooth(span(k, 0.22, 1)));
        [...people].reverse().forEach((p) => token(p, k));
        spot(b, span(k, 0, 0.3));
      }
      if (k >= 1) {
        const back = t < REPLAY[0], data = smooth(span(t, REWIND[0], REWIND[0] + 0.3)) * (1 - smooth(span(t, HEAT, HEAT + 0.5)));
        const here = 1 - smooth(span(t, HEAT, HEAT + 0.4)) * (1 - smooth(span(t, BACK[0] - 0.45, BACK[0] - 0.05)));
        if (data > 0) {
          // where each one ran, drawn first on the way back; the 10 keeps the whole track, yellow where he was faster
          const last = Math.floor(f), along = (p, from, to, draw) => { for (let n = from; n < to; n += 2) draw(above(p.track[n]), above(p.track[Math.min(n + 2, to)]), n); };
          people.forEach((p) => { if (p !== star) along(p, back ? last : Math.max(0, last - 40), back ? Math.min(freeze, last + 40) : last, (a, b, n) => {
            if (!seen(p, n)) return;
            pen.globalAlpha = data * 0.9 * (1 - Math.abs(f - n) / 42); pen.lineWidth = 2.4; pen.strokeStyle = TRACK[p.team]; path([a, b]); pen.stroke();
          }); });
          const away = (n) => !seen(star, n) && n % 6 > 2;       // dashed while he is off camera
          const whole = (from, to) => { pen.beginPath(); along(star, from, to, (a, b, n) => { if (away(n)) return; pen.moveTo(...a); pen.lineTo(...b); }); pen.stroke(); };
          pen.globalAlpha = data * 0.4; pen.lineWidth = 6; pen.strokeStyle = SHADE; whole(back ? last : 0, freeze);
          pen.globalAlpha = data * 0.75; pen.lineWidth = 2.6; pen.strokeStyle = WHITE; whole(last, freeze);
          pen.lineWidth = 3.6; if (!back) along(star, 0, last, (a, b, n) => {
            if (away(n)) return;
            const v = span(star.speed[n], 1.5, 5.5); pen.globalAlpha = data;
            pen.strokeStyle = `rgb(255 ${mix(255, 208, v)} ${mix(235, 30, v)})`; path([a, b]); pen.stroke();
          });
          pen.fillStyle = WHITE;
          if (!back) for (let n = 0; n <= f; n += 3) { const q = above(ball.track[n]); pen.globalAlpha = 0.9 * data; pen.beginPath(); pen.arc(q[0], q[1], 1.2, 0, 7); pen.fill(); }
        }
        if (here > 0) {
          [...people].reverse().forEach((p) => {
            const q = above(at(p.track, f));
            disc(p, q[0], q[1], here, run(p, f));
          });
          spot(beside(above(at(ball.track, f)), f), here * (back ? 1 - span(t, REWIND[0] - 0.2, REWIND[0] + 0.1) : 1) + (back ? span(t, REPLAY[0] - 0.2, REPLAY[0]) : 0));
        }
      }
      pen.globalAlpha = 1;
    };
    const spot = ([x, y], a) => { pen.globalAlpha = a; pen.beginPath(); pen.arc(x, y, 3.6, 0, 7); pen.fillStyle = WHITE; pen.fill(); pen.strokeStyle = NIGHT; pen.lineWidth = 1.1; pen.stroke(); };

    // ---------- number and label ----------
    let shownNumber = null, shownLabel = null, shownText = null;
    const meters = [0]; people[STAR].track.forEach((p, i, l) => { if (i) meters.push(meters[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1])); });
    const TEXTS = [
      [V + 0.2, GO[0] + 0.45, 'chute', () => `${Math.round(ball.speed * 3.6)} km/h`],
      [REPLAY[0], BACK[0] - 0.1, 'percorridos pelo 10', (t) => `${Math.round(at(meters.map((v) => [v]), clock(Math.min(t, REPLAY[1])) * fps)[0])} m`],
    ].sort((a, b) => a[0] - b[0]);
    const caption = (t) => {
      const now = TEXTS.find(([a, b]) => t >= a && t < b);
      if (now) {
        // the digits change ten times a second, not at every frame
        const text = now[3](Math.floor(Math.min(t, now[1] - 0.3) * 10) / 10);
        if (text !== shownNumber) number.textContent = shownNumber = text;
        if (now[2] !== shownLabel) label.textContent = shownLabel = now[2];
      }
      const visible = now ? (clamp((t - now[0]) / 0.25) * clamp((now[1] - t) / 0.25)).toFixed(2) : '0';
      if (visible !== shownText) scene.style.setProperty('--text', shownText = visible);
    };

    // ---------- one frame ----------
    const trail = new Float32Array(40 * 3), rings = new Float32Array(6 * 4);
    const bind = (unit, x, to) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(to, unit); };
    gl.uniform4f(u.uPitch, WIDE, LONG, pitch.circle, 0); gl.uniform4fv(u.uArea, pitch.area); gl.uniform2fv(u.uArc, pitch.arc); gl.uniform4f(u.uGoal, GX, GY, G, D); gl.uniform3fv(u.uView, VIEW);
    let latest = 0, alive = false;
    const render = (t, playing) => {
      // a phone that saves energy may never deliver the video: then it starts at the frozen frame
      if (!playing || video.readyState > 1) waiting = 0;
      else if (!without) { waiting = waiting || performance.now(); without = performance.now() - waiting > 2500; }
      if (without && t < V) t = V + 0.01;
      if (without && t >= R) return DURATION;
      const filmed = t < V || t >= R;
      scene.classList.toggle('is-map', t > GO[1] && t < BACK[0]);
      if (!alive && (without || !filmed || video.readyState > 1)) { alive = true; scene.classList.add('is-live'); }
      if (filmed) {
        t = latest = t < V ? Math.min(V, roll(t, playing)) : R + Math.max(0, roll(V + t - R, playing) - V);
        if (fresh && video.readyState > 1) { picture(moving, video); fresh = false; }
      } else {
        latest = t;
        if (!video.paused) video.pause();
        if (t > GO[1]) seek(V + HALF);
      }
      again = filmed && !playing ? () => { again = null; render(latest); } : null;
      // the ellipses follow the picture that is really on screen
      let f = clock(t) * fps;
      if (filmed) { f = Math.floor((onScreen >= 0 && Math.abs(onScreen - f / fps) < 0.2 ? onScreen : f / fps) * fps + 0.3); f = t < V ? Math.min(f, freeze) : Math.max(f, freeze); }
      const k = filmed || t <= GO[0] ? 0 : t < BACK[0] ? span(t, ...GO) : 1 - span(t, ...BACK), map = smooth(span(k, 0.2, 0.85));
      const dim = smooth(span(t, 0, 0.35)) * (1 - smooth(span(t, DURATION - 0.4, DURATION - 0.05)));
      const star = people[STAR], here = seen(star, f);
      film(k > 0 ? freeze : f);
      gl.viewport(0, 0, canvas.width, canvas.height);
      bind(0, filmed && t !== V ? moving : frozen, u.uReal); bind(1, heat, u.uHeat);
      gl.uniform3fv(u.uE, cam.E); gl.uniform3fv(u.uR, cam.R); gl.uniform3fv(u.uU, cam.U); gl.uniform3fv(u.uF, cam.F); gl.uniform2fv(u.uK, cam.K); gl.uniform2fv(u.uO, cam.O);
      // rings and the last meters the 10 ran, painted on the grass of the video
      const paint = here ? clamp((t - 0.3) / 0.4) * (1 - span(k, 0, 0.3)) : 0;
      let n = 0;
      if (paint > 0) for (; n < 40; n++) {
        const q = f - 3 - n * 1.2;
        if (q < 0) break;
        trail.set([...at(star.track, q), span(star.speed[Math.round(q)], 2, 6)], n * 3);
      }
      people.forEach((p, i) => rings.set([...at(p.track, f), shown(p, f, t) * (1 - span(k, 0, 0.1)), p.team], i * 4));
      gl.uniform4fv(u.uRings, rings); gl.uniform3fv(u.uTrail, trail); gl.uniform1i(u.uSteps, n); gl.uniform1f(u.uTrace, paint);
      gl.uniform1f(u.uMap, map); gl.uniform1f(u.uDim, dim);
      gl.uniform1f(u.uHot, smooth(span(t, HEAT, HEAT + 0.8)) * (1 - smooth(span(t, BACK[0] - 0.4, BACK[0] + 0.1))));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      overlay(t, f, k);
      ink.style.opacity = dim;
      caption(t);
      return t;
    };
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      [[ink, 3], [canvas, 2]].forEach(([c, max]) => { const k = Math.min(dpr, max), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k); if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } });
    };
    canvas.addEventListener('webglcontextlost', () => scene.classList.remove('is-live'));
    window.playCase(scene, { duration: DURATION, still: V + 0.8, measure, render, rest: () => { if (!video.paused) video.pause(); } });
  };

  // everything waits until the visitor is close; the numbers need the font
  const image = (src) => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    // read as a whole, so that jumping back and forth does not depend on the server
    const film = fetch(video.dataset.src).then((r) => r.blob()).then((b) => new Promise((done) => {
      video.addEventListener('loadeddata', done, { once: true });
      video.addEventListener('error', () => { video.src = video.dataset.src; }, { once: true });
      video.preload = 'auto'; video.src = URL.createObjectURL(b); video.load();
      setTimeout(done, 1500);
    })).catch(() => {});
    Promise.all([fetch('assets/data/play.json').then((r) => r.json()), image('assets/img/pitch-frame.jpg'), document.fonts.load('500 20px Poppins').catch(() => {}), film]).then(start);
  }, { rootMargin: '900px' });
  io.observe(scene);
})();
