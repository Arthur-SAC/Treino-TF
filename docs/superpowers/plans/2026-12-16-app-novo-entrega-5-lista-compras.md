# App novo — Entrega 5: Lista, busca e compras — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a aba Lista: busca global tolerante a acento e caixa, card Compras em destaque, grade de áreas que abre em camadas com voltar previsível, murais, telas de receita e produto, e a lista de Compras **derivada** do cardápio da semana e dos produtos de cuidado da fase, com check de comprado persistente por semana.

**Architecture:**
- **Tudo que decide é puro**, em `novo/src/lista/`: utilitários de semana, `comprasDaSemana`, `resumoCompras`, `buscar`, `camada`. O A/B e o rodízio vêm de `novo/src/rotina/fim-de-semana.ts` (E2). As funções recebem catálogo, fase e semana. Nenhuma lê relógio nem Dexie.
- **Dexie só guarda o que ela fez:** `comprados` (um registro por produto e semana) e `imagensMural` (imagens que ela escolhe no aparelho). A lista em si nunca é gravada. Ela é recalculada a cada render a partir do catálogo.
- **Uma rota curinga** `/lista/*` resolve o caminho com `camada(...)`. O voltar sempre sobe um segmento do caminho, nunca usa o histórico do navegador.

**Tech Stack:** React 18, TypeScript, react-router-dom 7, Dexie 4, `motion`, Tailwind 3, Vitest + happy-dom + Testing Library + fake-indexeddb (tudo já montado na E1).

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (§5.2 Lista e Compras, §5.4, §5.5, §6.1). Contrato: `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. Conteúdo: `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` §5 e §6 (fora do repo).

**Escopo:** entrega 5 de 7. O conteúdo real (8 pratos, 4 sobremesas, cardápio completo, preços revisados, murais de estilo e cabelo) é da E6. Aqui entram só 2 receitas provisórias, um cardápio provisório da Fundação e poucos produtos, o suficiente pra testar cada regra.

**Antes da Task 1:** os nomes deste plano são os do contrato consolidado. Esta entrega é a **dona dos tipos de cardápio e compras** (`Produto`, `Receita`, `Momento`, `Refeicao`, `Cardapio`, `Area`, `Pino`, `Mural`) e da única derivação de compras (`comprasDaSemana`); a E6 só preenche conteúdo e acrescenta campos opcionais. O fim de semana A/B é da E2 (consumido daqui). Se a E2, E3 ou E4 entregou algum nome diferente, atualize o contrato primeiro, pela regra de processo.

## Ajuste da entrega Perfil (2026-12-17) — vale acima do texto das tasks

A entrega Perfil separou o motor do perfil dela (contrato, seção "Perfil e fronteira"). Onde uma task abaixo ainda descrever o desenho antigo, vale isto:

- **Conteúdo da Lista mora no perfil.** Produtos, receitas, cardápios, áreas e murais dela vão pra `novo/src/perfil/conteudo/` (o arquivo provisório desta entrega é `novo/src/perfil/conteudo/lista.ts`, no lugar de um `conteudo-lista.ts` no catálogo) e entram no `CONTEUDO` por `novo/src/perfil/conteudo.ts`. A E6 os divide em fatias dentro da mesma pasta.
- **Tipos e regras são do motor.** `Lugar`, `Momento`, `Secao`, `Produto`, `Receita`, `Refeicao`, `Cardapio`, `Area`, `Pino`, `Mural` continuam em `novo/src/catalogo/tipos.ts`; `validarLista` em `novo/src/catalogo/validar-lista.ts`; `lista/*` (semana, compras, busca, camadas) é motor. A regra de calendário (sexta sem jantar, fim de semana só em sábado/domingo) é do motor.
- **Comida é do perfil.** O id do atributo que marca produto de comida (dela, `"comida"`) não pode ficar escrito no motor (o teste de fronteira acusa): entra no tipo `Perfil` como `atributoComida: Id` (muda o contrato primeiro), e `validarPerfil` confere que o atributo existe. O motor usa `PERFIL.atributoComida` onde o plano diz `ATRIBUTO_COMIDA`.
- **Verba:** `VERBA_CUIDADO_MES = 200` entra em `novo/src/perfil/objetivo/metas.ts` e chega ao motor por `PERFIL.metas.verbaCuidadoMes` (`MetasDoMotor`, contrato "Números-alvo").
- **Cores de pino:** `Pino.cores` (hex) é conteúdo dela e mora em `perfil/conteudo/`; a regra "hex só na marca" vale pro motor (o teste de fronteira só varre o motor). Hex de tela continua vindo do `TEMA`/classes.
- **Testes:** o que fixa o conteúdo dela (o cardápio da Fundação sem jantar na sexta, as áreas, os produtos, `validarCatalogo(CATALOGO)` com a Lista) vai pra `novo/tests/perfil/` (ex.: `novo/tests/perfil/lista.test.ts`, no lugar de acrescentar ao `catalogo-real.test.ts`, que já mora lá). Os testes do motor (`novo/tests/lista/`, `dados/`, `telas/`, `catalogo/validar-lista.test.ts`) usam o perfil de exemplo, que **ganha um cardápio mínimo** (1 produto de comida, 1 de cuidado, 1 receita, 1 cardápio da fase inicial do exemplo, 1 área, 1 mural) e o `atributoComida`/`metas.verbaCuidadoMes` dele. Nos exemplos de teste abaixo, `fundacao`, `protetor`, `azeite`, `frango`, `treino`, `comida`, `pele`, `"Rotina"` etc. descrevem o conteúdo dela; no teste do motor, viram ids e nomes do exemplo (o teste de fronteira acusa id dela em teste do motor). A fase atual tem padrão `PERFIL.faseInicial`.
- **Discrição:** o motor chama `expoe` de `@/catalogo`.

## Ajuste pós-E4 (2026-12-17) — vale acima do texto das tasks

A E4 foi construída (contrato, entrada "E4 CONSTRUÍDA"). O que muda aqui:

- **Banco:** a E4 deixou o `"trein-novo"` na versão 3 (`medicoes`, `fotos`). Esta entrega acrescenta `version(4)` sem tocar nas anteriores (Task 5).
- **Backup (`novo/src/medir/backup.ts`):** percorrer `db.tables` só põe a tabela no arquivo. A Task 5 acrescenta, no mesmo arquivo, o rótulo em `ROTULO_TABELA` **e** a forma de cada linha em `LINHA_VALIDA` (`comprados` e `imagensMural`). Gerar e restaurar passam cada linha pela mesma `linhaValida`: forma que não aceita exatamente o que `marcarComprado`/`adicionarImagem` gravam deixa as linhas **fora do arquivo** (contadas em `deixadas`) e as descarta ao restaurar; sem forma, linha errada entra sem conferência. Teste de ida e volta obrigatório.
- **Imagens do mural:** `comprimirImagem(arquivo, 1280)` (`novo/src/ui/imagem.ts`) e `pedirArmazenamentoPersistente()` (`novo/src/medir/foto.ts`); miniatura e tela cheia com `<FotoBlob blob alt className? chave={id}>` (`novo/src/ui/FotoBlob.tsx`, cria e revoga a URL; a `chave` é o id no banco, pra a URL não ser recriada a cada emissão do `liveQuery`). Nenhum `URL.createObjectURL` solto em tela. Cards e links pelas classes `CARD`/`LINK` de `novo/src/ui/estilos.ts`.
- **Testes com Blob/URL (lição da E4, `fcbb76d`):** desmontar a tela (`cleanup`) antes de `vi.restoreAllMocks()` e esperar a imagem nascer (`findBy…`) antes de conferir o `src`.
- **Polimento (Task 10) herda da E4:** "Como pesar" não afunda ao tocar (`telas/medir/PassoMedida.tsx`/`Etapa.tsx`: o toggle recebe o mesmo `active:scale-[0.97]` com `motion-reduce:` das abas); o pulo da pesagem ("Sem balança hoje", `medir:<ciclo>`) não acompanha a troca do dia de medir em `gravarDiaDeMedir` (um toque a mais, sem perda de dado: levar `pesagemPulada` pro ciclo novo da mesma semana, como o adiamento, com teste); `fotosPorData` carrega todos os Blobs (conferir a galeria com muitas datas e, se pesar, ler as datas sem os Blobs e carregar as fotos de cada card ao montar).

## Global Constraints

- O código novo **não importa nada de `src/`**. O que for reaproveitado (`src/lib/shopping-list.ts`, `src/lib/image-compress.ts`, `src/data/listas-de-troca-seed.ts`, `src/data/products-seed.ts`, `src/components/RecipeModal.tsx`) é lido como matéria-prima e reescrito em `novo/`.
- **Grama em toda tela de comida.** Ingrediente sempre com gramas ao lado. A compra sai **fechada pra semana**, arredondada pro que se vende (peso: múltiplo de 50 g pra cima; pacote: unidade inteira pra cima), **com a conta exata visível ao lado**. Nunca pedir que ela multiplique.
- **Nunca sugerir cortar comida.** Nenhuma copy de Compras sugere tirar item de comida pra caber no orçamento. A verba de R$ 200/mês vale só pra cuidado e estilo.
- **Compras é derivada:** não existe tela, tabela ou função pra digitar item de compra. Item só entra via cardápio da fase ou produto de cuidado da fase.
- **Sexta à noite é livre:** nenhum jantar na sexta (`dias` sem 5 em `momento: "jantar"`). A sobra não vira refeição.
- **Só o check marca.** Tocar na linha de compra expande a conta. Tocar num card ou numa entrada de camada navega. Nada é marcado por abrir. Todo "comprado" mostra o toast "Desfazer" e pode ser desmarcado direto.
- **Discrição:** `expoe()` (E1) vale pra `Produto.nome`, `Receita.nome`, `Area.nome`, `Area.resumo`, `Mural.nome` e `Pino.titulo`. Resultado de busca mostra só o rótulo neutro e o tipo, **nunca** um trecho do texto que casou.
- **Números-alvo só em `novo/src/perfil/objetivo/metas.ts`.** A verba entra lá como `VERBA_CUIDADO_MES = 200` e o motor a lê por `PERFIL.metas.verbaCuidadoMes`.
- **Imagens:** nenhuma imagem de terceiros e nenhuma foto dela entram no repositório. Política na Task 8.
- **Catálogo vai no bundle**, não é semeado no Dexie, então não há versão de seed a subir. O schema Dexie ganha **uma versão nova** (nunca editar a anterior).
- Copy em pt-BR com acentuação correta, franca, sem adoçar. **Rosa nunca.** Cores e tipografia do `TEMA` da E1. Área de toque ≥ 44 px, animações ≤ 300 ms, nada animado com `prefers-reduced-motion: reduce`.
- **Padrões da E2 (contrato "UI comum"):** a data do dia nas telas vem de `useHoje()` (relê ao voltar do fundo; `hojeISO()` só em `dados/` ou no gesto); estado que decide algo visível (fase, variante) é lido com `useEstadoOuCarregando`/`useAncoraFimDeSemana()` e, enquanto é `undefined`, nada aparece escolhido; cor de área ou atributo vai no ícone, **nunca em borda lateral** (regra da E1); camadas só na escada (barra 40 · descanso 45 · curta 55 · folha 60 · toast 65 · grande 70); toast e folga do fim pelas constantes de `ui/Desfazer.tsx` (`RESERVA_TOAST`); nada de `:has()`; gravação que falha avisa `AVISO_FALHA_AO_SALVAR`.
- Nunca dar push. Trabalho no branch `feat/app-novo`. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Semana que atravessa mês ou ano** (`2026-W53` vai de 28/12/2026 a 03/01/2027). Esperado: os 7 dias certos, a semana seguinte é `2027-W01`, a alternância A/B não quebra na virada e o gasto da semana conta no mês da segunda-feira. Testes na Task 2 e na Task 4.
2. **Mesmo produto em várias receitas da semana.** Esperado: soma as gramas primeiro e arredonda uma vez só (3 × 60 g de uma lata de 125 g = 180 g → 2 latas, não 3). Teste na Task 3.
3. **Desmarcar um produto com reposição** (protetor com `duraDias: 60` marcado por engano). Esperado: ele volta a pedir compra na mesma semana e nas seguintes, como antes do toque. Teste na Task 5.
4. **Abrir direto uma rota funda ou errada** (`/lista/treino/fundacao/treino/quinta` recarregada, `/lista/xyz`, `/lista/comida/fundacao/cardapio/feriado`). Esperado: a funda abre igual; a errada mostra "Não achei isso." com voltar pro nível de cima, sem tela branca. Testes na Task 6 e na Task 7.
5. **Busca com acento, caixa, espaço sobrando ou só espaço** ("  GLÚTEO ", "gluteo", "   "). Esperado: as duas primeiras acham a mesma coisa; só espaço volta pra grade, sem resultado vazio assustador. Teste na Task 6.

---

### Task 1: Catálogo de lista (tipos, validação e conteúdo provisório)

**Files:**
- Modify: `novo/src/catalogo/tipos.ts` (tipos E5 do contrato), `novo/src/catalogo/perfil.ts` (`atributoComida`, `metas.verbaCuidadoMes`), `novo/src/catalogo/validar.ts` (chama `validarLista`; `validarPerfil` confere `atributoComida`), `novo/src/perfil/conteudo.ts` (junta o conteúdo novo no `CONTEUDO`), `novo/src/perfil/index.ts`, `novo/src/perfil/objetivo/metas.ts` (acrescenta `VERBA_CUIDADO_MES = 200`), `novo/tests/exemplo/` (cardápio mínimo, `atributoComida`, `metas`)
- Create: `novo/src/catalogo/validar-lista.ts`, `novo/src/perfil/conteudo/lista.ts`
- Test: `novo/tests/catalogo/validar-lista.test.ts` (com o exemplo), `novo/tests/perfil/lista.test.ts` (o conteúdo dela)

**Interfaces:**
- Consumes: `Catalogo`, `Cor`, `Id`, `validarCatalogo`, `expoe` (E1); `Fase.atributos` e os atributos `comida`, `pele`, `cabelo`, `estilo` (E2); `Treino`, `Exercicio` (E3); `Medida` (E4).
- Produces (em `tipos.ts`, exatamente como no contrato atualizado):

```ts
export type Lugar = "mercado" | "farmacia" | "online";
export interface Produto { id: Id; nome: string; lugar: Lugar; precoRef: number; unidade: string; atributo: Id; duraDias?: number; embalagemG?: number }
export interface Receita { id: Id; nome: string; porcoes: number; ingredientes: { produto: Id; gramas: number }[]; passos: string[]; kcalPorcao: number; proteinaPorcao: number }
export type Momento = "cafe" | "almoco" | "lanche" | "jantar" | "sobremesa";
export interface Refeicao { id: Id; momento: Momento; dias: number[]; porcoes: number; receita?: Id; rodizio?: Id[]; fimDeSemana?: "A" | "B" }
export interface Cardapio { fase: Id; refeicoes: Refeicao[] }
export type Secao = "treino" | "cardapio" | "receitas" | "rotina" | "produtos" | "mural";
export interface Area { id: Id; nome: string; resumo: string; cor: Cor; atributos: Id[]; secoes: Secao[]; murais?: Id[] }
export interface Pino { id: Id; titulo: string; nota?: string; cores?: string[]; link?: string }
export interface Mural { id: Id; nome: string; pinos: Pino[] }
// Catalogo ganha: produtos, receitas, cardapios, areas, murais (obrigatórios a partir daqui)
```

  - Semântica fixada aqui: `precoRef` é o preço de **1 `unidade`**. `unidade: "kg"` significa vendido a peso. Qualquer outra unidade é pacote e exige `embalagemG` se o produto entrar em receita. `Receita.ingredientes[].gramas` é da **panela inteira** (rende `porcoes`). `Refeicao.porcoes` é quantas porções se comem naquele dia.
  - `PERFIL.atributoComida` (dela, `"comida"`; antes era a constante `ATRIBUTO_COMIDA` em `validar-lista.ts`): produto com esse atributo é comida, e o resto é cuidado/estilo. `validarLista(c, atributoComida = PERFIL.atributoComida)`.
  - `validarLista(c: Catalogo): string[]`.

- [ ] **Step 1: Escrever os testes de `validarLista`**

Cada teste parte de um catálogo mínimo válido (o `base()` da E1 mais 1 produto de comida, 1 de cuidado, 1 receita, 1 cardápio da `fundacao`, 1 área, 1 mural) e quebra uma coisa:

```ts
it("catálogo de lista mínimo válido não tem erros", () => expect(validarCatalogo(base())).toEqual([]));
it("receita com produto inexistente", () => expect(erros).toContain('Receita "pizza": produto "x" não existe'));
it("ingrediente com gramas ≤ 0", () => expect(erros).toContain('Receita "pizza": "frango" com gramas inválidas (0)'));
it("receita sem passos ou com porções < 1", () => { expect(erros).toContain('Receita "pizza": sem passos'); expect(erros).toContain('Receita "pizza": porções inválidas (0)'); });
it("lugar inválido", () => expect(erros).toContain('Produto "protetor": lugar "loja" inválido'));
it("preço negativo e duraDias ≤ 0", () => { expect(erros).toContain('Produto "protetor": preço inválido (-1)'); expect(erros).toContain('Produto "protetor": duraDias inválido (0)'); });
it("produto com atributo inexistente", () => expect(erros).toContain('Produto "protetor": atributo "x" não existe'));
it("nome visível que expõe", () => { /* produto.nome = "Aparador íntimo" */ expect(erros).toContain('Produto "aparador": nome visível expõe ("Aparador íntimo")'); });
it("produto em receita que não é de comida", () => expect(erros).toContain('Receita "pizza": "protetor" não é produto de comida'));
it("produto em receita vendido em pacote sem embalagemG", () => expect(erros).toContain('Produto "sardinha": vendido em "lata" sem embalagemG'));
it("jantar na sexta", () => expect(erros).toContain('Cardápio "fundacao": jantar na sexta (noite livre) em "jantar-frango"'));
it("refeição sem receita nem rodízio, ou com os dois", () => expect(erros).toContain('Cardápio "fundacao": "almoco" precisa de receita ou rodízio (só um)'));
it("refeição de fim de semana fora de sábado/domingo", () => expect(erros).toContain('Cardápio "fundacao": "cozinhar-b" é de fim de semana mas tem dia 3'));
it("cardápio de fase inexistente", () => expect(erros).toContain('Cardápio "x": fase não existe'));
it("área chamada compras, área com atributo ou mural inexistente", () => {
  expect(erros).toContain('Área "compras": id reservado');
  expect(erros).toContain('Área "pele": atributo "x" não existe');
  expect(erros).toContain('Área "estilo": mural "x" não existe');
});
it("pino com cor que não é hex ou link que não é https", () => {
  expect(erros).toContain('Pino "p1": cor "vermelho" inválida');
  expect(erros).toContain('Pino "p1": link precisa ser https');
});
```

Os ids duplicados entre produtos, receitas, áreas, murais e pinos caem no "Id duplicado" que a E1 já cobra.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- catalogo`. Esperado: FAIL (tipos e `validarLista` não existem).

