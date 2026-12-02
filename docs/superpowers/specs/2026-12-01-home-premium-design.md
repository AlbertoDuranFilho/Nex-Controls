# Página inicial premium — design

Data: 2026-12-01 · Branch: `home-premium` (a partir de `main`) · Esboços aprovados em `.superpowers/brainstorm/730-1796170776/content/` (não versionado).

## Intenção

A página inicial é o primeiro contato de **lojistas e atacadistas que ainda estão conhecendo a Nex**. Hoje ela não transmite qualidade (vídeo com botão azul, faixa azul, banner azul/ciano). O objetivo é que o visitante veja **elegância, luxo e produto premium** — referência: apple.com — e encontre logo os lançamentos, o catálogo, a empresa e o app. Animações **leves**; nada de páginas que se transformam ao rolar.

Eficiência também é requisito: página leve, carregamento rápido e resposta imediata a cliques (o usuário notou lentidão no site — ver "Fora do escopo").

## Metas

1. Página inicial nova, preto e branco, sem nenhum azul, nesta ordem:
   1. **Topo com vídeo** (o `bg-video.webm` atual) escurecido, título grande e fino, dois botões em pílula: "Ver catálogo" (preenchido) e "Quero ser cliente" (contorno, leva ao contato).
   2. **Faixa de banners**: um banner grande por vez, troca sozinho, cadastrado no admin.
   3. **Lançamentos**: até 4 produtos marcados como lançamento + "Ver todos".
   4. **Catálogo**: busca em destaque e os produtos em cartões (o que a `CatalogoSection` já faz, no visual novo).
   5. **Sobre a Nex**: faixa preta com título e 4 colunas com ícones (mesma ideia da antiga faixa azul `InfoBanner`).
   6. **App**: celular flutuando, levemente inclinado, com a **tela de abertura do app (logo Nex centralizada + barrinha)**, e os botões oficiais das lojas.
   7. **Seja um cliente Nex**: formulário de contato atual (`ContactForm`) no visual novo.
2. **Lançamento** como marcação do produto, editável no admin e na planilha, com selo preto em todo lugar onde o produto aparece.
3. **Banners** gerenciáveis por pessoa não técnica no admin, com período de exibição.
4. Animação de entrada dos blocos só com CSS.
5. Textos nos 3 idiomas (pt, en, es), como o resto do site.

## Não-metas

- Animações ligadas à rolagem (parallax, elementos que acompanham o scroll), transições entre páginas.
- Biblioteca de animação (Framer Motion etc.).
- Editar pelo admin os textos fixos da página (título do topo, "Sobre a Nex", app). Ficam nos arquivos de tradução; mudanças são pedidas ao desenvolvedor.
- Seção de fábrica/endereço ou quantidade de modelos (o usuário pediu para **não** divulgar a localização da fábrica).

## Anti-metas (seria fracasso mesmo funcionando)

- Página mais lenta que a atual, ou que trava/pisca ao carregar (vídeo, banners e imagens não podem empurrar o conteúdo).
- Qualquer resquício de azul na página inicial.
- Promoção vencida continuar no ar porque ninguém lembrou de tirar.
- Números ou afirmações inventados sobre a empresa.

## Restrições

- Next.js 15 (App Router) + Tailwind v4 + next-intl + Supabase, como hoje. Ícones `lucide-react`. Tokens `marca-*` do tema.
- Transições/ações client continuam usando os wrappers `useAcao`/`useTransicao` (`web/lib/react/destravar-transicao.ts`); ESLint proíbe `useTransition`/`useActionState` direto.
- Regras de negócio no banco (RLS); escrita de admin só por admin (`is_admin()` / `exigirAdmin()`).
- Imagens no Cloudinary pelo fluxo assinado que já existe (`components/admin/UploadCloudinary.tsx`).
- `prefers-reduced-motion`: sem animação de entrada, sem troca automática de banner, vídeo pausado (mostra o primeiro quadro/pôster).
- Migrations no padrão de `supabase/migrations`, com testes pgTAP; e2e Playwright para a página e para o admin novo.

## Abordagens consideradas (animação)

| | Como | Prós | Contras |
|---|---|---|---|
| **A · CSS (escolhida)** | Classe de "entrada" (sobe ~16px e clareia) ativada por um pequeno `IntersectionObserver` client; troca de banner com transição de opacidade | Nada a mais para baixar; rápido; respeita reduzir movimento com uma media query | Efeitos complexos dariam trabalho (não queremos) |
| B · Framer Motion | Componentes `motion.*` | Efeitos ricos com pouco código | ~30–50 kB a mais em todas as páginas para efeitos que decidimos não usar |

