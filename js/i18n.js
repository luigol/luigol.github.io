// Languages: English is the text in index.html; the other languages are the dictionaries below.
//
// index.html marks what is translated: data-i18n="key" for the content of an element and
// data-i18n-<attribute>="key" for one of its attributes. The <head> has already chosen the
// language and written it in <html lang>. After a change, the document gets 'i18n:change'.
(function () {
  'use strict';
  const TAGS = { en: 'en', pt: 'pt-BR', es: 'es' };
  const ATTRS = ['aria-label', 'alt', 'content', 'data-desc', 'data-topic', 'data-brazil', 'data-usa', 'data-both'];
  const TEXT = {
    en: {},                    // read from the page
    pt: {
      'meta.title': 'Luigol — Engenharia de dados, Fullstack e Automação',
      'meta.description': 'Luigi Caldas (Luigol): resolvo problemas com tecnologia, de dados a software, de automações a IA.',
      'hero.photo': 'Foto de Luigol',
      'nav.label': 'Principal',
      'hero.title': 'Resolvo problemas com dados, software, automações e IA',
      'hero.line1': 'Resolvo',
      'hero.line2': 'problemas com',
      'hero.word1': 'dados',
      'hero.word3': 'automações',
      'hero.word4': 'IA',
      'hero.scroll': 'Rolar para o conteúdo',
      'cases.title': 'Cases',
      'cases.previous': 'Anterior',
      'cases.next': 'Próximo',
      'patricia.scene': 'Conversa simulada: a PatricIA atende um cliente no WhatsApp às 22h47, coleta os dados do seguro e passa ao consultor. Toque para pausar.',
      'chat.day': 'Hoje',
      'chat.1': 'Oi, quero fazer o seguro do meu carro',
      'chat.2': 'Oi! Sou a PatricIA, a IA da PatriBem. Qual é o modelo e o ano?',
      'chat.4': 'Anotado! E como você usa o carro?',
      'chat.4a': 'Lazer',
      'chat.4b': 'Ida ao trabalho',
      'chat.4c': 'Ferramenta de trabalho',
      'chat.6': 'Pronto! Já adiantei tudo para o consultor. Ele fala com você amanhã cedo.',
      'chat.7': 'Valeu! 🙌',
      'patricia.text': 'Criei a assistente de IA que atende no WhatsApp da PatriBem Seguros, de dia e de noite. Ela coleta os dados da cotação e passa tudo pronto ao consultor. O follow-up de quem não responde também é automático. <strong>Foram mais de 500 conversas em 15 dias.</strong>',
      'nexos.scene': 'Globo animado: os 5.571 municípios do Brasil e os 3.144 condados dos Estados Unidos acendem um a um, com a altura da população. Toque para pausar.',
      'nexos.brazil': 'municípios do Brasil',
      'nexos.usa': 'condados dos Estados Unidos',
      'nexos.both': 'Brasil + Estados Unidos',
      'nexos.text': 'Plataforma de geomarketing que mapeia o mercado de cada cidade. Como Engenheiro de Dados, construí a arquitetura que a alimenta com <strong>mais de 400 indicadores sociais e econômicos</strong> do Brasil e dos Estados Unidos.',
      'trocker.scene': 'Um gol visto pelo Trocker: em cima, a transmissão com uma elipse em cada jogador, a velocidade do camisa 10 e a linha por onde ele correu; embaixo, um mini mapa com todos os jogadores e a bola em tempo real. Toque para pausar.',
      'trocker.text': 'Criei na EJEFE para analisar atletas da base do CRB. <strong>A partir de um único vídeo</strong>, o software segue cada jogador e calcula velocidade, distância percorrida e mapa de calor.',
      'companies.title': 'Por onde já passei',
      'companies.label': 'Empresas',
      'talk.title': 'Vamos construir algo juntos?',
      'talk.topics': 'Assunto',
      'topic.agent': 'Agente de IA',
      'topic.agent.end': 'um agente de IA',
      'topic.site': 'Site',
      'topic.site.end': 'um site',
      'topic.system': 'Sistema',
      'topic.system.end': 'um sistema',
      'topic.vision': 'Visão computacional',
      'topic.vision.end': 'visão computacional',
      'topic.automation': 'Automação',
      'topic.automation.end': 'automação',
      'topic.data': 'Ciência de dados',
      'topic.data.end': 'ciência de dados',
      'talk.start': 'Oi, Luigol! Vim pelo site e quero falar sobre',
      'talk.open': 'Abrir no WhatsApp',
      'talk.email': 'ou por e-mail',
      'journey.title': 'Trajetória',
      'journey.1.date': 'fev 2025',
      'journey.2.date': 'abr 2025',
      'journey.3.date': 'set 2025 — hoje',
      'journey.4.date': 'jan 2026 — abr 2026',
      'journey.5.date': 'nov 2026 — hoje',
      'journey.1.logo': 'Instituto de Computação — UFAL',
      'journey.1.name': 'Instituto de Computação',
      'journey.1.text': '<strong>Engenharia da Computação</strong> na UFAL. Entrei em 5º lugar na ampla concorrência.',
      'journey.2.text': '<strong>Coordenador de Tecnologia.</strong> Criei o Trocker: visão computacional para o desempenho de atletas de base do CRB.',
      'journey.3.text': '<strong>Engenheiro de Dados</strong> na NexOS, que mapeia o mercado nos 5.571 municípios do Brasil.',
      'journey.4.text': '<strong>Único calouro do meu curso selecionado</strong> no processo seletivo do Edge Academy voltado para talentos do Instituto de Computação.',
      'journey.5.text': '<strong>Criei a PatricIA,</strong> agente de IA que atende os clientes da corretora no WhatsApp.',
      'skills.title': 'Com o que eu construo',
      'skills.data': 'Dados',
      'skills.ai': 'IA',
      'skills.basics': 'Fundamentos',
      'skill.agents': 'Agentes conversacionais',
      'skill.rest': 'APIs REST',
      'skill.structures': 'Estruturas de dados',
      'skill.logic': 'Lógica',
      'skill.python.desc': 'Linguagem para dados, automação e backend',
      'skill.sql.desc': 'Structured Query Language: consultas a bancos de dados relacionais',
      'skill.bigquery.desc': 'Data warehouse do Google para consultas SQL em grande escala',
      'skill.cloudrun.desc': 'Containers que rodam sob demanda no GCP',
      'skill.etl.desc': 'Extract, Transform, Load: extrair, transformar e carregar dados',
      'skill.agents.desc': 'Assistentes que conversam, seguem etapas e tomam decisões',
      'skill.claude.desc': 'Modelos de linguagem da Anthropic',
      'skill.rag.desc': 'Retrieval-Augmented Generation: respostas baseadas nos documentos da empresa',
      'skill.opencv.desc': 'Open Source Computer Vision: biblioteca de visão computacional',
      'skill.yolo.desc': 'You Only Look Once: detecção de objetos em tempo real',
      'skill.javascript.desc': 'Linguagem que dá interatividade às páginas web',
      'skill.react.desc': 'Biblioteca para criar interfaces em componentes',
      'skill.fastapi.desc': 'Framework Python para criar APIs',
      'skill.flask.desc': 'Framework Python leve para web e APIs',
      'skill.rest.desc': 'Interfaces HTTP para sistemas trocarem dados',
      'skill.c.desc': 'Linguagem de baixo nível, base de sistemas operacionais',
      'skill.haskell.desc': 'Linguagem funcional pura e fortemente tipada',
      'skill.structures.desc': 'Listas, pilhas, filas, árvores e grafos',
      'skill.logic.desc': 'Raciocínio formal por trás dos algoritmos',
      'footer.topic': 'um projeto',
      'footer.top': 'Voltar ao topo',
      'pill': 'Conversar',
      'nav.language': 'Idioma',
    },
    es: {
      'meta.title': 'Luigol — Ingeniería de datos, Full-stack y Automatización',
      'meta.description': 'Luigi Caldas (Luigol): resuelvo problemas con tecnología, de datos a software, de automatización a IA.',
      'hero.photo': 'Foto de Luigol',
      'nav.label': 'Principal',
      'hero.title': 'Resuelvo problemas con datos, software, automatización e IA',
      'hero.line1': 'Resuelvo',
      'hero.line2': 'problemas con',
      'hero.word1': 'datos',
      'hero.word3': 'automatización',
      'hero.word4': 'IA',
      'hero.scroll': 'Ir al contenido',
      'cases.title': 'Casos',
      'cases.previous': 'Anterior',
      'cases.next': 'Siguiente',
      'patricia.scene': 'Conversación simulada: PatricIA atiende a un cliente por WhatsApp a las 22:47, reúne los datos del seguro y los pasa al asesor. Toca para pausar.',
      'chat.day': 'Hoy',
      'chat.1': 'Hola, quiero contratar un seguro para mi auto',
      'chat.2': '¡Hola! Soy PatricIA, la IA de PatriBem. ¿Cuál es el modelo y el año?',
      'chat.4': '¡Anotado! ¿Y cómo usas el auto?',
      'chat.4a': 'Ocio',
      'chat.4b': 'Ir al trabajo',
      'chat.4c': 'Herramienta de trabajo',
      'chat.6': '¡Listo! Ya le adelanté todo al asesor. Hablará contigo mañana temprano.',
      'chat.7': '¡Gracias! 🙌',
      'patricia.text': 'Creé la asistente de IA que atiende el WhatsApp de PatriBem Seguros, de día y de noche. Reúne los datos de la cotización y le pasa todo listo al asesor. El seguimiento a quienes no responden también es automático. <strong>Fueron más de 500 conversaciones en 15 días.</strong>',
      'nexos.scene': 'Globo animado: los 5.571 municipios de Brasil y los 3.144 condados de Estados Unidos se encienden uno a uno, con la altura de su población. Toca para pausar.',
      'nexos.brazil': 'municipios de Brasil',
      'nexos.usa': 'condados de Estados Unidos',
      'nexos.both': 'Brasil + Estados Unidos',
      'nexos.text': 'Plataforma de geomarketing que mapea el mercado de cada ciudad. Como Ingeniero de Datos, construí la arquitectura que la alimenta con <strong>más de 400 indicadores sociales y económicos</strong> de Brasil y Estados Unidos.',
      'trocker.scene': 'Un gol visto por Trocker: arriba, la transmisión con una elipse en cada jugador, la velocidad del número 10 y la línea por donde corrió; abajo, un minimapa con todos los jugadores y el balón en tiempo real. Toca para pausar.',
      'trocker.text': 'Lo creé en EJEFE para analizar a los jugadores de la cantera del CRB. <strong>A partir de un solo video</strong>, el software sigue a cada jugador y calcula su velocidad, la distancia recorrida y el mapa de calor.',
      'companies.title': 'Por dónde he pasado',
      'companies.label': 'Empresas',
      'talk.title': '¿Construimos algo juntos?',
      'talk.topics': 'Tema',
      'topic.agent': 'Agente de IA',
      'topic.agent.end': 'un agente de IA',
      'topic.site': 'Sitio web',
      'topic.site.end': 'un sitio web',
      'topic.system': 'Sistema',
      'topic.system.end': 'un sistema',
      'topic.vision': 'Visión por computadora',
      'topic.vision.end': 'visión por computadora',
      'topic.automation': 'Automatización',
      'topic.automation.end': 'automatización',
      'topic.data': 'Ciencia de datos',
      'topic.data.end': 'ciencia de datos',
      'talk.start': '¡Hola, Luigol! Vengo de tu sitio web y quiero hablar sobre',
      'talk.open': 'Abrir en WhatsApp',
      'talk.email': 'o por correo',
      'journey.title': 'Trayectoria',
      'journey.1.date': 'feb 2025',
      'journey.2.date': 'abr 2025',
      'journey.3.date': 'sep 2025 — hoy',
      'journey.4.date': 'ene 2026 — abr 2026',
      'journey.5.date': 'nov 2026 — hoy',
      'journey.1.logo': 'Instituto de Computación — UFAL',
      'journey.1.name': 'Instituto de Computación',
      'journey.1.text': '<strong>Ingeniería en Computación</strong> en la UFAL. Ingresé en 5.º lugar en la admisión general.',
      'journey.2.text': '<strong>Coordinador de Tecnología.</strong> Creé Trocker: visión por computadora para el rendimiento de los jugadores de la cantera del CRB.',
      'journey.3.text': '<strong>Ingeniero de Datos</strong> en NexOS, que mapea el mercado en los 5.571 municipios de Brasil.',
      'journey.4.text': '<strong>Único estudiante de primer año de mi carrera seleccionado</strong> en el proceso de selección de Edge Academy para talentos del Instituto de Computación.',
      'journey.5.text': '<strong>Creé a PatricIA,</strong> la agente de IA que atiende a los clientes de la corredora de seguros en WhatsApp.',
      'skills.title': 'Con qué construyo',
      'skills.data': 'Datos',
      'skills.ai': 'IA',
      'skills.basics': 'Fundamentos',
      'skill.agents': 'Agentes conversacionales',
      'skill.rest': 'APIs REST',
      'skill.structures': 'Estructuras de datos',
      'skill.logic': 'Lógica',
      'skill.python.desc': 'Lenguaje para datos, automatización y backend',
      'skill.sql.desc': 'Structured Query Language: consultas a bases de datos relacionales',
      'skill.bigquery.desc': 'Data warehouse de Google para consultas SQL a gran escala',
      'skill.cloudrun.desc': 'Contenedores que se ejecutan bajo demanda en GCP',
      'skill.etl.desc': 'Extract, Transform, Load: extraer, transformar y cargar datos',
      'skill.agents.desc': 'Asistentes que conversan, siguen pasos y toman decisiones',
      'skill.claude.desc': 'Modelos de lenguaje de Anthropic',
      'skill.rag.desc': 'Retrieval-Augmented Generation: respuestas basadas en los documentos de la empresa',
      'skill.opencv.desc': 'Open Source Computer Vision: biblioteca de visión por computadora',
      'skill.yolo.desc': 'You Only Look Once: detección de objetos en tiempo real',
      'skill.javascript.desc': 'Lenguaje que da interactividad a las páginas web',
      'skill.react.desc': 'Biblioteca para crear interfaces con componentes',
      'skill.fastapi.desc': 'Framework de Python para crear APIs',
      'skill.flask.desc': 'Framework ligero de Python para web y APIs',
      'skill.rest.desc': 'Interfaces HTTP para que los sistemas intercambien datos',
      'skill.c.desc': 'Lenguaje de bajo nivel, base de los sistemas operativos',
      'skill.haskell.desc': 'Lenguaje funcional puro y fuertemente tipado',
      'skill.structures.desc': 'Listas, pilas, colas, árboles y grafos',
      'skill.logic.desc': 'Razonamiento formal detrás de los algoritmos',
      'footer.topic': 'un proyecto',
      'footer.top': 'Volver arriba',
      'pill': 'Hablemos',
      'nav.language': 'Idioma',
    },
  };

  // ---------- translation ----------
  // every translated spot in the page: its key, and how to read and write it
  const eachSpot = (visit) => {
    document.querySelectorAll('[data-i18n]').forEach((el) => visit(el.dataset.i18n, () => el.innerHTML, (v) => { el.innerHTML = v; }));
    ATTRS.forEach((name) => document.querySelectorAll(`[data-i18n-${name}]`).forEach((el) =>
      visit(el.getAttribute('data-i18n-' + name), () => el.getAttribute(name), (v) => el.setAttribute(name, v))));
  };
  const root = document.documentElement;
  const current = () => root.lang.slice(0, 2);
  // a missing translation falls back to English
  const translate = (lang) => eachSpot((key, read, write) => write(TEXT[lang][key] ?? TEXT.en[key]));

  eachSpot((key, read) => { TEXT.en[key] = read(); });
  if (current() !== 'en') translate(current());

  // ---------- picker ----------
  const picker = document.querySelector('.lang');
  const button = picker.querySelector('.lang__btn');
  const options = [...picker.querySelectorAll('[data-lang]')];
  const open = (on) => button.setAttribute('aria-expanded', String(on));
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const mark = () => options.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.lang === current())));

  const choose = (lang) => {
    if (lang === current()) return;
    root.lang = TAGS[lang];
    translate(lang);
    mark();
    try { localStorage.setItem('lang', lang); } catch (e) {}
    // the address always opens in the language on screen, so it can be shared
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    } catch (e) {}
    document.dispatchEvent(new Event('i18n:change'));
  };

  button.addEventListener('click', () => open(!isOpen()));
  options.forEach((o) => o.addEventListener('click', () => { choose(o.dataset.lang); open(false); button.focus({ preventScroll: true }); }));
  document.addEventListener('click', (e) => { if (!picker.contains(e.target)) open(false); });
  picker.addEventListener('focusout', (e) => { if (e.relatedTarget && !picker.contains(e.relatedTarget)) open(false); });
  picker.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { open(false); button.focus(); } });
  mark();
})();
