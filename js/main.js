// Luigol — comportamento da página (sem dependências)
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 0. Titles: letters come out of a blur ----------
  // Based on Spell UI Blur Reveal (MIT) - github.com/xxtomm/spell-ui.
  // Words stay whole (.w); --c is the letter's place in the title. Screen
  // readers get one plain copy.
  const splitLetters = (el, from) => {
    let c = from;
    const words = el.textContent.trim().split(/\s+/).map((word) => {
      const w = document.createElement('span');
      w.className = 'w';
      for (const ch of word) {
        const letter = document.createElement('i');
        letter.textContent = ch;
        letter.style.setProperty('--c', c++);
        w.append(letter);
      }
      return w;
    });
    const box = document.createElement('span');
    words.forEach((w, i) => { if (i) box.append(' '); box.append(w); });
    return { box, next: c };
  };
  const splitTitles = () => {
    let heroLetters = 0;
    document.querySelectorAll('.hero__title .line').forEach((line) => {
      const { box, next } = splitLetters(line, heroLetters);
      heroLetters = next;
      line.replaceChildren(box);
    });
    document.querySelectorAll('.sec-head h2, .talk h2').forEach((h2) => {
      const label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = h2.textContent.trim();
      const { box } = splitLetters(h2, 0);
      box.setAttribute('aria-hidden', 'true');
      h2.replaceChildren(label, box);
    });
  };
  splitTitles();

  // ---------- 1. Animações ao rolar ----------
  // Cada <section data-animate> ganha .is-visible quando entra na tela;
  // o CSS então dispara as animações dos elementos .reveal dela.
  const sections = document.querySelectorAll('[data-animate]:not(.hero)');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target); // anima só uma vez
        }
      });
    }, { threshold: 0.18 });
    sections.forEach((s) => io.observe(s));
  } else {
    sections.forEach((s) => s.classList.add('is-visible'));
  }

  // ---------- 1a. Opening ----------
  // Photo and title start together, once the font and the photo are
  // ready. On a slow network the title waits 1.5 s at most, and the photo
  // fades in when it arrives.
  const hero = document.querySelector('.hero');
  const photo = document.querySelector('.hero__photo:not(.hero__cut)');
  const cut = document.querySelector('.hero__cut');
  const photoReady = photo.decode().catch(() => {}).then(() => { photo.classList.add('is-in'); cut.classList.add('is-in'); });
  const fontReady = document.fonts ? document.fonts.load('500 1em Poppins').catch(() => {}) : null;
  Promise.race([
    Promise.all([photoReady, fontReady]),
    new Promise((done) => setTimeout(done, 1500)),
  ]).then(() => requestAnimationFrame(() => {
    hero.parentElement.classList.add('is-open');
    hero.classList.add('is-visible');
  }));

  // ---------- 1b. Tied to the scroll ----------
  // Scrolling back undoes all of it: the dimmed spheres behind the conversation,
  // the delivery rows, the fixed contact button and the timeline.
  const scene = document.querySelector('.stage__bg');
  const talk = document.getElementById('conversa');
  const footer = document.querySelector('.footer');
  const pill = document.querySelector('.pill');
  const FAINT = 0.14, TALK = 0.55;
  const smooth = (v) => { const p = Math.max(0, Math.min(1, v)); return p * p * (3 - 2 * p); };
  const updateScene = (vh) => {
    const box = talk.getBoundingClientRect();
    const inHero = smooth(hero.getBoundingClientRect().bottom / vh);
    const inTalk = smooth((Math.min(box.bottom, vh) - Math.max(box.top, 0)) / vh * 1.25);
    scene.style.setProperty('--scene', Math.max(FAINT + (1 - FAINT) * inHero, FAINT + (TALK - FAINT) * inTalk).toFixed(3));
    // only after the conversation, and never over the footer
    pill.classList.toggle('is-on', box.bottom < vh * 0.3 && footer.getBoundingClientRect().top > vh);
  };

  // Timeline: the line goes from the center of the first node to the center of
  // the last. When an item is reached, --p jumps to its node and the CSS runs the
  // line there; the node lights up when it arrives.
  const rails = [...document.querySelectorAll('.rail--scroll')].map((rail) => ({
    rail, line: rail.querySelector('.rail__line'), nodes: [...rail.querySelectorAll('.node')],
  }));
  // layout position of a node inside its rail (ignores running animations)
  const nodeCenter = (node, rail) => {
    let x = node.offsetWidth / 2, y = node.offsetHeight / 2;
    for (let e = node; e && e !== rail; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y };
  };
  const updateRail = ({ rail, line, nodes }, vh) => {
    const top = rail.getBoundingClientRect().top;
    const c = nodes.map((n) => nodeCenter(n, rail));
    const a = c[0], z = c[c.length - 1];
    const vertical = Math.abs(z.x - a.x) < 2 && z.y > a.y, row = Math.abs(z.y - a.y) < 2;
    if (!vertical && !row) {                         // tablet: no line, only nodes
      line.style.cssText = '';
      nodes.forEach((n, i) => n.classList.toggle('is-on', reduceMotion || top + c[i].y < vh * 0.65));
      return;
    }
    const len = vertical ? z.y - a.y : z.x - a.x;
    const at = c.map((k) => (vertical ? k.y - a.y : k.x - a.x) / len);
    line.style.cssText = vertical ? `top:${a.y}px;left:${a.x - 1}px;height:${len}px;bottom:auto`
      : `left:${a.x}px;width:${len}px;right:auto`;
    const read = vertical ? (vh * 0.62 - top - a.y) / len : (vh * 0.8 - top) / (vh * 0.4);
    const reached = reduceMotion ? at.length - 1 : at.filter((k) => read >= k).length - 1;
    rail.style.setProperty('--p', reached < 0 ? 0 : at[reached].toFixed(4));
    nodes.forEach((n, i) => n.classList.toggle('is-on', i <= reached));
  };

  let queued = 0;
  const update = () => {
    queued = 0;
    const vh = window.innerHeight;
    updateScene(vh);
    rails.forEach((r) => updateRail(r, vh));
  };
  const queue = () => { if (!queued) queued = requestAnimationFrame(update); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  update();

  // ---------- 2. Carrossel de empresas ----------
  // Repete os logos até preencher a faixa e duplica o conjunto
  // para o loop (translateX -50%) não ter emenda.
  const track = document.querySelector('.marquee__track');
  if (track) {
    const originals = Array.from(track.children);
    const fill = () => {
      while (track.scrollWidth < window.innerWidth * 1.2) {
        originals.forEach((el) => track.appendChild(el.cloneNode(true)));
      }
      Array.from(track.children).forEach((el) => {
        const copy = el.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        track.appendChild(copy);
      });
      const PX_POR_SEGUNDO = 70; // velocidade do carrossel
      track.style.setProperty('--marquee-duration', (track.scrollWidth / 2 / PX_POR_SEGUNDO) + 's');
    };
    // espera as imagens carregarem para medir a largura certa
    const imgs = track.querySelectorAll('img');
    let pending = imgs.length;
    const done = () => { if (--pending <= 0) fill(); };
    if (!pending) fill();
    imgs.forEach((img) => (img.complete ? done() : (img.addEventListener('load', done), img.addEventListener('error', done))));
  }

  // (3. The hero background now lives in js/hero-spheres.js)

  // ---------- 4. Chips de habilidades ----------
  // Clicar num chip mostra o data-desc dele abaixo dos chips da área.
  // Só um chip fica ativo na página; clicar no ativo de novo fecha.
  const chips = document.querySelectorAll('.skill .tags li[data-desc]');
  let active = null;
  const close = (chip) => {
    chip.classList.remove('is-active');
    chip.setAttribute('aria-pressed', 'false');
    chip.closest('.skill__body').querySelector('.skill__desc').classList.remove('is-open');
  };
  const toggle = (chip) => {
    const wasActive = chip === active;
    if (active) close(active);
    active = null;
    if (wasActive) return;
    const desc = chip.closest('.skill__body').querySelector('.skill__desc');
    desc.innerHTML = '<span></span>';
    desc.firstChild.textContent = chip.dataset.desc;
    desc.classList.add('is-open');
    chip.classList.add('is-active');
    chip.setAttribute('aria-pressed', 'true');
    active = chip;
  };
  chips.forEach((chip) => {
    chip.setAttribute('role', 'button');
    chip.setAttribute('tabindex', '0');
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => toggle(chip));
    chip.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(chip); }
    });
  });

  // ---------- Cases carousel: arrows, keys and dots over a native scroller ----------
  const cards = document.querySelector('.cards');
  const items = [...cards.children];
  const marks = document.querySelectorAll('.cards__dots i');
  const nav = document.querySelector('.cards__nav');
  const arrows = nav.querySelectorAll('button');
  const step = () => items[1].offsetLeft - items[0].offsetLeft;
  const move = (dir) => cards.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
  const markCard = () => {
    const end = cards.scrollLeft >= cards.scrollWidth - cards.clientWidth - 4;
    const at = end ? items.length - 1 : Math.round(cards.scrollLeft / step());
    marks.forEach((d, i) => d.classList.toggle('is-on', i === at));
    nav.hidden = cards.scrollWidth <= cards.clientWidth + 4;    // everything fits
    arrows[0].disabled = cards.scrollLeft < 4;
    arrows[1].disabled = end;
  };
  arrows.forEach((b) => b.addEventListener('click', () => move(+b.dataset.dir)));
  cards.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (dir) { e.preventDefault(); move(dir); }
  });
  cards.addEventListener('scroll', markCard, { passive: true });
  window.addEventListener('resize', markCard);
  markCard();

  // ---------- 5. Conversation ----------
  // A topic types the end of the sentence and updates the WhatsApp link.
  const wa = document.getElementById('wa');
  const footerWa = document.querySelector('.footer [data-topic]');
  const start = document.querySelector('.bubble__start');
  const slot = document.querySelector('.bubble__topic');
  const topics = document.querySelectorAll('.topic');
  const setLink = (link, topic) => {
    const text = start.textContent + ' ' + topic + '.';
    link.href = 'https://wa.me/' + wa.dataset.whatsapp + '?text=' + encodeURIComponent(text);
  };
  let typing = 0;
  topics.forEach((button) => button.addEventListener('click', () => {
    const topic = button.dataset.topic;
    topics.forEach((t) => t.setAttribute('aria-pressed', String(t === button)));
    setLink(wa, topic);
    clearInterval(typing);
    if (reduceMotion) { slot.textContent = topic; return; }
    let i = 0;
    slot.textContent = '';
    slot.classList.add('is-typing');
    typing = setInterval(() => {
      slot.textContent = topic.slice(0, ++i);
      if (i >= topic.length) { clearInterval(typing); slot.classList.remove('is-typing'); }
    }, 32);
  }));
  const fillConversation = () => {
    clearInterval(typing);
    slot.classList.remove('is-typing');
    slot.textContent = document.querySelector('.topic[aria-pressed=true]').dataset.topic;
    setLink(wa, slot.textContent);
    setLink(footerWa, footerWa.dataset.topic);
  };
  fillConversation();

  // ---------- 6. E-mail ----------
  // Build the address at runtime so it never appears in the HTML source.
  // Without JS, the button keeps its LinkedIn fallback link.
  document.querySelectorAll('[data-email-user]').forEach((el) => {
    const email = el.dataset.emailUser + '@' + el.dataset.emailDomain;
    if (el.tagName === 'A') el.href = 'mailto:' + email;
    else el.textContent = email;
  });

  // ---------- 6b. Footer year ----------
  // The HTML keeps a fixed year for when there is no JS.
  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- 7. Another language (js/i18n.js) ----------
  // The texts are already replaced; this redoes what was built from them.
  document.addEventListener('i18n:change', () => {
    splitTitles();
    fillConversation();
    if (active) active.closest('.skill__body').querySelector('.skill__desc span').textContent = active.dataset.desc;
    queue();
  });
})();
