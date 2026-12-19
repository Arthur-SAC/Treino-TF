# App novo — Entrega 2: Início real, atributos e níveis — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o Início provisório da E1 pelo Início de verdade: fase atual com semana, meta e barra de progresso calculada; chips dos atributos ativos com o nível; os 4 períodos com os itens do dia (sexta à noite livre, fim de semana A ou B); marcações salvas no aparelho; comemoração (com som) ao fechar um período, ao subir de nível e ao avançar de fase, e a comemoração grande ("Você chegou lá") quando todos os critérios de saída da Preparação estiverem cumpridos; critérios declarados com toque e confirmação.

**Architecture:**
- **Três camadas novas, de dentro pra fora.** (1) Módulos puros: `objetivo/metas.ts` (o único lugar com número-alvo), `rotina/data.ts` (a única porta pro relógio) e `rotina/niveis.ts` (avalia critério, nível e fase a partir de um `ContextoAvaliacao`). (2) `dados/`: banco Dexie `"trein-novo"` versão 1 e o `contextoAvaliacao(hoje)`, que junta o que está salvo. (3) Telas: o Início lê tudo por hooks e só desenha.
- **O catálogo continua sendo a fonte única.** Fases, atributos, níveis, critérios e itens ficam em `catalogo/conteudo.ts`. Os números dos critérios vêm de `metas.ts` por referência, nunca como literal. `validarCatalogo` passa a exigir regra em critério calculado, critérios de saída nas fases e ids de critério únicos.
- **Nada marca nem sobe sozinho.** Marcar é o check; declarar é toque + confirmação; avançar de fase é botão + confirmação. Comemoração de período nasce do gesto que fecha o período, nunca de um efeito que observa o banco.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind 3, react-router-dom 7, Dexie 4 + `dexie-react-hooks` (já no `package.json` da raiz), `motion`, Vitest + happy-dom + Testing Library + fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (§5.2 Início, §5.4 interação, §5.5 fonte única, §6.1 níveis e discrição). **Contrato:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. **Conteúdo:** `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` (fora do repo; §1 partida, §2 fases, §4 atributos, §5 o dia).

**Escopo:** entrega 2 de 7. Consome tudo da E1 (`novo/` criado, `CATALOGO`, `validarCatalogo`, `expoe`, `TEMA`, `COR_ATRIBUTO`, `<Toque>`, `<Check>`, `<ItemLinha>`, `<ProvedorDesfazer>`, `useDesfazer()`, `usaMovimentoReduzido()`, `itensDoDia`, `<Icone>` e `ICONES` da identidade visual, `semPontoFinal`, os tokens `trilho`/`divisoria`/`min-h-toque`, a casca com `ScrollRestoration`, abas com `replace`, rota `*` e `<ErroTela>`, rotas `/` e `/item/:id`). Treino, medições, Lista e conteúdo final ficam pras E3–E6.

**O que a E1 deixou provisório e esta entrega troca (revisão pós-E1):**
- `novo/src/App.tsx`: o feito vive num `useState<ReadonlySet<Id>>` entregue por `<Outlet context={estado}>`; `EstadoFeitos` e `useFeitos()` são exportados dali e lidos pelo `Inicio.tsx` e pelo `ItemAberto.tsx`. A Task 8 apaga os três (estado, `EstadoFeitos`, `useFeitos`) e o `context` do `<Outlet>`; o resto do `App` fica (`<ProvedorDesfazer key={pathname}>`, `<BarraAbas>`, `<ScrollRestoration>`).
- `novo/src/telas/Inicio.tsx`: `const hoje = useMemo(() => new Date(), [])` (o único `new Date()` de `novo/src`), `CATALOGO.fases[0]`, "Nv" do primeiro nível, barra "Feito hoje" e "Livre hoje" no período vazio. A Task 8 troca por `useHoje()` + `dataDeISO`, fase do `estado`, `nivelAtual`, `<BarraProgresso rotulo="Progresso da fase">` e período vazio escondido.
- `novo/src/ui/som.ts`: preferência em `localStorage["trein-novo:som"]` (JSON `{ ligado, volume }`). A Task 5 migra.
- `itensDoDia(c, faseId, data: Date)` sem o 4º parâmetro. A Task 6 estende.

## Global Constraints

- Tudo das Global Constraints da E1 continua valendo (app antigo intocado, `novo/` não importa nada de `src/`, cores, 44 px, ≤ 300 ms, `prefers-reduced-motion`, só o check marca, `EXPOE`, nunca dar push, rodapé de commit).
- **Números-alvo só em `novo/src/objetivo/metas.ts`** (contrato). `conteudo.ts` e as telas importam de lá; descrição de critério com número usa template (`` `Cintura fina até ${METAS_FASE.fundacao.cinturaFinaMax} cm` ``).
- **Relógio só em `novo/src/rotina/data.ts`.** Nenhum outro arquivo de `novo/src` chama `new Date()` sem argumento nem `Date.now()`. Quem precisa do instante (descanso do treino na E3, lembretes na E6) usa `agoraMs()` daqui. Funções puras recebem a data como `string` `AAAA-MM-DD`.
- **Data é local, não UTC.** O fuso dela é UTC−3: às 22:30 do dia 16 o `toISOString()` já diz 17. `hojeISO()` monta a data com `getFullYear/getMonth/getDate`.
- **Banco `"trein-novo"` em `novo/src/dados/banco.ts`, exportado como `db`, `version(1)`** com exatamente `marcacoes: "id, itemId, data"`, `declaracoes: "criterioId, em"`, `estado: "chave"`. As próximas entregas acrescentam versões (E3 = 2, E4 = 3, E5 = 4, E6 = 5); esta nunca é editada depois de publicada.
- **O catálogo não é semeado no banco** (vive no bundle), então não há versão de seed. O que precisa ser estável são os **ids de critério**: eles são a chave das declarações. Renomear um id apaga a declaração dela.
- **Discrição:** passam por `expoe` `Atributo.nome`, `Nivel.nome`, `Fase.nome`, `Fase.descricao`, `Criterio.descricao`, `ItemRotina.nome`, `ItemRotina.resumo` — todos aparecem no Início ou nas folhas abertas a partir dele. O texto real (saúde, intimidade) fica só na `Instrucao`, e este plano, que está num repo público, também não o repete.
- **Comida:** nenhum critério nem copy sugere cortar comida. Sexta à noite é livre.
- Copy franca, pt-BR acentuado, sem adoçar. Rosa nunca.

## Review Focus

1. **Fuso às 22:30 em UTC−3:** `hojeISO()` às 22:30 do dia 16 tem que dar `"2026-12-16"`, não 17. Teste na Task 1 (vitest roda com `TZ=America/Maceio`).
2. **App aberto atravessando a meia-noite ou voltando do fundo no dia seguinte:** o Início tem que mostrar os itens e as marcações do dia novo, sem recarregar. Teste na Task 6 (`useHoje`).
3. **Comemoração falsa ao abrir o app:** a lista chega vazia do banco e depois cheia; um período que já estava completo **não** comemora ao abrir, nem um nível que já estava alcançado, e nenhuma comemoração de fase ou a grande se repete ao reabrir (chave `comemorado:<conquista>`). Testes na Task 8 (período) e na Task 9 (nível, fase e grande).
4. **Marcação dupla e desmarcar o que não existe:** dois `marcar` iguais geram um registro só; `desmarcar` de item não marcado não quebra; o "Desfazer" funciona depois de recarregar a tela. Teste na Task 5.
5. **Declarar sem querer:** tocar em "Já cumpri" só abre a confirmação; "Cancelar" não grava nada; "Confirmar" grava e mostra "Desfazer". Teste na Task 9.

---

### Task 1: Relógio e metas (módulos puros)

**Files:**
- Create: `novo/src/rotina/data.ts`, `novo/src/objetivo/metas.ts`
- Modify: `novo/vite.config.ts` (fuso dos testes)
- Test: `novo/tests/rotina/data.test.ts`, `novo/tests/objetivo/metas.test.ts`

**Interfaces:**
- Consumes: nada além da E1.
- Produces:
  - `IdMedida` em `catalogo/tipos.ts`, exatamente como no contrato (criado aqui porque `metas.ts` precisa dele; a Task 2 acrescenta o resto).
  - `data.ts`: `hojeISO(): string`; `agoraMs(): number` (o instante, pra descanso e lembretes); `semanaISO(data: string): string` (`"AAAA-Www"`, semana ISO 8601, segunda a domingo, ano da semana); `semanasEntre(de: string, ate: string): number` (entre duas semanas `"AAAA-Www"`, negativo se `ate` vier antes; lança `Semana inválida: "<x>"` com formato errado); `diaSemana(data: string): number` (0 = domingo); `somarDias(data: string, n: number): string`; `diasEntre(de: string, ate: string): number` (inteiro, `ate − de`). Só `hojeISO` e `agoraMs` leem o relógio.
  - `metas.ts`:

```ts
export const PARTIDA: { data: "2026-12-16"; medidas: Record<IdMedida, number> };
export const METAS_FASE: {
  fundacao:   { cinturaFinaMax: 88; pesoMax: 87; treinosMinSemana: 4; semanasSeguidas: 8 };
  construcao: { cinturaFinaMax: 86; quadrilMin: 115; razaoCinturaQuadrilMax: 0.77 };
};
export const METAS_NIVEL: {
  cintura: [96, 90, 86, 82];                 // N2..N5
  superiorOmbroMax: [118, 115];              // N2, N3
  inferior: { treinosMinSemana: 3; semanasSeguidas: 4; hipThrustFator: [0.5, 1] /* barra */; hipThrustMaquinaFator: [0.5, 1] /* estimativa a calibrar: ponto de partida igual ao da barra */; hipThrustReps: 8; quadrilMin: 114 };
  mobilidadeBorboletaMaxCm: 10; mobilidadePonteS: 60;
  sono: ["00:00", "23:30", "23:00"];         // N2..N4
  desenho: { dias: 4; janelaDias: 28 };
};
export const HABITO: { dias: 24; janelaDias: 28 };       // item de todo dia
export const HABITO_UTIL: { dias: 16; janelaDias: 28 };  // item só de dia útil
export const PROTEINA_G: readonly [150, 165];
export const PERDA_KG_SEMANA: readonly [0.5, 0.7];
export const PISO_CINTURA_CM: readonly [78, 84];
export const CADENCIA: { pesoDias: 7; fitaEFotosDias: 28 };
```

