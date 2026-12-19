# App novo — Entrega 3: treino estilo Hevy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ela abre o item de treino do dia, registra cada série (kg, reps e check) com a "última vez" ao lado, troca qualquer exercício pela alternativa com um toque quando o aparelho está ocupado, descansa com um contador que pausa, vibra e soa, consulta "ⓘ como fazer" sem sair da sessão e termina com um resumo. O item da rotina só é marcado nesse fim, por botão explícito.

**Architecture:**
- **Catálogo:** `Exercicio`, `PrescricaoExercicio` e `Treino` entram no catálogo tipado, com os 5 treinos da Fundação e 35 exercícios. **Na Fundação nenhuma preferida é de peso livre (barra ou halter): é máquina, polia ou o próprio corpo; e nas alternativas o peso livre vem sempre por último** (decisão dela, 2026-12-17: "pra iniciar eu preferiria máquina, tem menos chance de errar e eu me sentiria menos exposta"; peso livre vira preferido a partir da Construção, quando ela já estiver acostumada). A prescrição (séries, reps, descanso) existe só no `Treino`. **Toda** prescrição tem ao menos uma alternativa equivalente (decisão dela, 2026-12-16: "se o aparelho estiver ocupado eu faço o outro pra não perder tempo"), trocável com um toque a qualquer momento da sessão e lembrada por academia. O hip thrust tem três: máquina (as duas academias têm), barra no banco e barra no chão. A instrução do exercício não repete esses números.
- **Banco:** a versão 2 do Dexie `"trein-novo"` acrescenta `sessoes` e `series`. A sessão é o rascunho desde a primeira interação: cada edição de kg/reps e cada check é gravado na hora, então fechar o app não perde nada. Cada série grava a prescrição e o exercício feito de verdade, então trocar de variante no meio não mexe no que já foi feito. Ela só é concluída com `fimEm`.
- **Lógica pura primeiro:** montar as linhas, resolver os valores ao marcar, ler números com vírgula, o descanso por relógio (fim marcado, não ticks) e o resumo são módulos puros em `novo/src/treino/`. A tela só liga as peças.

**Tech Stack:** React 18, TypeScript, Dexie 4, react-router-dom 7, `motion`, Tailwind 3, Vitest + happy-dom + Testing Library + fake-indexeddb (tudo já montado na E1).

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (§5.2 "Treino", §5.3, §5.4, §6.1 "Academia"). **Contrato:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. **Conteúdo:** `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` §3 e a pesquisa `pesquisa-treino-dieta.md` §2–§3 (scratchpad da sessão; se sumir, vale o §3 do objetivo).

**Pré-requisito:** E1 e E2 concluídas no branch `feat/app-novo`. Antes da Task 1, conferir que existem `marcar`, `desmarcar`, `useMarcacoesOtimistas`, `contextoAvaliacao`, `useContextoAvaliacao`, `hojeISO`, `useHoje`, o banco `"trein-novo"` versão 1 em `novo/src/dados/banco.ts`, `melhorKg`, `agoraMs`, `rotina/contagem.ts`, `gestoFechaPeriodo`, `<Folha>` (e as regras dela no contrato: escada de camadas, nada de `navigate()` no `onFechar`), `<InstrucaoCompleta>`, `<EtiquetaQuanto>`, `AVISO_FALHA_AO_SALVAR` e `novo/src/objetivo/metas.ts`. Os nomes são os do contrato consolidado; se a E2 entregou algo diferente, atualizar o contrato primeiro, conforme a regra de processo.

## Global Constraints

- O código novo **não importa nada de `src/`**. O seed antigo (`src/data/exercises-seed.ts`, `src/data/workout-plan-seed.ts`) é só matéria-prima, reescrita na estrutura nova.
- Copy em pt-BR com acentuação correta, franca, sem adoçar. **Rosa nunca.**
- Cores: ação `#B3122A`; **série concluída verde-floresta `#1F4D3A`** (fundo da linha feita `#E4EFE8`, como no mockup); creme `#F6F0E8`; card `#FFFFFF`; texto `#1F1612` e `#7A655B`.
- Área de toque ≥ 44 px. Animações ≤ 300 ms. Com `prefers-reduced-motion: reduce`, sem animação (`usaMovimentoReduzido()`).
- **Som:** só por `tocarSom` (E1): `"serie"` no check da série, `"descanso-fim"` no fim do descanso. Independe do movimento reduzido.
- **Só o check da série marca a série. Só o botão "Terminar treino" (ou o check do item na lista, já existente) marca o item da rotina.** Abrir a sessão, digitar ou abrir "ⓘ como fazer" nunca marca nada.
- Rótulos visíveis (nome de exercício, de treino e de item) nunca casam com `EXPOE`.
- **Fonte única:** séries, faixas de reps e descanso só em `Treino.exercicios`. `Instrucao.quanto` de exercício não traz número de séries nem de reps. A meta de séries de glúteo por semana só em `metas.ts`.
- **Vídeo:** nenhum nesta entrega. Nenhuma instrução de exercício ganha `video` sem conferência (a curadoria fica pra E6, ver "Repasse para a E6").
- Módulo puro não chama `Date.now()` nem `new Date()`: o instante entra como parâmetro `agora: number` (ms). Nos componentes e hooks, o instante vem de `agoraMs()` e a data do dia de `useHoje()` (E2, relê ao voltar do fundo); `hojeISO()` direto só dentro do handler de um gesto ou em `dados/` (os dois de `novo/src/rotina/`; o teste de relógio da E2 continua valendo).
- **Camadas e rodapé (E2, contrato "UI comum"):** nenhum `z-` fora da escada (barra 40 · curta 55 · folha 60 · toast 65 · grande 70); posição e folga do toast só pelas constantes de `ui/Desfazer.tsx`; nada de `:has()`; gravação que falha avisa `AVISO_FALHA_AO_SALVAR`.
- O banco ganha **versão 2**. A versão 1 (E2) não é editada.
- `git push origin main` publica no celular dela → nunca dar push. Trabalho no branch `feat/app-novo`.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Fechar o app (ou o Android matar a aba) no meio da sessão.** Esperado: ao reabrir `/treino/:treinoId`, os kg/reps digitados e as séries marcadas voltam. Teste na Task 4 (repositório) e na Task 9 (tela desmontada e montada de novo).
2. **Marcar a série com kg/reps vazios.** Esperado: o campo vazio assume a "última vez" daquela linha, que já aparece como placeholder. Sem última vez e sem reps, não marca e foca o campo reps com aviso. Teste na Task 6 e na Task 9.
3. **Tela apagada ou app em segundo plano durante o descanso.** Esperado: ao voltar, o contador mostra o tempo certo, calculado pelo horário de fim e não por ticks. Vibra uma vez só, nunca atrasado em mais de 10 s. Teste na Task 7.
4. **Terminar com zero séries ou tocar duas vezes em "Terminar".** Esperado: zero séries não conclui (aviso). Toque duplo conclui e marca o item uma vez só. Teste na Task 9.
5. **Vírgula decimal e lixo nos campos** ("42,5", "4..5", "-3", "abc", "0" reps). Esperado: "42,5" vira 42.5. Inválido não grava e não deixa marcar. Teste na Task 6.
6. **Trocar de exercício no meio do bloco** (2 de 4 séries feitas na máquina, máquina ocupada). Esperado: um toque troca; as 2 feitas continuam gravadas como máquina, com o nome dela na linha; as 2 que faltam vão pra variante nova com a "última vez" dela; "Desfazer" volta como estava; nada se perde ao fechar e reabrir. Teste na Task 4, na Task 6 e na Task 9.

---

### Task 1: Tipos e validação do treino no catálogo

**Files:**
- Modify: `novo/src/catalogo/tipos.ts`, `novo/src/catalogo/validar.ts` (o `case "carga-relativa"` que a E2 deixou vazio), `novo/tests/catalogo/validar.test.ts` (o catálogo `base()` ganha `exercicios: []` e `treinos: []`)
- Test: `novo/tests/catalogo/validar-treino.test.ts`

**Interfaces:**
- Consumes: `Catalogo`, `Instrucao`, `ItemRotina`, `validarCatalogo`, `expoe` (E1); `RegraCalculada` `carga-relativa` (E2).
- Produces, em `tipos.ts`, exatamente os tipos do contrato, mais o campo proposto:

```ts
export type Academia = "academia-1" | "academia-2";
export interface Exercicio { id: Id; nome: string; instrucao: Id; grupo: "gluteo" | "coxa" | "posterior" | "costas" | "peito" | "ombro-post" | "core" | "mobilidade"; notaAcademia?: Partial<Record<Academia, string>>; academias?: Academia[] /* onde existe; ausente = em todas */ }
export interface PrescricaoExercicio { exercicio: Id /* a preferida */; alternativas: Id[] /* ≥ 1 */; series: number; repsMin: number; repsMax: number; descansoS: number; ladoExtra?: "direito" | "esquerdo"; parciaisNaUltima?: boolean }
export interface Treino { id: Id; nome: string; diaSemana: number; fase: Id; exercicios: PrescricaoExercicio[] }
// ItemRotina ganha aqui o alvo (a E6 estende a união):
export interface ItemRotina { /* E1 */ alvo?: { tipo: "treino"; treino: Id } | { tipo: "medir" } }
```

  - `Catalogo.exercicios: Exercicio[]` e `Catalogo.treinos: Treino[]` passam a ser **obrigatórios**.
  - **Semântica de `alternativas`** (comentário no tipo): exercícios equivalentes (mesmo grupo, mesmo objetivo) que ela faz no lugar da preferida quando o aparelho está ocupado ou não existe, com a mesma prescrição (séries, reps, descanso). **Obrigatório, com ≥ 1 item** (decisão dela, 2026-12-16). Cada variante é um `Exercicio` próprio, com instrução própria e histórico próprio.
  - **Semântica de `ladoExtra`** (comentário no tipo): todas as séries dessa prescrição são feitas **só** naquele lado. É trabalho extra pro lado, por isso aparece destacado. Ex.: ponte de uma perna, 2 séries, `ladoExtra: "direito"`.