- [ ] **Step 3: Implementar os tipos, `validarLista` e a chamada no `validarCatalogo`**

`dias` aceita só inteiros de 0 a 6, com a mensagem da E1 (`dia 7 inválido`).

- [ ] **Step 4: Conteúdo provisório em `novo/src/perfil/conteudo/lista.ts`**

Cabeçalho do arquivo: "PROVISÓRIO até a E6. Preços estimados, conferir no mercado."

- **Atributos:** nenhum novo. `comida`, `pele`, `cabelo` e `estilo` são da E2 e já estão em `fundacao.atributos`.
- **Produtos de comida:** `frango` (Peito de frango, mercado, R$ 22/kg), `arroz` (Arroz, mercado, R$ 6/kg), `feijao` (Feijão carioca, mercado, R$ 8/kg), `flocao` (Flocão de milho, mercado, R$ 3,50, unidade "pacote 500 g", `embalagemG: 500`), `ovos` (Ovos, mercado, R$ 12, unidade "dúzia", `embalagemG: 600`), `tomate` (Tomate, mercado, R$ 7/kg), `mussarela` (Mussarela, mercado, R$ 40/kg), `azeite` (Azeite, mercado, R$ 30, unidade "garrafa 500 ml", `embalagemG: 460`, `duraDias: 90`).
- **Produtos de cuidado** (preços do objetivo §6): `protetor` (Protetor FPS 50 toque seco, farmácia, R$ 35, `duraDias: 60`), `sabonete-facial` (Sabonete facial gel, farmácia, R$ 25, `duraDias: 60`), `adapaleno` (Gel facial noturno 0,1%, farmácia, R$ 45, `duraDias: 75`), `gelatina-cacho` (Gelatina de cacho 550 g, mercado, R$ 26, `duraDias: 60`), `touca-cetim` (Touca de cetim, online, R$ 25, sem `duraDias`).
- **Receitas:**
  - `marmita-frango` ("Marmita de frango", 1 porção): frango 130, arroz 120, feijão 100, azeite 5; kcal 520, proteína 48.
  - `pizza-frigideira` ("Pizza de frigideira", 2 porções): flocão 120, ovos 100, tomate 120, mussarela 80, frango 100; kcal 430, proteína 38.
