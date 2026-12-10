# Treino de 5 dias + listas de troca — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A semana de treino ganha aquecimento específico, 2 séries de preparação, cardio por dia e alongamento, com o volume novo. Entra o modo "carro". A comida passa a ser receita em porções com listas de troca em gramas, sempre dentro das 2.200 kcal e de 150–160 g de proteína.

**Architecture:** A moldura da sessão (blocos `aquecimento` → miolo → `final` → `alongamento`, mais o item com `preparacao`) vive no tipo `WorkoutTemplate`, em `session-order.ts` e no estimador. O conteúdo vive nos seeds. A comida reusa `MealVariant`: cada linha de alimento pode declarar `troca: { grupo, porcoes }`, e as listas de equivalentes moram num seed novo. A lógica de troca é pura, em `src/lib/listas-de-troca.ts`.

**Tech Stack:** React + TypeScript + Dexie + Vitest (`npm run test`, `npm run build`).

**Spec:** `docs/superpowers/specs/2026-12-10-treino-5-dias-e-listas-de-troca-design.md` (ler §3, §4 e §6 inteiros antes de cada tarefa).

## Global Constraints

- pt-BR com acento em todo texto e comentário; sem emoji; comentário explica o porquê.
- Ids de template existentes **não mudam**: o histórico dela aponta pra eles.
- Seed mudou → sobe a versão: `EXERCISE_SEED_VERSION` 18→19, `TEMPLATE_SEED_VERSION` 18→19 (`src/lib/seed.ts`), `MEAL_PLAN_VERSION` 18→19 (`src/lib/path-seed.ts`). Atualizar os pinos em `tests/lib/seeds-chegam-no-aparelho.test.ts`.
- Miolo de força (blocos `maquina` + `solo`) **≤ 60 min pelo estimador**. `durationMin` = estimador da sessão inteira, nunca escrito à mão.
- Nada engrossa ombro: zero desenvolvimento, elevação lateral, encolhimento ou carga acima da cabeça. Sem puxada aberta. Sem supino reto.
- Máquina primeiro, livre como substituto; todo item de máquina/polia/banco tem `substitutoId`.
- Cardio pós-treino: **10 min seg/qua/sex, 20 min ter/qui**, só no modo `carro`; some nos modos `caminhada` (a pé), `esteira` e `pausada`.
- Comida: grama em toda linha; sem PTS, sem whey, sem iogurte; sardinha sempre de lata; atum ≤ 3x/semana; nunca "multiplique"; o app nunca sugere cortar comida.
- Proteína: cada montagem de cada refeição ≥ piso (`PROTEINA_PISO_POR_REFEICAO`: 30/45/30/45); o dia-padrão de cada dia da semana fica entre **150 e 165 g**.
- Módulos de `src/lib/` puros: sem `db`, sem `new Date()`.
- `npm run test` verde e `npm run build` limpo antes de cada commit. Nada de `git push`.
- Se um teste do plano falhar contra o conteúdo do plano, **pare e reporte**. Não "conserte" o teste.

## Review Focus

1. Item `preparacao` trocado pelo substituto ("Ocupado" / "Não tem aqui"): a preparação tem que seguir o item que ocupa a vaga, nunca sumir nem duplicar. O teste vai na Task 1 (`aplicarAusentes` preserva `preparacao`).
2. "Hoje só o essencial" com a área de máquinas ocupada (`soloPrimeiro`): os 2 exercícios são os 2 primeiros **depois** da reordenação. O teste vai na Task 7.
3. Troca que mistura grupos (ovo numa linha de proteína magra): a lista oferecida é só a do grupo declarado na linha. O teste vai na Task 8.
4. Café de fim de semana acima do alvo do slot: passa só se declarar a verba usada (`verbaKcal`), e só em sábado e domingo. O teste vai na Task 9.
5. Modo carro num backup antigo restaurado (setting `"caminhada"` vindo de antes da migração): a migração roda uma vez e não reverte uma escolha feita depois dela. O teste vai na Task 6.