`PARTIDA.medidas` (doc §1): peso 95.5, pescoco 40, ombro 125, busto 105, sobBusto 98, cinturaFina 102, cinturaUmbigo 109, quadril 112, coxaE 69, coxaD 68, bracoE 32, bracoD 35.

- [ ] **Step 1: Escrever os testes**

```ts
// data.test.ts — vi.useFakeTimers({ toFake: ["Date"] })
it("hojeISO usa a data local: 22:30 do dia 16 em UTC−3 ainda é 16", () => {
  vi.setSystemTime(new Date("2026-12-17T01:30:00Z")); // 22:30 em UTC−3
  expect(hojeISO()).toBe("2026-12-16");
});
it("semanaISO", () => {
  expect(semanaISO("2026-12-16")).toBe("2026-W51");
  expect(semanaISO("2027-01-01")).toBe("2026-W53"); // 2026 tem 53 semanas
  expect(semanaISO("2027-01-04")).toBe("2027-W01");
  expect(semanaISO("2026-12-20")).toBe("2026-W51"); // domingo fecha a semana
});
it("semanasEntre atravessa o ano e aceita negativo", () => {
  expect(semanasEntre("2026-W51", "2027-W02")).toBe(4); // W51, W52, W53, W01, W02
  expect(semanasEntre("2026-W51", "2026-W49")).toBe(-2);
  expect(() => semanasEntre("2026-51", "2026-W51")).toThrow('Semana inválida: "2026-51"');
});
it("diaSemana, somarDias e diasEntre", () => {
  expect(diaSemana("2026-12-16")).toBe(3);
  expect(diaSemana("2026-12-18")).toBe(5);
  expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  expect(somarDias("2026-12-16", -28)).toBe("2026-11-18");
  expect(diasEntre("2026-12-16", "2027-01-01")).toBe(16);
});
// metas.test.ts
it("partida é a medição de 16/12/2026", () => { expect(PARTIDA.data).toBe("2026-12-16"); expect(PARTIDA.medidas.cinturaFina).toBe(102); expect(PARTIDA.medidas.peso).toBe(95.5); });
it("valores do contrato", () => { expect(PROTEINA_G).toEqual([150, 165]); expect(PERDA_KG_SEMANA).toEqual([0.5, 0.7]); expect(PISO_CINTURA_CM).toEqual([78, 84]); expect(CADENCIA).toEqual({ pesoDias: 7, fitaEFotosDias: 28 }); });
it("hábito é alcançável na janela", () => { expect(HABITO.dias).toBeLessThanOrEqual(HABITO.janelaDias); expect(HABITO_UTIL.dias).toBeLessThanOrEqual(Math.floor(HABITO_UTIL.janelaDias * 5 / 7)); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- rotina/data objetivo`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar**

- Primeira linha de `novo/vite.config.ts`: `process.env.TZ = "America/Maceio";` (os workers do vitest herdam; o build não é afetado).
- `data.ts` faz conta de dia com `Date.UTC(a, m − 1, d)` a partir da string, nunca com o fuso; só `hojeISO` (relógio local) e `agoraMs` (`Date.now()`) leem o relógio. `semanasEntre` converte cada semana na segunda-feira dela (a semana 1 contém 4 de janeiro) e divide a diferença de dias por 7.
- `metas.ts` usa `as const` e não importa nada além do tipo `IdMedida`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS (inclusive os testes da E1).

- [ ] **Step 5: Commit**

```bash
git add novo/src/rotina/data.ts novo/src/objetivo novo/src/catalogo/tipos.ts novo/vite.config.ts novo/tests/rotina/data.test.ts novo/tests/objetivo
git commit -m "feat(novo): relógio local único e módulo único de metas"
```

---

### Task 2: Catálogo com critérios calculados, saída de fase e variante de fim de semana

**Files:**
- Modify: `novo/src/catalogo/tipos.ts`, `novo/src/catalogo/validar.ts`, `novo/src/catalogo/conteudo.ts` (só o mínimo pra continuar válido: `criteriosSaida` na `fundacao`)
- Test: `novo/tests/catalogo/validar.test.ts` (acrescenta casos)

**Interfaces:**
- Consumes: tipos da E1.
- Produces (em `tipos.ts`, exatamente como no contrato; `IdMedida` já veio da Task 1; `ItemRotina.variante?` já nasceu na E1 e aqui ganha validação):

```ts
export type RegraCalculada =
  | { tipo: "medida-max"; medida: IdMedida; valor: number }
  | { tipo: "medida-min"; medida: IdMedida; valor: number }
  | { tipo: "razao-max"; num: IdMedida; den: IdMedida; valor: number }
  | { tipo: "carga-relativa"; exercicio: Id; fatorPeso: number; reps: number }
  | { tipo: "treinos-semana"; minimo: number; semanasSeguidas: number }
  | { tipo: "dias-feitos"; item: Id; dias: number; janelaDias: number }
  | { tipo: "qualquer"; regras: RegraCalculada[] };
export interface Criterio { id: Id; descricao: string; tipo: "calculado" | "declarado"; regra?: RegraCalculada }
export interface Fase { id: Id; nome: string; descricao: string; atributos: Id[]; itens: Id[]; criteriosSaida: Criterio[] }
// ItemRotina.variante?: "A" | "B" já existe desde a E1
```

- [ ] **Step 1: Escrever os testes novos de `validarCatalogo`**

Partem do `base()` da E1 (que agora tem `criteriosSaida: []` na única fase, válido por ser a última).

```ts
it("critério calculado sem regra", () => expect(erros).toContain('Critério "c1": calculado sem regra'));
it("critério declarado com regra", () => expect(erros).toContain('Critério "c1": declarado não leva regra'));
it("fase que não é a última sem critério de saída", () => expect(erros).toContain('Fase "fundacao": sem critério de saída'));
it("id de critério repetido entre atributos e fases", () => expect(erros).toContain('Id de critério duplicado: "c1"'));
it("dias-feitos apontando pra item inexistente", () => expect(erros).toContain('Critério "c1": item "x" não existe'));
it("dias-feitos impossível na janela", () => {
  /* item com dias [1,2,3,4,5]; regra dias 24, janelaDias 28 → cabe no máximo floor(28*5/7)=20 */
  expect(erros).toContain('Critério "c1": 24 dias não cabem em 28 (item só em 5 dias da semana)');
});
it("níveis fora de ordem ou nível 1 com critério", () => {
  expect(erros).toContain('Atributo "cintura": níveis devem ser 1, 2, 3…');
  expect(erros).toContain('Atributo "cintura": nível 1 é a partida e não tem critério');
  expect(erros).toContain('Atributo "cintura": nível 2 sem critério');
});
it("descrição de critério e de fase passam pela discrição", () => expect(erros).toContain('Critério "c1": descrição visível expõe ("…")'));
it("fase listando atributo de forma repetida", () => expect(erros).toContain('Fase "fundacao": atributo "cintura" repetido'));
it("qualquer com menos de 2 regras", () => expect(erros).toContain('Critério "c1": "qualquer" precisa de ao menos 2 regras'));
it("qualquer valida as regras de dentro (ex.: dias-feitos com item inexistente)", () => expect(erros).toContain('Critério "c1": item "x" não existe'));
it("variante fora do fim de semana", () => { /* item com variante "A" e dias [3] */ expect(erros).toContain('Item "cafe": variante só em sábado ou domingo'); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- catalogo`. Esperado: os casos novos falham.

- [ ] **Step 3: Implementar tipos e regras**