- **Cardápio `fundacao`:**
  - `almoco` (dias 1–5, 1 porção, `marmita-frango`);
  - `jantar` (dias 0, 1, 2, 3, 4, 6, 1 porção, `marmita-frango`): sem sexta;
  - `cozinhar-b` (jantar, dias [6], 2 porções, `rodizio: ["pizza-frigideira"]`, `fimDeSemana: "B"`).
- **Áreas** (cores do mockup `lista-progresso.html`):
  - `treino` "Treino" "fases · rotina · exercícios" floresta [inferior, cintura] [treino];
  - `comida` "Comida" "cardápio · receitas" tijolo [comida] [cardapio, receitas, produtos];
  - `pele` "Pele" "rotina · produtos" petróleo [pele] [rotina, produtos];
  - `cabelo` "Cabelo" "rotina · mural" berinjela [cabelo] [rotina, produtos, mural] murais [mural-cabelo];
  - `estilo` "Estilo" "cores · mural" cobre [estilo] [produtos, mural] murais [mural-cores];
  - `movimento` "Movimento" "gingado · dança" oliva [] [rotina];
  - `habitos` "Hábitos" "sono · leitura · RPG" marinho [] [rotina].
  - Movimento e Hábitos entram com `atributos` vazios até a E6 trazer os atributos.
- **Murais:**
  - `mural-cores` "Cores": pinos com as cores de "funciona em qualquer resultado" do objetivo §6 (preto-café, vinho, vermelho verdadeiro, verde-floresta, petróleo, marinho, berinjela), cada um com `cores: [hex]` e uma nota de uma linha.
  - `mural-cabelo` "Cabelo": 2 pinos de texto ("Abacaxi pra dormir", "Contorno a cada 3–4 meses").

- [ ] **Step 5: Testes do conteúdo dela em `novo/tests/perfil/lista.test.ts`** (projeto `perfil`)

```ts
it("toda área tem nome, ao menos uma seção, e a de comida tem cardápio", () => { /* ... */ });
it("a Fundação tem cardápio e nenhum jantar na sexta", () => {
  const card = CATALOGO.cardapios.find((c) => c.fase === "fundacao")!;
  expect(card.refeicoes.filter((r) => r.momento === "jantar").some((r) => r.dias.includes(5))).toBe(false);
});
```

`validarPerfil(PERFIL)` continua `[]` (no perfil dela e no exemplo).

- [ ] **Step 6: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 7: Commit**

```bash
git add novo/src/catalogo novo/src/perfil/conteudo/lista.ts novo/src/perfil/conteudo.ts novo/src/perfil/index.ts novo/src/perfil/objetivo/metas.ts novo/tests/catalogo/validar-lista.test.ts novo/tests/perfil/lista.test.ts novo/tests/exemplo
git commit -m "feat(novo): catálogo de produtos, receitas, cardápio, áreas e murais, com validação"
```

---

### Task 2: Utilitários de semana

**Files:**
- Create: `novo/src/lista/semana.ts`
- Test: `novo/tests/lista/semana.test.ts`

**Interfaces:**
- Consumes: `semanaISO` (`"AAAA-Www"`, semana começando na segunda), `semanasEntre`, `diaSemana` (E2, `novo/src/rotina/data.ts`); `varianteFimDeSemana`, `indiceRodizio`, `AncoraFimDeSemana` (E2, `novo/src/rotina/fim-de-semana.ts`). Nada disso é reescrito aqui.
- Produces:
  - `diasDaSemanaISO(semana: string): string[]`: as 7 datas `AAAA-MM-DD`, de segunda a domingo;
  - `mesDaSemana(semana: string): string`: `AAAA-MM` da segunda-feira;
  - `semanaSeguinte(semana: string, n?: number): string`.

- [ ] **Step 1: Escrever os testes**