- [ ] **Step 1: Escrever os testes**

O `base()` daqui parte do `base()` da E2 (`validar.test.ts`), que já cumpre as regras ligadas na E2 (N1 "Partida" sem critério, N2 com critério, `criteriosSaida` em toda fase menos a última, variante com ≥ 1 dia de fim de semana; lista no contrato, "Tipos do catálogo"): fixture que quebra uma regra da E2 sem querer faz o teste falhar pelo motivo errado. Cada teste parte desse `base()` com 2 exercícios de glúteo (`hip` e `hip2`, instruções `i-hip` e `i-hip2` completas) e 1 treino (`inf-a`, fase `fundacao`, dia 1, `{ exercicio: "hip", alternativas: ["hip2"], series: 3, repsMin: 8, repsMax: 12, descansoS: 90 }`) e quebra uma coisa:

```ts
it("catálogo com treino válido não tem erros", () => expect(validarCatalogo(base())).toEqual([]));
it("exercício com instrução inexistente", () => expect(erros).toContain('Exercício "hip": instrução "x" não existe'));
it("instrução de exercício incompleta", () => {
  // praQueServe "", quanto "", comoSaberSeEstaCerto "", errosComuns [], adaptar.maisFacil "", adaptar.maisDificil ""
  expect(erros).toEqual(expect.arrayContaining([
    'Instrução "i-hip": sem "pra que serve"', 'Instrução "i-hip": sem "quanto"',
    'Instrução "i-hip": sem "como saber se está certo"', 'Instrução "i-hip": sem erros comuns',
    'Instrução "i-hip": sem "mais fácil"', 'Instrução "i-hip": sem "mais difícil"' ]));
});
it("nota de academia sem ajuste do aparelho", () => expect(erros).toContain('Exercício "hip": nota de academia sem "ajuste do aparelho" na instrução'));
it("quanto do exercício repete a prescrição", () => { /* quanto = "3 séries de 8 a 12" */ expect(erros).toContain('Instrução "i-hip": "quanto" repete séries ou repetições (isso mora no treino)'); });
it("treino com exercício inexistente", () => expect(erros).toContain('Treino "inf-a": exercício "x" não existe'));
it("treino com fase inexistente", () => expect(erros).toContain('Treino "inf-a": fase "x" não existe'));
it("repsMin maior que repsMax", () => expect(erros).toContain('Treino "inf-a": "hip" com repsMin 12 maior que repsMax 8'));
it("repsMin zero", () => expect(erros).toContain('Treino "inf-a": "hip" com repsMin 0 (mínimo 1)'));
it("séries zero ou fracionadas", () => { expect(erros).toContain('Treino "inf-a": "hip" com 0 séries (mínimo 1)'); /* 2.5 → */ expect(erros).toContain('Treino "inf-a": "hip" com 2.5 séries (precisa ser inteiro)'); });
it("treino vazio", () => expect(erros).toContain('Treino "inf-a": sem exercícios'));
it("exercício repetido no mesmo treino", () => expect(erros).toContain('Treino "inf-a": "hip" repetido'));
it("dia da semana fora de 0–6", () => expect(erros).toContain('Treino "inf-a": dia 7 inválido'));
it("dois treinos no mesmo dia da mesma fase", () => expect(erros).toContain('Treinos "inf-a" e "inf-b" no mesmo dia da fase "fundacao"'));
it("item com alvo de treino inexistente", () => expect(erros).toContain('Item "cafe": treino "x" não existe'));
it("critério carga-relativa com exercício inexistente", () => expect(erros).toContain('Critério "c1": exercício "x" não existe'));
it("carga-relativa dentro de 'qualquer' também é validada", () => expect(erros).toContain('Critério "c1": exercício "x" não existe'));
it("carga-relativa com fator ≤ 0 ou reps < 1", () => expect(erros).toContain('Critério "c1": carga-relativa precisa de fator > 0 e reps ≥ 1')); // como dias-feitos e treinos-semana na E2: fator 0 cumpriria sozinho
it("alternativa inexistente", () => expect(erros).toContain('Treino "inf-a": alternativa "x" de "hip" não existe'));
it("alternativa igual à preferida ou repetida", () => expect(erros).toContain('Treino "inf-a": alternativa "hip" de "hip" repetida'));
it("alternativa de outro grupo", () => expect(erros).toContain('Treino "inf-a": alternativa "remada" de "hip" é de outro grupo'));
it("prescrição sem alternativa", () => { /* alternativas: [] */ expect(erros).toContain('Treino "inf-a": "hip" sem alternativa (todo exercício precisa de ao menos uma)'); });
it("prescrição sem nenhuma opção em alguma academia", () => { /* preferida e alternativas com academias ["academia-1"] */ expect(erros).toContain('Treino "inf-a": "hip" sem opção na academia-2'); });
it("prescrição com uma opção só em alguma academia", () => { /* hip2 com academias ["academia-1"] */ expect(erros).toContain('Treino "inf-a": "hip" sem alternativa na academia-2'); });
it("academias vazio", () => expect(erros).toContain('Exercício "hip": academias vazio (tire o campo pra valer em todas)'));
it("nome de exercício ou de treino que expõe", () => expect(erros).toContain('Exercício "hip": nome visível expõe ("Firmeza íntima")'));
it("exercício com id repetido", () => expect(erros).toContain('Id duplicado: "hip"'));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- catalogo`. Esperado: FAIL (tipos e regras novas inexistentes).

- [ ] **Step 3: Implementar os tipos e as regras em `validar.ts`**

