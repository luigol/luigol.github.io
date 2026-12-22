# Site do Luigol

Site estático: HTML, CSS e JavaScript puros, sem dependências.

## Estrutura

```
index.html        ← todos os textos (é aqui que você edita o conteúdo)
css/style.css     ← cores, fontes, layout, animações e versão mobile
js/main.js        ← títulos, rolagem, trajetória, carrossel, chips e conversa
js/hero-spheres.js ← 3 esferas ao vivo (WebGL2), atrás do hero e da conversa
assets/
  img/            ← foto e logos
  video/          ← imagem de capa (aparece se o navegador não tiver WebGL2)
  fonts/          ← Poppins Regular e Medium (SIL Open Font License)
```

## Ver no computador

Na pasta do projeto:

```bash
python -m http.server 8000
```

Depois abra http://localhost:8000. Abrir o `index.html` direto também funciona.

## Editar

- **Textos:** estão todos no `index.html`, separados por comentários (HERO + CONVERSATION, O QUE EU ENTREGO, EMPRESAS, TRAJETÓRIA, SKILLS).
- **Nova empresa no carrossel:** copie um `<li class="marquee__item">` e troque a imagem. O script repete a lista sozinho.
- **WhatsApp:** o número fica em `data-whatsapp`, no `index.html`, só com dígitos (país + DDD + número).
- **Assuntos da conversa:** cada `<button class="topic">` completa a frase com o seu `data-topic`. O começo da frase não muda: é por ele que o agente reconhece quem veio do site.
- **Novo grupo em "Com o que eu construo":** copie um `<li class="skill">`. O texto que aparece ao tocar num chip fica em `data-desc`.
- **Nova etapa na Trajetória:** copie um `<li class="rail__item">`; `node--now` é o ponto cheio (em andamento). No desktop cabem 5 colunas (`.rail__grid`).
- **Cores:** variáveis no topo do `css/style.css` (`--red`, `--bg` etc.).
- **Velocidade do carrossel:** `PX_POR_SEGUNDO` no `js/main.js`.
- **Cache:** ao mudar `css/style.css` ou `js/main.js`, aumente o `?v=` no `index.html` (ex.: `?v=2` → `?v=3`) para os visitantes baixarem a versão nova.

## Publicar

Suba a pasta no GitHub Pages, Netlify ou Vercel. Não há build: é só publicar os arquivos como estão.