O usuário escolheu **A**, priorizando eficiência.

## Decisões de design (aprovadas nos esboços)

### Visual geral
- Fundo branco/`marca-cinza-50`, títulos grandes com peso leve (300) e segunda linha em negrito (600), rótulos pequenos em caixa alta espaçada (`tracking ~.3em`), botões em pílula (preto preenchido / contorno). Cantos generosos (cartões 16px, banner ~26px).
- **Selo "Lançamento"**: pílula **preta** com texto branco, no canto **direito** da foto; o código do produto continua como hoje (pílula branca com borda) no canto **esquerdo**. Em larguras estreitas os dois não podem sobrepor o nome nem um ao outro.

### Cabeçalho
- No topo da página inicial o menu fica **transparente sobre o vídeo** (texto claro) e volta ao cabeçalho branco atual ao rolar para além do topo. Nas outras páginas, nada muda.
- Itens: Catálogo, Lançamentos (âncora para a seção), App (âncora), Sobre a Nex (âncora), Contato; à direita o seletor de idioma (globo + "PT ▾", lista Português/English/Español) e "Entrar"/menu do usuário como hoje.

### 1. Topo
- Vídeo atual em `object-cover`, véu escuro em degradê (≈55% → 92% de preto de cima para baixo).
- Textos: rótulo "Nex Controls do Brasil", título em duas linhas ("Controle." / "Em cada detalhe." — provisório; texto final no arquivo de tradução), subtítulo, dois botões, indicação "role ↓".
- O vídeo não pode atrasar o texto: `preload="metadata"`, `poster` com um quadro estático, `muted playsInline loop autoPlay`.

### 2. Banners
- Um por vez, largura do conteúdo, altura ~260px no computador, fundo `marca-cinza-100`; texto à esquerda e a imagem (foto do produto, `object-contain`) à direita, como no esboço. No celular, imagem em cima e texto embaixo. *(Decisão do construtor: imagem como foto de produto, não como fundo inteiro — combina com as fotos de fundo branco que existem.)*
- Cada banner: imagem (Cloudinary), selo opcional (Lançamento/Promoção/Novidade — texto livre curto), título (até 2 linhas), texto curto, botão com rótulo e link (interno, ex. `/pt/catalogo/nx-4703`, ou externo https).
- Troca automática a cada ~6s, pausa ao passar o mouse/focar, setas e pontinhos clicáveis, arrastar no celular. Com 1 banner: sem setas/pontinhos. Com 0 ativos: a faixa não aparece.
- Exibição: só banners `ativo` cujo período inclui agora (`inicio <= now` e (`fim` nulo ou `fim > now`)), em ordem crescente de `ordem`.
- Idioma: **o mesmo banner para todos os idiomas** (mesma imagem, link, período e ordem), com os **textos traduzidos**: selo, título, texto, rótulo do botão e texto alternativo da imagem têm versão pt (obrigatória), en e es (opcionais). Sem a tradução, mostra o texto em português. *(Decisão do usuário, 2026-12-01; banners diferentes por país ficam para quando houver venda no exterior.)*

### 3. Lançamentos
- Até 4 produtos ativos com `lancamento = true`, mais recentes primeiro (ordem: `lancamento_em desc`, depois código). "Ver todos" leva ao catálogo filtrado por lançamentos (`/[locale]/catalogo?lancamentos=1`).
- Sem nenhum lançamento: a seção não aparece (e some do menu).