- A completude total da instrução (os campos acima) vale só pras instruções referenciadas por `Exercicio`. As demais seguem a regra da E1/E2.
- "Repete a prescrição" = `quanto` casa com `/\d+\s*(s[ée]ries?|reps?|repeti[çc][õo]es|x|×)/i`.
- Ids duplicados: `exercicios` e `treinos` entram na checagem por coleção que a E1 já faz.
- `carga-relativa.exercicio` (E2) passa a ser validado contra `Catalogo.exercicios`, inclusive dentro de `qualquer`: `'Critério "c1": exercício "x" não existe'`.
- "Exercício repetido no mesmo treino" considera preferidas e alternativas juntas.
- `alternativas` vazio ou ausente é erro. Em cada academia, `[exercicio, ...alternativas]` filtrado por `academias` precisa ter ≥ 2 opções (com 0: "sem opção na …"; com 1: "sem alternativa na …"). "Mesmo objetivo" não dá pra checar em código: é a revisão de conteúdo (Tasks 2 e 3) que garante, e o grupo igual é o mínimo que o validador cobra.
- `alvo.treino` de item passa a ser validado contra `Catalogo.treinos`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS (incluindo `catalogo-real.test.ts`, com `exercicios: []` e `treinos: []` provisórios no conteúdo).

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/tests/catalogo
git commit -m "feat(novo): tipos de exercício, prescrição e treino com validação no catálogo"
```

---

### Task 2: Conteúdo — parte de baixo (3 treinos e 18 exercícios)

**Files:**
- Create: `novo/src/catalogo/treino/exercicios-inferior.ts` (exercícios + instruções), `novo/src/catalogo/treino/treinos.ts`
- Modify: `novo/src/catalogo/conteudo.ts` (o `CONTEUDO` junta `exercicios`, `treinos` e as instruções deles; o `index.ts` só reexporta `CATALOGO = CONTEUDO`), `novo/src/objetivo/metas.ts` (`SERIES_GLUTEO_SEMANA`)
- Test: `novo/tests/catalogo/treino-conteudo.test.ts`

**Interfaces:**
- Consumes: tipos da Task 1; `metas.ts` (E2).
- Produces:
  - `SERIES_GLUTEO_SEMANA = [14, 20] as const` em `metas.ts` (contrato);
  - treinos `inferior-a` (dia 1), `inferior-b` (dia 3), `inferior-c` (dia 5), fase `fundacao`;
  - exercícios preferidos (id → instrução `i-<id>`): `ponte-unilateral`, `hip-thrust-maquina` ("Hip thrust na máquina", nas duas academias), `leg-press`, `leg-press-horizontal` ("Leg press sentado"), `abdutora`, `flexora-sentada`, `flexora-deitada` ("Mesa flexora"), `coice-polia`, `cadeira-extensora`;
  - alternativas (em todas as academias): `hip-thrust` ("Hip thrust com barra", no banco), `ponte-barra-chao` ("Ponte com barra no chão"), `ponte-unilateral-banco` ("Ponte de uma perna com as costas no banco"), `abducao-polia` ("Abdução em pé na polia"), `agachamento-bulgaro`, `stiff-halteres`, `agachamento-goblet` (os três de peso livre, só como última alternativa na Fundação; já ficam escritos pra Construção), `coice-caneleira` ("Coice de quatro apoios com caneleira"), `extensao-caneleira` ("Extensão de joelho sentada com caneleira").

**Decisões de conteúdo** (spec §6.1: exercícios que toda Smartfit tem; objetivo §3):

| Treino | Prescrição (séries × reps · descanso), com a alternativa entre parênteses |
|---|---|
| Inferior A (seg) | ponte-unilateral (alt. ponte-unilateral-banco) 2 × 10–12 · 45 s · `ladoExtra: "direito"` → hip-thrust-maquina (alt. hip-thrust, ponte-barra-chao) 4 × 8–12 · 120 s · parciais → leg-press (alt. leg-press-horizontal) 3 × 10–12 · 120 s · parciais → abdutora (alt. abducao-polia) 3 × 15–20 · 60 s → flexora-sentada (alt. flexora-deitada) 2 × 10–12 · 90 s |
| Inferior B (qua) | ponte-unilateral (alt. ponte-unilateral-banco) 2 × 10–12 · 45 s · direito → hip-thrust-maquina (alt. hip-thrust, ponte-barra-chao) 3 × 10–15 · 90 s → leg-press-horizontal (alt. leg-press, agachamento-bulgaro) 3 × 10–12 · 90 s · parciais → flexora-deitada (alt. flexora-sentada, stiff-halteres) 3 × 10–12 · 90 s · parciais → coice-polia (alt. coice-caneleira) 2 × 12–15 · 60 s |
| Inferior C (sex) | ponte-unilateral (alt. ponte-unilateral-banco) 2 × 10–12 · 45 s · direito → hip-thrust-maquina (alt. hip-thrust, ponte-barra-chao) 4 × 8–12 · 120 s · parciais → leg-press (alt. leg-press-horizontal, agachamento-goblet) 3 × 10–12 · 90 s · parciais → abdutora (alt. abducao-polia) 2 × 15–20 · 60 s → cadeira-extensora (alt. extensao-caneleira) 2 × 12–15 · 60 s |

- **Grupos:** `gluteo` = hip-thrust-maquina, hip-thrust, ponte-barra-chao, abdutora, abducao-polia, coice-polia, coice-caneleira, ponte-unilateral, ponte-unilateral-banco; `coxa` = leg-press, leg-press-horizontal, agachamento-bulgaro, agachamento-goblet, cadeira-extensora, extensao-caneleira; `posterior` = flexora-sentada, flexora-deitada, stiff-halteres.
- **Como a alternativa foi escolhida:** mesmo grupo e mesmo objetivo, com aparelho **diferente** do da preferida (se o aparelho está ocupado, a alternativa não pode depender dele) e comum em Smartfit. Halter, caneleira, barra e colchonete quase nunca faltam. **Ordem das alternativas:** máquina ou polia primeiro; peso livre por último (decisão dela, 2026-12-17). O leg press se repete na semana (A e C no de 45°, B no sentado) e a flexora também (sentada no A, mesa no B): na Fundação, repetir a máquina que ela já conhece vale mais que variar. Stiff, búlgaro e goblet ficam como última alternativa e viram preferidos na Construção.
- **Séries de glúteo:** 7 + 5 + 6 = 18 por semana. A conta é por prescrição e vale qualquer que seja a variante feita: toda alternativa é do mesmo grupo (o validador garante), então trocar não tira nem soma série. A ponte (`ladoExtra`) não conta, porque é de um lado só.
- **Hip thrust na máquina quando a academia tem; com barra no banco quando não tem** (decisão dela, 2026-12-16). A prescrição aponta pra `hip-thrust-maquina` com `alternativas: ["hip-thrust"]`. A máquina está nas duas academias (ela confirmou a da Academia 2 em 2026-12-17) e é a preferida na Fundação. Na sessão, ela troca pra barra (ou pra barra no chão, quando o banco também estiver ocupado) com um toque, e o app lembra a escolha por academia. Máquina e barra no banco contam pro critério do Inferior, cada um com o seu fator (`qualquer` da E2); o da máquina é estimativa a calibrar. A barra no chão **não** entra no critério (amplitude menor, carga não comparável): é plano B, não medida de progresso. Cada um tem instrução própria: a da máquina com `ajusteAparelho` (encosto na linha da escápula, pés, trava); a da barra com a montagem no banco (almofada na barra, banco encostado na parede).
- **Instruções (8 campos):** reescritas a partir de `execucao` do seed antigo: `posicao` + `movimento` → `passos` (um movimento por passo, linguagem de quem nunca fez); `regulagem` → `ajusteAparelho`; `ondeSentir` → `comoSaberSeEstaCerto`; `erradoSe` → `errosComuns`; `renderMais` → `praRenderMais`. O que falta no seed (pra que serve, adaptar) é escrito agora.
  - `quanto` diz só a carga e a progressão, sem números de séries/reps: "Carga em que as 1–2 últimas repetições saem difíceis, sem perder a forma. Quando todas as séries chegarem no máximo da faixa, suba o menor degrau de peso."
  - `praRenderMais` das prescrições com parciais: "Na última série, quando não sair mais uma repetição inteira, faça mais 3 a 5 meias repetições na parte esticada (embaixo)." Marca `evidenciaFraca: true` (efeito pequeno, pesquisa §2).
  - **Ponte unilateral** (pesquisa §3 e objetivo §3): quadril encaixado (bumbum pra baixo antes de subir), apoio no calcanhar, pé perto do corpo, 2 s de pausa no topo. Se puxar atrás da coxa, aproximar o pé. `evidenciaFraca: true`, com a frase do objetivo: "Não há estudo testando essas dicas pra esse problema. É prática comum, não prova."

- [ ] **Step 1: Escrever os testes de conteúdo**

```ts
it("o catálogo real continua sem erros", () => expect(validarCatalogo(CATALOGO)).toEqual([]));
it("3 treinos de baixo em seg, qua e sex da Fundação", () => expect(inferiores.map(t => t.diaSemana)).toEqual([1, 3, 5]));
it("séries de glúteo por semana dentro de SERIES_GLUTEO_SEMANA", () => {
  const n = somaSeries(CATALOGO, "gluteo", { semLadoExtra: true });
  expect(n).toBeGreaterThanOrEqual(SERIES_GLUTEO_SEMANA[0]); expect(n).toBeLessThanOrEqual(SERIES_GLUTEO_SEMANA[1]);
});
it("todo treino de baixo começa com a ponte só na direita, 2 séries", () => { /* exercicios[0] = { exercicio: "ponte-unilateral", series: 2, ladoExtra: "direito" } */ });
it("hip thrust é o primeiro exercício depois da ponte nos 3: máquina, com a barra e a barra no chão de alternativa", () => { /* exercicios[1] = { exercicio: "hip-thrust-maquina", alternativas: ["hip-thrust", "ponte-barra-chao"] } */ });
it("toda prescrição tem ao menos uma alternativa do mesmo grupo, e ≥ 2 opções na academia-1 e na academia-2", () => {});
it("a soma de glúteo é a mesma escolhendo a preferida ou qualquer alternativa em cada prescrição", () => { /* troca cada prescrição pela 1ª alternativa e recalcula */ });
it("o critério de carga do Inferior aponta pras duas variantes do hip thrust", () => { /* regra qualquer com hip-thrust-maquina e hip-thrust */ });
it("todo treino de baixo tem ao menos uma prescrição com parciaisNaUltima", () => {});
it("nenhuma instrução de exercício tem vídeo nesta entrega", () => {});
it("todo exercício do catálogo é usado por algum treino, como preferido ou alternativa", () => { /* sem exercício órfão */ });
```

`somaSeries(c: Catalogo, grupo: Exercicio["grupo"], op: { semLadoExtra: boolean }): number` é um helper do próprio teste.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- treino-conteudo`. Esperado: FAIL.

- [ ] **Step 3: Escrever o conteúdo e a constante**

Conteúdo conforme a tabela e as decisões acima. `conteudo.ts` junta `exercicios` e `treinos` no `CONTEUDO`.

