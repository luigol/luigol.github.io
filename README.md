# Site do Luigol

Site estático: HTML, CSS e JavaScript puros, sem dependências.

## Estrutura

```
index.html        ← a página, com os textos em inglês (o idioma padrão)
js/i18n.js        ← textos em português e espanhol, e o seletor de idiomas
css/style.css     ← cores, fontes, layout, animações e versão mobile
js/main.js        ← títulos, rolagem, cases, trajetória, carrossel, chips e conversa
js/hero-spheres.js ← 3 esferas ao vivo (WebGL2), atrás da página toda
js/case-player.js ← roda as animações dos cases: só na tela, toque pausa, repete
js/case-chat.js   ← PatricIA: conversa no WhatsApp
js/case-map.js    ← NexOS: globo com municípios e condados (WebGL2)
js/case-film.js   ← Trocker: toca o vídeo com o mini mapa
assets/
  img/            ← foto, logos e capas dos cases
  video/          ← imagem de capa (aparece se o navegador não tiver WebGL2) e o vídeo do Trocker
  data/           ← dados do NexOS (map.json)
  fonts/          ← Poppins Regular e Medium (SIL Open Font License)
```

## Ver no computador

Na pasta do projeto:

```bash
python -m http.server 8000
```

Depois abra http://localhost:8000. Abrir o `index.html` direto também funciona.

## Editar

- **Textos:** o inglês fica no `index.html`, separado por comentários (HERO, CASES, EMPRESAS, CONVERSA, TRAJETÓRIA, SKILLS). O português e o espanhol ficam no `js/i18n.js`, com a mesma chave. Ao mudar um texto, mude nos três.
- **Texto novo:** marque o elemento com `data-i18n="chave"`, ou um atributo com `data-i18n-<atributo>="chave"`, e crie a chave em `pt` e `es`. Sem tradução, aparece o inglês.
- **Idioma:** vale o `?lang=` do endereço (`?lang=en`, `?lang=pt`, `?lang=es`), depois a última escolha do visitante, depois o idioma do aparelho. Se não for nenhum dos três, inglês.
- **Novo idioma:** acrescente o código no script do `<head>` e em `TAGS`, o dicionário em `TEXT`, a bandeira (`f-xx`) e o botão no `index.html`, e a regra da `.flag` no CSS.
- **Novo case:** copie um `<li class="card">` e acrescente um `<i></i>` em `cards__dots`.
- **Conversa da PatricIA:** os itens `wa__msg`; o tempo da animação se ajusta ao texto.
- **Nova empresa no carrossel:** copie um `<li class="marquee__item">` e troque a imagem. O script repete a lista sozinho.
- **WhatsApp:** o número fica em `data-whatsapp`, no `index.html`, só com dígitos (país + DDD + número).
- **Assuntos da conversa:** cada `<button class="topic">` completa a frase com o seu `data-topic`. O começo da frase (`talk.start`, um por idioma) não muda: é por ele que o agente reconhece quem veio do site.
- **Novo grupo em "Com o que eu construo":** copie um `<li class="skill">`. O texto que aparece ao tocar num chip fica em `data-desc`, traduzido por `data-i18n-data-desc`.
- **Nova etapa na Trajetória:** copie um `<li class="rail__item">`; `node--now` é o ponto cheio (em andamento). No desktop cabem 5 colunas (`.rail__grid`).
- **Cores:** variáveis no topo do `css/style.css` (`--red`, `--bg` etc.).
- **Velocidade do carrossel:** `PX_POR_SEGUNDO` no `js/main.js`.
- **Cache:** ao mudar o CSS ou qualquer arquivo de `js/`, aumente o `?v=` no `index.html` (ex.: `?v=2` → `?v=3`) para os visitantes baixarem a versão nova.

## Publicar

Suba a pasta no GitHub Pages, Netlify ou Vercel. Não há build: é só publicar os arquivos como estão.

## Fontes e licenças

- **Vídeo do Trocker:** trecho de 11 s de Chelsea x PSG, final do Mundial de Clubes de 2025, transmissão da DAZN. Os direitos são da FIFA e da DAZN.
- **Mapa do NexOS:** contornos da [Natural Earth](https://www.naturalearthdata.com/) (domínio público); municípios de [kelvins/municipios-brasileiros](https://github.com/kelvins/municipios-brasileiros) (MIT); condados e população do US Census Bureau; população do Brasil do IBGE, tabela 6579.
- **Ícones do papel de parede do chat:** [Lucide](https://lucide.dev) (ISC).
- **Bandeiras:** emojis do [Twemoji](https://github.com/jdecked/twemoji) (CC BY 4.0).