- Ordem das fases é a ordem do array; "última" = último elemento.
- `carga-relativa.exercicio` **não** é validado nesta entrega (não existe `exercicios` ainda); deixar um comentário `// E3 valida contra Catalogo.exercicios`.
- `qualquer` é validado regra por regra (recursivo), com os mesmos erros de cada tipo.
- Atualizar `conteudo.ts` da E1 só o bastante pra passar (a Task 4 reescreve).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/tests/catalogo
git commit -m "feat(novo): critérios calculados com regra, saída de fase e variante de fim de semana no catálogo"
```

---

### Task 3: Avaliação pura de critério, nível e fase

**Files:**
- Create: `novo/src/rotina/niveis.ts`
- Test: `novo/tests/rotina/niveis.test.ts`

**Interfaces:**
- Consumes: tipos (Task 2), `PARTIDA` (Task 1), `diasEntre`, `somarDias`, `semanaISO` (Task 1).
- Produces:

```ts
export interface ContextoAvaliacao {
  hoje: string;                                                 // AAAA-MM-DD (E2)
  medidas: Partial<Record<IdMedida, number>>;                   // E2: PARTIDA.medidas; E4: { ...PARTIDA.medidas, ...ultimaMedicao() }
  cargas: Partial<Record<Id, { kg: number; reps: number }[]>>;  // E2: {}; E3 preenche (séries feitas de sessões concluídas)
  treinosPorSemana: Record<string, number>;                     // semanaISO → nº de sessões concluídas; E2: {}; E3 preenche
  diasFeitos: Record<Id, string[]>;                             // itemId → datas marcadas (E2)
  declaracoes: Record<Id, string>;                              // criterioId → data em que declarou (E2)
}
export function melhorKg(cargas: { kg: number; reps: number }[] | undefined, repsMin: number): number | null; // maior kg com reps ≥ repsMin; a E3 reusa
export function progressoCriterio(c: Criterio, ctx: ContextoAvaliacao): number; // 0..1
export function criterioCumprido(c: Criterio, ctx: ContextoAvaliacao): boolean;
export function nivelAtual(a: Atributo, ctx: ContextoAvaliacao): number;
export function progressoFase(f: Fase, ctx: ContextoAvaliacao): number;          // média; sem critério → 1
export function faseSeguinte(c: Catalogo, faseId: Id): Fase | null;
export function linhaMeta(f: Fase, ctx: ContextoAvaliacao): string;
```

**Regras (decididas aqui, porque os testes sozinhos não fixam):**
- `criterioCumprido` é a condição exata; `progressoCriterio === 1` se e só se cumprido.
- `declarado`: cumprido se `ctx.declaracoes[c.id]` existe.
- `medida-max`: cumprido se `atual ≤ valor`. Progresso = `(partida − atual) / (partida − valor)`, limitado a 0..1; `partida` vem de `PARTIDA.medidas`; se `partida ≤ valor`, progresso é 0 ou 1. Medida ausente → 0.
- `medida-min`: espelho (`atual ≥ valor`).
- `razao-max`: mesma conta com `num/den`, partida = razão da `PARTIDA`.
- `carga-relativa`: `melhorKg(ctx.cargas[exercicio], regra.reps)` dividido por `fatorPeso × medidas.peso`. Sem peso ou sem série → 0. `melhorKg` é exportada daqui e é a única conta de "melhor carga" do app.
- `treinos-semana`: conta semanas seguidas com `≥ minimo` terminando na semana passada; a semana atual entra na contagem se já bateu o mínimo. Progresso = seguidas ÷ `semanasSeguidas`.
- `dias-feitos`: datas do item em `(hoje − janelaDias, hoje]` ÷ `dias`.
- `qualquer`: cumprido se alguma regra de dentro cumpre; progresso = o maior progresso entre elas. É o que deixa o hip thrust contar na máquina **ou** na barra, cada um com o seu fator.
- `nivelAtual` = 1 + número de níveis **seguidos** a partir do 2 com todos os critérios cumpridos (o nível 1 é a partida). Não é "pegajoso": se a medida volta, o nível cai — é o número verdadeiro de hoje.
- `linhaMeta`: o primeiro critério de saída calculado com medida vira `"Meta: <descrição com inicial minúscula> · hoje <atual>"`, número em pt-BR (`95,5`), unidade `kg` pra `peso` e `cm` pro resto. Sem critério calculado: `"Meta: <descrição do primeiro critério>"`. Sem critério: `""`.

- [ ] **Step 1: Escrever os testes**

Contexto base: `medidas = PARTIDA.medidas`, resto vazio, `hoje = "2026-12-16"`.

```ts
it("medida-max: cintura 102 rumo a 88 dá 0; 95 dá 0,5; 88 cumpre", ...);   // (102−95)/(102−88) = 0.5
it("medida ausente não cumpre e dá 0");
it("razao-max: 0,91 na partida, 0,77 cumpre");
it("carga-relativa: 50 kg × 8 com peso 95,5 e fator 0,5 dá 50/47,75 → 1; 40 × 10 dá 40/47,75; 60 × 6 não conta (reps < 8)");
it("qualquer: barra 45 × 8 com fator 0,5 e peso 90 cumpre mesmo sem máquina; progresso é o maior das duas");
it("qualquer: carga da máquina não entra na conta da barra (cada regra lê o seu exercício)");
it("melhorKg respeita o mínimo de reps e devolve null sem série", () => { expect(melhorKg([{ kg: 50, reps: 6 }, { kg: 45, reps: 8 }], 8)).toBe(45); expect(melhorKg(undefined, 8)).toBeNull(); });
it("treinos-semana: 4,4,3,4,4 nas últimas 5 semanas (da mais antiga à semana passada) com mínimo 4 → 2 seguidas → 2/8");
it("treinos-semana: semana atual com 4 entra na conta; com 2 não zera as anteriores");
it("dias-feitos: só conta datas dentro da janela (a de 28 dias atrás fica fora)");
it("declarado cumpre só com declaração");
it("nivelAtual: cintura começa em 1; 95 cm sobe pra 2; 89 cm vai a 3; nível 4 sem o 3 não conta");
it("nivelAtual cai se a medida volta (sem memória)");
it("progressoFase é a média dos critérios de saída e 1 sem critério");
it("faseSeguinte de fundacao é construcao; da última é null");
it("linhaMeta da fundação na partida", () => expect(linhaMeta(fundacao, ctx)).toBe("Meta: cintura fina até 88 cm · hoje 102 cm"));
```

(Os testes montam fases e atributos mínimos próprios; a Task 4 testa o catálogo real.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- niveis`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar `novo/src/rotina/niveis.ts`**

Um `switch` por `regra.tipo`, com `never` no `default` pra quebrar o build se a E3/E4 acrescentar tipo sem tratar.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- niveis`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/rotina/niveis.ts novo/tests/rotina/niveis.test.ts
git commit -m "feat(novo): avaliação pura de critérios, nível por atributo e progresso da fase"
```

---

### Task 4: Conteúdo do catálogo — 6 fases, 22 atributos e os itens do dia

**Files:**
- Modify: `novo/src/catalogo/conteudo.ts` (reescreve o provisório da E1; pode dividir em `conteudo/fases.ts`, `conteudo/atributos.ts`, `conteudo/itens.ts`, `conteudo/instrucoes.ts` reexportados por `conteudo.ts`)
- Test: `novo/tests/catalogo/catalogo-real.test.ts` (substitui as expectativas da E1)

**Interfaces:**
- Consumes: `METAS_FASE`, `METAS_NIVEL`, `HABITO`, `HABITO_UTIL` (Task 1); tipos (Task 2); `progressoFase`, `nivelAtual` (Task 3) nos testes.
- Produces: `CATALOGO` com os ids abaixo — as Tasks 6–9 e as E3–E6 dependem deles.

**Fases** (ordem = ordem do array; `Fase.descricao` é uma linha neutra escrita a partir do "Foco" do doc §2):

| id | nome | atributos | critérios de saída (id · tipo · regra) |
|---|---|---|---|
| `fundacao` | Fundação | os 19 marcados F1 abaixo | `saida-f1-cintura` · calc · medida-max cinturaFina `METAS_FASE.fundacao.cinturaFinaMax`; `saida-f1-peso` · calc · medida-max peso `pesoMax`; `saida-f1-treinos` · calc · treinos-semana `treinosMinSemana` × `semanasSeguidas` |
| `construcao` | Construção | os 19 + `peito`, `danca`, `voz` (22) | `saida-f2-cintura` · medida-max cinturaFina; `saida-f2-quadril` · medida-min quadril; `saida-f2-razao` · razao-max cinturaFina/quadril |
| `preparacao` | Preparação | os 22 | `saida-f3-exames` · declarado "Exames e reserva feitos"; `saida-f3-data` · declarado "Data de início marcada" |
| `adaptacao` | Adaptação | os 22 | `saida-f4-ano` · declarado "Primeiro ano completo" |
| `forma` | Forma | os 22 | `saida-f5-forma` · declarado "Forma estabilizada" |
| `manutencao` | Manutenção | os 22 | nenhum (última) |

Todas as fases usam os mesmos `itens` nesta entrega (a E6 diferencia).

Descrição de critério calculado segue um molde só (é o que a `linhaMeta` mostra): "Cintura fina até {v} cm", "Peso até {v} kg", "Quadril a partir de {v} cm", "Ombro até {v} cm", "Cintura ÷ quadril até {v}", "{s} semanas seguidas com {m} treinos", "{p}× o peso do corpo por {r} repetições", "{d} de {j} dias feitos". Pro `qualquer` do hip thrust: "Hip thrust: {pm}× o peso na máquina ou {pb}× com barra, por {r} repetições". Os números entram por template a partir de `metas.ts`.

**Atributos** (`id` · nome visível · cor · níveis a partir do 2; o nível 1 é sempre "Partida", sem critério). Descrições abaixo são as visíveis; o porquê e o como de cada uma vão na instrução, escrita a partir do doc §4. Ordem do array = ordem dos chips.

| # | id | nome | cor | F | N2… (critério id · tipo · regra ou descrição declarada) |
|---|---|---|---|---|---|
| 1 | `cintura` | Cintura | tijolo | 1 | N2–N5: `cintura-n2..n5` · calc · medida-max cinturaFina `METAS_NIVEL.cintura[0..3]` |
| 2 | `inferior` | Inferior | floresta | 1 | N2 `inferior-n2-treinos` treinos-semana 3×4 + `inferior-n2-carga` qualquer [carga-relativa `hip-thrust-maquina` `hipThrustMaquinaFator[0]`×8, carga-relativa `hip-thrust` `hipThrustFator[0]`×8]; N3 `inferior-n3-carga` o mesmo com `[1]`; N4 `inferior-n4-quadril` medida-min quadril |
| 3 | `pele` | Pele | petroleo | 1 | N2 `pele-n2` dias-feitos `protetor` HABITO; N3 `pele-n3` decl "Creme da noite 3 vezes por semana"; N4 `pele-n4` decl "Consulta com a dermatologista" |
| 4 | `superior` | Superior | marinho | 1 | N2 `superior-n2` medida-max ombro `[0]`; N3 `superior-n3` `[1]` |
| 5 | `mobilidade` | Mobilidade avançada | cobre | 1 | N2 `mobilidade-n2` decl "Contrair e soltar com controle"; N3 `mobilidade-n3-borboleta` decl "Borboleta até ${…} cm" + `mobilidade-n3-ponte` decl "Ponte de uma perna ${…} s dos dois lados"; N4 `mobilidade-n4` decl "Resistência nas sessões longas" |
| 6 | `gingado` | Gingado | marinho | 1 | N2 `gingado-n2` decl "Postura em pé no dia a dia"; N3 `gingado-n3` decl "Andar natural na rua" (spec §6.1: postura em pé e caminhada ficam no Gingado) |
| 7 | `comida` | Comida | floresta | 1 | N2 `comida-n2` dias-feitos `marmita` HABITO_UTIL; N3 `comida-n3` decl "Lanche planejado no lugar de beliscar"; N4 `comida-n4` decl "Semana inteira dentro, sexta livre" |
| 8 | `sono` | Sono | berinjela | 1 | N2–N4 `sono-n2..n4` decl "Dormir às ${METAS_NIVEL.sono[i]} por 4 semanas" |
| 9 | `trabalho` | Trabalho | petroleo | 1 | N2 `trabalho-n2` decl "Levantar várias vezes no expediente"; N3 `trabalho-n3` dias-feitos `pausas` HABITO_UTIL |
| 10 | `pelos` | Pelos | oliva | 1 | N2 `pelos-n2` decl "Aparador no lugar da lâmina"; N3 `pelos-n3` decl "Laser no rosto começou"; N4 `pelos-n4` decl "Laser no corpo começou" |
| 11 | `cabelo` | Cabelo | cobre | 1 | N2 `cabelo-n2` decl "Rotina de cacho toda semana"; N3 `cabelo-n3` decl "Comprimento de rabinho"; N4 `cabelo-n4` decl "Rabo alto cheio" |
| 12 | `estilo` | Estilo | tijolo | 1 | N2 `estilo-n2` decl "Paleta confirmada nos 3 testes"; N3 `estilo-n3` decl "Um visual completo por estilo" |
| 13 | `consultas` | Consultas | oliva | 1 | N2 `consultas-n2` decl "Na fila do atendimento"; N3 `consultas-n3` decl "Acompanhamento em dia"; N4 `consultas-n4` decl "Exames e reserva feitos"; N5 `consultas-n5` decl "Tratamento começou" |
| 14 | `caes` | Cães | cobre | 1 | N2 `caes-n2` dias-feitos `caes` HABITO |
| 15 | `leitura` | Leitura | berinjela | 1 | N2 `leitura-n2` dias-feitos `leitura` HABITO_UTIL; N3 `leitura-n3` decl "30 min antes de dormir virou rotina" |
| 16 | `desenho` | Desenho | cobre | 1 | N2 `desenho-n2` dias-feitos `desenho` `METAS_NIVEL.desenho` |
| 17 | `rpg` | RPG | floresta | 1 | N2 `rpg-n2` decl "Sistema próprio em jogo" |
| 18 | `conteudo` | Conteúdo | tijolo | 1 | N2 `conteudo-n2` decl "Identidade visual pronta"; N3 `conteudo-n3` decl "Postagem toda sexta"; N4 `conteudo-n4` decl "Gameplay no ar" |
| 19 | `financas` | Finanças | oliva | 1 | N2 `financas-n2` dias-feitos `gastos` HABITO; N3 `financas-n3` decl "Plano das contas"; N4 `financas-n4` decl "Reserva pros itens grandes" |
| 20 | `peito` | Peito | berinjela | 2 | N2 `peito-n2` decl "Peito de cima no treino por 8 semanas"; N3 `peito-n3` decl "Próximo passo decidido" |
| 21 | `danca` | Dança | berinjela | 2 | N2 `danca-n2` decl "Uma música inteira"; N3 `danca-n3` decl "Dançar numa festa" |
| 22 | `voz` | Voz | marinho | 2 | N2 `voz-n2` decl "Treino 3 vezes por semana por 4 semanas" |