**Esperas:** o `catalogo-real.test.ts` da E2 exige `esperas` em todo passo que cita "N s"/"N min", e o validador só aceita espera de 5 a 3600 s. Pausa curta de execução ("2 s de pausa no topo" da ponte) não é cronômetro: ajustar aquele teste pra exigir espera só quando o número for ≥ 5 s (abaixo disso ela conta de cabeça), com um caso de teste pros dois lados. Passo com espera de verdade (segurar um alongamento, aquecer) leva a entrada em `esperas`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/src/objetivo/metas.ts novo/tests/catalogo
git commit -m "feat(novo): treinos de baixo da Fundação com alternativa em todo exercício, hip thrust (máquina, barra ou chão), ponte direita e parciais"
```

---

### Task 3: Conteúdo — parte de cima e itens de rotina do treino

**Files:**
- Create: `novo/src/catalogo/treino/exercicios-superior.ts`, `novo/src/catalogo/treino/itens-treino.ts` (5 itens + 2 instruções de dia)
- Modify: `novo/src/catalogo/treino/treinos.ts`, `novo/src/catalogo/index.ts` (itens na fase `fundacao`)
- Test: `novo/tests/catalogo/treino-conteudo.test.ts` (acrescentar)

**Interfaces:**
- Consumes: Task 2; atributos `inferior` e `superior` do catálogo (E2).
- Modify também: o conteúdo da E2 perde o item provisório `academia` (`novo/src/catalogo/conteudo/itens.ts`), a instrução dele (`conteudo/instrucoes.ts`) e a entrada em `fundacao.itens` (`conteudo/fases.ts`); os 5 itens abaixo o substituem, e nenhum critério da E2 aponta pra ele (o Inferior conta `treinos-semana` e `carga-relativa`).
- Produces:
  - treinos `superior-a` (dia 2) e `superior-b` (dia 4);
  - itens `treino-inferior-a`, `treino-superior-a`, `treino-inferior-b`, `treino-superior-b`, `treino-inferior-c`: período `depois-trabalho`, `dias: [diaSemana]`, `alvo: { tipo: "treino", treino: <id> }`, nome "Treino · Inferior A" etc., resumo com o foco do dia, instrução `i-treino-inferior` ou `i-treino-superior`;
  - `itemDoTreino(c: Catalogo, treinoId: Id): ItemRotina | undefined` em `novo/src/catalogo/consultas.ts` (o item cujo `alvo.treino` é o treino).

**Decisões de conteúdo** (objetivo §3: costas e postura, peito de cima, ombro de trás; sem ombro lateral pesado e sem braço):

| Treino | Prescrição, com a alternativa entre parênteses |
|---|---|
| Superior A (ter) | puxada-frente (alt. puxada-unilateral-polia) 3 × 8–12 · 90 s → supino-inclinado-maquina (alt. supino-inclinado-halteres) 3 × 8–12 · 90 s → remada-baixa (alt. remada-unilateral-halter) 3 × 10–12 · 90 s → face-pull (alt. crucifixo-inverso-maquina) 2 × 15–20 · 60 s → pallof-polia (alt. elevacao-quadril-prancha-lateral) 2 × 10–12 · 60 s |
| Superior B (qui) | remada-maquina (alt. remada-baixa, remada-unilateral-halter) 3 × 8–12 · 90 s → crucifixo-polia-baixo (alt. crucifixo-inclinado-halteres) 3 × 12–15 · 60 s → puxada-neutra (alt. puxada-unilateral-polia) 3 × 10–12 · 90 s → crucifixo-inverso-polia (alt. crucifixo-inverso-maquina) 2 × 15–20 · 60 s → dead-bug (alt. perdigueiro) 2 × 8–10 · 45 s |

- **Exercícios novos:** `remada-maquina` ("Remada sentada na máquina", preferida no B), `supino-inclinado-maquina` ("Supino inclinado na máquina", preferido no A), `puxada-unilateral-polia` ("Puxada de um braço na polia alta"), `crucifixo-inverso-maquina` ("Voador invertido"), `elevacao-quadril-prancha-lateral` ("Elevação de quadril na prancha lateral", reps por lado), `crucifixo-inclinado-halteres` ("Crucifixo inclinado com halteres"), `perdigueiro` ("Perdigueiro"). Core em repetições, nunca em segundos (B9, 2026-12-17: a prancha e a prancha lateral saíram; `dead-bug` ↔ `perdigueiro` é a exceção do chão à regra "aparelho diferente"). Supino inclinado com halteres e remada com halter ficam como última alternativa (peso livre) e viram preferidos na Construção.
- **Grupos:** `costas` = puxada-frente, puxada-neutra, puxada-unilateral-polia, remada-maquina, remada-baixa, remada-unilateral-halter; `peito` = supino-inclinado-halteres, supino-inclinado-maquina, crucifixo-polia-baixo, crucifixo-inclinado-halteres; `ombro-post` = face-pull, crucifixo-inverso-polia, crucifixo-inverso-maquina; `core` = pallof-polia, elevacao-quadril-prancha-lateral, dead-bug, perdigueiro.
- **Instruções de dia** (`i-treino-inferior`, `i-treino-superior`):
  - passos: aquecer 5 min em esteira ou bicicleta leve → (inferior) a ponte direita → os exercícios na ordem da sessão → 10–20 min de caminhada inclinada, se der; `esperas` no aquecimento (300 s) e na caminhada (600 s, o mínimo da faixa);
  - `quanto`: "O treino do dia está na sessão: séries, repetições e descanso de cada exercício.";
  - pra render mais (inferior): "Chegue perto da falha (sobrando 1–2 repetições) nas séries de trabalho. É isso que faz crescer, não o número de exercícios.";
  - adaptar mais fácil: "Dia ruim: faça só a ponte e o hip thrust. Conta como treino."

- [ ] **Step 1: Escrever os testes**

```ts
it("5 treinos da Fundação, seg a sex, alternando baixo e cima", () => expect(CATALOGO.treinos.map(t => [t.diaSemana, t.id])).toEqual([[1,"inferior-a"],[2,"superior-a"],[3,"inferior-b"],[4,"superior-b"],[5,"inferior-c"]]));
it("parte de cima sem ombro lateral e sem braço", () => {
  // nenhum exercício usado em superior-* tem nome casando /eleva[çc][ãa]o lateral|desenvolvimento|rosca|tr[íi]ceps|b[íi]ceps/i
  // e nenhum tem grupo fora de costas, peito, ombro-post, core
});
it("cada treino tem exatamente um item de rotina apontando pra ele, no dia do treino", () => {
  for (const t of CATALOGO.treinos) { const i = itemDoTreino(CATALOGO, t.id)!; expect(i.dias).toEqual([t.diaSemana]); expect(i.periodo).toBe("depois-trabalho"); }
});
it("os 5 itens estão na fase fundacao", () => {});
it("35 exercícios no catálogo, nenhum órfão, nenhuma preferida da Fundação é de peso livre e peso livre nunca vem antes de outra opção nas alternativas (peso livre = lista fixa no teste: hip-thrust, ponte-barra-chao, agachamento-bulgaro, stiff-halteres, agachamento-goblet, supino-inclinado-halteres, remada-unilateral-halter, crucifixo-inclinado-halteres), e toda prescrição de cima com alternativa de aparelho diferente da preferida", () => { /* aparelho diferente: lista fixa no teste, conferida na revisão */ });
it("itemDoTreino de treino inexistente é undefined", () => expect(itemDoTreino(CATALOGO, "x")).toBeUndefined());
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- treino-conteudo`. Esperado: FAIL.

- [ ] **Step 3: Escrever o conteúdo e `itemDoTreino`**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS (os testes de Início da E2 continuam passando; se algum contava itens do `depois-trabalho` por dia, atualizar a contagem esperada).

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/tests/catalogo
git commit -m "feat(novo): treinos de cima da Fundação e itens de rotina que abrem a sessão"
```

---

### Task 4: Banco versão 2, repositório de sessões e `ultimaVez`

**Files:**
- Create: `novo/src/treino/tipos.ts` (linhas do banco, puro), `novo/src/dados/sessoes.ts`, `novo/src/dados/academia.ts`
- Modify: `novo/src/dados/banco.ts` (E2: acrescenta `version(2)`)
- Test: `novo/tests/dados/sessoes.test.ts`

**Interfaces:**
- Consumes: `db` de `novo/src/dados/banco.ts` (E2), tabela `estado` (linha `{ chave: string; valor: unknown }`).
- Produces:

```ts
// novo/src/treino/tipos.ts
export interface Sessao { id?: number; treino: Id; data: string /* AAAA-MM-DD */; academia: Academia; inicioEm: number; fimEm?: number }
export interface Serie { id?: number; sessaoId: number; prescricao: Id /* o `exercicio` da prescrição */; exercicio: Id /* o feito de verdade */; ordem: number /* 0.. dentro da prescrição */; kg: number | null; reps: number | null; feitoEm?: number }
```

  - `db.version(2).stores({ sessoes: "++id, treino, data, fimEm", series: "++id, sessaoId, [sessaoId+prescricao+ordem], exercicio, feitoEm" })`
  - em `sessoes.ts`:
    - `criarSessao(treino: Id, data: string, academia: Academia, agora: number): Promise<number>`
    - `rascunhoDoTreino(treino: Id): Promise<{ sessao: Sessao; series: Serie[] } | null>`: a sessão sem `fimEm` mais recente daquele treino, de qualquer data;
    - `gravarSerie(sessaoId: number, prescricao: Id, ordem: number, exercicio: Id, campos: Partial<Pick<Serie, "kg" | "reps" | "feitoEm">>): Promise<void>`: upsert por (sessão, prescrição, ordem), gravando o `exercicio` da linha. `feitoEm: undefined` explícito desmarca;
    - `trocarVarianteNaSessao(sessaoId: number, prescricao: Id, novo: Id): Promise<Serie[]>`: numa transação, as séries **não feitas** daquela prescrição passam pra `exercicio: novo` com `kg`/`reps` nulos; as feitas não mudam. Devolve as linhas como estavam antes (pro "Desfazer" da Task 9 regravar);
    - `concluirSessao(sessaoId: number, agora: number): Promise<void>`, `reabrirSessao(sessaoId: number): Promise<void>`, `descartarSessao(sessaoId: number): Promise<void>` (apaga sessão e séries);
    - `ultimaVez(exercicio: Id): Promise<{ kg: number; reps: number }[] | null>` (assinatura do contrato);
  - em `academia.ts`: `lerAcademia(): Promise<Academia>` (padrão `"academia-1"`) e `salvarAcademia(a: Academia): Promise<void>`, chave `academia` da tabela `estado`; `lerVariantes(academia: Academia): Promise<Record<Id, Id>>` (prescrição → exercício escolhido, lendo `variante:<academia>:*`) e `salvarVariante(academia: Academia, prescricao: Id, escolhido: Id): Promise<void>` (escolher a preferida apaga a chave).

