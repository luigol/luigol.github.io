// Plays a card scene that is a function of time: render(t), 0..duration, in a loop.
// It runs only while the card is on screen; a tap (or Enter) pauses it. With
// prefers-reduced-motion it shows one still frame, at the time `still`. A scene that waits
// for something (a video) may return the time it is really at; `rest` runs when it stops.
// Returns restart({ duration, still }): back to the beginning, with a new length.
'use strict';
window.playCase = function (scene, { duration, still, measure, render, rest = () => {} }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = calm ? still : 0, last = 0, running = false, onScreen = false, paused = false;
  scene.seek = (time) => { t = time; render(t, false); };   // handy in the console
  scene.duration = duration;

  measure();
  render(t, false);
  new ResizeObserver(() => { measure(); render(t, running); }).observe(scene);
  const restart = (next) => {
    ({ duration, still } = next);
    scene.duration = duration;
    t = calm ? still : 0;
    measure();
    render(t, running);
  };
  if (calm) return restart;

  const frame = (now) => {
    if (!running) return;
    t += Math.min((now - last) / 1000, 0.05);
    last = now;
    if (t >= duration) t -= duration;
    t = render(t, true) ?? t;
    requestAnimationFrame(frame);
  };
  const update = () => {
    const play = onScreen && !paused && !document.hidden;
    if (play && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!play) { running = false; rest(); }
  };
  const toggle = () => {
    paused = !paused;
    scene.classList.toggle('is-paused', paused);
    scene.setAttribute('aria-pressed', String(paused));
    update();
  };
  scene.setAttribute('role', 'button');
  scene.tabIndex = 0;
  scene.addEventListener('click', toggle);
  scene.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }, { threshold: 0.6 }).observe(scene);
  document.addEventListener('visibilitychange', update);
  return restart;
};
