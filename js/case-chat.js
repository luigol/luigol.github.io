// "Atendimento no WhatsApp com IA": a chat that plays in real time inside the card.
//
// The conversation lives in index.html (.wa__msg). This file only turns it into a
// timeline: the customer types in the field and sends, the agent shows the dots and
// answers. Everything on screen is a function of the time t; js/case-player.js runs it.
(function () {
  'use strict';
  const scene = document.querySelector('.wa');
  if (!scene) return;
  const list = scene.querySelector('.wa__list');
  const dots = scene.querySelector('.wa__dots');
  const bar = scene.querySelector('.wa__bar');
  const field = scene.querySelector('.wa__field');
  const typed = scene.querySelector('.wa__typed');
  const send = scene.querySelector('.wa__send');

  // ---------- timeline, in seconds ----------
  const KEY = 0.05;          // per letter typed by the customer
  const HOLD = 3;            // the finished conversation stays on screen
  const FADE = 0.45;
  let msgs, end;
  const plan = () => {
    let clock = 0.7;
    msgs = [...scene.querySelectorAll('.wa__msg')].map((el) => {
      const mine = el.classList.contains('wa__msg--me');
      const text = el.querySelector('.wa__text').textContent.trim();
      const letters = [...text];                      // keeps an emoji whole
      const start = clock;                            // typing begins
      const at = start + (mine ? letters.length * KEY + 0.35 : 0.9 + Math.min(text.length * 0.008, 0.6));
      // time to read before the other side reacts
      clock = at + (mine ? 0.75 : 0.7 + text.length * 0.017);
      return { el, mine, letters, start, at, ticks: el.querySelector('.wa__ticks'), top: 0, height: 0 };
    });
    end = clock + HOLD;
  };
  plan();

  // ---------- layout ----------
  let view = 0, gap = 0, dotsHeight = 0;
  const measure = () => {
    msgs.forEach((m) => { m.top = m.el.offsetTop; m.height = m.el.offsetHeight; });
    gap = msgs[1].top - msgs[0].top - msgs[0].height;
    dotsHeight = dots.offsetHeight;
    view = bar.offsetTop - gap;                     // the last message rests above the field
  };

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const out = (v) => 1 - (1 - clamp(v)) ** 3;
  const pop = (v) => { const x = clamp(v) - 1; return 1 + 2.2 * x ** 3 + 1.2 * x ** 2; };   // small overshoot

  // ---------- one frame ----------
  let lastText = null;
  const render = (t) => {
    let bottom = 0, draft = '', waiting = null, press = 0;
    msgs.forEach((m) => {
      const p = (t - m.at) / 0.34, shown = p > 0;
      m.el.style.opacity = shown ? clamp(p * 3) : 0;
      m.el.style.transform = shown && p < 1 ? `translateY(${(1 - out(p)) * (m.mine ? 60 : 0)}%) scale(${0.8 + 0.2 * pop(p)})` : '';
      if (m.ticks) m.ticks.classList.toggle('is-read', t > m.at + 0.6);
      if (m.mine) {
        if (t >= m.start && !shown) draft = m.letters.slice(0, Math.ceil((t - m.start) / KEY)).join('');
        if (shown) bottom = Math.max(bottom, m.top + m.height * out(p));
        press = Math.max(press, 1 - Math.abs(t - m.at) / 0.14);
      } else if (t >= m.start) {
        const small = dotsHeight * out((t - m.start) / 0.3);
        bottom = Math.max(bottom, m.top + small + (m.height - small) * out(p));
        if (p < 0.4) waiting = m;
      }
    });
    list.style.transform = `translateY(${-Math.max(0, bottom - view)}px)`;
    list.style.opacity = t > end - FADE ? clamp((end - t) / FADE) : 1;

    dots.style.opacity = waiting ? clamp((t - waiting.start) * 6) * (1 - clamp((t - waiting.at) / 0.12)) : 0;
    if (waiting) {
      dots.style.top = waiting.top + 'px';
      [...dots.querySelectorAll('i')].forEach((d, i) => {
        d.style.opacity = 0.35 + 0.65 * Math.max(0, Math.sin((t - waiting.start) * 6.5 - i * 0.9));
      });
    }

    send.style.transform = press > 0 ? `scale(${1 - 0.14 * press})` : '';
    if (draft !== lastText) {
      lastText = draft;
      typed.textContent = draft;
      bar.classList.toggle('is-typing', draft !== '');
      // a long sentence slides, so its end stays in sight
      typed.style.transform = `translateX(${Math.min(0, field.clientWidth * 0.86 - typed.offsetWidth)}px)`;
    }
  };

  const length = () => ({ duration: end, still: end - FADE - 0.1 });
  const restart = window.playCase(scene, {
    ...length(), render,
    measure: () => { measure(); lastText = null; },
  });
  // another language: other texts, so other times
  document.addEventListener('i18n:change', () => { plan(); restart(length()); });
})();