- [ ] **Step 1: Escrever os testes** (fake-indexeddb; `beforeEach` apaga e reabre o banco)

```ts
it("abre a versão 2 sem perder marcações gravadas na versão 1", async () => { /* grava marcação com um Dexie só v1, reabre com db → ainda está lá */ });
it("rascunho: séries gravadas voltam depois de fechar e reabrir o banco", async () => {
  const id = await criarSessao("inferior-a", "2026-12-16", "academia-1", 1000);
  await gravarSerie(id, "hip-thrust-maquina", 0, "hip-thrust", { kg: 42.5 }); await gravarSerie(id, "hip-thrust-maquina", 0, "hip-thrust", { reps: 10 });
  db.close(); await db.open();
  expect((await rascunhoDoTreino("inferior-a"))!.series).toEqual([expect.objectContaining({ prescricao: "hip-thrust-maquina", exercicio: "hip-thrust", ordem: 0, kg: 42.5, reps: 10 })]);
});
it("gravarSerie com feitoEm undefined desmarca", async () => {});
it("sessão concluída não é rascunho", async () => { /* concluirSessao → rascunhoDoTreino === null */ });
it("ultimaVez devolve as séries feitas da última sessão concluída, na ordem", async () => {
  // sessão 1 (12-14, concluída): hip 40×10, 40×10, 40×9 ; sessão 2 (12-16, concluída): hip 45×10, 45×9 (ordem 1 gravada antes da 0)
  expect(await ultimaVez("hip-thrust")).toEqual([{ kg: 45, reps: 10 }, { kg: 45, reps: 9 }]);
});
it("ultimaVez ignora rascunho e séries não feitas", async () => {});
it("ultimaVez de exercício nunca feito é null", async () => expect(await ultimaVez("leg-press")).toBeNull());
it("descartarSessao apaga a sessão e as séries", async () => {});
it("academia: padrão academia-1, salva academia-2 e lê academia-2", async () => {});
it("variante: escolha gravada na academia-1 não vale na academia-2; escolher a preferida apaga a chave", async () => {});
it("ultimaVez é por exercício: séries de hip-thrust-maquina não aparecem em ultimaVez('hip-thrust')", async () => {});
it("trocarVarianteNaSessao no meio: 2 feitas na máquina ficam na máquina; as 2 pendentes passam pra 'hip-thrust' com kg/reps nulos", async () => {});
it("trocarVarianteNaSessao devolve as linhas antigas, e regravá-las desfaz a troca", async () => {});
it("sessão com troca no meio: ultimaVez('hip-thrust-maquina') traz as 2 da máquina e ultimaVez('hip-thrust') as da barra", async () => {});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- dados/sessoes`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

"Última sessão concluída" = maior `fimEm` entre as sessões com ao menos uma série feita daquele exercício. As séries feitas sempre têm `kg` e `reps` numéricos (a Task 6 garante isso antes de gravar `feitoEm`).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/treino/tipos.ts novo/src/dados novo/tests/dados
git commit -m "feat(novo): banco v2 com sessões e séries, rascunho persistido e última vez"
```

---

### Task 5: Cargas e treinos por semana no `contextoAvaliacao`

**Files:**
- Create: `novo/src/treino/agregados.ts` (puro)
- Modify: `novo/src/dados/contexto.ts` (E2: preenche os campos de treino), `novo/src/dados/sessoes.ts` (`dadosDeTreino`)
- Test: `novo/tests/treino/agregados.test.ts`, `novo/tests/dados/contexto-treino.test.ts`

**Interfaces:**
- Consumes: `Sessao`, `Serie` (Task 4); `semanaISO(data)` (E2); `contextoAvaliacao(hoje)`, `ContextoAvaliacao` e `melhorKg` (E2, `novo/src/rotina/niveis.ts`).
- Produces:
  - `cargasPorExercicio(sessoes: Sessao[], series: Serie[]): Partial<Record<Id, { kg: number; reps: number }[]>>`: só séries feitas de sessões concluídas;
  - `treinosPorSemana(sessoes: Sessao[], series: Serie[]): Record<string, number>`: chave `semanaISO(sessao.data)`, conta sessões concluídas com ao menos 1 série feita;
  - `dadosDeTreino(): Promise<{ cargas: ...; treinosPorSemana: ... }>` em `sessoes.ts`.

- [ ] **Step 1: Escrever os testes**

```ts
it("cargas: só séries feitas de sessões concluídas", () => { /* rascunho com 80×8 não entra */ });
it("treinosPorSemana conta sessões, não séries, e pula sessão concluída sem série feita", () =>
  expect(treinosPorSemana(sessoes, series)).toEqual({ [semanaISO("2026-12-14")]: 2 }));
it("sessão que passou da meia-noite conta na semana da data de início", () => {});
// contexto-treino.test.ts
it("contextoAvaliacao traz as cargas e os treinos por semana gravados", async () => {
  const ctx = await contextoAvaliacao("2026-12-18");
  expect(ctx.cargas["hip-thrust"]).toContainEqual({ kg: 45, reps: 8 });
  expect(ctx.treinosPorSemana[semanaISO("2026-12-16")]).toBe(1);
});
it("critério carga-relativa do hip thrust fica cumprido com 45 kg × 8 e peso 90", async () => { /* usa o avaliador da E2 com uma regra { tipo: "carga-relativa", exercicio: "hip-thrust", fatorPeso: 0.5, reps: 8 } */ });
it("o critério real inferior-n2-carga cumpre com séries só na máquina e também com séries só na barra, cada uma pelo seu fator", async () => {});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- agregados contexto-treino`. Esperado: FAIL.

- [ ] **Step 3: Implementar e ligar no `contextoAvaliacao`**

O `contextoAvaliacao` chama `dadosDeTreino()` **dentro dele** e preenche `cargas` e `treinosPorSemana`: o `useContextoAvaliacao` da E2 é um liveQuery, então ler `sessoes`/`series` ali faz o Início e os níveis se atualizarem sozinhos quando um treino é concluído (teste: concluir uma sessão muda o `useContextoAvaliacao` sem remontar). O critério `carga-relativa` continua usando `melhorKg` da E2 (uma função só; nada de helper novo aqui).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/treino/agregados.ts novo/src/dados novo/tests
git commit -m "feat(novo): cargas e treinos por semana alimentam os critérios de nível"
```

---

### Task 6: Lógica pura da sessão (linhas, números, marcar, resumo)

**Files:**
- Create: `novo/src/treino/numeros.ts`, `novo/src/treino/linhas.ts`, `novo/src/treino/resumo.ts`
- Test: `novo/tests/treino/numeros.test.ts`, `novo/tests/treino/linhas.test.ts`, `novo/tests/treino/resumo.test.ts`

**Interfaces:**
- Consumes: `Treino`, `Exercicio`, `Catalogo`, `Academia` (Task 1); `Serie` (Task 4).
- Produces:
  - `numeros.ts`:
    - `lerKg(texto: string): number | "vazio" | "invalido"`: aceita vírgula ou ponto, 0 ≤ kg ≤ 500, até 2 casas;
    - `lerReps(texto: string): number | "vazio" | "invalido"`: inteiro de 1 a 100;
    - `formatarKg(kg: number): string`: "42,5", "40";
    - `formatarUltima(u: { kg: number; reps: number } | null): string`: "40 × 10", "10 reps" quando kg 0, "—" quando null.
  - `linhas.ts`:

```ts
export interface Linha { ordem: number; exercicio: Exercicio /* feita: o que foi feito; pendente: o escolhido do bloco */; ultima: { kg: number; reps: number } | null; kgTexto: string; repsTexto: string; feito: boolean; lado?: "direito" | "esquerdo"; parciais: boolean }
export interface Bloco { prescricao: PrescricaoExercicio; exercicio: Exercicio /* o escolhido agora (vale pras linhas pendentes) */; opcoes: Exercicio[] /* preferida + alternativas que existem na academia; sempre ≥ 2 */; linhas: Linha[] }
export function exercicioDaPrescricao(p: PrescricaoExercicio, c: Catalogo, academia: Academia, escolhido?: Id): Exercicio; // escolhido válido e disponível → ele; senão o 1º de [exercicio, ...alternativas] que existe na academia
export function montarBlocos(treino: Treino, c: Catalogo, academia: Academia, variantes: Record<Id, Id>, rascunho: Serie[], ultimas: Record<Id, { kg: number; reps: number }[] | null>): Bloco[];
export function valoresAoMarcar(l: Linha): { kg: number; reps: number } | { falta: "reps" | "kg-invalido" | "reps-invalido" };
```

  - `resumo.ts`:
    - `resumir(treino: Treino, c: Catalogo, series: Serie[], ultimas: Record<Id, { kg: number; reps: number }[] | null>, inicioEm: number, fimEm: number): Resumo`;
    - `Resumo = { duracaoMin: number; seriesFeitas: number; seriesTotal: number; volumeKg: number; subiu: { exercicio: Id; nome: string; antes: number; agora: number }[] }`.

- [ ] **Step 1: Escrever os testes**

