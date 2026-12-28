<div align="center">

<img src="docs/readme/topo.webp" alt="Abertura do site: o velório pega fogo com a rolagem, os caixões estouram e o título “Elas voltaram.” se condensa a partir da fumaça" width="100%">

<br>

# Fire After Ashes · projeto de fã

**Uma landing page que conta, na rolagem, o retorno do K/DA em 2026:<br>do velório em chamas ao palco sob chuva de confete.**

<br>

![React](https://img.shields.io/badge/React_18-140a12?style=for-the-badge&logo=react&logoColor=e0305c)
![TypeScript](https://img.shields.io/badge/TypeScript_strict-140a12?style=for-the-badge&logo=typescript&logoColor=e0305c)
![Vite](https://img.shields.io/badge/Vite_5-140a12?style=for-the-badge&logo=vite&logoColor=e0305c)
![three.js](https://img.shields.io/badge/three.js-140a12?style=for-the-badge&logo=threedotjs&logoColor=e0305c)
![GSAP](https://img.shields.io/badge/GSAP_+_ScrollTrigger-140a12?style=for-the-badge&logo=greensock&logoColor=e0305c)
![Blender](https://img.shields.io/badge/Blender-140a12?style=for-the-badge&logo=blender&logoColor=e0305c)
![GLSL](https://img.shields.io/badge/GLSL-140a12?style=for-the-badge&logo=opengl&logoColor=e0305c)

[Clipe oficial](https://www.youtube.com/watch?v=Mmw-PpWhKFg) · [Seções](#-a-página-seção-por-seção) · [Stack](#-linguagens-e-ferramentas) · [Modelos 3D](#-modelos-3d) · [Como rodar](#-como-rodar)

</div>

---

## ✦ Sobre

Em outubro de 2026, depois de seis anos sem música inédita, o K/DA, o grupo virtual de League of Legends, voltou com **FIRESTARTER**: um clipe animado pela Fortiche (o estúdio de *Arcane*), um EP de quatro faixas e duas vozes novas.

Este site é uma homenagem de fã, **gratuita e sem fins comerciais**. A ideia central: **cada efeito nasce de um momento do clipe**. O velório que pega fogo, a chama que passa da Evelynn para a Ahri, a Akali rasgando a página de skate, o caixão que se abre para revelar a Kai'Sa e o coração do Encanto da Ahri viraram cenas guiadas pela rolagem, com vídeo, 3D e shaders escritos à mão.

<table>
<tr>
<td align="center"><b>11</b><br><sub>seções</sub></td>
<td align="center"><b>5</b><br><sub>modelos 3D feitos no Blender</sub></td>
<td align="center"><b>7</b><br><sub>cenas WebGL com shaders próprios</sub></td>
<td align="center"><b>~10,7 mil</b><br><sub>linhas em TS, TSX e CSS</sub></td>
<td align="center"><b>PT · EN</b><br><sub>dois idiomas</sub></td>
</tr>
</table>

---

## ✦ Demonstração

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/rasante.webp" alt="A kama da Akali fura a ficha da Ahri, a página se rasga em duas metades e revela a Akali passando de skate" width="100%">
<p><b>O rasante</b>: a lâmina da Akali, um modelo 3D, fura a ficha da Ahri, a página se rasga em duas metades e o vídeo do skate passa pela fenda. Faíscas e lascas de papel são desenhadas em Canvas 2D, quadro a quadro, sincronizadas com a rolagem.</p>
</td>
<td width="50%" valign="top">
<img src="docs/readme/caixao.webp" alt="Um caixão 3D entra no palco enevoado, gira e se abre; de dentro surge a Kai'Sa" width="100%">
<p><b>Do caixão para o palco</b>: um caixão 3D com iluminação de estúdio entra no palco enevoado, gira e abre a tampa. Uma luz magenta acende por dentro e a Kai'Sa surge por uma máscara que nasce exatamente na porta.</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/coracao.webp" alt="Um coração de neon se desenha, ganha uma borda de fogo e é empurrado contra a tela" width="100%">
<p><b>O Encanto da Ahri</b> (2:18 do clipe): o coração de neon se desenha sozinho, o fogo sobe da ponta até os lobos e, com a rolagem, a Ahri o empurra contra a tela. Uma frase prepara o gesto e outra fecha depois do clarão.</p>
</td>
<td width="50%" valign="top">
<img src="docs/readme/mapa.webp" alt="Mapa 3D de Runeterra com relevo, que inclina com o mouse e destaca a região de cada personagem" width="100%">
<p><b>O mundo delas</b>: Runeterra em 3D, com relevo gerado a partir de um mapa de altura, montado num Web Worker. O mapa inclina seguindo o mouse e destaca a região de origem de cada personagem.</p>
</td>
</tr>
<tr>
<td colspan="2" valign="top">
<img src="docs/readme/botao.webp" alt="Botão 'Assistir o clipe' com contorno de fogo animado sobre o trecho do clipe em que as quatro andam à frente da onda de fogo" width="100%">
<p><b>Assista</b>: o fundo é o trecho de 1:28 a 1:30 do clipe, com as quatro à frente da onda de fogo. O botão tem um contorno de fogo modelado no Blender e animado por shader, com ruído diferente de cada lado para as chamas não saírem espelhadas.</p>
</td>
</tr>
</table>

<details>
<summary><b>Ver mais telas</b></summary>
<br>
<table>
<tr>
<td><img src="docs/readme/tela_retorno.webp" alt="Seção O retorno: 'Seis anos de silêncio' com números do lançamento"></td>
<td><img src="docs/readme/tela_quatro.webp" alt="Ficha da Ahri, com retrato em tela cheia e história"></td>
</tr>
<tr>
<td><img src="docs/readme/tela_vozes.webp" alt="Seção As vozes, com as quatro cantoras"></td>
<td><img src="docs/readme/tela_tempo.webp" alt="Linha do tempo de 2018 a 2026, com as três eras"></td>
</tr>
<tr>
<td><img src="docs/readme/tela_ep.webp" alt="Seção do EP FIRESTARTER, com as quatro faixas"></td>
<td><img src="docs/readme/tela_videos.webp" alt="Seção Além do clipe, com os vídeos de cada faixa"></td>
</tr>
<tr>
<td colspan="2"><img src="docs/readme/tela_rodape.webp" alt="Rodapé com o retrato vermelho do grupo, créditos e o aviso da Riot"></td>
</tr>
</table>
</details>

---

## ✦ A página, seção por seção

| # | Seção | O que acontece | Como foi feito |
|:-:|---|---|---|
| 1 | **Elas voltaram.** | O velório pega fogo com a rolagem, os caixões estouram e o título se condensa a partir da fumaça | Vídeo controlado pela rolagem, filtros SVG de turbulência por letra e nuvens em Canvas 2D. A página espera o título terminar antes de seguir |
| 2 | **O retorno** | “Seis anos de silêncio”: as palavras acendem conforme a leitura | GSAP ScrollTrigger com *scrub* |
| 3 | **O mundo delas** | Runeterra em 3D, com a região de cada uma | three.js, mapa de altura deslocado num Web Worker, inclinação pelo mouse |
| 4 | **As quatro** | Uma ficha em tela cheia por personagem, ligadas por três passagens do clipe: a chama, o rasante e o caixão | Vídeos *all-intra* para busca quadro a quadro, cena 3D da kama e do caixão, recortes com `clip-path` |
| 5 | **As vozes** | As cantoras por trás de cada personagem | Fotos responsivas em AVIF/WebP |
| 6 | **A trajetória** | De 2018 a 2026, em três eras, com vídeo em cada uma | Colunas que se abrem no hover; no celular, pela rolagem |
| 7 | **O disco** | O EP e os botões para Spotify, Apple Music e Deezer | Ícones do Simple Icons (CC0) |
| 8 | **Além do clipe** | Lyric videos, visualizers e concept videos de cada faixa | YouTube incorporado sob demanda, com navegação por teclado |
| 9 | **Feito por fãs** | Arte e cosplay da comunidade, com crédito para cada autor | Posts públicos do Instagram incorporados na íntegra, carregados aos poucos |
| 10 | **Interlúdio** | O coração do Encanto da Ahri empurrado contra a tela | Modelo do Blender e shader de neon e fogo em GLSL |
| 11 | **Assista** | Convite para o clipe inteiro | Vídeo em loop e contorno de fogo em 3D no botão |
| — | **Rodapé** | Créditos, autoria e o aviso obrigatório da Riot | O retrato vira negativo no hover |

O **trilho lateral** acompanha a página inteira: uma gota de metal cromado com fogo, também modelada no Blender, desce pelo trilho e mostra em que seção você está.

---

## ✦ Linguagens e ferramentas

### No código

| | Linguagem / biblioteca | Para quê |
|---|---|---|
| <img src="https://cdn.simpleicons.org/typescript/e0305c" width="18"> | **TypeScript** 5.6 (modo `strict`) | Toda a lógica: cenas, rolagem, dados, dicionários de idioma tipados |
| <img src="https://cdn.simpleicons.org/react/e0305c" width="18"> | **React** 18 + **TSX** | Componentes de cada seção |
| <img src="https://cdn.simpleicons.org/css/e0305c" width="18"> | **CSS Modules** + variáveis CSS | Estilo por componente e *tokens* de cor, tipo e espaço (`--carmim`, `--noite`, `--titulo-secao`…) |
| <img src="https://cdn.simpleicons.org/opengl/e0305c" width="18"> | **GLSL** | Shaders escritos à mão: fogo com ruído fbm, neon, metal, fumaça de tecido dobrado (*domain warp*) |
| <img src="https://cdn.simpleicons.org/threedotjs/e0305c" width="18"> | **three.js** 0.171 | As sete cenas WebGL, os modelos glTF e a iluminação de ambiente |
| <img src="https://cdn.simpleicons.org/greensock/e0305c" width="18"> | **GSAP** 3.12 + **ScrollTrigger** | Cenas presas na tela, *scrub* de vídeo, linhas do tempo de animação |
| 〰️ | **Lenis** 1.1 | Rolagem suave, sincronizada com o GSAP |
| 🖼️ | **SVG + Canvas 2D** | Título de fumaça, faíscas, lascas de papel e o reflexo da lâmina |
| 🌐 | **HTML** semântico | Títulos de cada cena para leitores de tela, navegação por teclado |

### Fora do código

| | Ferramenta | Para quê |
|---|---|---|
| <img src="https://cdn.simpleicons.org/blender/e0305c" width="18"> | **Blender** + **Python (bpy)** | Os cinco modelos 3D, criados por script e exportados em glTF (alguns com compressão Draco) |
| <img src="https://cdn.simpleicons.org/ffmpeg/e0305c" width="18"> | **ffmpeg** | Trechos do clipe em H.264 *all-intra* (todo quadro é chave, para a rolagem buscar qualquer quadro na hora), cortes verticais para celular e VP9 com transparência na tela de carregamento |
| <img src="https://cdn.simpleicons.org/vite/e0305c" width="18"> | **Vite** 5 | Servidor de desenvolvimento e build |
| <img src="https://cdn.simpleicons.org/eslint/e0305c" width="18"> | **ESLint** + **Prettier** | Padrão de código |
| 🔤 | **Big Shoulders**, **DM Serif Display** e **Instrument Sans** | Títulos em cromo, itálico de impacto em carmim e texto corrido |

---

## ✦ Como a página funciona

```mermaid
flowchart LR
    A[Tela de carregamento<br/><sub>baixa o vídeo do topo</sub>] --> B[Mostruário<br/><sub>pré-compila efeitos<br/>sob a tela de carregamento</sub>]
    B --> C[Lenis + GSAP<br/>ScrollTrigger]
    C --> D[Seções em React]
    D --> E[Vídeo pela rolagem<br/><sub>scrubVideo: um seek por vez</sub>]
    D --> F[Cenas three.js<br/><sub>modelos glTF + GLSL</sub>]
    D --> G[Canvas 2D e SVG<br/><sub>fumaça, faíscas, lascas</sub>]
    H[Dicionários PT / EN<br/><sub>tipados</sub>] --> D
    I[Fumaça de fundo<br/><sub>shader em meia resolução</sub>] -.-> D
```

**Tudo pronto antes de aparecer.** O navegador compila cada filtro, máscara e shader na primeira vez que os desenha, e a tela trava enquanto isso. Para evitar esses trancos, o site desenha uma cópia quase transparente de cada efeito enquanto a tela de carregamento ainda está na frente (`Mostruario` e `hooks/ensaiar.ts`) e compila os shaders do three.js em paralelo (`compileAsync`). Com isso, as pausas durante a rolagem caíram de **8 a 16** para **1 a 4** por passada.

**Vídeo que obedece à rolagem.** Os trechos do clipe foram recodificados com todos os quadros-chave. O `scrubVideo` liga o `currentTime` ao progresso da cena e faz um *seek* por vez: o que a rolagem pedir enquanto o vídeo ainda busca um quadro espera, e só o pedido mais recente vale.

**Leve onde dá.** A fumaça de fundo é desenhada em meia resolução e quase para quando a rolagem para. A malha do mapa é montada fora da thread principal. Cada cena 3D só desenha enquanto está visível. Os canvas usam `mix-blend-mode: screen` em vez de *bloom*.

**Para todo mundo.** Com `prefers-reduced-motion`, cada cena vira uma versão parada (o último quadro, com botão para assistir). Os títulos das passagens existem para leitores de tela. O site tem português e inglês, com textos tipados para nenhuma chave faltar num idioma.

---

## ✦ Modelos 3D

Todos foram criados no **Blender**, por script em Python, e exportados em **glTF (.glb)**. No site, o material de cada malha é trocado por um `ShaderMaterial` próprio, escolhido pelo prefixo do nome da malha: `Traco…`, `Halo…`, `Chama…`, `Faiscas`, `Miolo…`. A cor não vem do Blender, vem do shader.

<table>
<tr>
<th width="20%">Coração do Encanto</th>
<th width="20%">Contorno de fogo</th>
<th width="20%">Kama da Akali</th>
<th width="20%">Caixão da Kai'Sa</th>
<th width="20%">Brasa do trilho</th>
</tr>
<tr>
<td><img src="docs/readme/modelo_coracao.webp" alt="Coração de neon com borda de fogo"></td>
<td><img src="docs/readme/modelo_botao.webp" alt="Botão em forma de pílula com contorno de fogo"></td>
<td><img src="docs/readme/modelo_kama.webp" alt="Lâmina cromada atravessando a página"></td>
<td><img src="docs/readme/modelo_caixao.webp" alt="Caixão gótico se abrindo no palco"></td>
<td><img src="docs/readme/modelo_brasa.webp" alt="Gota de metal cromado com fogo"></td>
</tr>
<tr>
<td><sub><code>coracao-ahri.glb</code><br>121 KB · ~6,7 mil triângulos<br>traço de neon, halo, duas faixas de chama e faíscas</sub></td>
<td><sub><code>botao-fogo.glb</code><br>134 KB · ~9,6 mil triângulos<br>uma faixa de chama de cada lado da pílula</sub></td>
<td><sub><code>kama.glb</code><br>159 KB (Draco) · ~55 mil triângulos<br>17 peças: lâmina, colares e frisos</sub></td>
<td><sub><code>caixao.glb</code><br>237 KB (Draco) · ~10 mil triângulos<br>corpo, emblemas, arestas e espinhos</sub></td>
<td><sub><code>brasa.glb</code><br>44 KB · ~2,9 mil triângulos<br>gota cromada e duas faixas de fogo</sub></td>
</tr>
</table>

**Shaders que dão vida a eles:**

- **Fogo** (coração e botão): ruído fbm deslocado no tempo, laranja e ouro embaixo, rosa e carmim em cima, como no clipe. Cada lado usa um ruído diferente, para as chamas não ficarem espelhadas.
- **Neon** (coração): o traço acende quando a linha passa e depois pisca baixinho. O halo some suavemente na ponta, sem corte seco.
- **Metal cromado** (brasa e kama): o reflexo é um céu desenhado em Canvas 2D, igual ao cromo dos títulos (rosa embaixo, faixa escura no horizonte, branco em cima). As "luzes de estúdio" viram os filetes de brilho no fio da lâmina.
- **Caixão**: iluminação de ambiente gerada a partir de uma sala virtual, com os shaders compilados antes, em paralelo, para não travar a página.
- **Mapa**: não é um .glb. É um plano subdividido, deslocado por um mapa de altura de Runeterra, com a textura decodificada fora da thread principal.

<details>
<summary><b>Detalhes técnicos que deram trabalho</b></summary>
<br>

- O glTF exportado do Blender inverte a coordenada V das UVs; os shaders usam `1. - vUv.y`.
- O *bloom* do three.js deixava um quadrado embaçado em volta do coração. Ele foi trocado por uma malha de halo própria e por canvas com `alpha: false` sobre fundo preto em `mix-blend-mode: screen`.
- Um objeto "Cube" padrão do Blender escapava para o export. Agora só entram as malhas com prefixo conhecido.
- A kama é montada em pedaços, cada um numa folga do navegador (`requestIdleCallback`). Em produção, o site não lê o log de compilação de cada shader, porque essa leitura é síncrona e trava a página.

</details>

---

## ✦ Como rodar

```bash
git clone https://github.com/felippeximenes/kdalp.git
cd kdalp
npm ci
npm run dev      # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos (`tsc`) + build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` · `npm run format` | ESLint e Prettier |

> [!NOTE]
> Os vídeos da abertura (`public/media/hero.mp4` e `hero-mobile.mp4`) não estão no repositório por causa do tamanho. Sem eles, o topo da página fica escuro; o resto funciona normalmente.

<details>
<summary><b>Estrutura de pastas</b></summary>

```
src/
├── components/        # uma pasta ou arquivo por seção
│   ├── Hero.tsx               # abertura com vídeo pela rolagem
│   ├── TituloFumaca/          # “Elas voltaram.” condensando da fumaça
│   ├── Mapa/                  # Runeterra 3D (cena + worker da malha)
│   ├── AsQuatro.tsx, Ficha.tsx
│   ├── Troca.tsx              # a chama passa da Evelynn para a Ahri
│   ├── Rasante/               # kama 3D, corte da página e faíscas
│   ├── CaixaoKaisa/           # caixão 3D e revelação da Kai'Sa
│   ├── Coracao.tsx + .cena.ts # o Encanto da Ahri
│   ├── AssistaClipe.tsx + .cena.ts
│   ├── Trilho/                # navegação lateral com a brasa
│   ├── Fumaca/                # fumaça de fundo em GLSL
│   └── …
├── hooks/             # rolagem, scrub de vídeo, pré-compilação, WebGL
├── data/              # personagens, regiões, vídeos, fãs, links
├── i18n/              # pt.ts e en.ts, tipados
└── styles/            # tokens, fontes e estilos globais
public/media/          # vídeos, modelos .glb, texturas e imagens
```

</details>

---

## ✦ Créditos

- **K/DA**, personagens, música e clipe pertencem à **Riot Games**. Animação do clipe: **Fortiche**.
- As obras da seção *Feito por fãs* aparecem como posts públicos do Instagram, sempre com o @ de quem fez. Quem quiser tirar a sua do ar pode pedir pelo e-mail abaixo.
- Ícones de plataformas: [Simple Icons](https://simpleicons.org) (CC0).
- O site não reproduz letras de música.

> **Fire After Ashes (fan project) was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.**

---

<div align="center">

### Criado por Felippe Ximenes

[Portfólio](https://www.felippeximenes.com/) · [Instagram](https://www.instagram.com/felippidios/) · [LinkedIn](https://www.linkedin.com/in/felippeximenes/) · [E-mail](mailto:felippelpximenes@outlook.com)

<sub>Projeto de fã, gratuito e não comercial.</sub>

</div>