`Nivel.nome`: "Partida" no N1 (aprovado por ela em 2026-12-16); nos outros, um nome curto neutro (ex.: "≤ 96", "Base", "Rotina"). Os nomes de nível existem **só** aqui no catálogo: nenhuma tela ou teste de tela escreve "Partida" à mão (lê de `Nivel.nome`), pra trocar nome ser mudar uma linha. Os chips mostram só o número.

**Dono:** esta tabela é a fonte dos **ids** de atributo e de critério (são a chave das declarações). A E6 revisa nomes, descrições e instruções com ela, mas não troca id. Os nomes neutros "Mobilidade avançada", "Gingado", "Trabalho" e "Consultas" vão pra aprovação dela na demonstração.

**Itens do dia** (`dias`: 0 = dom … 6 = sáb; "útil" = `[1,2,3,4,5]`; "todo" = `[0..6]`). `resumo` é uma linha. Cada item tem uma `Instrucao` com os 8 campos da §5.3, escrita a partir do doc §3/§5 e, onde houver, dos seeds antigos (`src/lib/daily-routine.ts`, `movement-seed.ts`, `micro-pausas.ts`, `beauty-seed.ts`) — conteúdo provisório; o final é da E6. `mobilidade-quadril` mantém a instrução da E1.

| id | nome | resumo | período | dias | variante | atributo |
|---|---|---|---|---|---|---|
| `cafe` | Café da manhã | até 7:20 | antes-trabalho | todo | | comida |
| `marmita` | Marmita pesada | cada parte na balança | antes-trabalho | útil | | comida |
| `protetor` | Protetor solar | FPS 50+, rosto e pescoço | antes-trabalho | todo | | pele |
| `mobilidade-quadril` | Mobilidade de quadril | 4 min · borboleta + 90/90 | antes-trabalho | todo | | mobilidade |
| `como-sentar` | Posição da vez | troque a cada pausa | no-trabalho | útil | | trabalho |
| `pausas` | Pausas | levantar a cada ~45 min | no-trabalho | útil | | trabalho |
| `olhos` | 20-20-20 | olhar longe a cada 20 min | no-trabalho | útil | | trabalho |
| `almoco` | Almoço | 12h, marmita | no-trabalho | útil | | comida |
| `rpg-preparo` | Preparar a mesa | no tempo parado | no-trabalho | útil | | rpg |
| `academia` | Academia | treino do dia | depois-trabalho | útil | | inferior |
| `caes` | Passeio com os cães | conta como passos | depois-trabalho | todo | | caes |
| `lanche` | Lanche planejado | no lugar de beliscar | depois-trabalho | útil | | comida |
| `desenho` | Desenho | 1 lição da semana | no-trabalho | `[6]` | | desenho |
| `gravar` | Gravar conteúdo | notícias e memes | no-trabalho | `[0]` | | conteudo |
| `mesa-rpg` | Mesa de RPG | a partir das 15h | depois-trabalho | `[6]` | A | rpg |
| `lanche-mesa` | Lanche da mesa | marmita quente ou wrap frio | depois-trabalho | `[6]` | A | comida |
| `amendoim` | Amendoim porcionado | ~30 g | depois-trabalho | `[6]` | A | comida |
| `cozinhar` | Cozinhar a dois | prato do rodízio | depois-trabalho | `[6]` | B | comida |
| `sobremesa` | Sobremesa | porção controlada | depois-trabalho | `[6]` | B | comida |
| `pc-desligado` | PC desligado | 22:30 | antes-dormir | `[0,1,2,3,4]` | | sono |
| `pele-noite` | Pele à noite | sabonete suave + creme | antes-dormir | todo | | pele |
| `leitura` | Leitura | 30 min antes de dormir | antes-dormir | `[0,1,2,3,4]` | | leitura |
| `gastos` | Anotar gastos | 2 min | antes-dormir | todo | | financas |
| `luz-apagada` | Luz apagada | no horário da sua etapa | antes-dormir | `[0,1,2,3,4]` | | sono |

Sexta (5) e sábado (6) não têm `pc-desligado`, `leitura` nem `luz-apagada`: sexta à noite é livre (a Task 6 mostra o aviso) e a rotina de sono vale nas vésperas de dia útil (decisão a confirmar com ela).

**Ids de item são estáveis** (chave das marcações e dos critérios `dias-feitos`). As entregas seguintes reusam estes ids e só acrescentam: a E3 **substitui** o item provisório `academia` pelos 5 itens `treino-*` (e apaga a instrução dele); a E6 dá `alvo` a `cafe`, `almoco`, `lanche`, `lanche-mesa`, `cozinhar`, `sobremesa` (refeição), `como-sentar` (posição), `pc-desligado`/`luz-apagada` (sono) e acrescenta itens novos (ex.: `jantar`, `adapaleno`, `core-profundo`).

- [ ] **Step 1: Escrever o teste do catálogo real**

```ts
it("catálogo real é válido", () => expect(validarCatalogo(CATALOGO)).toEqual([]));
it("6 fases na ordem", () => expect(CATALOGO.fases.map(f => f.id)).toEqual(["fundacao","construcao","preparacao","adaptacao","forma","manutencao"]));
it("22 atributos, todos em alguma fase; fundação tem 19 e construção 22", ...);
it("nenhum rótulo visível cita tratamento, coleta ou parceira", () => {
  const visiveis = [/* nomes e descrições de fase, atributo, nível, critério, item e resumo */];
  for (const t of visiveis) expect(t).not.toMatch(/\bTH\b|s[êe]men|noiva|juntas|trans\b/i);
});
it("todo atributo tem ícone (ICONES['atributo:<id>'], E1)");
it("na partida, fundação está em 0 e todo atributo em Nv 1", () => {
  const ctx = { hoje: "2026-12-16", medidas: PARTIDA.medidas, cargas: {}, treinosPorSemana: {}, diasFeitos: {}, declaracoes: {} };
  expect(progressoFase(fase("fundacao"), ctx)).toBe(0);
  for (const a of CATALOGO.atributos) expect(nivelAtual(a, ctx)).toBe(1);
});
it("critério da fundação lê de METAS_FASE", () => expect(regra("saida-f1-cintura")).toEqual({ tipo: "medida-max", medida: "cinturaFina", valor: METAS_FASE.fundacao.cinturaFinaMax }));
it("nenhum número-alvo literal no conteúdo", () => {
  const fonte = /* readFileSync de todos os arquivos de conteudo */;
  expect(fonte).not.toMatch(/valor:\s*\d|fatorPeso:\s*\d|minimo:\s*\d|\b\d{2,3}\s*(cm|kg)\b/);
});
it("cada período tem item em dia útil, a sexta não tem 'luz-apagada' e o sábado tem itens A e B");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- catalogo-real`. Esperado: falha (conteúdo ainda é o da E1).

- [ ] **Step 3: Escrever o conteúdo**