```ts
// numeros
it.each([["42,5", 42.5], ["42.5", 42.5], [" 40 ", 40], ["0", 0]])("lerKg(%s) = %s", (t, v) => expect(lerKg(t)).toBe(v));
it.each(["4..5", "-3", "abc", "501", "4,555"])("lerKg(%s) é inválido", t => expect(lerKg(t)).toBe("invalido"));
it("lerKg('') é vazio", () => expect(lerKg("")).toBe("vazio"));
it.each(["0", "8,5", "101", "x"])("lerReps(%s) é inválido", t => expect(lerReps(t)).toBe("invalido"));
it("formatarUltima", () => { expect(formatarUltima({ kg: 40, reps: 10 })).toBe("40 × 10"); expect(formatarUltima({ kg: 0, reps: 12 })).toBe("12 reps"); expect(formatarUltima(null)).toBe("—"); });
// linhas
it("um bloco por prescrição, na ordem, com 'series' linhas", () => {});
it("hip thrust: nas duas academias sem escolha usa a máquina; escolha salva da barra na academia-1 vence só na academia-1", () => {});
it("preferida que não existe na academia: cai na 1ª alternativa que existe, na ordem do catálogo (fixture)", () => {});
it("escolha salva que não existe mais (id sumiu ou não está na academia) cai na regra padrão", () => {});
it("rascunho e última vez do bloco são do exercício escolhido, nunca da outra variante", () => {});
it("última vez entra por ordem; linha além do que foi feito fica null", () => { /* ultimas hip = 2 séries; 4 linhas → [u0, u1, null, null] */ });
it("bloco com troca no meio: linhas 0–1 feitas na máquina mostram a máquina e a última vez dela; linhas 2–3 pendentes são da barra e pegam a 1ª e a 2ª série da última vez da barra", () => {});
it("todo bloco do catálogo real tem opcoes ≥ 2 nas duas academias", () => {});
it("rascunho preenche kgTexto formatado ('42,5'), repsTexto e feito", () => {});
it("prescrição com ladoExtra marca todas as linhas com lado", () => expect(blocos[0].linhas.every(l => l.lado === "direito")).toBe(true));
it("parciais só na última linha da prescrição com parciaisNaUltima", () => expect(blocos[1].linhas.map(l => l.parciais)).toEqual([false, false, false, true]));
it("valoresAoMarcar: vazios assumem a última vez", () => expect(valoresAoMarcar(linha({ kgTexto: "", repsTexto: "", ultima: { kg: 40, reps: 10 } }))).toEqual({ kg: 40, reps: 10 }));
it("valoresAoMarcar: kg vazio sem última vez vira 0", () => {});
it("valoresAoMarcar: reps vazio sem última vez falta reps", () => expect(valoresAoMarcar(linha({ repsTexto: "", ultima: null }))).toEqual({ falta: "reps" }));
it("valoresAoMarcar: texto inválido nunca vira número", () => expect(valoresAoMarcar(linha({ kgTexto: "4..5", repsTexto: "10" }))).toEqual({ falta: "kg-invalido" }));
// resumo
it("duração em minutos arredondada, séries feitas de total e volume Σ kg×reps", () => {});
it("subiu: maior kg feito acima do maior kg da última vez", () => expect(r.subiu).toEqual([{ exercicio: "hip-thrust", nome: "Hip thrust com barra", antes: 40, agora: 45 }]));
it("subiu compara com a última vez do mesmo exercício: barra hoje contra máquina da semana passada não entra", () => {});
it("bloco com troca no meio: séries feitas e volume contam as duas variantes; subiu olha cada exercício separado", () => {});
it("primeira vez do exercício não entra em subiu", () => {});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- treino/numeros treino/linhas treino/resumo`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/treino novo/tests/treino
git commit -m "feat(novo): linhas da sessão, leitura de kg/reps com vírgula e resumo do treino"
```

---

### Task 7: Descanso automático (puro + barra)

**Files:**
- Create: `novo/src/treino/descanso.ts` (puro), `novo/src/treino/BarraDescanso.tsx`
- Test: `novo/tests/treino/descanso.test.ts`, `novo/tests/treino/barra-descanso.test.tsx`

**Interfaces:**
- Consumes: `usaMovimentoReduzido`, `Toque`, `tocarSom` (E1); `Contagem`, `iniciarContagem`, `pausarContagem`, `retomarContagem`, `restanteMs`, `formatarTempo` (E2, `novo/src/rotina/contagem.ts`, dono único: **nenhuma** dessas é recriada ou renomeada aqui).
- Modify: `novo/src/rotina/contagem.ts` (E2), só nos tipos: `pausarContagem`/`retomarContagem` passam a ser genéricas (`<C extends Contagem>(c: C, agora: number): C`), pra devolver o `Descanso` com a `origem` (o corpo já faz `{ ...c }`; os testes da E2 continuam iguais).
- Produces:

```ts
export interface Descanso extends Contagem { origem: { exercicio: Id; ordem: number } }
export function iniciarDescanso(agora: number, segundos: number, origem: Descanso["origem"]): Descanso; // { ...iniciarContagem(agora, segundos), origem }
```

  - `<BarraDescanso descanso: Descanso | null onPausar() onRetomar() onPular() onAcabou()>`: mostra "Descanso 1:24", ⏸/▶ e "Pular", em verde-floresta, fixa no rodapé do conteúdo da sessão, sem cobrir "Terminar treino" nem a barra de abas.

- [ ] **Step 1: Escrever os testes**

```ts
it("90 s: aos 30 s restam 60 s, e a origem vem junto", () => { const d = iniciarDescanso(0, 90, o); expect(restanteMs(d, 30_000)).toBe(60_000); expect(d.origem).toEqual(o); });
it("pausar e retomar (da contagem) preservam a origem no tipo e no valor", () => { const p = pausarContagem(iniciarDescanso(0, 90, o), 30_000); expect(p.origem).toEqual(o); expect(restanteMs(retomarContagem(p, 100_000), 130_000)).toBe(30_000); });
// "nunca negativo" e "m:ss arredondando pra cima" já são testados na contagem.test.ts da E2; não repetir.
// barra (fake timers + vi.setSystemTime)
it("vibra [200, 100, 200] e toca 'descanso-fim' uma vez no fim e chama onAcabou", () => {});
it("ao voltar do segundo plano (visibilitychange) com mais de 10 s de atraso, não vibra, não toca e mostra 'Descanso acabou'", () => {});
it("Pular chama onPular, não vibra e não toca", () => {});
it("⏸ vira ▶ e o número para", () => {});
it("tem aria-live='polite' e botões com 44 px", () => {});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- descanso`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

A barra recalcula a cada 250 ms e no `visibilitychange`, sempre por `restanteMs(d, agoraMs())`, e mostra o tempo com `formatarTempo`. O fim vibra `[200, 100, 200]` e chama `tocarSom("descanso-fim")` juntos, com a mesma regra do `<CronometroPasso>` da E2 (uma vez, nunca atrasado em mais de 10 s): se a regra "avisar uma vez, só até 10 s depois do fim" ficar igual nos dois, ela sai do `CronometroPasso` pra um helper em `rotina/contagem.ts` (puro, recebe `agora`) e os dois usam, em vez de copiar. Camada: a barra é fixa, então fica na escada abaixo de 55 (ex.: `z-[45]`), abaixo da folha e do toast; o toast "Trocado por…"/"Desfazer" pode cobri-la por 5 s, mas a posição dela vem de uma constante exportada e o fim da sessão reserva a altura dela + `RESERVA_TOAST`, pra nada da lista ficar embaixo das duas. com a tela apagada o Web Audio pode estar suspenso, e aí só vale a vibração. O instante só no componente, via `agoraMs()`, nunca em `descanso.ts`. Com movimento reduzido, sem a barra de progresso animada.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/treino novo/tests/treino
git commit -m "feat(novo): descanso automático por relógio, com pausa, pular, vibração e som no fim"
```

---

### Task 8: Folha "como fazer" e tela `/exercicio/:id`

**Files:**
- Create: `novo/src/telas/Exercicio.tsx`
- Modify: `novo/src/rotas.tsx` (rota `/exercicio/:id`, filha do layout e antes do `*` da E1; o "‹ voltar" segue a regra da E1: `navigate(-1)` com histórico, `replace` pra `/` aberto direto), `novo/src/treino/linhas.ts` (`prescricaoEmTexto`)
- Test: `novo/tests/telas/exercicio.test.tsx`

**Interfaces:**
- Consumes: `CATALOGO`, `Instrucao`, `Exercicio`; `ultimaVez`, `lerAcademia` (Task 4); `formatarUltima` (Task 6); `<Folha>` e `<InstrucaoCompleta instrucao nota?>` e `<EtiquetaQuanto texto>` (E2, donos únicos: aqui só se usa).
- Produces:
  - tela `/exercicio/:id`: nome, `<EtiquetaQuanto>` com o `quanto` da instrução logo abaixo, `<InstrucaoCompleta>` com a nota da academia atual e a última vez;
  - `prescricaoEmTexto(p: PrescricaoExercicio): string` em `novo/src/treino/linhas.ts`: "3 séries de 8–12 · descanso 1:30", e "só lado direito" quando `ladoExtra`. É o texto que a sessão passa pra `<EtiquetaQuanto>` no topo da `<Folha>`; o `quanto` da instrução (carga e progressão) aparece logo abaixo dela, em texto pequeno, sem virar seção.

- [ ] **Step 1: Escrever os testes**