---

### Task 1: Moldura da sessão no tipo, no estimador e na ordem

**Files:**
- Modify: `src/lib/db.ts:50-72` (tipo `WorkoutTemplate`)
- Modify: `src/lib/session-duration.ts`, `src/lib/session-order.ts`, `src/lib/troca-aparelho.ts`
- Test: `tests/lib/session-duration.test.ts`, `tests/lib/session-order.test.ts`, `tests/lib/troca-aparelho.test.ts` (acrescentar casos aos que existirem)

**Interfaces:**
- Produces:
  - `block?: "aquecimento" | "maquina" | "solo" | "final" | "alongamento"`
  - `preparacao?: true` no item
  - `estimarDuracaoMin(t)`: inalterada na assinatura; passa a somar `SEG_PREPARACAO = 174` (12 e 6 reps × 3 s + 2 × 60 s) quando algum item tem `preparacao`
  - `estimarMioloMin(t: Pick<WorkoutTemplate,"exercises">): number`: só os blocos `maquina` e `solo`, sem a preparação
  - `ordenarPorBloco(...)` devolve `[...aquecimento, ...semBloco, ...miolo, ...final, ...alongamento]`
  - `soEssencial(items: TplEx[]): TplEx[]`: o aquecimento + os 2 primeiros itens do miolo, na ordem recebida (já reordenada); sem `final` e sem `alongamento`

- [ ] **Step 1: Testes que falham**
  - `estimarMioloMin` de um template com aquecimento 10min, um item `maquina` 4×12 / 90 s e alongamento 7min é igual a `Math.round((4*(36+90)+60)/60)`, que dá 9.
  - `estimarDuracaoMin` desse template com `preparacao: true` no item é igual ao total sem preparação + `Math.round(174/60)` (somar em segundos antes de arredondar).
  - `ordenarPorBloco` põe `alongamento` depois de `final`, com `soloPrimeiro` true e false.
  - `soEssencial(ordenarPorBloco(t, true))` devolve o aquecimento e os 2 primeiros itens `solo` (Review Focus 2).
  - `aplicarAusentes` com o item `preparacao` marcado como ausente: o substituto herda `preparacao: true` e há exatamente 1 item com `preparacao` (Review Focus 1).
- [ ] **Step 2:** `npx vitest run tests/lib/session-duration.test.ts tests/lib/session-order.test.ts tests/lib/troca-aparelho.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. No `aplicarAusentes`, copiar `preparacao` pro substituto, como já se faz com séries/reps/descanso.
- [ ] **Step 4:** Mesmo comando. Esperado: PASS. Depois `npm run test` inteiro.
- [ ] **Step 5:** Commit `feat(treino): blocos de alongamento e preparação no estimador e na ordem da sessão`.

### Task 2: Exercícios da moldura e cardio por dia

**Files:**
- Modify: `src/data/exercises-seed.ts` (4 exercícios novos; `cardio-pos-treino` reescrito), `src/lib/seed.ts` (`EXERCISE_SEED_VERSION` 19)
- Modify: `src/data/all-templates.ts`, `src/lib/volume-muscular.ts` (os novos não contam pra grupo nenhum)
- Test: `tests/data/cardio-pos-treino.test.ts`, `tests/data/execucao-exercicios.test.ts` (já cobre os novos pelo catálogo), `tests/lib/seeds-chegam-no-aparelho.test.ts`

**Interfaces:**
- Produces: ids `aquecimento-inferior`, `aquecimento-superior`, `alongamento-inferior`, `alongamento-superior`, todos com `execucao` válida (`problemasDaExecucao` = []) e categoria `aquecimento` (os de aquecimento) ou `mobilidade` (os de alongamento).
- Produces: `CARDIO_MIN_POR_DIA: Readonly<Record<1|2|3|4|5, 10|20>> = {1:10,2:20,3:10,4:20,5:10}` em `src/lib/session-order.ts`.
- Produces: `comCardioPosTreino` passa a usar `repsTarget: \`${min}min\``, `durationMin + min`, e põe o cardio **antes** do alongamento.