```ts
it("dias da 2026-W51", () => expect(diasDaSemanaISO("2026-W51")).toEqual(["2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18","2026-12-19","2026-12-20"]));
it("2026-W53 atravessa o ano", () => { expect(diasDaSemanaISO("2026-W53")[0]).toBe("2026-12-28"); expect(diasDaSemanaISO("2026-W53")[6]).toBe("2027-01-03"); });
it("semana seguinte à 2026-W53 é 2027-W01", () => expect(semanaSeguinte("2026-W53")).toBe("2027-W01"));
it("mês da semana é o da segunda", () => expect(mesDaSemana("2026-W53")).toBe("2026-12"));
it("semana mal formada lança erro legível", () => expect(() => diasDaSemanaISO("2026-51")).toThrow('Semana inválida: "2026-51"'));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- semana`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

Conta com `Date.UTC`, sem `new Date()` sem argumento. Segunda da semana 1 = segunda da semana que contém 4 de janeiro (a mesma regra do `semanasEntre` da E2; reaproveite a conversão de lá se ela for exportada).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- semana`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/lista/semana.ts novo/tests/lista/semana.test.ts
git commit -m "feat(novo): utilitários de semana ISO pra lista e compras"
```

---

### Task 3: Compras de comida derivadas do cardápio

**Files:**
- Create: `novo/src/lista/compras.ts`
- Test: `novo/tests/lista/compras-comida.test.ts`

**Interfaces:**
- Consumes: tipos da Task 1; `diasDaSemanaISO` (Task 2); `varianteFimDeSemana`, `indiceRodizio`, `AncoraFimDeSemana` (E2); `semanasEntre` (E2).
- Produces:

```ts
export interface Origem { receita: Id; vezes: number /* porções comidas na semana */; gramas: number }
export interface ItemCompra {
  produto: Id; lugar: Lugar; atributo: Id; tipo: "comida" | "cuidado";
  gramasExatas?: number;            // só comida a peso ou pacote: a soma antes de arredondar
  comprar: { quantidade: number; rotulo: string }; // ex.: { 950, "950 g" } · { 2, "2 × lata 125 g" } · { 1, "1 × garrafa 500 ml" }
  conta?: string;                   // ex.: "conta: 910 g" — sempre que houve arredondamento
  valor: number;                    // R$ de referência do que comprar
  origens: Origem[];
}
export interface ContextoCompras { ancora: AncoraFimDeSemana /* E2 */; ultimaCompra: Record<Id, string /* semana */> }
export function refeicoesDaSemana(c: Catalogo, fase: Id, semana: string, ancora: AncoraFimDeSemana): { refeicao: Refeicao; receita: Receita; dia: number }[];
export function gramasPorPorcao(r: Receita): { produto: Id; gramas: number }[];  // arredondado ao inteiro
export function comprasDaSemana(c: Catalogo, fase: Id, semana: string, ctx: ContextoCompras): ItemCompra[];
```

Nesta task, `comprasDaSemana` devolve só os itens de comida. A Task 4 acrescenta os de cuidado.

- [ ] **Step 1: Escrever os testes**

Fixture própria, pequena, sem depender do conteúdo provisório:

```ts
it("soma as porções dos dias da semana e arredonda a peso pra cima em 50 g", () => {
  // marmita 1 porção com frango 130 g, almoço seg–sex + jantar dom–qui e sáb = 11 porções → 1430 g
  expect(item("frango").gramasExatas).toBe(1430);
  expect(item("frango").comprar).toEqual({ quantidade: 1450, rotulo: "1.450 g" });
  expect(item("frango").conta).toBe("conta: 1.430 g");
});
it("receita que rende 2 porções conta metade da panela por porção", () => { /* pizza 2 porções, comida 2 porções no sábado → panela inteira 1 vez */ });
it("pacote: soma antes de arredondar (3 × 60 g de lata de 125 g = 2 latas)", () => {
  expect(item("sardinha").comprar).toEqual({ quantidade: 2, rotulo: "2 × lata 125 g" });
  expect(item("sardinha").conta).toBe("conta: 180 g");
});
it("sem arredondamento, sem conta", () => expect(item("arroz-exato").conta).toBeUndefined());
it("valor: kg × preço por kg; pacote × preço", () => { expect(item("frango").valor).toBeCloseTo(1.45 * 22); expect(item("sardinha").valor).toBe(2 * 6); });
it("fim de semana B entra na semana B e não na A", () => { /* cozinhar-b */ });
it("rodízio troca o prato a cada semana B", () => { /* rodízio [pizza, tacos]: W52 pizza, 2027-W01 tacos */ });
it("refeição sem dias na semana não entra", () => { /* dias [] */ });
it("origens explicam a soma", () => expect(item("frango").origens).toEqual([{ receita: "marmita", vezes: 11, gramas: 1430 }]));
it("comida com duraDias (azeite) entra só quando a reposição vence", () => {
  expect(ids(comprasDaSemana(c, "fundacao", "2026-W51", { ancora, ultimaCompra: {} }))).toContain("azeite");
  expect(ids(comprasDaSemana(c, "fundacao", "2026-W52", { ancora, ultimaCompra: { azeite: "2026-W51" } }))).not.toContain("azeite");
  expect(ids(comprasDaSemana(c, "fundacao", "2027-W12", { ancora, ultimaCompra: { azeite: "2026-W51" } }))).toContain("azeite"); // ≥ 90 dias
});
it("fase sem cardápio: nenhum item de comida", () => expect(comprasDaSemana(c, "outra", "2026-W51", ctx)).toEqual([]));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- compras-comida`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- **Algoritmo:** para cada dia de `diasDaSemanaISO(semana)` e cada refeição que inclui o dia, aplica o filtro de `fimDeSemana` com `varianteFimDeSemana(semana, ancora)`. O rodízio resolve por `indiceRodizio(semana, ancora, rodizio.length)`. Cada refeição soma `gramas × refeicao.porcoes / receita.porcoes` por produto. A soma fica por produto, e o arredondamento vem uma vez só no fim.
- **Reposição** (vale pra comida e, na Task 4, pra cuidado):
  - produto com `duraDias` entra se não houver `ultimaCompra`;
  - também entra se `ultimaCompra === semana` (pra continuar visível e poder desmarcar);
  - também entra se `7 × semanasEntre(ultimaCompra, semana) ≥ duraDias`.
  - Quando entra por reposição, compra **1 unidade**, sem conta de gramas.
- **Rótulo de gramas:** `toLocaleString("pt-BR")`. O valor sai arredondado a centavos.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- compras-comida`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/lista/compras.ts novo/tests/lista/compras-comida.test.ts
git commit -m "feat(novo): compras de comida derivadas do cardápio da semana, com conta visível"
```

---

### Task 4: Cuidado da fase, totais e verba do mês

**Files:**
- Modify: `novo/src/lista/compras.ts`
- Test: `novo/tests/lista/compras-cuidado.test.ts`

**Interfaces:**
- Consumes: `comprasDaSemana`, `ItemCompra` (Task 3); `PERFIL.metas.verbaCuidadoMes` (Task 1; o `VERBA_CUIDADO_MES` do perfil); `PERFIL.atributoComida` (Task 1).
- Produces:

```ts
export interface ResumoCompras {
  faltaPorLugar: Record<Lugar, number>; faltaTotal: number;  // R$ do que não está marcado
  itensFaltando: number;
  verba: { limite: number; gastoNoMes: number; faltaCuidado: number; livre: number; passa: number }; // livre = max(0, limite − gasto); passa = max(0, faltaCuidado − livre)
}
export function resumoCompras(itens: ItemCompra[], comprados: Set<Id> /* produtos marcados nesta semana */, gastoCuidadoNoMes: number): ResumoCompras;
export function agruparPorAtributo(itens: ItemCompra[], lugar: Lugar): { atributo: Id; itens: ItemCompra[] }[]; // ordem: comida primeiro, depois a ordem de Fase.atributos
```

- [ ] **Step 1: Escrever os testes**