```ts
it("/exercicio/hip-thrust-maquina mostra o nome, a instrução, o ajuste do aparelho e a última vez da máquina", async () => {});
it("/exercicio/hip-thrust mostra a última vez da barra, sem misturar com a máquina", async () => {});
it("/exercicio/x mostra 'Exercício não encontrado' e o link pro Início", () => {});
it("prescricaoEmTexto", () => expect(prescricaoEmTexto({ exercicio: "p", alternativas: ["q"], series: 2, repsMin: 10, repsMax: 12, descansoS: 45, ladoExtra: "direito" })).toBe("2 séries de 10–12 · descanso 0:45 · só lado direito"));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas/exercicio linhas`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src novo/tests
git commit -m "feat(novo): tela do exercício e prescrição em texto pra folha 'como fazer'"
```

---

### Task 9: Tela da sessão `/treino/:treinoId`

**Files:**
- Create: `novo/src/telas/Sessao.tsx`, `novo/src/treino/LinhaSerie.tsx`, `novo/src/treino/BlocoExercicio.tsx`, `novo/src/treino/ResumoSessao.tsx`, `novo/src/treino/useSessao.ts`
- Move: `novo/src/telas/inicio/useDia.ts` → `novo/src/rotina/useDia.ts` (só o caminho; atualizar os imports do `Inicio.tsx` e do `ItemAberto.tsx`), antes de usá-lo aqui
- Modify: `novo/src/rotas.tsx` (rota `/treino/:treinoId`, filha do layout e antes do `*` da E1; o `<ProvedorDesfazer key={pathname}>` da E1 faz o "Desfazer" de uma série valer só dentro da sessão), `novo/src/ui/BarraAbas.tsx` (a regra `ativa` da aba Início, hoje `/` e `/item/*`, passa a aceitar `/treino/*` e `/exercicio/*`)
- Test: `novo/tests/telas/sessao.test.tsx`

**Interfaces:**
- Consumes: Tasks 3–8; `Check` (com `som="serie"`), `Toque`, `useDesfazer` (E1); `useMarcacoesOtimistas`, `useDia`, `gestoFechaPeriodo`, `useHoje`, `hojeISO` (só no gesto), `agoraMs`, `<Folha>`, `<InstrucaoCompleta>`, `<EtiquetaQuanto>`, `<Comemoracao tipo="periodo">`, `AVISO_FALHA_AO_SALVAR` (E2); `itemDoTreino` (Task 3).
- Produces: `useSessao(treinoId: Id)`, que carrega rascunho, última vez, academia e variantes e expõe `blocos`, `trocarVariante(prescricao, exercicio)`, `editar(exercicio, ordem, campo, texto)`, `marcarSerie(exercicio, ordem)`, `desmarcarSerie(exercicio, ordem)`, `terminar()`, `descartar()`, `descanso` e `resumo`. A sessão no banco só nasce na **primeira edição ou check** (`criarSessao(treino, hojeISO(), academia, agoraMs())`).

**Comportamento** (mockup "Quinta · Inferior B" em `lista-progresso.html`):
- **Topo:** "‹ Início", dia e nome ("Segunda · Inferior A"), "N exercícios", o `praQueServe` da instrução do item e a escolha **Academia 1 | Academia 2** (segmentado, 44 px; grava com `salvarAcademia`).
- **Bloco por exercício:** nome, `prescricaoEmTexto`, "ⓘ como fazer" (abre a `<Folha>` com `<EtiquetaQuanto>` da prescrição no topo + `<InstrucaoCompleta>` com a nota da academia atual).
- **Trocar variante (todo bloco, a qualquer momento):** todo bloco mostra, ao lado do nome, o botão "Trocar: {nome da outra}" (com 2 opções, um toque troca; com 3+, "Trocar exercício" abre a `<Folha>` com a lista, um toque escolhe). Aparece **sempre**, inclusive com séries feitas e com o descanso correndo. A troca:
  - chama `trocarVarianteNaSessao(sessao, prescricao.exercicio, escolhido)` (se a sessão ainda não existe, nada a mover) e `salvarVariante(academia, prescricao.exercicio, escolhido)` (vira o padrão daquela academia);
  - deixa as séries feitas como estão, gravadas no exercício em que foram feitas; essas linhas mostram o nome curto do exercício feito embaixo do número quando ele difere do atual do bloco;
  - passa as linhas pendentes pro exercício novo, com a "última vez" dele; o kg/reps digitado e não marcado nelas é limpo (era da outra variante);
  - mostra o toast "Trocado por {nome}" com "Desfazer", que regrava as linhas devolvidas pela troca (inclusive o que estava digitado) e a escolha anterior.
  Trocar a academia no topo reaplica as escolhas daquela academia às linhas pendentes de todos os blocos, pelo mesmo caminho; linhas feitas nunca mudam.
- **Linha** em grade `# | última vez | kg | reps | ✓`:
  - kg: `<input inputMode="decimal">`; reps: `<input inputMode="numeric" pattern="[0-9]*">`. Ambos têm `enterKeyHint="next"`, `text-base` (16 px, sem zoom), `min-h-toque` (token da E1), selecionam o conteúdo ao focar e usam a última vez como `placeholder`.
  - o check é o `<Check>` da E1 com `som="serie"` e rótulo "Série 2 de Hip thrust na máquina" (o exercício da linha). Feito: linha `#E4EFE8` e check verde-floresta.
  - `lado` mostra "D" no lugar do número, com um destaque interno verde-floresta (nunca borda lateral: regra da E1) e o rótulo "só direita". `parciais` mostra "+ parciais" na linha.
- **Check:** `valoresAoMarcar` → grava kg, reps, o `exercicio` da linha e `feitoEm` → inicia descanso com o `descansoS` da prescrição. Com `falta`, não marca: foca o campo e mostra "Digite as repetições" (ou "Peso inválido"). Desmarcar a linha que originou o descanso cancela o descanso.
- **Terminar treino** (botão vermelho no fim da página):
  - zero séries feitas → "Nenhuma série marcada. Marque ao menos uma ou descarte o treino." e nada muda;
  - séries pendentes → confirmação "Faltam N séries. Terminar assim mesmo?";
  - concluir = `concluirSessao` + marcar o item (`alternar(itemDoTreino.id, true, aoFalhar)` do `useMarcacoesOtimistas(sessao.data)`) + `<ResumoSessao>` + toast "Treino concluído" com Desfazer (`reabrirSessao` + desmarcar). Fica travado enquanto conclui, então o toque duplo conclui uma vez. Falha ao gravar: `AVISO_FALHA_AO_SALVAR`, e nada fica pela metade.
  - se `sessao.data` é hoje e `gestoFechaPeriodo(dia.doDia[item.periodo], marcadas, item.id)` (E2, a regra única), a comemoração curta `periodo` aparece junto do resumo, como no Início e no item aberto. Nenhuma regra nova de "fechou".
- **Folhas:** "ⓘ como fazer" e "Trocar exercício" usam a `<Folha>` da E2; escolher na folha troca e fecha, sem `navigate()` no `onFechar`. Um link da folha pra `/exercicio/:id` navega no lugar de fechar (regra da E2).
- **Resumo:** duração, "12 de 14 séries", volume em kg, "Subiu: Hip thrust com barra 40 → 45 kg" (por exercício: máquina e barra nunca se comparam) e o botão "Voltar ao Início".
- **Rascunho de outro dia:** faixa "Treino começado em 15/12" com "Continuar" e "Descartar e começar de novo". Continuar mantém a data original.
- **Descartar treino** (menu ⋯ no topo, com confirmação): `descartarSessao`, volta ao Início, nada marcado.

- [ ] **Step 1: Escrever os testes** (MemoryRouter + fake-indexeddb + `vi.setSystemTime(new Date("2026-12-16T17:00:00"))`)

```ts
it("/treino/inferior-a mostra o título 'Segunda · Inferior A' (dia sai de diaSemana, não de hoje) e 5 blocos com 'ⓘ como fazer'", async () => {});
it("abrir a tela não cria sessão nem marca o item", async () => { expect(await db.sessoes.count()).toBe(0); expect(await db.marcacoes.count()).toBe(0); });
it("kg com inputmode decimal, reps com inputmode numeric, ambos com 44 px e texto 16 px", async () => {});
it("digitar '42,5' grava o rascunho; desmontar e montar de novo mostra '42,5'", async () => {});
it("check da série pinta a linha e mostra 'Descanso 1:30' (descansoS 90)", async () => {});
it("tocar na linha fora do check não marca", async () => {});
it("check com reps vazio usa a última vez", async () => { /* sessão anterior hip 40×10 → linha 1 marcada grava 40 × 10 */ });
it("check sem última vez e sem reps não marca e foca reps com 'Digite as repetições'", async () => {});
it("linhas da ponte mostram 'D' e 'só direita'; a última do hip thrust mostra '+ parciais'", async () => {});
it("ⓘ abre a folha com 'Ajuste do aparelho' e 'Na Academia 1:'; trocar pra Academia 2 grava estado academia", async () => {});
it("todo bloco tem botão de troca, nas duas academias", async () => {});
it("na Academia 1 o bloco mostra 'Hip thrust na máquina' e 'Trocar exercício'; a folha lista barra e chão; escolher a barra troca, a última vez muda e a escolha volta ao reabrir", async () => {});
it("na Academia 2 o bloco já abre com 'Hip thrust com barra' e 'Trocar: Ponte com barra no chão'", async () => {});
it("leg press: 'Trocar: Leg press sentado' troca com um toque só", async () => {});
it("com 2 séries feitas na máquina, trocar pra barra: as 2 continuam gravadas como 'hip-thrust-maquina' e mostram 'máquina'; as 2 que faltam gravam 'hip-thrust'", async () => {});
it("Desfazer da troca volta as linhas pendentes como estavam, com o kg digitado", async () => {});
it("trocar no meio, fechar e reabrir: feitas e pendentes voltam cada uma no seu exercício", async () => {});
it("trocar a academia no topo muda só as linhas pendentes", async () => {});
it("o check da série toca 'serie' (som.ts mockado)", async () => {});
it("Terminar com zero séries avisa e não conclui", async () => {});
it("com 1 de 14 séries marcada, Terminar pede confirmação 'Faltam 13 séries'", async () => {});
it("concluir grava fimEm, marca treino-inferior-a@2026-12-16 e mostra o resumo; dois toques marcam uma vez", async () => {});
it("sessão começada 23:50 e concluída 00:10 marca na data de início", async () => {});
it("Desfazer reabre a sessão e desmarca o item", async () => {});
it("rascunho de 15/12 mostra 'Treino começado em 15/12'; Descartar apaga e começa vazio", async () => {});
it("treino inexistente mostra 'Treino não encontrado'", async () => {});
```


- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas/sessao`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