Conteúdo, conforme o spec §3.1:
- `aquecimento-inferior` "5min": 90/90 com tradução, ponte com elástico, abdução em pé com elástico, agachamento livre lento.
- `aquecimento-superior` "5min": gato-camelo, rotação externa com elástico leve (com tradução), deslizamento na parede sem carga. O texto diz "nada acima da cabeça com carga".
- `alongamento-inferior` "7min": flexor do quadril meio-ajoelhada, figura 4, quadríceps, posterior, adutor, 30–45 s cada. Inclui "o lado puxado da pelve faz uma vez a mais".
- `alongamento-superior` "7min": peito na porta, dorsal no banco, tríceps, antebraço, torácica.
- `cardio-pos-treino`: nome "Cardio leve pós-treino (10 ou 20 min)"; esteira ~6% a 5 km/h; "No dia a pé a caminhada já é o cardio e este item some".

- [ ] **Step 1: Testes que falham** (em `cardio-pos-treino.test.ts`)
  - Todo template de déficit com `dayOfWeek` 1, 3 ou 5 tem o cardio com `"10min"`; com 2 ou 4, `"20min"`.
  - O cardio é o penúltimo item quando o template tem `alongamento`.
  - O texto do exercício contém "10" e "20".
  - Remover o pino antigo "diz 15-20 min".
