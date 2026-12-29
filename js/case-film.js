// "Trocker": a broadcast play with the camera solved, players and ball in meters, and a live
// mini map. Everything was drawn offline into one video, so the card only plays it.
// Footage: Chelsea x PSG, FIFA Club World Cup 2025 final, DAZN broadcast (short excerpt).
(function () {
  'use strict';
  const scene = document.querySelector('.film');
  if (!scene) return;
  const video = scene.querySelector('video'), DURATION = 11;
  const render = (t, running) => {
    if (running) {
      if (video.paused) video.play().catch(() => {});
      return video.currentTime;
    }
    if (Math.abs(video.currentTime - t) > 0.05) video.currentTime = t;
    return t;
  };
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    video.addEventListener('loadeddata', () => window.playCase(scene, { duration: DURATION, still: 4.2, measure: () => {}, render, rest: () => video.pause() }), { once: true });
    // read as a whole, so that jumping back and forth does not depend on the server
    fetch(video.dataset.src).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => video.dataset.src)
      .then((src) => { video.preload = 'auto'; video.src = src; });
  }, { rootMargin: '900px' });
  io.observe(scene);
})();