Seguindo as tabelas. Se a regex de número literal pegar um texto de instrução legítimo (ex.: "30 g"), o texto fica — a regex mira `valor:`/`cm`/`kg` com 2–3 dígitos, e gramas de porção não são número-alvo.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS. Se algum teste de tela da E1 dependia do conteúdo provisório (nomes de itens), ajustar o teste pra ler do `CATALOGO`, não o conteúdo.

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/tests
git commit -m "feat(novo): conteúdo do objetivo no catálogo — 6 fases, 22 atributos com níveis e os itens do dia"
```

---

### Task 5: Banco `trein-novo`, marcações, declarações, estado e `contextoAvaliacao`

**Files:**
- Create: `novo/src/dados/banco.ts`, `novo/src/dados/marcacoes.ts`, `novo/src/dados/declaracoes.ts`, `novo/src/dados/estado.ts`, `novo/src/dados/contexto.ts`, `novo/src/dados/som.ts`
- Modify: `novo/src/main.tsx` (`await iniciarSom()` antes do render)
- Test: `novo/tests/dados/marcacoes.test.ts`, `novo/tests/dados/declaracoes-estado.test.ts`, `novo/tests/dados/contexto.test.ts`, `novo/tests/dados/som.test.ts`

**Interfaces:**
- Consumes: `CATALOGO`, `ContextoAvaliacao`, `PARTIDA`, `somarDias`, `semanaISO`; `SOM_PADRAO`, `definirPreferenciaSom`, `usarArmazenamentoSom` (E1, `ui/som.ts`).
- Produces:

```ts
// banco.ts
export interface Marcacao { id: string /* `${itemId}@${data}` */; itemId: Id; data: string }
export interface Declaracao { criterioId: Id; em: string /* AAAA-MM-DD */ }
export interface Estado { chave: string; valor: unknown }
export const db: Dexie & { marcacoes: Table<Marcacao, string>; declaracoes: Table<Declaracao, Id>; estado: Table<Estado, string> };
// marcacoes.ts
export function marcar(itemId: Id, data: string): Promise<void>;     // put idempotente
export function desmarcar(itemId: Id, data: string): Promise<void>;  // delete; sem registro não falha
export function useMarcacoesDoDia(data: string): Set<Id>;            // vazio enquanto carrega
// declaracoes.ts
export function declarar(criterioId: Id, em: string): Promise<void>;
export function desdeclarar(criterioId: Id): Promise<void>;
// estado.ts
export function lerEstado<T>(chave: string, padrao: T): Promise<T>;
export function gravarEstado(chave: string, valor: unknown): Promise<void>;
export function useEstado<T>(chave: string, padrao: T): T;
// contexto.ts
export function contextoAvaliacao(hoje: string): Promise<ContextoAvaliacao>;
export function useContextoAvaliacao(hoje: string): ContextoAvaliacao | undefined;
// som.ts
export function iniciarSom(): Promise<void>;
```

Chaves de `estado` usadas nesta entrega: `faseAtual` (padrão `"fundacao"`), `faseDesde` (padrão `PARTIDA.data`), `nivel:<atributoId>`, `fimDeSemana:referenciaA` (semanaISO de uma semana A; padrão `SEMANA_A_PADRAO`) e `fimDeSemana:troca:<semanaISO>` (`"A"`/`"B"`, troca pontual daquela semana). As duas de fim de semana são lidas e gravadas só pelas funções da Task 6.

`contextoAvaliacao(hoje)`:
- `medidas`: `{ ...PARTIDA.medidas }` (a E4 sobrepõe `ultimaMedicao()`);
- `cargas: {}` e `treinosPorSemana: {}` (a E3 preenche);
- `diasFeitos`: marcações com `data` entre `somarDias(hoje, −J + 1)` e `hoje`, onde `J` é o maior `janelaDias` de `dias-feitos` no catálogo — consulta pelo índice `data` com `between`;
- `declaracoes`: todas, como mapa.

`iniciarSom()` (migração da preferência de som, decidida no contrato):
1. se existe `localStorage["trein-novo:som"]` (E1), grava `som:ligado` e `som:volume` no `estado` e só então apaga a chave do `localStorage` (se a gravação falhar, a chave fica e a próxima abertura tenta de novo);
2. `usarArmazenamentoSom({ ler: () => null, gravar: (p) => { void gravarEstado("som:ligado", p.ligado); void gravarEstado("som:volume", p.volume); } })`;
3. lê `som:ligado`/`som:volume` do `estado` (padrão `SOM_PADRAO`) e aplica com `definirPreferenciaSom`.
Daqui em diante a preferência vive no `estado` e entra no backup da E4.

- [ ] **Step 1: Escrever os testes** (cada teste limpa as 3 tabelas no `beforeEach`)

```ts
it("marcar grava `${itemId}@${data}` e marcar de novo não duplica", async () => { await marcar("cafe","2026-12-16"); await marcar("cafe","2026-12-16"); expect(await db.marcacoes.count()).toBe(1); });
it("desmarcar remove e desmarcar o que não existe não lança");
it("useMarcacoesDoDia só traz o dia pedido e reage a marcar/desmarcar", async () => { /* renderHook; marca cafe@16 e cafe@15; espera Set {"cafe"} pro dia 16; desmarca; espera Set vazio */ });
it("marcação sobrevive a fechar e reabrir o banco", async () => { await marcar("cafe","2026-12-16"); db.close(); await db.open(); expect(await db.marcacoes.get("cafe@2026-12-16")).toBeTruthy(); });
it("declarar e desdeclarar", ...);
it("lerEstado devolve o padrão sem registro e o valor depois de gravarEstado");
it("contextoAvaliacao parte da PARTIDA, sem cargas nem treinos", async () => { const c = await contextoAvaliacao("2026-12-16"); expect(c.medidas.cinturaFina).toBe(102); expect(c.cargas).toEqual({}); expect(c.treinosPorSemana).toEqual({}); });
it("contextoAvaliacao junta dias feitos dentro da janela e ignora os de fora", ...);
it("declaração de critério que não existe mais no catálogo é ignorada", ...);
// som.test.ts
it("iniciarSom migra {ligado:false, volume:0.3} do localStorage pro estado e apaga a chave antiga");
it("iniciarSom sem nada salvo deixa SOM_PADRAO");
it("depois de iniciarSom, definirPreferenciaSom grava no estado e não no localStorage");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- dados`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar**

- `banco.ts`: `new Dexie("trein-novo")` com `version(1).stores({ marcacoes: "id, itemId, data", declaracoes: "criterioId, em", estado: "chave" })`.
- Hooks com `useLiveQuery` de `dexie-react-hooks`; `useMarcacoesDoDia` devolve `new Set()` enquanto `undefined`, memorizado por conteúdo pra não trocar a identidade a cada render.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/dados novo/src/main.tsx novo/tests/dados
git commit -m "feat(novo): banco trein-novo v1 com marcações, declarações, estado, contexto de avaliação e preferência de som"
```

---

### Task 6: O dia — variante do fim de semana, sexta livre, rótulos e `useHoje`

**Files:**
- Modify: `novo/src/rotina/do-dia.ts`, `novo/src/rotina/data.ts` (`dataDeISO`)
- Create: `novo/src/rotina/fim-de-semana.ts` (puro), `novo/src/dados/fim-de-semana.ts` (estado), `novo/src/rotina/useHoje.ts`
- Test: `novo/tests/rotina/do-dia.test.ts` (acrescenta), `novo/tests/rotina/fim-de-semana.test.ts`, `novo/tests/dados/fim-de-semana.test.ts`, `novo/tests/rotina/use-hoje.test.tsx`

**Interfaces:**
- Consumes: `CATALOGO`, `diaSemana`, `diasEntre`, `semanasEntre`, `hojeISO`, `semanaISO` (Task 1); `lerEstado`, `gravarEstado`, `db.estado` (Task 5).
- Produces (dona única do fim de semana A/B; E5 e E6 consomem):
  - `itensDoDia(c: Catalogo, faseId: Id, data: Date, fimDeSemana?: Variante): Record<Periodo, ItemRotina[]>` — mesma assinatura da E1 com o 4º parâmetro opcional. Item com `variante` só entra se `fimDeSemana === item.variante`.
  - em `rotina/fim-de-semana.ts` (puro, não é número-alvo, é calendário):

```ts
export type Variante = "A" | "B";
export const SEMANA_A_PADRAO = "2026-W51";            // a semana do sábado 19/12/2026 é A
export interface AncoraFimDeSemana { referenciaA: string /* semanaISO de uma semana A */; trocas: Readonly<Record<string /* semanaISO */, Variante>> }
export const ANCORA_PADRAO: AncoraFimDeSemana;        // { referenciaA: SEMANA_A_PADRAO, trocas: {} }
export function varianteFimDeSemana(semana: string, ancora: AncoraFimDeSemana): Variante; // troca pontual da semana vence; senão A quando semanasEntre(referenciaA, semana) é par
export function indiceRodizio(semana: string, ancora: AncoraFimDeSemana, n: number): number; // mod(floor(semanasEntre(referenciaA, semana) / 2), n), sempre ≥ 0; troca pontual não mexe no rodízio
export function ehFimDeSemana(data: string): boolean;
export function noiteLivre(data: string): boolean;    // sexta
```

  - em `dados/fim-de-semana.ts`: `lerAncoraFimDeSemana(): Promise<AncoraFimDeSemana>` (lê `fimDeSemana:referenciaA` e todas as `fimDeSemana:troca:*` com `db.estado.where("chave").startsWith(...)`); `useAncoraFimDeSemana(): AncoraFimDeSemana | undefined` (`undefined` enquanto carrega); `trocarFimDeSemana(semana: string, variante: Variante): Promise<void>` (grava `fimDeSemana:troca:<semana>`; se a variante pedida é a do calendário, apaga a chave).
  - `rotuloPeriodo(p: Periodo, data: string): string` (em `rotina/fim-de-semana.ts`) — dia útil: "Antes do trabalho", "No trabalho", "Depois do trabalho", "Antes de dormir"; sábado e domingo: "Manhã", "Meio do dia", "Tarde", "Antes de dormir".
  - `useHoje(): string` — `hojeISO()` relido no `visibilitychange` (ao voltar a ficar visível), no `focus` e a cada 60 s.
  - `dataDeISO(data: string): Date` (meio-dia local, pra alimentar `itensDoDia`) — em `data.ts`, a única outra função de `data.ts` que cria `Date`.

- [ ] **Step 1: Escrever os testes**

```ts
const v = (d: string, a = ANCORA_PADRAO) => varianteFimDeSemana(semanaISO(d), a);
it("sábado 19/12 é A por padrão, 26/12 é B e 02/01 (2026-W53) é A de novo", () => { expect(v("2026-12-19")).toBe("A"); expect(v("2026-12-26")).toBe("B"); expect(v("2027-01-02")).toBe("A"); });
it("domingo segue o sábado da mesma semana", () => expect(v("2026-12-20")).toBe("A"));
it("semana antes da referência também alterna", () => expect(v("2026-12-12")).toBe("B"));
it("troca pontual vale só naquela semana", () => { const a = { ...ANCORA_PADRAO, trocas: { "2026-W52": "A" as const } }; expect(v("2026-12-26", a)).toBe("A"); expect(v("2027-01-02", a)).toBe("A"); expect(v("2027-01-09", a)).toBe("B"); });
it("rodízio anda uma vez a cada fim de semana B, em volta", () => {
  expect(indiceRodizio("2026-W52", ANCORA_PADRAO, 8)).toBe(0);
  expect(indiceRodizio("2027-W01", ANCORA_PADRAO, 8)).toBe(1);
  expect(indiceRodizio("2026-W50", ANCORA_PADRAO, 8)).toBe(7);
});
it("trocarFimDeSemana grava a troca e apaga quando volta ao calendário", async () => { /* troca W52 → A: chave existe; troca W52 → B: chave some */ });
it("no sábado A aparecem mesa-rpg, lanche-mesa e amendoim e não cozinhar/sobremesa; no B o contrário");
it("na sexta 18/12 o 'antes-dormir' não tem pc-desligado nem luz-apagada e noiteLivre é true");
it("item com variante nunca aparece em dia útil");
it("rótulos mudam no fim de semana", () => { expect(rotuloPeriodo("no-trabalho","2026-12-16")).toBe("No trabalho"); expect(rotuloPeriodo("no-trabalho","2026-12-19")).toBe("Meio do dia"); });
it("useHoje troca de dia ao voltar do fundo depois da meia-noite", () => {
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(2026, 11, 16, 23, 59));
  /* renderHook → "2026-12-16"; setSystemTime 17/12 00:05; dispatch visibilitychange com document.visibilityState "visible" → "2026-12-17" */
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- rotina`. Esperado: os novos falham.