- [ ] **Step 2:** `npx vitest run tests/data/cardio-pos-treino.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar e subir `EXERCISE_SEED_VERSION` pra 19 (e o pino).
- [ ] **Step 4:** `npm run test`. Esperado: PASS (os templates ainda não usam os novos ids; o catálogo passa no `execucao-exercicios`).
- [ ] **Step 5:** Commit `feat(treino): aquecimento e alongamento específicos, cardio de 10/20 min por dia`.

### Task 3: Faixas novas e a semana da fase 1 (variação + adaptação)

**Files:**
- Modify: `tests/data/faixas.ts`: `quadriceps: [14, 18]`, `peito: [10, 14]`; o resto igual
- Modify: `src/data/cycles-seed.ts` (array `VARIATION`), `src/data/workout-plan-seed.ts` (adaptação), `src/lib/seed.ts` (`TEMPLATE_SEED_VERSION` 19)
- Test: `tests/data/fase1-chun-li.test.ts`, mais um teste novo `tests/data/semana-cinco-dias.test.ts`

**Interfaces:**
- Consumes: Task 1 (blocos, `preparacao`, `estimarMioloMin`) e Task 2 (ids da moldura).

A variação é **exatamente** a tabela do spec §3.2: exercícios, ordem, séries × reps, item de preparação e grupo. Ids: seg `v-seg-gluteo-unilateral`, ter `v-ter-cintura-costas`, qua `v-qua-mobilidade-danca`, qui `v-qui-gluteo-stiff`, sex `v-sex-peitoral-postura`.
- Toda sessão abre com `cardio-leve-esteira` "4min" + `aquecimento-inferior`/`-superior` "5min" (bloco `aquecimento`) e fecha com `alongamento-inferior`/`-superior` "7min" (bloco `alongamento`).
- O "Hip thrust leve (ativação)" da quarta continua no bloco `aquecimento` e conta como glúteo máximo, como hoje.
- Notas, `substitutoId` e lado fraco: manter as atuais onde o exercício já existia. Nos novos (búlgaro na seg, goblet na qua, voador na qui, extensora e adutora na sex), usar os substitutos que o catálogo já usa pra esses ids.

A adaptação usa os mesmos exercícios e a mesma ordem, com **uma série a menos** em todo exercício de 4 séries e **sem o último item do miolo** de cada dia. A moldura é igual. Ids da adaptação continuam os de hoje.

- [ ] **Step 1: Testes que falham**
  - `semana-cinco-dias.test.ts`: `volumeSemanal(VARIACAO)` é igual a `{ "gluteo-max": 22, "gluteo-medio": 15, quadriceps: 17, adutor: 6, posterior: 6, peito: 13, costas: 10, biceps: 6, triceps: 6 }`.
  - Todo template de adaptação e variação tem exatamente 1 item `preparacao`, e ele é o primeiro do miolo.
  - O primeiro item `aquecimento` é `cardio-leve-esteira`, e o último item é `alongamento-inferior` nos dias 1, 3 e 5 e `alongamento-superior` nos dias 2 e 4.
  - Nenhum exercício proibido aparece (reusar a lista de proibidos de `fase1-chun-li.test.ts`).
  - `fase1-chun-li.test.ts`: o teste de duração muda pra `estimarMioloMin(t) <= 60` (40 na Entrada, inalterada) **e** `t.durationMin === estimarDuracaoMin(t)`.
- [ ] **Step 2:** `npx vitest run tests/data`. Esperado: FAIL nos novos.
- [ ] **Step 3:** Reescrever `VARIATION` e a adaptação, subir `TEMPLATE_SEED_VERSION` pra 19 e o pino, preencher `durationMin` com o estimador e atualizar o cabeçalho de `cycles-seed.ts` (a semana nova, as faixas novas e o teto só do miolo).
- [ ] **Step 4:** `npm run test`. Esperado: PASS. A fase 2 pode falhar no "nunca abaixo da variação". Isso é a Task 4: anote, não mexa.
- [ ] **Step 5:** Commit `feat(treino): semana de 5 dias com aquecimento, preparação e alongamento (fase 1)`.

### Task 4: Fase 2 com a moldura e rebalanceada

**Files:**
- Modify: `src/data/cycles-seed.ts` (`HYPERTROPHY`, refinamento, `MAINTENANCE`)
- Test: `tests/data/fase2-smartfit.test.ts` (sem mudar as asserções; só a moldura nova)

- [ ] **Step 1:** Acrescentar em `fase2-smartfit.test.ts` as mesmas três checagens de moldura da Task 3 (preparação única e primeira do miolo; aquecimento específico; alongamento por último), mais `estimarMioloMin <= 60` e `durationMin === estimarDuracaoMin`.
- [ ] **Step 2:** `npx vitest run tests/data/fase2-smartfit.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Pôr a moldura nos 15 templates e subir séries de quadríceps e peito na hipertrofia até ≥ 17 e ≥ 13, na metade de cima das faixas novas, com o miolo ≤ 60. O refinamento fica dentro das faixas; a manutenção nunca acima do refinamento e com glúteo médio ≥ 12. Exercícios proibidos continuam proibidos.
- [ ] **Step 4:** `npm run test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(treino): fase 2 com a mesma moldura e as faixas novas`.

### Task 5: Modo carro no gasto e no cardio

**Files:**
- Modify: `src/lib/objetivo.ts` (`ModoCaminhada`, `gastoEstimado`), `src/lib/session-order.ts` (`semCardioPosTreinoNaEsteira` → `cardioPosTreinoNoModo`)
- Modify: todos os usos (`src/pages/workout/SessionDetail.tsx` e os listados por `grep -rn semCardioPosTreinoNaEsteira src`)
- Test: `tests/lib/objetivo.test.ts` (ou o teste existente de `gastoEstimado`), `tests/data/cardio-pos-treino.test.ts`

**Interfaces:**
- Produces:
  - `type ModoCaminhada = "carro" | "caminhada" | "esteira" | "pausada"`
  - `KCAL_CARDIO_POR_MIN = 7`
  - `gastoEstimado("carro")` = base − `Math.round(KCAL_CAMINHADA_DIA * 5 / 7)` + `Math.round(70 * KCAL_CARDIO_POR_MIN / 7)` (70 min de cardio por semana)
  - `cardioPosTreinoNoModo(items, modo)`: mantém o cardio só em `"carro"`

