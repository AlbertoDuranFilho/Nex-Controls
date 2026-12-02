# Desempenho do site e do app

Este guia explica como acompanhar a velocidade do site e do aplicativo ao longo do tempo,
para saber onde melhorar.

## O que cada número significa

- **LCP** (tempo até o conteúdo principal): quanto demora para o maior elemento da tela
  (foto, banner, título) aparecer. Bom: até 2,5 s.
- **INP** (resposta ao toque ou clique): quanto o site demora para reagir quando a pessoa
  toca ou clica. Bom: até 200 ms.
- **CLS** (estabilidade visual): quanto o conteúdo "pula" enquanto carrega. Bom: até 0,1.
  Zero é o ideal.
- **TTFB** (tempo até o servidor responder): quanto demora para chegar o primeiro byte da
  página. Bom: até 0,8 s.
- **FCP** (primeiro conteúdo): quando aparece qualquer coisa na tela. Bom: até 1,8 s.

## Site: onde ver

### 1. Visitantes reais (Vercel Speed Insights)

O site já envia as medições de quem visita (LCP, INP, CLS, TTFB, sem dados pessoais).
**Falta uma ação sua, uma única vez:** na Vercel, abra o projeto, vá em **Speed Insights**
e clique em **Enable**. Depois de algumas visitas, o painel mostra as notas por página,
por celular e computador, e a evolução dia a dia.

### 2. A cada alteração (GitHub Actions)

Toda vez que o teste automático roda (GitHub, aba **Actions**, abra a execução e veja o
**Summary**), aparece a tabela "Desempenho do site" com TTFB, FCP, LCP e CLS da home, do
catálogo e de uma página de produto. Serve para comparar uma alteração com a anterior.
O arquivo `desempenho.json` também fica anexado à execução por 30 dias.

O teste falha só se algo ficar muito pior: LCP acima de 4 s ou CLS acima de 0,1 no site
construído como em produção. Essas medições do CI usam um servidor de teste e uma base de
dados local, então os números são melhores que os de visitantes reais; use-os para comparar
uma execução com outra, não como nota final. Se o teste for rodado contra um servidor de
desenvolvimento (`next dev`), os números não representam a produção.

## App: onde ver

Em desenvolvimento, o app escreve no console do Expo uma linha para cada operação,
por exemplo:

```
[desempenho] catalogo 182 ms
[desempenho] precos 95 ms
[desempenho] abertura-pronta 1240 ms
```

- `abertura-pronta`: tempo desde o início do aplicativo até a sessão ser lida (a tela
  inicial pode aparecer).
- `catalogo`, `produto`, `precos`: consultas do catálogo e dos preços.
- `carrinho-simular`, `carrinho-adicionar`, `carrinho-itens`, `criar-pedido`: carrinho e pedido.
- Se uma operação falhar, o nome ganha o sufixo `(erro)`.

Para ver: rode `npx expo start` na pasta `mobile`, abra o app no iPhone e acompanhe o
terminal onde o Expo está rodando. Na versão publicada o app guarda só as últimas 50
medições na memória do aparelho e **não envia nada para fora**.

## Linha de base (para comparar no futuro)

### Site (Lighthouse no celular, build de produção local, mediana)

| Versão | Nota | LCP | TBT | CLS |
|---|---:|---:|---:|---:|
| Home antes do redesign | 65 | 4211 ms | 857 ms | 0 |
| Home nova | 89 | 3259 ms | 221 ms | 0 |

No computador: home antiga 92, home nova 99.

### Site (teste automático, Chromium no computador, build de produção local, 2 dez 2026)

| Página | TTFB (ms) | FCP (ms) | LCP (ms) | CLS |
|---|---:|---:|---:|---:|
| `/pt` | 248 | 424 | 440 | 0,0022 |
| `/pt/catalogo` | 17 | 116 | 452 | 0,0013 |
| página de produto | 41 | 132 | 132 | 0,0036 |

### App (iPhone, via Expo)

Pendente: precisa ser medido num aparelho real. Anote aqui os valores do console.

| Medição | Tempo (ms) |
|---|---:|
| abertura-pronta | pendente |
| catalogo | pendente |
| precos | pendente |
| carrinho-simular | pendente |