```ts
it("produtos de cuidado entram quando o atributo está ativo na fase", () => { /* protetor (pele) sim; produto de atributo fora da fase não */ });
it("produto de comida fora de receita não entra só por estar ativo", () => { /* atributo comida não puxa produto sozinho */ });
it("compra única (sem duraDias) some depois de comprada em outra semana", () => {
  expect(ids(comprasDaSemana(c, "fundacao", "2026-W52", { ancora, ultimaCompra: { "touca-cetim": "2026-W51" } }))).not.toContain("touca-cetim");
  expect(ids(comprasDaSemana(c, "fundacao", "2026-W51", { ancora, ultimaCompra: { "touca-cetim": "2026-W51" } }))).toContain("touca-cetim");
});
it("reposição volta quando duraDias vence", () => { /* protetor 60 dias, comprado na 2026-W51: 2027-W03 (35 dias) não, 2027-W08 (70 dias) sim */ });
it("cuidado tem tipo 'cuidado', comprar '1 × <unidade>' e valor = precoRef");
it("resumo: falta por lugar ignora os marcados", () => expect(resumoCompras(itens, new Set(["protetor"]), 0).faltaPorLugar.farmacia).toBe(25 + 45));
it("verba: só cuidado conta, comida nunca", () => { const r = resumoCompras(itens, new Set(), 0); expect(r.verba.faltaCuidado).toBe(35 + 25 + 45 + 26 + 25); });
it("verba: gasto do mês reduz o livre e mostra quanto passa", () => {
  const r = resumoCompras(itens, new Set(), 170);
  expect(r.verba).toEqual({ limite: VERBA_CUIDADO_MES, gastoNoMes: 170, faltaCuidado: 156, livre: 30, passa: 126 }); // VERBA_CUIDADO_MES = PERFIL.metas.verbaCuidadoMes; os números são dela (200), no teste do motor viram os do exemplo
});
it("agrupa por atributo com comida primeiro", () => expect(agruparPorAtributo(itens, "mercado").map((g) => g.atributo)).toEqual(["comida", "cabelo"]));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- compras-cuidado`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