- [ ] **Step 1: Testes que falham**
  - `gastoEstimado("carro")` é igual a `[2700 - 264 + 70, 2900 - 264 + 70]`.
  - `cardioPosTreinoNoModo` tira o cardio em `caminhada`, `esteira` e `pausada` e mantém em `carro`.
- [ ] **Step 2:** Rodar os dois arquivos. Esperado: FAIL.
- [ ] **Step 3:** Implementar e trocar os usos. Comentário em `gastoEstimado` com a conta do spec §2.1.
- [ ] **Step 4:** `npm run test && npm run build`. Esperado: PASS e build limpo (o `tsc` acha todo `switch` por modo que não cobre `"carro"`; cobrir cada um).
- [ ] **Step 5:** Commit `feat(rotina): modo carro — sem a caminhada do dia útil, com o cardio pós-treino`.

### Task 6: Rotina do Hoje, Configurações, migração e lembretes no modo carro

**Files:**
- Modify: `src/lib/today-routine.ts`, `src/lib/settings-helpers.ts` (`DEFAULTS.modoCaminhada = "carro"`), `src/pages/Settings.tsx`, `src/lib/lembretes/planejar.ts`
- Modify: onde roda a migração de settings no boot (o mesmo lugar de `ROTINA_LINHA_MIGRACAO`)
- Test: `tests/lib/today-routine.test.ts` (ou equivalente), `tests/lib/lembretes/planejar.test.ts`, teste novo `tests/lib/modo-carro-migracao.test.ts`

**Interfaces:**
- Produces: `MODO_CARRO_MIGRACAO = 1`. Roda uma vez: troca `"caminhada"` por `"carro"`, grava a marca e não toca em `esteira` nem `pausada`.

No modo carro, em dia útil:
- lanche às **16:00**, com o subtítulo "No carro, parada, antes de dirigir";
- treino às **16:30**, com o subtítulo "Aquecimento, força, cardio e alongamento";
- sem o item de caminhada do trabalho;
- cães às **18:15**.

Fim de semana igual (caminhada + dança). No Settings, as opções aparecem como "De carro", "A pé", "Esteira" e "Pausada", e o rótulo da seção diz "Como você vai pra academia". O texto dos lembretes passa pelo filtro de discrição.

- [ ] **Step 1: Testes que falham**
  - A rotina de uma segunda no modo carro tem lanche 16:00, treino 16:30, cães 18:15 e nenhum item `caminhada`.
  - O sábado no modo carro é igual ao sábado no modo caminhada.
  - Migração: `"caminhada"` vira `"carro"`; `"esteira"` fica; rodar de novo depois de ela escolher `"caminhada"` à mão não muda nada (Review Focus 5).
  - `planejar` no modo carro agenda o lanche às 16:00.