- [ ] **Step 3: Implementar**

`useHoje` só chama `setState` quando a string muda (o intervalo de 60 s não re-renderiza a tela à toa).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/rotina novo/src/dados/fim-de-semana.ts novo/tests/rotina novo/tests/dados/fim-de-semana.test.ts
git commit -m "feat(novo): dia com fim de semana A/B, sexta à noite livre, rótulos por dia e troca de dia à meia-noite"
```

---

### Task 7: `<BarraProgresso>`, `<Comemoracao>`, `<Folha>` e `<InstrucaoCompleta>`

**Files:**
- Create: `novo/src/ui/BarraProgresso.tsx`, `novo/src/ui/Comemoracao.tsx`, `novo/src/ui/ComemoracaoGrande.tsx` (carregada sob demanda), `novo/src/ui/particulas.ts` (confete e ondas em canvas), `novo/src/ui/Folha.tsx`, `novo/src/ui/InstrucaoCompleta.tsx`, `novo/src/ui/EtiquetaQuanto.tsx`, `novo/src/rotina/contagem.ts` (puro), `novo/src/ui/CronometroPasso.tsx`
- Modify: `novo/src/catalogo/tipos.ts` (campo `esperas`), `novo/src/catalogo/validar.ts` (valida `esperas`), `novo/src/telas/ItemAberto.tsx` (usa `<EtiquetaQuanto>` e `<InstrucaoCompleta>`)
- Test: `novo/tests/ui/barra.test.tsx`, `novo/tests/ui/comemoracao.test.tsx`, `novo/tests/ui/folha.test.tsx`, `novo/tests/ui/instrucao-completa.test.tsx`, `novo/tests/rotina/contagem.test.ts`, `novo/tests/ui/cronometro-passo.test.tsx`, `novo/tests/catalogo/validar.test.ts`

**Interfaces:**
- Consumes: `TEMA`, `usaMovimentoReduzido()`, `tocarSom` (E1, `ui/som.ts`), `Instrucao` (E1); `motion`.
- Produces:
  - `<BarraProgresso valor: number cor?: string rotulo: string>` — `role="progressbar"`, `aria-valuenow` 0–100 inteiro, `aria-label={rotulo}`; `valor` limitado a 0..1; trilho `bg-trilho` e cor padrão `bg-acao` (tokens da E1, nada de hex solto); enche animada (largura, 300 ms) e instantânea com movimento reduzido.
  - `<Comemoracao tipo: "periodo" | "nivel" | "fase" | "grande" texto: string subtexto?: string cor?: string onFim: () => void>` — `role="status"`, `aria-live="polite"`; vibra quando `navigator.vibrate` existe; entra em ≤ 300 ms. Com movimento reduzido: nada se mexe (cada tipo tem a sua versão parada).
    - `periodo` e `nivel` (curtas): `pointer-events: none` no `periodo` (nunca bloqueia); somem sozinhas (`periodo` 1,5 s; `nivel` 2,5 s, e tocar fecha); vibram `[10, 40, 10]`; escala + opacidade (no `nivel`, faixa na cor do atributo). Posição: acima da barra de abas, sem cobri-la.
    - `fase` (média): cartão no centro com o texto em serifa ("{fase} concluída") e o subtexto ("Começa {próxima}"), uma rajada curta de partículas nas cores do tema (~1,2 s) e uma onda saindo do cartão; some em 4 s ou ao tocar; vibra `[20, 60, 20, 60, 40]`.
    - `grande` (tela cheia): fundo creme cobrindo tudo, título "Você chegou lá" entrando letra a letra, subtexto, confete contínuo (partículas vermelho `#B3122A`, verde-floresta `#1F4D3A` e cobre caindo e girando), ondas concêntricas atrás do título e um botão "Continuar" (≥ 44 px) que é o único jeito de fechar (além de `Escape` e do voltar do Android); vibra em padrão de festa `[30, 60, 30, 60, 30, 120, 200]`. Sem dependência nova: partículas em `<canvas>` com `requestAnimationFrame` (parado e limpo ao desmontar), e o componente da `grande` é carregado sob demanda (`React.lazy`), fora do JS inicial.
    - **Movimento reduzido:** `fase` e `grande` viram composição estática caprichada: o mesmo título e subtexto, confete desenhado parado (SVG fixo espalhado em volta do título), sem onda, sem letra entrando, sem canvas animado. A vibração continua (não é movimento na tela).
    - **Exceção registrada no contrato:** só `fase` e `grande` passam de 300 ms, e só na parte decorativa.
    - **Som:** ao aparecer, `tocarSom(tipo)` uma vez (`"periodo"`, `"nivel"`, `"fase"` ou `"grande"`). Com movimento reduzido toca igual (som não é movimento); com a preferência desligada, `tocarSom` já não faz nada.
  - `<Folha aberta: boolean titulo: string onFechar: () => void children>` — painel de baixo pra cima com rolagem própria (não rola a página atrás), `role="dialog"`, `aria-modal`, foco no título ao abrir, fecha no fundo escurecido, no botão "Fechar" (✕, ≥ 44 px), no `Escape` e no **voltar do Android/navegador** (empilha um estado no histórico ao abrir e fecha no `popstate`, sem sair da tela); devolve o foco ao elemento que abriu. Dona única: E3, E4 e E5 reusam.
  - **Cronômetro do passo (decisão dela, 2026-12-16).** `Instrucao.esperas?: { passo: number; segundos: number }[]` (contrato). `validarCatalogo` dá `Instrução "<id>": espera no passo <n> não existe` e `Instrução "<id>": espera de <s> s inválida (use 5 a 3600)`.
    - `novo/src/rotina/contagem.ts` (puro, sem relógio): `interface Contagem { totalMs: number; fimEm: number | null /* null = pausada */; restantePausadoMs: number | null }`; `iniciarContagem(agora: number, segundos: number): Contagem`; `pausarContagem(c, agora)`; `retomarContagem(c, agora)`; `restanteMs(c, agora): number` (nunca negativo); `formatarTempo(ms): string` ("2:00", arredonda pra cima). **Dono único:** o descanso da E3 é `Contagem & { origem }` e reusa estas funções.
    - `<CronometroPasso segundos: number>` dentro do passo numerado do `<InstrucaoCompleta>`: botão `▶ 2:00` (≥ 44 px, `aria-label="Iniciar cronômetro de 2:00"`), correndo mostra o tempo + ⏸/▶ + ↺ (zera); recalcula a cada 250 ms e no `visibilitychange` por `restanteMs(c, agoraMs())`; no fim mostra "Pronto", vibra `[200, 100, 200]` e `tocarSom("descanso-fim")` uma vez (se o fim passou há mais de 10 s ao voltar do fundo, só mostra "Pronto"). Cores verde-floresta; sem animação com movimento reduzido. Nunca marca nada. Estado só em memória (sair da tela zera).
  - `<InstrucaoCompleta instrucao: Instrucao nota?: { academia: string; texto: string }>` — **a única renderização de `Instrucao` no app.** Os campos da spec §5.3 menos o "Quanto" (que é a `<EtiquetaQuanto>` no topo), na ordem, com títulos "Pra que serve", "Ajuste do aparelho", "Passo a passo", "Pra render mais" (destaque verde-floresta com a barra interna da E1, `data-testid="barra-destaque"` — nunca borda lateral —; selo "evidência fraca" se `evidenciaFraca`), "Como saber se está certo", "Erros comuns", "Como adaptar". `nota` aparece dentro de "Ajuste do aparelho" como "Na {academia}: …" (seção some sem `ajusteAparelho` e sem `nota`). Sem vídeo, sem player. A E6 estende com "Pra vocês duas" (`praVoces`) e o vídeo.
    - **Parte da E1:** o `ItemAberto.tsx` da E1 já renderiza as seções à mão com um `Secao` local (título tijolo maiúsculo, card branco, destaque com barra interna). O `<InstrucaoCompleta>` nasce movendo esse `Secao` pra cá; o visual não muda.
    - **Quanto (decidido com ela em 2026-12-16):** continua **etiqueta no topo**, não seção. Extrair o chip da E1 pra `<EtiquetaQuanto texto: string>` em `novo/src/ui/EtiquetaQuanto.tsx`: mostra `semPontoFinal(texto)` com tempo e quantidade juntos, quebra linha se longo (sem `truncate`/"…"), fica abaixo do nome junto do chip do atributo. Por isso o `<InstrucaoCompleta>` renderiza **7 seções** (sem "Quanto") e não recebe a prop `quanto`; a E3 passa a prescrição pra `<EtiquetaQuanto>`. Teste: `it("item aberto mostra o quanto como etiqueta abaixo do nome e não como seção")` e `it("etiqueta com texto longo quebra linha, sem reticências")`.

- [ ] **Step 1: Escrever os testes**

```ts
it("barra: 0,123 vira aria-valuenow 12; 1,7 vira 100; -1 vira 0");
it("comemoração aparece como status com o texto e chama onFim depois de 1,5 s (fake timers)");
it("comemoração de período não intercepta toque: o botão embaixo continua clicável");
it("comemoração de nível fecha ao tocar e vibra [10, 40, 10]");
it("com movimento reduzido a comemoração não anima (sem style de transform)");
it("comemoração de fase mostra texto e subtexto, some em 4 s e vibra [20, 60, 20, 60, 40]");
it("comemoração grande cobre a tela, só fecha em 'Continuar' (ou Escape) e vibra o padrão de festa");
it("com movimento reduzido, fase e grande não criam canvas animado nem chamam requestAnimationFrame, e mostram o confete parado");
it("desmontar a grande cancela o requestAnimationFrame");
it("cada comemoração chama tocarSom com o próprio tipo, uma vez só, também com movimento reduzido", () => { /* som.ts mockado */ });
it("folha abre como dialog, fecha com Escape e devolve o foco a quem abriu");
it("voltar do navegador fecha a folha e não sai da tela", () => { /* window.history.back() → onFechar chamado, location igual */ });
// instrucao-completa
it("mostra as 7 seções na ordem da §5.3, sem seção 'Quanto'", () => { /* textos dos h3 em ordem */ });
it("sem ajusteAparelho e sem nota, a seção não aparece");
it("nota da academia aparece como 'Na Academia 2: …' dentro de 'Ajuste do aparelho'");
it("item aberto mostra o quanto como etiqueta abaixo do nome e não como seção");
it("etiqueta com texto longo quebra linha, sem reticências");
// cronômetro do passo (contagem.test.ts puro + cronometro-passo.test.tsx)
it("contagem: iniciar(agora=0, 120) → restante 120000; pausar em 30000 e retomar em 90000 → restante em 100000 é 80000; nunca negativo");
it("formatarTempo: 120000 → '2:00'; 4001 → '0:05' (arredonda pra cima); 3600000 → '60:00'");
it("passo com espera mostra o botão '▶ 2:00' com aria-label 'Iniciar cronômetro de 2:00'; passo sem espera não mostra");
it("tocar inicia; mostra o tempo descendo; ⏸ pausa, ▶ retoma, ↺ zera de volta pra '▶ 2:00'");
it("no fim vibra [200, 100, 200] e chama tocarSom('descanso-fim') uma vez só, e não marca o item");
it("voltando do fundo (visibilitychange) depois do fim, mostra 'Pronto' e não vibra de novo se já vibrou; se passou mais de 10 s do fim, não vibra nem toca");
it("validarCatalogo: espera com passo fora do índice ou segundos fora de 5..3600 (ou não inteiro) dá erro em pt-BR");
it("evidenciaFraca mostra o selo 'evidência fraca'");
it("sem vídeo, não há player nem link");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- ui`. Esperado: os novos falham.