### 4. Catálogo
- Título + busca grande (mesma busca do catálogo atual, enviando para `/[locale]/catalogo?q=`), e os cartões atuais (`ProductCard`, já com fundo branco do PR #8) em grade, com "Ver catálogo completo".

### 5. Sobre a Nex
- Faixa preta, rótulo + título ("Qualidade que o técnico sente na bancada." — provisório) e 4 colunas com ícone em quadrado translúcido, título e frase:
  1. Placas protegidas — resina contra umidade, sujeira e pequenos insetos.
  2. Bivolt automático — 90 V a 240 V, 50/60 Hz.
  3. 10+ países — para onde exportamos (texto da antiga faixa; aprovado pelo usuário em 2026-12-01).
  4. Suporte técnico — fale direto com a equipe da Nex.
- No celular, 2×2 ou empilhado.

### 6. App
- Fundo `marca-cinza-100`, texto à esquerda, celular à direita inclinado ~-6°, desenhado em CSS (moldura preta arredondada + ilha), tela branca com a **logo Nex** centralizada e a barrinha de carregamento (igual à abertura do app).
- Botões oficiais "Disponível no Google Play" e "Baixar na App Store". Cada botão só aparece se o link da loja estiver configurado (variáveis `NEXT_PUBLIC_LINK_GOOGLE_PLAY` / `NEXT_PUBLIC_LINK_APP_STORE`); sem nenhum, a seção mostra "Em breve nas lojas".

### 7. Contato
- `ContactForm` atual com campos arredondados e botão preto; título "Seja um cliente Nex / Vamos conversar?".

### Rodapé e restos de azul
- `InfoBanner`, `PromosSection` e o `Topbar` antigo (cinza com emojis, `hover:text-red-400`) saem da página inicial. `CookieConsent` perde o azul (botão preto, link sublinhado).

## Dados

### Produtos
- Novas colunas em `produtos`: `lancamento boolean not null default false`, `lancamento_em timestamptz` (preenchida quando vira lançamento; usada para ordenar).
- Admin (formulário do produto): caixa "Lançamento". Lista de produtos do admin: selo "Lançamento" ao lado do nome.
- Planilha: coluna opcional `lancamento` (SIM/NÃO, vazio = mantém o valor atual para produto existente e NÃO para novo). Atualizar `web/public/modelos/modelo-produtos.xlsx` e a ajuda da importação.
- Catálogo público e app: selo "Lançamento" no `ProductCard` (site) e no cartão do app (`mobile/components/ProductCard.tsx`), mesmo estilo (preto). Filtro `?lancamentos=1` no catálogo do site.

### Banners (tabela nova `banners`)
| coluna | tipo | regra |
|---|---|---|
| id | uuid pk | |
| textos | jsonb | `{"pt": {...}, "en": {...}, "es": {...}}`; cada idioma com `selo` (até 20), `titulo` (até 80), `texto` (até 160), `link_rotulo` (até 30), `imagem_alt`. `pt.titulo` e `pt.imagem_alt` obrigatórios; `link_rotulo` obrigatório em pt se houver link; en/es opcionais (campo vazio usa o pt). Validado por check no banco. |
| imagem_url | text | https (Cloudinary) |
| link_url | text null | caminho interno começando com `/` ou `https://` |
| ordem | int | default 0 |
| ativo | boolean | default true |
| inicio | timestamptz | default now() |
| fim | timestamptz null | > inicio quando preenchido |
| criado_em / atualizado_em | timestamptz | |

- RLS: leitura pública (anon) só dos banners **visíveis agora** (ativo e no período); admin lê e escreve tudo.
- Admin: item "Banners" na barra lateral; lista (miniatura, título em pt, período, situação: "No ar", "Agendado", "Encerrado", "Desativado"), criar/editar/excluir/ativar, mudar ordem. Formulário com abas PT / EN / ES para os textos e pré-visualização do banner como vai ficar (no idioma da aba).

## Desempenho (requisito)
- Página inicial renderizada no servidor e revalidada (hoje `revalidate = 3600`); banners e lançamentos lidos no servidor. Quando o admin salva um banner/lançamento, a página é revalidada na hora (`revalidatePath`).
- Imagens via `next/image` (ou Cloudinary com `w_`/`f_auto`/`q_auto`) com tamanhos definidos; só a primeira imagem do banner com prioridade.
- JS client mínimo: observador de entrada, carrossel e cabeçalho transparente são os únicos componentes client novos.

## Fora do escopo (anotado para depois)
- **Lentidão geral percebida** (cliques e trocas de página). Investigar separadamente: região da Vercel × Supabase (sa-east-1), consultas sem cache, tamanho do JS. Pode ser em parte o plano gratuito.
- Fotos profissionais novas (a página usa as do catálogo e o vídeo atual).
- Publicação do app nas lojas (os botões aparecem sozinhos quando os links forem configurados).

## O que fica a critério de quem constrói
- Nomes de componentes, divisão em arquivos, detalhes de espaçamento seguindo os esboços.
- Texto exato de títulos/subtítulos nos 3 idiomas (propor; o usuário ajusta).
- Quadro estático do vídeo para o `poster`.