- [ ] **Step 2:** Rodar os arquivos. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Se `backup-cobre-tudo` pedir, a marca da migração entra no backup como as outras marcas.
- [ ] **Step 4:** `npm run test && npm run build`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(rotina): dia útil de carro no Hoje, nas Configurações e nos lembretes`.

### Task 7: Preparação e "Hoje só o essencial" na tela da sessão

**Files:**
- Modify: `src/pages/workout/SessionDetail.tsx`, `src/components/SessionRecorder.tsx`
- Test: `tests/pages/SessionDetail.test.tsx` (acrescentar casos aos que existirem)

**Interfaces:**
- Consumes: `soEssencial` e `ordenarPorBloco` (Task 1).

Comportamento:
- Um botão discreto no topo, **"Hoje só o essencial"**, liga e desliga a lista `soEssencial(ordenada)`.
- Abaixo dele, o texto: "Aquecimento + os 2 primeiros exercícios. Conta como dia de treino."
- O item com `preparacao` mostra, antes das séries: "Antes: 2 séries de preparação — 12 repetições com metade da carga e 6 com uns 70%. Não entram no registro."
- Salvar com só 2 exercícios grava a sessão normalmente, e ela conta na sequência pela regra que já existe.

- [ ] **Step 1: Testes que falham** (aguardar texto que depende do `useLiveQuery`, lição 5.3)
  - Com o essencial ligado aparecem só o aquecimento e os 2 primeiros do miolo, inclusive com "Começar pela área livre" ativo (Review Focus 2).
  - O texto da preparação aparece só no item marcado.
  - Registrar 2 exercícios e tocar em finalizar grava 1 `workoutSession` com a data de hoje.
- [ ] **Step 2:** `npx vitest run tests/pages/SessionDetail.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm run test && npm run build`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(treino): preparação visível e "hoje só o essencial"`.

### Task 8: Listas de troca (lógica pura + seed)

**Files:**
- Create: `src/lib/listas-de-troca.ts`, `src/data/listas-de-troca-seed.ts`
- Modify: `src/lib/db.ts` (`Meal["foods"][number]` ganha `troca?: { grupo: GrupoTroca; porcoes: number }`)
- Test: `tests/lib/listas-de-troca.test.ts`, `tests/data/listas-de-troca-seed.test.ts`

**Interfaces:**
- Produces:
  - `type GrupoTroca = "proteina-magra" | "proteina-gorda" | "carbo" | "gordura" | "fruta"`
  - `interface ItemDeTroca { id: string; grupo: GrupoTroca; nome: string; gramas: number; medida: string; kcal: number; proteinG: number; carbG: number; fatG: number; preparation: string; ingrediente: Ingredient; maxPorSemana?: number }` (os valores são **de 1 porção**)
  - `LISTAS_DE_TROCA: readonly ItemDeTroca[]`
  - `REFERENCIA_DO_GRUPO: Record<GrupoTroca, { kcal: number; proteinG: number }>`, com estes valores: magra 120/21, gorda 200/20, carbo 140/3, gordura 45/0, fruta 60/1
  - `opcoesDaLinha(food, itens, naLista?: Set<string>): ItemDeTroca[]` devolve só o grupo da linha; os que estão em `naLista` (pelo `ingrediente.item`) vêm primeiro
  - `trocarLinha(food, item): Meal["foods"][number]` devolve `qtyG = gramas × porcoes`, macros × porções, `preparation` do item e preserva `troca`

Itens, do spec §4.2 (gramas e macros conferidos contra os valores que o cardápio já usa; onde o cardápio não tem o alimento, TACO):
- **Magra:** frango grelhado/desfiado 70 g · atum em água 80 g (`maxPorSemana: 3`).
- **Gorda:** ovos 3 un · sardinha de lata 1 lata escorrida · acém moído na gramagem que dê ~200 kcal.
- **Carbo:** arroz 110 g · cuscuz 120 g · macaxeira 100 g · batata-doce 150 g · pão francês 50 g · goma de tapioca 40 g · macarrão 100 g · aveia 40 g.
- **Gordura:** óleo 5 ml · manteiga 5 g · amendoim 8 g · castanha-do-pará 1 un.
- **Fruta:** banana 70 g · goiaba 120 g · mamão 170 g · melancia 250 g · manga 100 g · laranja 1 média · acerola 100 g.

- [ ] **Step 1: Testes que falham**
  - Todo item tem `kcal` a ±15% da referência do grupo.
  - Proteína a ±3 g da referência nos dois grupos de proteína.
  - Nenhum item com "soja texturizada", "PTS", "whey" ou "iogurte"; sardinha só "de lata".
  - `opcoesDaLinha` de uma linha `proteina-magra` não devolve ovo (Review Focus 3).
  - `opcoesDaLinha` com `naLista` ordena os comprados primeiro.
  - `trocarLinha` com `porcoes: 1.5` multiplica grama e macros e preserva `troca`.