`comprasDaSemana` acrescenta os produtos com `atributo !== PERFIL.atributoComida` e `atributo ∈ fase.atributos`, filtrados pela mesma regra de reposição da Task 3. Sem `duraDias`, o produto é compra única: entra se nunca foi comprado ou se foi comprado nesta semana. O limite da verba vem de `VERBA_CUIDADO_MES`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- compras`. Esperado: PASS (as duas suítes).

- [ ] **Step 5: Commit**

```bash
git add novo/src/lista/compras.ts novo/tests/lista/compras-cuidado.test.ts
git commit -m "feat(novo): cuidado da fase com reposição, totais por lugar e verba de R\$ 200 do mês"
```

---

### Task 5: Persistência de comprados, fim de semana e imagens do mural

**Files:**
- Modify: `novo/src/dados/banco.ts` (E2), acrescentando `version(4)` com `comprados: "id, produto, semana"` e `imagensMural: "++id, mural, em"`
- Create: `novo/src/dados/compras.ts`, `novo/src/dados/mural.ts`
- Test: `novo/tests/dados/compras.test.ts`, `novo/tests/dados/mural.test.ts`

**Interfaces:**
- Consumes: `db` (E2, `novo/src/dados/banco.ts`); `hojeISO` (E2); `mesDaSemana` (Task 2).
- Produces:
  - `marcarComprado(produto: Id, semana: string, valor: number): Promise<void>`: grava `{ id: \`${produto}@${semana}\`, produto, semana, em: hojeISO(), valor }`; repetir não duplica;
  - `desmarcarComprado(produto: Id, semana: string): Promise<void>`;
  - `useCompradosDaSemana(semana: string): ReadonlySet<Id> | undefined` (via `useLiveQuery`; `undefined` enquanto carrega e o resultado carimbado com a semana, como o `useMarcacoesOuCarregando` da E2, pra virada de semana não mostrar os comprados da anterior);
  - `ultimasCompras(): Promise<Record<Id, string>>`: a maior semana por produto;
  - `gastoCuidadoNoMes(mes: string, ehCuidado: (produto: Id) => boolean): Promise<number>`: soma `valor` dos comprados cuja `mesDaSemana(semana) === mes`;
  - `adicionarImagem(mural: Id, blob: Blob): Promise<number>`, `removerImagem(id: number): Promise<void>`, `useImagensDoMural(mural: Id): { id: number; blob: Blob }[]` (mais nova primeiro).

- [ ] **Step 1: Escrever os testes** (fake-indexeddb)

```ts
it("marcar duas vezes grava um registro só", async () => { await marcarComprado("protetor", "2026-W51", 35); await marcarComprado("protetor", "2026-W51", 35); expect(await db.comprados.count()).toBe(1); });
it("desmarcar devolve a reposição ao estado anterior", async () => {
  await marcarComprado("protetor", "2026-W45", 35); await marcarComprado("protetor", "2026-W51", 35);
  await desmarcarComprado("protetor", "2026-W51");
  expect(await ultimasCompras()).toEqual({ protetor: "2026-W45" });
});
it("gasto do mês conta pela segunda-feira da semana", async () => {
  await marcarComprado("protetor", "2026-W53", 35); // segunda 28/12
  expect(await gastoCuidadoNoMes("2026-12", () => true)).toBe(35);
  expect(await gastoCuidadoNoMes("2027-01", () => true)).toBe(0);
});
it("imagem do mural: adicionar, listar e remover", async () => { /* blob pequeno */ });
it("o banco está na versão 4 e as tabelas da E2–E4 continuam lá", () => { expect(db.verno).toBe(4); });
// novo/tests/medir/backup.test.ts (acréscimo)
it("comprados e imagensMural vão e voltam no backup, com o Blob, sem deixadas", async () => {
  /* marcarComprado + adicionarImagem → gerarArquivoDeBackup (deixadas = []) → limpar → lerArquivoDeBackup → restaurarBackup → ler de novo igual */
});
it("linha de comprados com forma errada fica fora do arquivo e é contada em deixadas, com o rótulo 'Compras marcadas'");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- dados`. Esperado: FAIL nos testes novos e PASS nos da E2–E4.

- [ ] **Step 3: Implementar**

- **Backup da E4 (`novo/src/medir/backup.ts`):** percorrer `db.tables` põe as tabelas no arquivo, mas isso não basta. Acrescente:
  - em `ROTULO_TABELA`: `comprados` "Compras marcadas", `imagensMural` "Imagens do mural" (o `novo/tests/perfil/discricao.test.ts` passa os rótulos pelo filtro dela);
  - em `LINHA_VALIDA`, a forma que aceita exatamente o que as funções desta task gravam: `comprados` com `id` = `` `${produto}@${semana}` ``, `produto` texto, `semana` `"AAAA-Www"` (um `ehSemana` ao lado dos outros testes de forma), `em` data e `valor` número finito; `imagensMural` com `mural` texto, `em` no formato que `adicionarImagem` grava e `blob` `instanceof Blob`. Sem isso, linha de forma errada entra sem conferência; com a forma errada, as linhas boas ficam fora do arquivo e somem na restauração;
  - nada em `CHAVE_UNICA` (a chave primária de `comprados` já é a única; `imagensMural` não tem chave única).
- **Blob:** a imagem é gravada como `Blob`, igual às fotos da E4.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/dados novo/tests/dados
git commit -m "feat(novo): comprados por semana e imagens do mural no aparelho"
```

---

### Task 6: Busca global e tela Lista

**Files:**
- Create: `novo/src/lista/busca.ts`, `novo/src/lista/areas.ts`
- Modify: `novo/src/telas/Lista.tsx` (substitui o `<EmBreve titulo="Lista">` da E1), `novo/src/rotas.tsx` (`/lista/compras` e `/lista/*` como filhas do layout, antes do `*` da E1; `/lista` já existe)
- Delete: `novo/src/telas/EmBreve.tsx` (a E4 já trocou o Progresso; a Lista era o último uso)
- Test: `novo/tests/lista/busca.test.ts`, `novo/tests/telas/lista.test.tsx`, `novo/tests/telas/casca.test.tsx` (tira a espera por "Chega na próxima entrega" na aba Lista)

**Interfaces:**
- Consumes: `CATALOGO`; `Toque`, `TEMA`, `COR_ATRIBUTO` (E1); fase atual em `estado.faseAtual` (E2, padrão `PERFIL.faseInicial`, lida com `useEstadoOuCarregando` ou pelo `useDia(hoje)` de `rotina/useDia.ts` — a E3 já o moveu — pra não piscar a Fundação); `rotaDoItem` (E3, `rotina/rota-item.ts`); `comprasDaSemana`, `resumoCompras` (Tasks 3 e 4); `useCompradosDaSemana`, `ultimasCompras` (Task 5); `hojeISO`, `semanaISO`, `useAncoraFimDeSemana` (E2).
- Produces:

```ts
export type TipoResultado = "exercicio" | "item" | "treino" | "produto" | "receita" | "medida";
export interface ResultadoBusca { tipo: TipoResultado; id: Id; titulo: string /* rótulo neutro */; rota: string }
export function normalizar(t: string): string;                       // sem acento, minúscula, espaços colapsados, trim
export function buscar(c: Catalogo, consulta: string, fase: Id): ResultadoBusca[]; // até 30
export const DIAS_SLUG: string[];                                    // ["domingo","segunda",…,"sabado"], índice = getDay
export function areaDoAtributo(c: Catalogo, atributo: Id): Area | undefined;
export function areaDaSecao(c: Catalogo, secao: Secao): Area | undefined;
```

- **Rotas dos resultados:**
  - exercício → `/exercicio/:id` (tela da E3: nome, "Quanto" e a instrução, com a nota da academia atual);
  - item → `rotaDoItem(item)` (E3: item de treino → `/treino/:treinoId`, com `alvo` medir → `/medir`, o resto → `/item/:id`; nunca montar `/item/${id}` à mão);
  - treino → `/lista/<área com seção treino>/<fase>/treino/<dia>`;
  - produto → `/lista/<área do atributo>/<fase>/produtos/:id`;
  - receita → `/lista/<área com seção receitas>/<fase>/receitas/:id`;
  - medida → `/progresso/medidas`.
- **Texto onde a busca procura:**
  - o nome visível;
  - o texto inteiro da instrução ligada (exercício, item, medida);
  - passos e nomes dos ingredientes (receita);
  - unidade (produto).
- Uma instrução sem dono não aparece.

- [ ] **Step 1: Escrever os testes de `buscar`**

```ts
it("ignora acento, caixa e espaço sobrando", () => expect(buscar(c, "  GLÚTEO ", "fundacao")).toEqual(buscar(c, "gluteo", "fundacao")));
it("vários termos: todos precisam aparecer", () => { expect(titulos(buscar(c, "hip thr", f))).toEqual(expect.arrayContaining(["Hip thrust na máquina", "Hip thrust com barra"])); expect(buscar(c, "hip sardinha", f)).toEqual([]); });
it("acha pela instrução e devolve o dono, com o rótulo neutro", () => {
  const r = buscar(c, "joelhos caírem", f); // texto da instrução de mobilidade-quadril
  expect(r[0]).toMatchObject({ tipo: "item", id: "mobilidade-quadril", rota: "/item/mobilidade-quadril" });
});
it("resultado nunca carrega trecho do texto que casou", () => expect(Object.keys(buscar(c, "pizza", f)[0]).sort()).toEqual(["id", "rota", "tipo", "titulo"]));
it("acha produto, receita e medida com a rota certa", () => { /* "protetor" → /lista/pele/fundacao/produtos/protetor; "pizza" → /lista/comida/fundacao/receitas/pizza-frigideira */ });
it("título que começa com a busca vem antes do que só casou no texto");
it("consulta vazia ou só espaço devolve []", () => expect(buscar(c, "   ", f)).toEqual([]));
```

- [ ] **Step 2: Escrever os testes da tela** (`MemoryRouter` com as rotas, fake-indexeddb)

```ts
it("mostra a fase no topo, a busca, o card Compras com 'N itens' e um card por área na ordem do catálogo");
it("um toque no card Treino abre /lista/treino", async () => { await user.click(screen.getByRole("link", { name: /Treino/ })); expect(local()).toBe("/lista/treino"); });
it("digitar troca a grade pelos resultados; limpar (botão ✕) volta a grade");
it("sem resultado mostra 'Nada com “xyz”.' e o botão de limpar");
it("o card Compras conta só os itens não marcados da semana");
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm run test:novo -- busca lista`. Esperado: FAIL.

- [ ] **Step 4: Implementar `busca.ts`, `areas.ts` e a tela**

- **Layout:** segue o mockup `lista-progresso.html`:
  - topo "Fase N · Nome" em vermelho tijolo pequeno e título "Lista" em serifa;
  - campo de busca com `type="search"`, `inputMode="search"`, `enterKeyHint="search"` e rótulo acessível "Buscar";
  - card Compras ocupando as 2 colunas, com borda de cima na cor de ação (`border-t-acao`; hex só na marca);
  - grade de 2 colunas com borda de cima `COR_ATRIBUTO[area.cor]`.
- **Navegação dos cards:** cada card é um `<Link>` dentro de `Toque`, pra navegar no primeiro toque.
- **Busca:** a consulta mora no `?q=` da URL. Assim voltar de um resultado devolve a busca como estava.
- **Rotas:** `/lista/compras` é declarada antes de `/lista/*`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 6: Commit**

```bash
git add novo/src/lista novo/src/telas/Lista.tsx novo/src/rotas.tsx novo/tests/lista/busca.test.ts novo/tests/telas/lista.test.tsx
git commit -m "feat(novo): Lista com busca global sem acento, card Compras e grade de áreas"
```

---

### Task 7: Camadas, receita e produto, com voltar previsível

**Files:**
- Create: `novo/src/lista/camadas.ts`, `novo/src/telas/Camada.tsx`, `novo/src/telas/lista/Receita.tsx`, `novo/src/telas/lista/Produto.tsx`, `novo/src/telas/lista/TreinoDoDia.tsx`, `novo/src/telas/lista/CardapioDoDia.tsx`, `novo/src/telas/lista/Voltar.tsx`
- Test: `novo/tests/lista/camadas.test.ts`, `novo/tests/telas/camadas.test.tsx`

**Interfaces:**
- Consumes: tipos da Task 1; `refeicoesDaSemana`, `gramasPorPorcao` (Task 3); `DIAS_SLUG`, `areaDaSecao` (Task 6); `Treino`, `PrescricaoExercicio`, `Exercicio`, `prescricaoEmTexto` (E3, `treino/linhas.ts`: "3 séries de 8–12 · descanso 1:30"), `NOME_DIA_SEMANA` (E3, `rotina/data.ts`), `rotaDoItem` (E3); `useAncoraFimDeSemana`, `AncoraFimDeSemana` (E2).
- Produces:

```ts
export interface Entrada { rotulo: string; resumo?: string; rota: string; cor?: Cor }
interface Base { titulo: string; voltar: string; voltarRotulo: string }
export type Camada = Base & (
  | { tipo: "lista"; entradas: Entrada[] }
  | { tipo: "treino-dia"; treino: Treino }
  | { tipo: "cardapio-dia"; refeicoes: { momento: Momento; receita: Receita; porcoes: number }[]; variante?: "A" | "B" }
  | { tipo: "receita"; receita: Receita }
  | { tipo: "produto"; produto: Produto; usadoEm: Receita[] }
  | { tipo: "mural"; mural: Mural }
);
export function camada(c: Catalogo, caminho: string[], semana: string, ancora: AncoraFimDeSemana): Camada | null;
```

| Caminho | Resultado |
|---|---|
| `[area]` | lista das fases que têm algum atributo da área (com treino: também as que têm treino) |
| `[area, fase]` | lista das `area.secoes`, nesta ordem: treino "Rotina", cardapio "Cardápio", receitas "Receitas", rotina "Rotina", produtos "Produtos", mural "Mural" |
| `[a, f, "treino"]` | dias com treino da fase, de segunda a domingo; rótulo `NOME_DIA_SEMANA[treino.diaSemana]` (E3, `rotina/data.ts`: "Quinta"), resumo = `treino.nome`; o segmento da rota é o `DIAS_SLUG` ("quinta"). Hoje só a Fundação tem treinos (os itens `treino-*` aparecem em todas as fases até a E6 escrever os treinos de todas as fases dentro do perfil; a camada lê `Treino.fase`, então passa a mostrar os da fase sem código novo) |
| `[a, f, "treino", dia]` | `treino-dia` |
| `[a, f, "cardapio"]` | os 7 dias, de segunda a domingo; resumo "3 refeições" |
| `[a, f, "cardapio", dia]` | `cardapio-dia` da semana dada; o rodízio e o A/B já resolvidos; `variante` só em sábado e domingo |
| `[a, f, "receitas"]` / `[…, id]` | receitas usadas no cardápio da fase, incluindo os rodízios, em ordem alfabética / `receita` |
| `[a, f, "rotina"]` | itens da fase cujo atributo é da área, com rota `rotaDoItem(item)` (item de treino abre a sessão) |
| `[a, f, "produtos"]` / `[…, id]` | produtos dos atributos da área / `produto` com `usadoEm` |
| `[a, f, "mural"]` / `[…, id]` | murais da área / `mural` |

`voltar` é `"/lista/" + caminho.slice(0, -1).join("/")` (ou `"/lista"` com 1 segmento), e `voltarRotulo` é o título da camada de cima. Qualquer segmento desconhecido devolve `null`.

- [ ] **Step 1: Escrever os testes de `camada`**

```ts
it("Treino → Fundação → Rotina → Quinta, com voltar subindo um nível por vez", () => {
  expect(camada(c, ["treino"], s, a)).toMatchObject({ tipo: "lista", titulo: "Treino", voltar: "/lista" });
  expect(camada(c, ["treino", "fundacao"], s, a)!.voltar).toBe("/lista/treino");
  expect(camada(c, ["treino", "fundacao", "treino", "quinta"], s, a)).toMatchObject({ tipo: "treino-dia", voltar: "/lista/treino/fundacao/treino", voltarRotulo: "Rotina" });
});
it("cardápio de sábado mostra a variante da semana", () => { /* W52 (B): pizza com 2 porções; W51 (A): sem pizza */ });
it("cardápio de sexta não tem jantar");
it("produto de comida lista as receitas que o usam");
it("segmento desconhecido devolve null", () => { expect(camada(c, ["xyz"], s, a)).toBeNull(); expect(camada(c, ["comida", "fundacao", "cardapio", "feriado"], s, a)).toBeNull(); });
it("seção que a área não tem devolve null", () => expect(camada(c, ["pele", "fundacao", "treino"], s, a)).toBeNull());
```

- [ ] **Step 2: Escrever os testes das telas**

```ts
it("abrir direto /lista/treino/fundacao/treino/quinta mostra o treino e '‹ Rotina'");
it("'‹ Rotina' leva a /lista/treino/fundacao/treino, mesmo vindo de um link externo (sem histórico)");
it("rota errada mostra 'Não achei isso.' e voltar pro nível de cima");
it("treino do dia: cada exercício com o texto de prescricaoEmTexto ('3 séries de 8–12 · descanso 1:30'), tocar abre /exercicio/:id, 'Começar treino' abre /treino/:treinoId, e nada é marcado");
it("toda prescrição mostra a alternativa embaixo do nome ('ou Leg press sentado'; o hip thrust mostra 'ou Hip thrust com barra · Ponte com barra no chão'), e tocar numa abre /exercicio/:id dela");
it("receita mostra 'Rende 2 porções', cada ingrediente com 'panela' e 'por porção' em gramas, kcal e proteína por porção, passos numerados", () => {
  expect(screen.getByText("Mussarela").closest("li")).toHaveTextContent("80 g na panela · 40 g por porção");
});
it("cardápio do dia mostra cada refeição com as gramas da porção daquele dia");
it("produto mostra onde comprar, preço de referência com unidade e quanto dura");
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm run test:novo -- camadas`. Esperado: FAIL.

- [ ] **Step 4: Implementar**

- **`Camada.tsx`:**
  - lê `useParams()["*"]`, divide por `/` e chama `camada`;
  - escolhe a tela pelo `tipo`;
  - mostra o `Voltar` (`<Link to={voltar}>‹ {voltarRotulo}</Link>`, ≥ 44 px) no topo e título em serifa.
- **Entradas:** cada entrada de `lista` é uma linha inteira clicável (`Link` em `Toque`), com rótulo, resumo e seta, e o ícone na cor da área (nunca borda lateral: regra da E1, contrato "UI comum").
- **Semana:** `semana` vem de `semanaISO(hoje)`, com `hoje = useHoje()` no topo do componente.
- **Gramas na receita:** "na panela" = `gramas`; "por porção" = `Math.round(gramas / porcoes)`. Nada de seletor de multiplicar.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 6: Commit**

```bash
git add novo/src/lista/camadas.ts novo/src/telas novo/tests/lista/camadas.test.ts novo/tests/telas/camadas.test.tsx
git commit -m "feat(novo): camadas da Lista com voltar previsível, receita em gramas, produto e treino do dia"
```

---

### Task 8: Murais (estilo Pinterest) e política de imagens

**Política de imagens (decidida aqui; vai no cabeçalho de `novo/src/telas/lista/Mural.tsx`):**
- **No repositório (público):** nenhuma imagem de terceiros e nenhuma foto dela. Os pinos do catálogo são texto, nota e amostras de cor desenhadas em CSS, com `link` opcional pra página de origem.
- **O link** abre fora do app (`target="_blank" rel="noopener noreferrer"`) e nunca vira miniatura embutida. Hotlink de imagem do Pinterest ou de loja viola termos de uso, quebra offline e vaza o que ela vê.
- **Referências visuais dela** (print do Pinterest, foto de roupa, foto de corte) entram pelo botão "Adicionar do celular":
  - são comprimidas no aparelho (lado maior 1280 px);
  - ficam só no IndexedDB (`imagensMural`) e entram no backup local;
  - são cópia de uso pessoal, nunca publicada.
- **Foto do corpo dela** continua só no Progresso (E4). O mural não pede foto dela.

**Files:**
- Create: `novo/src/telas/lista/Mural.tsx`
- Test: `novo/tests/telas/mural.test.tsx`

**Interfaces:**
- Consumes: `Camada` tipo `mural` (Task 7); `adicionarImagem`, `removerImagem`, `useImagensDoMural` (Task 5); `useDesfazer` (E1); `comprimirImagem(arquivo, 1280)` (E4, `novo/src/ui/imagem.ts`); `pedirArmazenamentoPersistente` (E4, `novo/src/medir/foto.ts`); `<FotoBlob blob alt className? chave>` (E4, `novo/src/ui/FotoBlob.tsx`: a única que cria e revoga URL de Blob; `chave` = id da imagem).
- Produces: `<Mural mural: Mural>`.

- [ ] **Step 1: Escrever os testes**

```ts
it("pinos do catálogo aparecem em colunas, com amostra de cor e nota");
it("pino com link abre fora: target _blank e rel noopener noreferrer");
it("nenhum <img> aponta pra http(s): só blob: das imagens dela", () => { /* todos os src começam com "blob:" */ });
it("'Adicionar do celular' aceita só imagem (accept=image/*) e a imagem aparece no topo do mural");
it("remover pede um toque em 'Remover' e mostra 'Desfazer', que devolve a imagem");
it("mural vazio de imagens dela mostra só os pinos, sem buraco");
```

`URL.createObjectURL` é simulado no teste. Cada URL é revogada ao desmontar (é o `<FotoBlob>` quem faz). Desmontar antes de restaurar os mocks e esperar a imagem nascer (lição da E4, `fcbb76d`).

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- mural`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- **Colunas:** alvenaria com CSS `columns-2 gap-2` e `break-inside-avoid` em cada pino. Nada de biblioteca.
- **Imagens:** `<FotoBlob>` da E4 com `chave={id}`, `loading="lazy"` e `decoding="async"` (se o `<FotoBlob>` não repassa esses atributos, acrescente props opcionais nele, sem mudar o que já existe).
- **Pino de cor:** um bloco de altura fixa na cor e o título em cima.
- **Imagem dela:** toque abre em tela cheia com "Remover" (≥ 44 px). Não existe gesto escondido como único caminho. A tela cheia é camada modal da escada da E2 (`z-[60]`, `role="dialog"` `aria-modal`): usa `useFechaNoVoltar` (o voltar do Android fecha), `useTravaRolagem` e `prenderTab` de `ui/Folha.tsx`/`ui/foco.ts`, fecha no ✕ e no `Escape` e devolve o foco à miniatura. O toast "Desfazer" do remover (`z-[65]`) fica por cima.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/telas/lista/Mural.tsx novo/tests/telas/mural.test.tsx
git commit -m "feat(novo): murais em colunas com pinos do catálogo e imagens só no aparelho"
```

---

### Task 9: Tela Compras

**Files:**
- Create: `novo/src/telas/lista/Compras.tsx`
- Test: `novo/tests/telas/compras.test.tsx`

**Interfaces:**
- Consumes:
  - `comprasDaSemana`, `resumoCompras`, `agruparPorAtributo`, `ItemCompra` (Tasks 3 e 4);
  - `marcarComprado`, `desmarcarComprado`, `useCompradosDaSemana`, `ultimasCompras`, `gastoCuidadoNoMes` (Task 5);
  - `mesDaSemana` (Task 2);
  - `varianteFimDeSemana`, `useAncoraFimDeSemana`, `trocarFimDeSemana` (E2);
  - `Check`, `Toque`, `useDesfazer`, `COR_ATRIBUTO` (E1);
  - `useHoje`, `semanaISO`, `AVISO_FALHA_AO_SALVAR`, `RESERVA_TOAST` (E2).
- Produces: rota `/lista/compras?lugar=mercado|farmacia|online`.

- [ ] **Step 1: Escrever os testes**

```ts
it("'‹ Lista' volta pra /lista; título 'Compras' e a semana ('14 a 20/12')");
it("abas Mercado, Farmácia e Online com a contagem do que falta; a aba vem do ?lugar= e sobrevive ao recarregar");
it("sem ?lugar=, abre na primeira aba com item faltando");
it("itens agrupados por atributo, com o nome do atributo na cor dele");
it("linha de comida mostra a quantidade fechada e a conta: '1.450 g' e 'conta: 1.430 g'");
it("tocar na linha (fora do check) expande as origens e não marca", () => { /* 'Marmita de frango · 11 porções · 1.430 g' */ });
it("um toque no check marca, risca, mostra 'Desfazer' e persiste ao remontar");
it("toque duplo rápido no check grava um registro só");
it("'Desfazer' desmarca e o item volta pro total");
it("rodapé: 'Falta nesta aba', 'Falta na semana' e a linha da verba", () => {
  // banco com R$ 170 de cuidado comprado no mês
  expect(screen.getByText(/Cuidado e estilo: R\$ 156 faltam · R\$ 30 livres de R\$ 200 no mês/)).toBeInTheDocument();
  expect(screen.getByText(/Passa R\$ 126 da verba\./)).toBeInTheDocument();
});
it("com tudo dentro da verba: 'Cabe na verba do mês.'");
it("a linha da verba nunca fala de comida", () => expect(rodape.textContent).not.toMatch(/comida|cortar|tirar/i));
it("trocar o fim de semana (RPG ↔ Cozinhar a dois) recalcula a lista na hora", () => { /* pizza aparece/some */ });
it("aba sem nada: 'Nada pra comprar aqui nesta semana.'");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- compras.test`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- **Cálculo:** `semana = semanaISO(hoje)` (com `hoje = useHoje()`) e `ultimaCompra` via `ultimasCompras()`, recarregado quando os comprados mudam. A lista vem de `comprasDaSemana`, e nada dela é gravado. Enquanto `useCompradosDaSemana` é `undefined`, nenhum check aparece marcado nem desmarcado (sem piscar).
- **Check:** grava `valor` do item no momento da marcação. **Otimista**, no mesmo desenho do `useMarcacoesOtimistas` da E2: o toque aparece no mesmo frame, a gravação falhando devolve o toque e avisa `AVISO_FALHA_AO_SALVAR`. Se der pra generalizar o hook da E2 (tabela e chave como parâmetro) sem mudar a assinatura dele, generalizar em vez de copiar.
- **Rodapé de totais:** se for fixo, fica na escada abaixo de 55 e acima da barra de abas; o toast (`POSICAO_TOAST`, `z-[65]`) pode cobri-lo por 5 s, mas nunca o check do último item: o fim da lista reserva a altura do rodapé + `RESERVA_TOAST`.
- **Fim de semana:** controle segmentado acima das abas, "Fim de semana: RPG · Cozinhar a dois", com a variante da semana selecionada. Tocar chama `trocarFimDeSemana(semana, ...)` da E2 (a mesma troca pontual do seletor do Início; os dois mostram sempre a mesma variante).
- **Valores:** mostrados como "~R$ 35" na linha (são referência) e arredondados a reais no rodapé.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/telas/lista/Compras.tsx novo/src/rotas.tsx novo/tests/telas/compras.test.tsx
git commit -m "feat(novo): Compras derivada por lugar e objetivo, com conta visível, check persistente e verba"
```