Grava a cada mudança válida (sem debounce: o Dexie é rápido e o rascunho não pode depender de um blur). O texto digitado fica em estado local da linha, então "42," intermediário não é apagado. Com movimento reduzido, a linha feita muda de cor sem transição.

- [ ] **Step 4: Rodar e ver passar e construir**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.

- [ ] **Step 5: Commit**

```bash
git add novo/src novo/tests
git commit -m "feat(novo): sessão estilo Hevy com rascunho, descanso, como fazer e resumo que marca o item"
```

---

### Task 10: O item de treino abre a sessão

**Files:**
- Create: `novo/src/rotina/rota-item.ts`
- Modify: `novo/src/telas/Inicio.tsx` (o `onAbrir` usa `rotaDoItem`), `novo/src/telas/ItemAberto.tsx` (item com `alvo` treino troca o `<Check aparencia="botao">` fixo da E1/E2 por um botão "Abrir o treino" no mesmo bloco preso acima da barra de abas, `min-h-toque`, mesma cor de ação)
- Test: `novo/tests/rotina/rota-item.test.ts`, `novo/tests/telas/inicio-treino.test.tsx`

**Interfaces:**
- Consumes: `ItemRotina.alvo`; telas da E2.
- Produces: `rotaDoItem(item: ItemRotina): string`, que devolve `/treino/<id>` para alvo treino, `/medir` para alvo medir e `/item/<id>` sem alvo (contrato: a E4 e a E5 usam a mesma função).

- [ ] **Step 1: Escrever os testes**

```ts
it("rotaDoItem", () => { expect(rotaDoItem(itemTreino)).toBe("/treino/inferior-a"); expect(rotaDoItem(itemMedir)).toBe("/medir"); expect(rotaDoItem(itemComum)).toBe("/item/cafe"); });
it("na segunda, tocar no nome 'Treino · Inferior A' abre a sessão e não marca", async () => {});
it("o check do item na lista continua marcando direto (gesto explícito)", async () => {});
it("/item/treino-inferior-a mostra 'Abrir o treino' no lugar de 'Marcar como feito'", async () => {});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- rota-item inicio-treino`. Esperado: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src novo/tests
git commit -m "feat(novo): item de treino do dia abre a sessão em vez do item"
```

---

### Task 11: Polimento forte (obrigatório)

**Files:**
- Modify: o que a verificação apontar em `novo/src/treino/`, `novo/src/telas/Sessao.tsx`, `novo/src/telas/Exercicio.tsx` (e, se a folha falhar no uso da sessão, `novo/src/ui/Folha.tsx` da E2, sem mudar a interface)
- Test: `novo/tests/telas/sessao-polimento.test.tsx`

**Interfaces:**
- Consumes: tudo acima. Não produz nada novo.

- [ ] **Step 1: Escrever os testes automatizáveis**

```ts
it("em 320 px de largura a grade da linha cabe: colunas # 24px | 1fr | 64px | 56px | 44px", () => { /* classe grid-cols do LinhaSerie */ });
it("com prefers-reduced-motion, check da série e barra de descanso sem transição", () => {});
it("focar um campo chama scrollIntoView({ block: 'center' })", () => {});
it("todo botão da sessão (ⓘ, Trocar, academia, ⏸, Pular, Terminar, ⋯) tem min-h-toque (e min-w-toque se é ícone)", () => {});
it("a barra de descanso está na escada de camadas (z abaixo de 55) e a posição dela e a reserva do fim vêm das constantes exportadas, não de pb-* solto", () => {});
it("em 320 px, a linha feita com o nome de outro exercício não estoura a grade", () => {});
```

- [ ] **Step 2: Rodar, ver falhar onde faltar e corrigir**

Run: `npm run test:novo -- sessao-polimento`. Corrigir até PASS.

- [ ] **Step 3: Verificação no navegador em 360×740 e 320×640**

Run: `npm run dev:novo` e abrir `/Treino-TF/novo/treino/inferior-a` com a skill `run` ou o Chrome (emulação de toque ligada). Conferir e corrigir:
- **Largura:** `document.documentElement.scrollWidth` ≤ largura da tela nas duas medidas, na sessão, na folha e no resumo. A "última vez" longa ("102,5 × 10") não empurra o check.
- **Primeiro toque:** com o teclado numérico aberto num campo, um toque no check marca de primeira, sem o teclado fechando mover o alvo. Se mover, o check passa a responder em `pointerdown`, sem perder a trava de toque duplo da E1.
- **Teclado:** kg abre o teclado com vírgula, reps o numérico puro. "Próximo" vai de kg pra reps da mesma linha. O campo focado não fica escondido atrás do teclado nem da barra de descanso.
- **Descanso:** a barra não cobre "Terminar treino" nem a barra de abas. Com a tela bloqueada por 2 min, ao voltar o número está certo.
- **Animação:** o check "estala" (≤ 300 ms), a linha feita fica verde e a folha sobe em ≤ 300 ms. Com movimento reduzido (DevTools → Rendering → `prefers-reduced-motion: reduce`), tudo instantâneo.
- **Folha:** rola por dentro sem rolar a página atrás. O voltar do Android fecha a folha.
- **Trocar variante:** "Trocar: Leg press sentado" e "Trocar exercício" cabem ao lado do nome em 320 px (ou quebram pra linha de baixo, nunca cortam) e trocam no primeiro toque, com o teclado aberto ou o descanso correndo. Trocar com 2 séries feitas: as feitas ficam verdes com o nome do exercício feito, sem empurrar o check.
- **Sons:** no celular, o check da série e o fim do descanso tocam (baixo, curto, distinto do check comum); com movimento reduzido, tocam igual.
- **Discrição:** nenhum rótulo visível da sessão casa com `EXPOE`.

- [ ] **Step 4: Rodar tudo**

Run: `npm run test:novo && npm test && npm run build:novo`. Esperado: tudo PASS e build ok. O app antigo não foi tocado.

- [ ] **Step 5: Commit**

```bash
git add novo
git commit -m "fix(novo): polimento da sessão em 360 e 320 px, primeiro toque, teclado numérico e movimento reduzido"
```

Anotar no corpo do commit o que foi conferido em cada largura.

---

## Repasse para a E6: curadoria de vídeo com conferência

Esta entrega não tem vídeo. O plano da E6 deve ter uma tarefa explícita com estes passos:
- Pra cada um dos 35 exercícios (preferidos e alternativas), procurar um vídeo que mostre **exatamente** a variação escrita: hip thrust com barra no banco pro `hip-thrust`, na máquina pro `hip-thrust-maquina` e no chão pra `ponte-barra-chao` (um vídeo por variante, nunca o mesmo pra dois), pés e amplitude como nos passos, parciais quando a instrução disser.
- Registrar `video: { url, mostra, conferidoEm, conferidoPor: "ela", trecho? }` (tipo da E1), com `mostra` descrevendo a variação vista. O executor pré-confere; ela aprova (Processo de vídeo da E6).
- Sem vídeo que bata, o exercício fica sem vídeo. Um desenho SVG pode entrar no lugar.
- `validarCatalogo` já recusa vídeo sem `conferidoEm`. A E6 acrescenta o teste de que `mostra` não é vazio.

## Depois desta entrega

- **Regra de processo do contrato:** feita em 2026-12-17 ("revisão pós-E3" no contrato; planos 4–7 ajustados).
- **Mostrar pra ela:** os 5 treinos e as instruções (ela aprova o conteúdo; o split 3 de baixo + 2 de cima já foi aprovado em 2026-12-16), **a alternativa de cada exercício** (ela confere se cada uma existe e costuma estar livre nas duas academias; trocar uma alternativa é só conteúdo) e a troca no meio da sessão. (A Academia 2 tem a máquina de hip thrust: confirmado por ela em 2026-12-17; nenhum exercício usa `academias`.)
- **Calibrar o fator da máquina:** `METAS_NIVEL.inferior.hipThrustMaquinaFator` nasce igual ao da barra e é estimativa. Depois de ~4 semanas com as duas registradas, comparar as cargas dela (mesmas reps) e ajustar em `metas.ts`, registrando no contrato. A prévia só vai ao ar com push no main: perguntar antes.

---

Consolidado no contrato em 2026-12-16.