- [ ] **Step 2:** `npx vitest run tests/lib/listas-de-troca.test.ts tests/data/listas-de-troca-seed.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Ajustar **gramas** (não a referência) até cada item caber.
- [ ] **Step 4:** Mesmo comando, depois `npm run test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(comida): listas de troca em gramas`.

### Task 9: Cardápio em porções

**Files:**
- Modify: `src/data/meal-plan-seed.ts` (só o plano de déficit; manutenção e superávit ficam), `src/lib/path-seed.ts` (`MEAL_PLAN_VERSION` 19), `src/lib/db.ts` (`MealVariant.verbaKcal?: number`)
- Test: `tests/data/cardapio-em-porcoes.test.ts` (novo). Os existentes (`variantes-proximas-do-alvo`, `proteina-por-refeicao`, `combinacao-recomendada`, `meal-plan-coerencia`, `refeicoes-praticidade`, `marmita-domingo`) continuam valendo; ajustar só o que o spec mudou de propósito, com o motivo em comentário.

**Interfaces:**
- Consumes: Task 8 (`troca`, `LISTAS_DE_TROCA`, `trocarLinha`).

Receitas (spec §4.3, proteína recalibrada pela resposta 5 do §6):
- **Café, `targetKcal` 450:** as 5 opções do spec §4.3, todas com `dias` de segunda a sexta. Linhas de proteína, carbo e gordura com `troca`.
- **Café de fim de semana:** 1 ou 2 opções com `dias: [0, 6]`, `verbaKcal` entre 100 e 150, total entre 550 e 600.
- **Almoço, `targetKcal` 630:** 2 opções-padrão: frango nos dias `[0,2,4,6]` e acém moído (sem PTS) nos dias `[1,3,5]`. Linhas: 2 porções de proteína, 1,5 de carbo, feijão fixo 100 g, legume/folhas fixo, 1 de gordura. Rótulo "Monte o seu".
- **Lanche, `targetKcal` 500:** as 3 opções do spec ("no carro"); a opção-padrão de segunda a sexta é o sanduíche de frango. Gordura ≤ 5 g em qualquer montagem. `preparation` diz "pote com gelo reutilizável".
- **Jantar, `targetKcal` 620:** as 5 opções rápidas, `effort` `"zero-preparo"` ou `"5-min"`. A sardinha mantém ter/qui.

Escolher as porções de cada receita pra que o dia-padrão de cada dia da semana dê 150–165 g de proteína.

- [ ] **Step 1: Testes que falham** (`cardapio-em-porcoes.test.ts`, com uma função de teste que enumera todas as montagens de uma opção trocando cada linha `troca` por todo item do seu grupo)
  - Toda montagem de toda opção fica a ±10% de `targetKcal + (verbaKcal ?? 0)` e ≥ piso de proteína do slot.
  - Toda montagem do lanche tem `fatG` ≤ 5.
  - Gordura do dia ≥ 20%, somando a menor gordura possível de cada slot.
  - O dia-padrão (`variantDoDia`) de cada dia, de 0 a 6, dá entre 150 e 165 g de proteína.
  - `verbaKcal` só aparece em opções com `dias` ⊆ [0, 6] (Review Focus 4).
  - O café de segunda a sexta tem exatamente 5 opções com `dias`.
  - Todas as linhas têm `qtyG > 0`.
- [ ] **Step 2:** `npx vitest run tests/data/cardapio-em-porcoes.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Reescrever o plano de déficit, subir `MEAL_PLAN_VERSION` e o pino. Ingredientes da lista de compras = linhas-padrão. O comentário do topo diz o que mudou e por quê.
- [ ] **Step 4:** `npm run test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(comida): cardápio em porções — café em 5 opções, monte o seu, lanche no carro, jantar rápido`.