---

### Task 10: Polimento forte da Lista e das Compras (obrigatória)

**Files:**
- Modify: as telas das Tasks 6 a 9; da E4, `novo/src/telas/medir/PassoMedida.tsx`/`Etapa.tsx` ("Como pesar" que afunda), `novo/src/medir/situacao.ts` (`gravarDiaDeMedir` leva o pulo da pesagem) e, se a galeria pesar, `novo/src/dados/fotos.ts`/`telas/progresso/Galeria.tsx` (ver "Ajuste pós-E4")
- Test: `novo/tests/telas/lista-polimento.test.tsx`; `novo/tests/medir/situacao.test.ts` (acréscimo: trocar o dia de medir na semana em que a pesagem foi pulada não pede a pesagem de novo); `novo/tests/telas/polimento-e4.test.tsx` continua verde

**Interfaces:**
- Consumes: `usaMovimentoReduzido` (E1); `motion`.

- [ ] **Step 1: Escrever os testes**

```ts
it("todo link e botão das telas de Lista, Camada, Compras e Mural tem min-h-toque (token da E1)", () => { /* percorre getAllByRole("link"|"button"|"checkbox") */ });
it("nenhuma borda lateral colorida (border-l-) nas telas da Lista", () => { expect(container.querySelectorAll("[class*='border-l-']")).toHaveLength(0); });
it("nenhum z- fora da escada da E2 e nenhum :has nas telas novas", () => {});
it("com movimento reduzido, nenhuma transição de camada nem de aba tem style de transform", () => { /* mock matchMedia reduce */ });
it("sem movimento reduzido, a troca de camada anima por ≤ 300 ms", () => { /* lê a duração passada ao motion */ });
it("rótulos visíveis das telas de Lista e Compras não casam com EXPOE", () => { /* texto de cards, entradas, grupos e linhas de compra */ });
it("primeiro toque: um único click em card, entrada, aba e check já faz a ação");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- polimento`. Esperado: FAIL (o que ainda faltar).