- [ ] **Step 3: Implementar** com `motion` (`AnimatePresence` pra entrada/saída), desligando as variantes quando `usaMovimentoReduzido()`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/ui novo/tests/ui
git commit -m "feat(novo): barra de progresso, comemorações (curta, média e grande), folha de baixo pra cima e instrução completa"
```

---

### Task 8: Início real — fase, meta, barra, chips e períodos persistentes

**Files:**
- Modify: `novo/src/telas/Inicio.tsx`, `novo/src/telas/ItemAberto.tsx`, `novo/src/App.tsx` (saem o `useState` dos feitos, `EstadoFeitos`, `useFeitos()` e o `context` do `<Outlet>`; ficam `<ProvedorDesfazer key={pathname}>`, `<BarraAbas>` e `<ScrollRestoration>`)
- Create: `novo/src/telas/inicio/Topo.tsx`, `novo/src/telas/inicio/Chips.tsx`, `novo/src/telas/inicio/CardPeriodo.tsx`
- Test: `novo/tests/telas/inicio.test.tsx`, `novo/tests/relogio.test.ts`; ajusta os da E1 que usam o feito em memória: `novo/tests/telas/casca.test.tsx`, `novo/tests/telas/navegacao.test.tsx` e `novo/tests/telas/polimento-e1.test.tsx` (banco limpo no `beforeEach`, `Date` fixo, `findBy*` porque o banco é assíncrono; "x de y" por período continua, "Livre hoje" sai)

**Interfaces:**
- Consumes: `useHoje`, `itensDoDia`, `varianteFimDeSemana`, `useAncoraFimDeSemana`, `trocarFimDeSemana`, `noiteLivre`, `rotuloPeriodo`, `dataDeISO`, `diasEntre`, `semanaISO` (Tasks 1, 6); `useMarcacoesDoDia`, `marcar`, `desmarcar`, `useEstado`, `gravarEstado`, `useContextoAvaliacao` (Task 5); `nivelAtual`, `progressoFase`, `linhaMeta` (Task 3); `<BarraProgresso>`, `<Comemoracao>`, `<InstrucaoCompleta>` (Task 7); `<ItemLinha>`, `<Toque>`, `useDesfazer()`, `COR_ATRIBUTO`, `<Icone>` (E1).
- Produces: o Início do mockup `visual-ac-v2.html` com dados reais. Os chips chamam `onAbrirAtributo(id)` e o topo chama `onAbrirFase()` — a Task 9 liga as folhas.

**Layout (de cima pra baixo, como no mockup):**
- Linha pequena em tijolo maiúsculo: `Fase {n} · semana {s}` — `n` = posição da fase + 1; `s` = `floor(diasEntre(faseDesde, hoje) / 7) + 1`.
- Título serifado: `Fase.nome`. Abaixo, `linhaMeta(fase, ctx)` e `<BarraProgresso valor={progressoFase} rotulo="Progresso da fase">` (escondida quando a fase não tem critério). O bloco inteiro é um `<Toque>` que abre a folha da fase.
- Chips: carrossel horizontal (`overflow-x: auto`, `scroll-snap`, sem barra de rolagem visível, sem estourar a largura da página), um por `Fase.atributos`, **sem borda lateral** (decisão da E1: vira meia-lua no card arredondado; o teste `polimento-e1` trava), `<Icone id="atributo:{id}">` (E1) na cor `COR_ATRIBUTO[cor]`, nome em cima e `Nv {n}` embaixo, cada um ≥ 44 px de altura, `aria-label="{nome}, nível {n}"`.
- No sábado e no domingo, antes dos cards: seletor de dois botões "Fim de semana A" / "Fim de semana B" (o ativo em vermelho); o ativo é `varianteFimDeSemana(semanaISO(hoje), ancora)`; tocar chama `trocarFimDeSemana(semanaISO(hoje), v)` (troca pontual, só esta semana). Enquanto a âncora carrega, os cards do fim de semana não aparecem (sem piscar A → B).
- Um card por período com item no dia, na ordem dos 4 períodos: cabeçalho `rotuloPeriodo` e `"{feitos} de {total}"`; `<ItemLinha>` por item. Período sem item no dia não aparece. Na sexta, o card "Antes de dormir" ganha no topo a faixa "Noite livre" (aparece mesmo se o período ficar sem item).
- Card com todos feitos: cabeçalho ganha o check verde-floresta e "feito".

**Marcar e comemorar:**
- `onMarcar(feito)` chama `marcar`/`desmarcar(item.id, hoje)` e, só ao marcar, `useDesfazer().avisar("{nome}: feito", () => desmarcar(...))` (texto e regra iguais aos da E1).
- **A comemoração de período nasce aqui, não de efeito:** se `feito` e o conjunto atual + este item cobre todos os itens do período, mostra `<Comemoracao tipo="periodo" texto="{rótulo do período} fechado">`.
- `ItemAberto` usa `useHoje`, `useMarcacoesDoDia`, `marcar`/`desmarcar`; o botão continua o `<Check aparencia="botao">` fixo da E1, **sem aviso** (o próprio botão vira "Desfazer"; decisão da E1). O "‹ voltar" mostra `rotuloPeriodo(item.periodo, hoje)` e mantém a regra da E1 (`navigate(-1)` com histórico, `replace` pra `/` aberto direto); o corpo é `<InstrucaoCompleta>` (sai o `Secao` local da E1).

- [ ] **Step 1: Escrever os testes** (`vi.useFakeTimers({ toFake: ["Date"] })`; banco limpo no `beforeEach`; quarta 16/12/2026 10:00 salvo indicação)

```ts
it("topo da partida", async () => {
  /* render Início */
  expect(await screen.findByText("Fase 1 · semana 1")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Fundação" })).toBeInTheDocument();
  expect(screen.getByText("Meta: cintura fina até 88 cm · hoje 102 cm")).toBeInTheDocument();
  expect(screen.getByRole("progressbar", { name: "Progresso da fase" })).toHaveAttribute("aria-valuenow", "0");
});
it("19 chips na fundação, o primeiro é 'Cintura, nível 1'");
it("quarta mostra os 4 cards de dia útil com 'x de y'");
it("marcar persiste: desmontar e montar de novo mantém o item marcado");
it("marcar o último item do período mostra a comemoração; abrir o app com o período já completo não mostra", async () => {
  /* grava todas as marcações de antes-trabalho direto no banco, renderiza: nenhum role=status com "fechado" */
  /* desmarca 1 pela UI, marca de novo: aparece "Antes do trabalho fechado" */
});
it("Desfazer do toast desmarca no banco");
it("sexta 18/12 mostra 'Noite livre' e não mostra 'Luz apagada'");
it("sábado 19/12 começa em A com 'Mesa de RPG'; tocar em 'Fim de semana B' troca pra 'Cozinhar a dois' e a escolha persiste");
it("sábado usa 'Manhã' e 'Tarde' nos cards");
it("/item/protetor: 'Marcar como feito' grava no banco, vira 'Desfazer' sem toast, e a lista do Início mostra marcado");
// relogio.test.ts
it("só rotina/data.ts lê o relógio", () => {
  /* varre novo/src/**\/*.{ts,tsx} exceto rotina/data.ts */
  expect(ofensores).toEqual([]); // regex: /Date\.now\(\)|new Date\(\s*\)/
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas relogio`. Esperado: os novos falham (o `relogio.test` aponta o `new Date()` da E1 no `Inicio.tsx`).

- [ ] **Step 3: Implementar** seguindo o layout acima. `faseAtual` e `faseDesde` vêm de `useEstado`; fase inexistente no catálogo (id renomeado) cai na primeira fase.

- [ ] **Step 4: Rodar, construir e ver passar**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.

- [ ] **Step 5: Commit**

```bash
git add novo/src novo/tests
git commit -m "feat(novo): Início real com fase, meta, barra, chips de nível e períodos salvos no aparelho"
```

---

### Task 9: Folhas de atributo e de fase — declarar, subir de nível, avançar de fase e comemorar

**Files:**
- Create: `novo/src/telas/inicio/FolhaAtributo.tsx`, `novo/src/telas/inicio/FolhaFase.tsx`, `novo/src/telas/inicio/LinhaCriterio.tsx`, `novo/src/rotina/useSubiuDeNivel.ts`, `novo/src/rotina/useConquistas.ts`
- Modify: `novo/src/telas/Inicio.tsx`
- Test: `novo/tests/telas/niveis.test.tsx`, `novo/tests/rotina/use-subiu.test.tsx`, `novo/tests/telas/conquistas.test.tsx`

**Interfaces:**
- Consumes: `<Folha>`, `<Comemoracao>`, `<BarraProgresso>` (Task 7); `declarar`, `desdeclarar`, `lerEstado`, `gravarEstado`, `useContextoAvaliacao` (Task 5); `nivelAtual`, `progressoCriterio`, `criterioCumprido`, `progressoFase`, `faseSeguinte` (Task 3); `useHoje` (Task 6); `useDesfazer()` (E1).
- Produces:
  - `useSubiuDeNivel(atributos: Atributo[], ctx: ContextoAvaliacao | undefined): { subiu: { atributo: Atributo; nivel: number } | null; visto(): void }` — compara `nivelAtual` com `estado` `nivel:<id>`: sem registro grava em silêncio (primeira abertura não comemora); maior → `subiu` e grava; menor → grava em silêncio. Um de cada vez, na ordem dos atributos.
  - `<LinhaCriterio criterio ctx hoje>` — usada nas duas folhas.
  - `useConquistas(c: Catalogo, faseAtual: Id, ctx: ContextoAvaliacao | undefined): { mostrar: { tipo: "fase" | "grande"; texto: string; subtexto: string } | null; comemorarFase(saiu: Fase, entrou: Fase): void; visto(): void }` em `novo/src/rotina/useConquistas.ts` — dono das chaves `comemorado:<conquista>`.

**Comportamento:**
- **Folha do atributo** (abre pelo chip): título = nome; "Nível {n} de {total}"; lista dos níveis com o atual destacado na cor do atributo; para cada nível acima do atual, os critérios em `<LinhaCriterio>`.
- **`<LinhaCriterio>`:**
  - calculado: descrição + `<BarraProgresso valor={progressoCriterio}>` + "calculado pelo app"; sem botão;
  - declarado não cumprido: descrição + botão "Já cumpri" (≥ 44 px). Tocar troca a linha por "Confirmar que já cumpriu: {descrição}?" com "Confirmar" e "Cancelar". Confirmar → `declarar(id, hoje)` + `avisar("Declarado", () => desdeclarar(id))`;
  - declarado cumprido: check verde-floresta + "declarado em {dd/mm}" + botão "Desfazer" (desdeclara direto).
- **Folha da fase** (abre pelo topo): critérios de saída em `<LinhaCriterio>`. Se `progressoFase === 1` e há `faseSeguinte`, botão "Avançar pra {próxima}" → confirmação "Avançar pra {próxima}? Os atributos e itens mudam." → grava `faseAtual` = próxima e `faseDesde` = hoje, com `avisar` que desfaz os dois.
- **Comemoração grande ("Você chegou lá"):** dispara quando `faseAtual === "preparacao"`, o `ctx` já carregou e `progressoFase(preparacao, ctx) === 1`, se `comemorado:chegou-la` não existe. Grava a chave **ao mostrar** (não ao fechar), então reabrir, recarregar ou desfazer e declarar de novo nunca repete. Subtexto: "Todos os critérios da Preparação cumpridos." Nada na tela cita o que vem depois; os textos passam pelo `expoe`.
- **Comemoração média (avançar de fase):** nasce do gesto "Confirmar" do avanço: `comemorarFase(saiu, entrou)` mostra `<Comemoracao tipo="fase" texto="{saiu.nome} concluída" subtexto="Começa {entrou.nome}">` se `comemorado:fase:<saiu.id>` não existe, e grava a chave. Desfazer o avanço não apaga a chave; avançar de novo não repete. Saindo da Preparação não há média: a grande já veio quando os critérios fecharam.
- **Prioridade:** uma comemoração por vez — grande > fase > nível; a de nível que estiver pendente espera a outra fechar.
- **Subir de nível:** quando `subiu` não é nulo, o Início mostra `<Comemoracao tipo="nivel" texto="{nome} subiu pro Nv {n}" cor={COR_ATRIBUTO}>` e o chip daquele atributo pulsa uma vez (escala 1 → 1,08 → 1, 300 ms; nada com movimento reduzido); `onFim` chama `visto()`.

- [ ] **Step 1: Escrever os testes**

```ts
it("tocar no chip Cintura abre a folha com 'Nível 1 de 5' e o critério do Nv 2 como calculado, sem botão");
it("'Já cumpri' só abre a confirmação; Cancelar não grava", async () => { /* folha Gingado → Já cumpri → Cancelar */ expect(await db.declaracoes.count()).toBe(0); });
it("Confirmar declara, sobe o chip pra 'Gingado, nível 2' e mostra a comemoração de nível", ...);
it("Desfazer do toast tira a declaração e o chip volta pro nível 1");
it("primeira abertura não comemora nível, mesmo com nível 2 já alcançado no banco", async () => {
  /* declaracao gingado-n2 gravada antes de renderizar, sem estado nivel:gingado */
  expect(screen.queryByText(/subiu pro Nv/)).toBeNull();
});
it("folha da fundação mostra os 3 critérios de saída, nenhum com 'Já cumpri', e não mostra 'Avançar'");
it("com todos os critérios de saída cumpridos, 'Avançar pra Adaptação' pede confirmação e muda o topo pra 'Fase 4 · semana 1'", async () => {
  /* grava faseAtual = "preparacao" (só critérios declarados), declara os 2 pela folha, toca Avançar → Confirmar */
});
it("Desfazer do avanço volta pra 'Fase 3' com a semana de antes");
it("avançar da Fundação mostra 'Fundação concluída' / 'Começa Construção' uma vez; desfazer e avançar de novo não repete");
it("declarar o último critério da Preparação mostra a grande 'Você chegou lá' e grava comemorado:chegou-la");
it("reabrir o app com a Preparação já cumprida e a chave gravada não mostra a grande de novo");
it("desfazer a declaração e declarar de novo não repete a grande");
it("avançar a partir da Preparação não mostra a média");
it("a grande e a média não citam o que vem depois: nenhum texto delas casa com EXPOE");
// use-subiu.test.tsx
it("sem registro grava em silêncio; maior comemora; menor grava em silêncio");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- niveis use-subiu`. Esperado: falha.

- [ ] **Step 3: Implementar** conforme o comportamento acima.

- [ ] **Step 4: Rodar, construir e ver passar**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.

- [ ] **Step 5: Commit**

```bash
git add novo/src novo/tests
git commit -m "feat(novo): níveis no Início — declarar com confirmação, subir de nível, avançar de fase e comemorações média e grande"
```

---

### Task 10: Polimento forte (obrigatório)

**Files:**
- Modify: o que a verificação apontar em `novo/src/telas/**` e `novo/src/ui/**`
- Test: `novo/tests/telas/polimento.test.tsx`

**Interfaces:**
- Consumes: tudo acima.
- Produces: nenhuma interface nova.

- [ ] **Step 1: Escrever os testes que travam o que dá pra travar em código**

```ts
it("todo botão, link e checkbox do Início e das folhas tem min-h-toque (token da E1)", () => { /* percorre getAllByRole("button"|"link"|"checkbox"), como o polimento-e1 */ });
it("rolando até o fim, o último check do Início fica acima do toast do Desfazer", () => { /* adiado da E1: hoje é só o pb-14 */ });
it("o carrossel de chips é a única coisa com overflow-x e a página não tem largura fixa > 320 px", () => { /* className do container: overflow-x-auto; nenhum w-[NNNpx] com NNN > 320 no Início */ });
it("com movimento reduzido, marcar o último item mostra a comemoração sem transform e o chip não pulsa");
it("com movimento reduzido, a grande aparece estática e o botão 'Continuar' tem 44 px");
it("o primeiro toque no check marca (sem precisar de foco antes): um único click após o render já grava no banco");
```

- [ ] **Step 2: Rodar e corrigir até passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 3: Verificação visual em 360×740 e 320×640**

Run: `npm run dev:novo` e abrir com a skill `run` (ou o navegador) nas duas larguras. Ver a quarta, a sexta e o sábado sobrescrevendo `Date` pelo console do DevTools antes de carregar (não existe parâmetro de data na URL, e não é pra criar um). Conferir e anotar:
- nada estoura na horizontal; os chips rolam de lado e não arrastam a página;
- "Fase 1 · semana 1", a meta e a barra cabem sem quebrar feio em 320 px (a meta pode quebrar em 2 linhas, nunca cortar);
- check responde no **primeiro** toque, afunda, estala, vibra e toca o som curto; a linha fora do check abre o item e não marca;
- sons no celular (prévia via `vite --host`): fechar um período, subir de nível, avançar de fase e a grande soam distintos, agradáveis e baixos; o som do check não embola com o da comemoração; com a preferência desligada (pelo console, `definirPreferenciaSom({ ligado: false, volume: 0.6 })`), nada toca;
- marcar o último item do período: comemoração curta, não cobre a barra de abas nem o toast "Desfazer", e dá pra continuar tocando durante ela;
- declarar um critério: folha abre de baixo, confirmação clara, chip sobe com destaque;
- avançar de fase (média) e a grande (forçar o estado pelo console): a grande cobre a tela inteira em 320×640 sem rolar, o título cabe sem cortar, o confete não trava o toque em "Continuar", e com movimento reduzido fica a versão parada, bonita e legível;
- folha não fica atrás da barra de abas e rola por dentro em 320×640;
- com `prefers-reduced-motion: reduce` (DevTools → Rendering): nada anima, tudo continua aparecendo;
- seletor A/B no sábado cabe em 320 px;
- adiados da E1: o toast não cobre o último item (o `pb-14` do Início basta?) e o teste de polimento da E1 que usa laço como `if` vira asserção direta.

- [ ] **Step 4: Rodar tudo**

Run: `npm run test:novo && npm test && npm run build && npm run build:novo`. Esperado: tudo passa; o app antigo não mudou.

- [ ] **Step 5: Commit**

```bash
git add novo
git commit -m "fix(novo): polimento do Início em 360 e 320 px, primeiro toque e movimento reduzido"
```

(No corpo do commit: o que foi conferido em cada largura e dia.)

---

## Depois desta entrega

- Seguir a regra de processo do contrato: comparar o construído com o contrato e com os planos E3–E7 e registrar no "Registro de mudanças".
- **Mostrar pra ela** a prévia (push só com o ok dela). Pedir aprovação, em especial: os nomes visíveis neutros ("Mobilidade avançada", "Gingado", "Trabalho", "Consultas", fases "Preparação", "Adaptação", "Forma", "Manutenção"), o sábado 19/12 como primeiro "A", a rotina de sono só nas vésperas de dia útil e as comemorações média e grande (mostrar as duas, com e sem movimento reduzido). Já aprovados por ela em 2026-12-16: o nível 1 "Partida" e o nível que cai quando a medida volta.
- **A E3 usa daqui:** `melhorKg` (critério `carga-relativa`), `<Folha>`, `<InstrucaoCompleta>`, `agoraMs`; preenche `cargas` e `treinosPorSemana`; valida `carga-relativa.exercicio` (inclusive dentro de `qualquer`) contra `Catalogo.exercicios` (o critério usa `hip-thrust-maquina` e `hip-thrust`); troca o item `academia` pelos 5 itens de treino.
- **A E4 usa daqui:** `useHoje`, `<Folha>`; sobrepõe `ultimaMedicao()` à `PARTIDA` em `contextoAvaliacao`.

---

Consolidado no contrato em 2026-12-16.