### Task 10: "Trocar" na refeição e página das listas

**Files:**
- Modify: `src/components/RecipeModal.tsx` (e `src/pages/path/MealsToday.tsx`, se o card de lá não abrir o modal)
- Create: `src/pages/path/ListasDeTroca.tsx`, mais a rota e um link na Consulta (`src/pages/GuiaHome.tsx`)
- Test: `tests/components/RecipeModal-troca.test.tsx`, `tests/pages/ListasDeTroca.test.tsx`

Comportamento:
- Cada linha com `troca` mostra **"Trocar"**. Ao tocar, abre a lista do grupo (`opcoesDaLinha`, com `naLista` vindo de `buildWeeklyShoppingList`). Cada opção mostra a grama já multiplicada pela porção e a etiqueta "na sua lista" quando for o caso.
- Escolher grava a refeição do dia com a linha trocada (`trocarLinha`), pelo mesmo caminho que a escolha de opção já grava.
- A página "Listas de troca" mostra os 5 grupos com grama e medida caseira de cada item. Nada de texto que exponha a transição (filtro `EXPOE`).

- [ ] **Step 1: Testes que falham**
  - Trocar frango por atum no almoço mostra "atum" com a grama de 2 porções, e a refeição salva tem a linha nova.
  - A lista de uma linha de proteína magra não tem "Ovos".
  - A página lista os 5 grupos e cada item com "g".
- [ ] **Step 2:** Rodar os dois arquivos. Esperado: FAIL.
- [ ] **Step 3:** Implementar no estilo dos componentes vizinhos (paleta A, sem animação nova).
- [ ] **Step 4:** `npm run test && npm run build`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(comida): trocar alimento por equivalente em gramas, e a página das listas`.

### Task 11: Verba do Estilo em R$ 200 fixos

**Files:**
- Modify: `src/lib/estilo-degraus.ts:5` (`ORCAMENTO_MES = 200`), `src/data/estilo-degraus-seed.ts` (comentário da linha 1 e todo `precoMax: 100` que for "a verba do mês"; manter os que forem teto de peça), mais a versão do seed do Estilo se o seed mudar
- Test: `tests/data/estilo-degraus-seed.test.ts` e os testes que fixam "R$ 100" (`grep -rn "100" tests | grep -i "estilo\|orcamento\|verba"`)

- [ ] **Step 1:** Teste que falha: `ORCAMENTO_MES === 200`, e nenhum texto de `src/` do Estilo diz "R$ 100" como verba do mês.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar e subir a versão do seed do Estilo, se ele mudou.
- [ ] **Step 4:** `npm run test && npm run build`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(estilo): verba de R$ 200 por mês (decisão dela, 2026-12-10)`.

### Task 12: Documentos e verificação final

**Files:**
- Modify: `docs/OBJETIVO.md` (§4: "Sessão ≤ 60" passa a "miolo ≤ 60". §5: fase 1 com cardio 10/20 e modo carro. §8.3: faixas novas. §9: comida em listas de troca)
- Modify: `docs/CONTINUAR-AQUI.md` (linha N na tabela da seção 1; decisões de 12-10 na seção 3)

- [ ] **Step 1:** Atualizar os dois documentos com as decisões C1–C4 e as respostas 5 e 6 do spec §6, com data.
- [ ] **Step 2:** `npm run test && npm run build`. Esperado: tudo verde e build limpo. Anotar a contagem de arquivos e testes.
- [ ] **Step 3:** Commit `docs: treino de 5 dias e listas de troca no OBJETIVO e no CONTINUAR-AQUI`.
- [ ] **Step 4:** **Não** dar push. Reportar à usuária e perguntar antes de publicar.

---

**Fora deste plano:** montar a semana à mão no domingo (a semana-padrão por `dias` já fecha a lista de compras; a troca do dia prefere o que já foi comprado); TH aos 30 e BBL; cabelo.