- [ ] **Step 3: Implementar as micro-animações**

Todas ficam ≤ 300 ms e são desligadas com `usaMovimentoReduzido()`:
- **Troca de camada:** entra deslizando 16 px com fade (200 ms) e volta no sentido oposto.
- **Abas de Compras:** pílula vermelha que desliza com `layoutId`.
- **Comprado:** risco do nome e fade do preço (150 ms). O item não sai do lugar, então a lista não pula sob o dedo.
- **Grade da Lista:** cards entram em escalonamento curto (30 ms por card, no máximo 240 ms no total) só na primeira montagem.
- **Resultados da busca:** aparecem sem animação, porque digitar não pode atrasar.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.

- [ ] **Step 5: Verificação visual em 360×740 e 320×640**

Run: `npm run dev:novo` e abrir com a skill `run` ou o navegador nas duas larguras, com e sem movimento reduzido (DevTools → Rendering → `prefers-reduced-motion`). Conferir e corrigir o que falhar:
- **Lista:**
  - a grade de 2 colunas cabe em 320 sem cortar "Movimento" nem "Hábitos";
  - a busca fica visível ao rolar (sticky);
  - o ✕ de limpar não cobre o texto.
- **Camadas:**
  - o voltar não quebra linha em 320;
  - "Quinta · Superior B" e o nome da receita quebram com elegância;
  - nenhuma rolagem horizontal.
- **Receita:** "80 g na panela · 40 g por porção" cabe ou quebra depois do "·", nunca no meio do número.
- **Compras:**
  - as 3 abas cabem em 320;
  - o preço não empurra o nome pra fora;
  - o rodapé de totais não fica atrás da barra de abas;
  - o toast "Desfazer" não cobre o check do último item (a folga vem de `RESERVA_TOAST` + rodapé, não de `pb-*` solto).
- **Mural:** as colunas não estouram; a imagem em tela cheia fecha com um toque visível.
- **Primeiro toque:** card, entrada, aba, check e "Adicionar do celular" respondem no primeiro toque, sem atraso de duplo toque. Se precisar, use `touch-action: manipulation`.
- **Movimento reduzido:** tudo troca instantaneamente e nada fica escondido esperando animação.

Anotar no commit o que foi conferido e o que foi corrigido.

- [ ] **Step 6: Commit**

```bash
git add novo
git commit -m "feat(novo): polimento da Lista e das Compras (360/320, primeiro toque, animação e movimento reduzido)"
```

---

## Depois desta entrega

- **Regra de processo do contrato:** comparar o que foi construído com o contrato e com os planos da E6 e da E7. Registrar no "Registro de mudanças".
- **E6 herda daqui:**
  - os 8 pratos e as 4 sobremesas entram como `Receita` e no `rodizio` do cardápio B;
  - as refeições do fim de semana A também entram no cardápio;
  - o cardápio completo da Fundação com gramas;
  - preços revisados;
  - os pinos de estilo e cabelo;
  - os atributos de Movimento e Hábitos.
- **Mostrar pra ela** (pela prévia, perguntando antes de qualquer push). Pontos a validar:
  - a lista de compras desta semana;
  - a verba;
  - o fim de semana A/B;
  - a política de imagens do mural.

---

Consolidado no contrato em 2026-12-16.
