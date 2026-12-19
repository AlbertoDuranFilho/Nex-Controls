# Feedback de uso: cards, carrinho e endereço — design

Aprovado pelo Alberto em 2026-12-19, a partir da prévia `Downloads/nex-opcoes/index.html`
(partes 1, 2 e 4). Vai no PR do branch `feedback-cards` (o #12, dos e-mails, já foi mergeado).

## Por quê

Feedback de clientes:
1. O nome do produto no card é cortado em 2 linhas e o modelo (BWL, CWC…) — que fica no fim do
   nome — some.
2. Depois de adicionar um produto, o card não mostra que ele já está no carrinho.
3. O carrinho não mostra para onde o pedido vai, nem deixa trocar o endereço.

## Decisões (escolhidas pelo Alberto)

### 1. Títulos — opção D: nome inteiro, sem cortar
- Site (`web/components/ProductCard.tsx`): tirar `line-clamp-2` e `min-h-[2lh]` do `h3`. O card já
  é `flex h-full flex-col` com a área de preço em `mt-auto`, então preço e botão continuam
  alinhados no pé de todos os cards da linha.
- App (`mobile/components/ProductCard.tsx`): tirar `numberOfLines={2}` do nome.
- Nenhum cadastro muda. As opções A/E (modelo separado) ficam para depois ("por enquanto").

### 2. Já no carrinho — opção A: borda preta + ícone com quantidade + linha "N no carrinho"
- Quando a quantidade do produto no carrinho do lojista logado é > 0:
  - borda do card preta e com 2 px (site) / borda preta (app);
  - selo redondo preto com ícone de carrinho e a quantidade, no canto superior direito da foto
    (site). No app, que tem miniatura pequena, o selo fica ao lado dos selos de código;
  - linha "✓ N no carrinho" acima do botão de adicionar;
  - o botão continua adicionando (rótulo "Adicionar mais" no card do site; no app, mesmo botão).
- Visitante, admin e conta inativa: nada muda.
- Fonte dos dados: `carrinho_itens (produto_id, quantidade)` do lojista, lida uma vez por lista e
  relida quando o carrinho muda:
  - site: provider `QuantidadesCarrinho` montado dentro de `PrecosCatalogo` (que já envolve todos os
    cards); relê no evento `carrinho:atualizado` (já disparado ao adicionar e no carrinho);
  - app: o `ContagemCarrinhoProvider` passa a guardar também o mapa `produto_id → quantidade`
    (`quantidadeDe(id)`); a aba do catálogo relê ao ganhar foco (o carrinho pode ter mudado).

### 3. Endereço no carrinho — opção A: quadro "Entregar em" + "Alterar"
- No resumo do carrinho, entre os valores e o botão "Gerar pedido": quadro com ícone de pino,
  título "Entregar em", o endereço da conta em 3 linhas (logradouro, número — complemento /
  bairro — cidade/UF / CEP) e o link "Alterar".
- Sem endereço: o mesmo quadro tracejado com "Você ainda não cadastrou um endereço de entrega." e
  o link "Cadastrar endereço"; "Gerar pedido" segue desativado (bloqueio `sem_endereco` já existe).
  O item `sem_endereco` sai da lista de bloqueios para não repetir o aviso.
- Site: "Alterar" leva a `/{locale}/cliente/endereco?voltar=carrinho`. Com esse parâmetro a página
  mostra o aviso "Depois de salvar, você volta para o carrinho." e, ao salvar com sucesso, vai para
  `/{locale}/cliente/carrinho`. O parâmetro só aceita o valor `carrinho` (nada de URL livre).
- App: "Alterar" faz `router.push("/endereco")`; a tela já volta (`router.back()`) ao salvar, e o
  carrinho já recarrega ao ganhar foco.
- O endereço é o único da conta (`lojistas`), lido do cadastro do lojista. Alterar pelo carrinho
  muda o endereço da conta; pedidos já feitos guardam o endereço da época (já é assim).

## Fora do escopo
- Vários endereços por cliente (opção C) e edição dentro do carrinho (opção B).
- Separar tipo/modelo no título (opções A/E da parte 1).

## Abordagens consideradas
- Títulos: A (modelo em destaque), B (4 linhas), C (renomear cadastro), D (nome inteiro), E (A+D).
  Escolhida D.
- Carrinho: A (borda + ícone + quantidade), B (só selo), C (só borda e ícone). Escolhida A.
- Endereço: A (mostrar + Alterar), B (editar no carrinho), C (vários endereços). Escolhida A.

## Textos novos (pt; en/es traduzidos)
- `catalog.noCarrinho`: "{quantidade} no carrinho"
- `catalog.adicionarMais`: "Adicionar mais"
- `carrinho.entregarEm`: "Entregar em"
- `carrinho.alterarEndereco`: "Alterar"
- `carrinho.semEnderecoTexto`: "Você ainda não cadastrou um endereço de entrega."
- `conta.endereco.voltaCarrinho`: "Depois de salvar, você volta para o carrinho."
