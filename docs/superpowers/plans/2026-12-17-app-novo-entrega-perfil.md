# App novo — Entrega Perfil: motor separado do perfil — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tudo que é dela (conteúdo, metas, regras do objetivo, academias, medidas, fase inicial, discrição, cores, nome, ícones) passa a morar em `novo/src/perfil/`, o motor lê isso só por `@perfil`, um teste de fronteira prova que nada dela ficou no motor, e para ela nada muda.

**Architecture:**
- **O tipo é do motor, os dados são do perfil.** `Perfil` mora em `novo/src/catalogo/perfil.ts`. Cada pasta de perfil (a dela em `novo/src/perfil/`, a de exemplo em `novo/tests/exemplo/`) exporta pelo `index` exatamente: o objeto `PERFIL: Perfil` e os tipos `Academia`, `Grupo`, `IdMedida`, `Cor`, derivados de listas `as const` do próprio perfil (`(typeof ACADEMIAS)[number]` etc.). `catalogo/tipos.ts` reexporta esses quatro tipos por `import type` de `@perfil`, então o resto do motor continua importando tipos de `catalogo/tipos` e a checagem de tipo continua exata. O ciclo de tipos (perfil → `catalogo/tipos` → `@perfil`) é só de tipo e some na compilação; ciclo de valor não existe.
- **Dois perfis, dois mundos de teste.** O Vitest ganha dois projetos: `perfil` (alias `@perfil` → `novo/src/perfil/index.ts`, roda `novo/tests/perfil/**`) e `motor` (alias `@perfil` → `novo/tests/exemplo/perfil.ts`, roda o resto). Há dois `tsconfig`: `tsconfig.novo.json` (perfil dela) e `tsconfig.novo-motor.json` (perfil de exemplo, sem `novo/src/perfil`). O motor compila e passa nos testes com os dois perfis: é isso que prova que ele é copiável.
- **Marca no build.** `novo/src/perfil/marca.ts` (sem import de valor) é a segunda porta, só para arquivos de build: `tailwind.config.ts`, `vite.config.ts` (manifesto, `index.html` por `transformIndexHtml`, `publicDir`) e `scripts/gerar-icones.mjs` leem dele quando o app é gerado. O CSS, o HTML e o manifesto gerados ficam byte a byte iguais aos de hoje.

**Tech Stack:** React 18, TypeScript 5.6, Vite 5, Tailwind 3, Dexie 4, Vitest 4 (`test.projects`), happy-dom, Testing Library, fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-17-perfil-separado-design.md` (inclusive "Decisões técnicas"). **Contrato:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (a Task 11 muda o contrato). **Estilo:** igual ao `2026-12-16-app-novo-entrega-3-treino.md`.

**Pré-requisito:** E1–E3 concluídas em `feat/app-novo`. Outro agente está mexendo em `novo/src/objetivo/evitar.ts`, `novo/src/objetivo/metas.ts` e no conteúdo de exercícios (regex da guarda, glúteo máximo/médio). Antes da Task 1: `git status --short novo/` limpo e o trabalho dele commitado. Esses arquivos **mudam de lugar inteiros** (`git mv`); aqui só se mexe nas linhas de `import`.

**Decisões do controlador sobre as lacunas que o autor do plano apontou (2026-12-17):**
- **Períodos do dia são do perfil.** A lista `Periodo` e os rótulos ("antes do trabalho" etc.) refletem o dia dela; vão pra `perfil/` como `PERIODOS as const`, e `Periodo` vira tipo derivado do perfil, igual a `Academia` (Task 2), lido pelo motor só via `PERFIL` (Task 3). O perfil de exemplo traz períodos próprios.
- **O texto "Você chegou lá" é do perfil** (copy dela); os ícones das abas (`aba:*`) são do motor.
- **"sono" ser palavra do motor e id dela** fica como está (risco aceito; a revisão manual cobre).
- **O perfil de exemplo copiar a forma do Inferior A** (quantidade de blocos, séries, reps) é aceito: é estrutura, não dado pessoal.
- O trabalho do outro agente já foi commitado (9ef90f4); tirar o "antes" do build a partir do HEAD atual.

## Global Constraints

- Para ela nada muda: mesmas telas, mesmo comportamento, mesmos ids, mesmo banco (spec, "Metas" e "Anti-metas").
- Nenhuma versão nova do Dexie, nenhuma migração, nenhuma chave de `estado` renomeada (`faseAtual`, `faseDesde`, `academia`, `variante:<academia>:<id>` …). Só o **valor padrão** passa a vir do perfil (`PERFIL.faseInicial`, `PERFIL.academias.padrao`).
- Repositório público: nada pessoal novo em `novo/src` nem em `novo/tests`. O perfil de exemplo não traz nome de fase, nome de academia, número de meta nem texto dela.
- O motor (tudo em `novo/src` fora de `perfil/`, e os testes fora de `novo/tests/perfil/`) importa de `@perfil` só `PERFIL`, `Academia`, `Grupo`, `IdMedida`, `Cor`. Arquivo de build lê só `novo/src/perfil/marca.ts`. Ninguém fora de `perfil/` importa outro arquivo de dentro dele.
- Números-alvo só em `novo/src/perfil/objetivo/metas.ts`. Relógio só em `novo/src/rotina/data.ts`. Hex só em `novo/src/perfil/marca.ts` (e no `novo/tests/exemplo/marca.ts`). Alvo de toque com `min-h-toque` (44 px).
- Copy em pt-BR com acentuação correta. Rosa nunca (vira teste do perfil na Task 4).
- Arquivos "em movimento" (`evitar.ts`, `metas.ts`, `conteudo/exercicios-*.ts`, `conteudo/treinos.ts`, `GRUPOS`): `git mv` e troca de caminho de import; o conteúdo não é reescrito.
- Toda task termina verde: `npm run test:novo`, `npx tsc -p tsconfig.novo.json --noEmit` (e, da Task 6 em diante, `npx tsc -p tsconfig.novo-motor.json --noEmit`), `npm test` (app antigo) e `npm run build:novo`.
- Commits com caminhos explícitos e mensagem terminando em `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca `git push`.

## Review Focus

1. **Banco do celular dela, com ou sem registro de fase e academia.** Esperado: com `faseAtual = "construcao"` gravado, continua na Construção; sem registro, abre na Fundação e na Academia 1, como hoje; academia gravada inválida cai na Academia 1. Teste na Task 3 (`tests/dados/academia.test.ts`, sem id dela) e na Task 5 (`tests/perfil/telas.test.tsx`).
2. **Alias apontando pro perfil errado** (build com o de exemplo, ou o projeto `motor` rodando com o dela). Esperado: o app gerado tem "Fundação" e não tem "Etapa um"; o projeto `motor` vê `PERFIL.faseInicial === "etapa-um"`. Teste na Task 6 (`tests/exemplo/alias.test.ts`) e grep no `dist` na Task 10.
3. **Perfil incoerente** (fase inicial ou fase da grande que não existe, academia padrão fora da lista, data da partida inválida, atributo sem ícone). Esperado: `validarPerfil` devolve erro legível em pt-BR e o deploy para no `test:novo`. Teste na Task 2 e na Task 4 (`tests/catalogo/validar-perfil.test.ts`).
4. **Primeira pintura e ícone instalado.** Esperado: a cor de fundo da primeira tela, o `theme-color`, o título, o nome do manifesto e os PNGs são os mesmos de antes (nada injetado em tempo de execução). Teste na Task 4 (`tests/perfil/marca.test.ts`) e comparação do build na Task 10.
5. **Furo na fronteira** (chave sem aspas `{ abdutora: … }`, segmento `"nivel:gingado"`, acesso `ctx.medidas.peso`, rota `"/treino/inferior-a"`, comentário com "Academia 1"). Esperado: o teste de fronteira acusa todos; frase com espaço e caminho de import não acusam. Teste na Task 3 (auto-testes do `varredura.ts`).

---

### Task 1: Pasta do perfil, alias `@perfil` e mudança dos arquivos

**Files:**
- Create: `novo/src/catalogo/perfil.ts` (o tipo), `novo/src/perfil/index.ts`, `novo/tests/perfil/perfil.test.ts`
- Move (`git mv`): `novo/src/catalogo/conteudo/` → `novo/src/perfil/conteudo/`; `novo/src/catalogo/conteudo.ts` → `novo/src/perfil/conteudo.ts`; `novo/src/objetivo/metas.ts` → `novo/src/perfil/objetivo/metas.ts`; `novo/src/objetivo/evitar.ts` → `novo/src/perfil/objetivo/evitar.ts`; `novo/src/catalogo/discricao.ts` → `novo/src/perfil/discricao.ts`
- Modify: `novo/vite.config.ts` (`resolve.alias`), `tsconfig.novo.json` (`paths`), `novo/src/catalogo/index.ts`, `novo/src/catalogo/validar.ts`, `novo/src/dados/contexto.ts`, `novo/src/rotina/niveis.ts`, `novo/src/rotina/useDia.ts`, e todo teste que importa `@/objetivo/*`, `@/catalogo/discricao` ou `../../src/objetivo/*`

**Interfaces:**
- Produces (`novo/src/catalogo/perfil.ts`, primeira forma; as Tasks 2 e 4 acrescentam campos):

```ts
import type { Catalogo, Id, IdMedida } from "./tipos";
export interface Perfil {
  catalogo: Catalogo;
  partida: { data: string /* AAAA-MM-DD */; medidas: Readonly<Record<IdMedida, number>> };
  expoe(texto: string): boolean;
  contrariaObjetivo(e: { id: Id; nome: string }): string[];
}
```

- Produces (`novo/src/perfil/index.ts`): `export const PERFIL: Perfil = { catalogo: CONTEUDO, partida: PARTIDA, expoe, contrariaObjetivo }`; e, **só para os testes do perfil**, `export * from "./objetivo/metas"`, `export { EVITAR_NO_TREINO, contrariaObjetivo, type Evitar } from "./objetivo/evitar"`, `export { EXPOE, expoe } from "./discricao"`.
- Produces (motor): `CATALOGO = PERFIL.catalogo` e `expoe(texto) = PERFIL.expoe(texto)` em `catalogo/index.ts` (o `EXPOE` deixa de sair daqui); `validar.ts`, `contexto.ts`, `niveis.ts` e `useDia.ts` leem `PERFIL.contrariaObjetivo`, `PERFIL.expoe` e `PERFIL.partida`.

- [ ] **Step 1: Tirar a foto "antes"**

Com a árvore limpa, gerar o build e guardar o que a Task 10 compara:

```bash
npm run build:novo
mkdir -p node_modules/.tmp/perfil-antes
cp dist/novo/manifest.webmanifest dist/novo/index.html node_modules/.tmp/perfil-antes/
cat dist/novo/assets/*.css > node_modules/.tmp/perfil-antes/app.css
git rev-parse HEAD > node_modules/.tmp/perfil-antes/HEAD
```

Criar `novo/tests/zz-foto.test.ts` (**nunca commitado**) que grava `node_modules/.tmp/perfil-antes/dados.json` com `JSON.stringify({ CATALOGO, PARTIDA, NOME_ACADEMIA, ICONES, TEMA, COR_ATRIBUTO, EXPOE: EXPOE.source, GRUPOS }, null, 1)` (imports dos lugares de hoje), rodar `npm run test:novo -- novo/tests/zz-foto.test.ts` e apagar o arquivo. Se o outro agente commitar em `novo/` antes do fim da Task 1, refazer este passo no HEAD novo.

- [ ] **Step 2: Escrever o teste que falha**

`novo/tests/perfil/perfil.test.ts`:

```ts
import { PERFIL, PARTIDA, EXPOE } from "@perfil";
import { CATALOGO, expoe } from "@/catalogo";
it("o motor lê o catálogo e a partida do perfil", () => {
  expect(CATALOGO).toBe(PERFIL.catalogo);
  expect(PERFIL.partida).toBe(PARTIDA);
  expect(expoe("Preparação TH")).toBe(true);
  expect(EXPOE.test("Fundação")).toBe(false);
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/perfil/perfil.test.ts`
Expected: FAIL — `Failed to resolve import "@perfil"`.

- [ ] **Step 4: Mover os arquivos e ligar o alias**

`git mv` dos cinco caminhos da lista. Dentro do perfil, só imports: `../tipos` e `./tipos` → `@/catalogo/tipos`; `../../objetivo/metas` → `../objetivo/metas`. `metas.ts` e `evitar.ts` ficam intocados. Alias: em `vite.config.ts`, `resolve.alias = { "@perfil": path.resolve(aqui, "src/perfil/index.ts"), "@": path.resolve(aqui, "src") }` (a chave `"@"` não casa `@perfil`: o plugin de alias só casa `@` seguido de `/`); em `tsconfig.novo.json`, `"paths": { "@/*": ["novo/src/*"], "@perfil": ["novo/src/perfil/index.ts"] }`. Motor: os cinco arquivos da lista passam a ler de `PERFIL`. Testes: trocar `@/objetivo/metas`, `@/objetivo/evitar`, `@/catalogo/discricao` e `../../src/objetivo/metas` por `@perfil` (inclusive o `await import(...)` dentro do `vi.mock` de `telas/conquistas.test.tsx`). `novo/src/objetivo/` deixa de existir.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS.

- [ ] **Step 6: Conferir que o catálogo é o mesmo**

Recriar o `zz-foto.test.ts` lendo de `PERFIL` (`CATALOGO: PERFIL.catalogo`, `PARTIDA: PERFIL.partida`, `EXPOE` de `@perfil`; as demais chaves dos lugares de hoje), gravar `node_modules/.tmp/perfil-antes/depois.json`, apagar o arquivo de teste.
Run: `git diff --no-index --stat node_modules/.tmp/perfil-antes/dados.json node_modules/.tmp/perfil-antes/depois.json`
Expected: nenhuma diferença. `git status --short` mostra os cinco como `R` (renomeados).

- [ ] **Step 7: Commit**

```bash
git add -- novo/src/perfil novo/src/catalogo novo/src/objetivo novo/src/dados/contexto.ts novo/src/rotina/niveis.ts novo/src/rotina/useDia.ts novo/vite.config.ts tsconfig.novo.json novo/tests
git commit -m "refactor(novo): perfil numa pasta só, lido por @perfil

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Vocabulário do perfil e validador genérico

**Files:**
- Create: `novo/src/perfil/vocabulario.ts`, `novo/tests/perfil/vocabulario.test.ts`, `novo/tests/catalogo/validar-perfil.test.ts`
- Modify: `novo/src/catalogo/perfil.ts`, `novo/src/perfil/index.ts`, `novo/src/catalogo/tipos.ts` (sai `GRUPOS` e as uniões `Academia`/`Grupo`/`IdMedida`), `novo/src/catalogo/validar.ts`, `novo/src/catalogo/index.ts`

**Interfaces:**
- Consumes: `Perfil`, `PERFIL` (Task 1).
- Produces (`perfil/vocabulario.ts`, sem nenhum import; valores copiados de onde estão hoje): `ACADEMIAS = ["academia-1", "academia-2"] as const`, `NOMES_ACADEMIA = { academia-1: "Academia 1", academia-2: "Academia 2" }`, `ACADEMIA_PADRAO = "academia-1"`, `GRUPOS` (a lista `as const` de `catalogo/tipos.ts` no HEAD, sem mudar), `MEDIDAS = ["peso", "pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"] as const`, `UNIDADE_MEDIDA` (`peso: "kg"`, as outras `"cm"`), `MEDIDA_PESO_CORPORAL = "peso"`, `FASE_INICIAL = "fundacao"`, `FASE_DA_GRANDE = "preparacao"`.
- Produces (`perfil/index.ts`): `export type Academia = (typeof ACADEMIAS)[number]`, `Grupo`, `IdMedida` do mesmo jeito; `PERFIL` ganha os campos abaixo.
- Produces (`catalogo/perfil.ts`), acréscimos:

```ts
academias: { ids: readonly Academia[]; nomes: Readonly<Record<Academia, string>>; padrao: Academia };
grupos: readonly Grupo[];
medidas: { ids: readonly IdMedida[]; unidade: Readonly<Record<IdMedida, "kg" | "cm">>; pesoCorporal: IdMedida };
faseInicial: Id;
faseDaGrande: Id; // a fase cujo fechamento dispara "Você chegou lá"
```

- Produces (`catalogo/tipos.ts`): `import type { Academia, Grupo, IdMedida } from "@perfil"; export type { Academia, Grupo, IdMedida };` (o `Cor` ainda é a união local até a Task 4).
- Produces (`catalogo/validar.ts`): `export type RegrasDoCatalogo = Pick<Perfil, "academias" | "grupos" | "expoe" | "contrariaObjetivo">`; `validarCatalogo(c: Catalogo, regras: RegrasDoCatalogo = PERFIL): string[]` (o laço de academias usa `regras.academias.ids`, grupo desconhecido usa `regras.grupos`, nomes usam `regras.expoe`, objetivo usa `regras.contrariaObjetivo`); `validarPerfil(p: Perfil): string[]` = `validarCatalogo(p.catalogo, p)` mais as checagens do perfil. `catalogo/index.ts` reexporta os dois.

- [ ] **Step 1: Escrever os testes que falham**

`novo/tests/perfil/vocabulario.test.ts` fixa que os tipos não mudaram (o `expectTypeOf` vale no `tsc`):

```ts
import { PERFIL, type Academia, type IdMedida, type Grupo } from "@perfil";
it("academias, medidas e grupos são os de antes", () => {
  expectTypeOf<Academia>().toEqualTypeOf<"academia-1" | "academia-2">();
  expectTypeOf<IdMedida>().toEqualTypeOf<"peso" | "pescoco" | "ombro" | "busto" | "sobBusto" | "cinturaFina" | "cinturaUmbigo" | "quadril" | "coxaE" | "coxaD" | "bracoE" | "bracoD">();
  expectTypeOf<Grupo>().toEqualTypeOf<(typeof PERFIL.grupos)[number]>();
  expect(PERFIL.grupos).toEqual([/* a lista GRUPOS de catalogo/tipos.ts no HEAD, copiada literal */]);
  expect(PERFIL.academias).toEqual({ ids: ["academia-1", "academia-2"], nomes: { academia-1: "Academia 1", academia-2: "Academia 2" }, padrao: "academia-1" });
  expect([PERFIL.faseInicial, PERFIL.faseDaGrande, PERFIL.medidas.pesoCorporal]).toEqual(["fundacao", "preparacao", "peso"]);
});
```

`novo/tests/catalogo/validar-perfil.test.ts`, **sem nenhum id do perfil** (vai rodar com o perfil de exemplo na Task 6): `validarPerfil(PERFIL)` é `[]`; `{ ...PERFIL, faseInicial: "nao-existe" }` → contém `Perfil: fase inicial "nao-existe" não existe`; `faseDaGrande: "nao-existe"` → `Perfil: fase da grande "nao-existe" não existe`; `academias: { ...PERFIL.academias, padrao: "nao-existe" as Academia }` → `Perfil: academia padrão "nao-existe" fora da lista`; `partida: { ...PERFIL.partida, data: "17/12/2026" }` → `Perfil: data da partida inválida ("17/12/2026")`; `grupos: []` → `Perfil: sem grupos`; `medidas: { ...PERFIL.medidas, unidade: { ...PERFIL.medidas.unidade, [PERFIL.medidas.pesoCorporal]: "cm" } }` → `Perfil: a medida de peso do corpo precisa ser em kg`; e `validarCatalogo(c, { ...PERFIL, grupos: [] })` acusa `grupo "<g>" desconhecido` para o primeiro exercício.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/perfil/vocabulario.test.ts novo/tests/catalogo/validar-perfil.test.ts`
Expected: FAIL — `PERFIL.grupos` indefinido e `validarPerfil` não exportado.

- [ ] **Step 3: Implementar**

`vocabulario.ts`, os campos novos de `Perfil` e `PERFIL`, os tipos derivados, `RegrasDoCatalogo`, o parâmetro `regras` e `validarPerfil` (mensagens exatamente as do Step 1). Some de `validar.ts` a constante `ACADEMIAS` e o `import` de `GRUPOS`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS (os testes atuais de validação passam sem mudança: o padrão de `regras` é o perfil dela).

- [ ] **Step 5: Commit**

```bash
git add -- novo/src/perfil/vocabulario.ts novo/src/perfil/index.ts novo/src/catalogo/perfil.ts novo/src/catalogo/tipos.ts novo/src/catalogo/validar.ts novo/src/catalogo/index.ts novo/tests/perfil/vocabulario.test.ts novo/tests/catalogo/validar-perfil.test.ts
git commit -m "refactor(novo): academias, grupos e medidas vêm do perfil; validador genérico

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: O motor lê só `PERFIL` — e o teste de fronteira do código

**Files:**
- Create: `novo/tests/perfil/varredura.ts`, `novo/tests/perfil/fronteira.test.ts`, `novo/tests/dados/academia.test.ts`
- Modify: `novo/src/dados/academia.ts`, `novo/src/telas/Sessao.tsx`, `novo/src/treino/useSessao.ts`, `novo/src/rotina/useDia.ts`, `novo/src/rotina/useConquistas.ts`, `novo/src/rotina/niveis.ts`, e os comentários do motor que o teste acusar

**Interfaces:**
- Consumes: `PERFIL.academias`, `PERFIL.faseInicial`, `PERFIL.faseDaGrande`, `PERFIL.medidas` (Task 2).
- Produces (motor, assinaturas iguais): `NOME_ACADEMIA = PERFIL.academias.nomes`; `lerAcademia()` cai em `PERFIL.academias.padrao` sem registro ou com valor fora de `PERFIL.academias.ids`; `Sessao.tsx` usa `PERFIL.academias.ids`; `useSessao` usa `PERFIL.academias.padrao` no lugar de `"academia-1"`; `useDia` usa `useEstadoOuCarregando<string>("faseAtual", PERFIL.faseInicial)`; `useConquistas` usa `PERFIL.faseDaGrande`; `niveis.ts` usa `ctx.medidas[PERFIL.medidas.pesoCorporal]` na `carga-relativa` e `PERFIL.medidas.unidade[medida]` na `linhaMeta`.
- Produces (`novo/tests/perfil/varredura.ts`, usado aqui e nas Tasks 4–9):

```ts
export const RAIZ: string; // raiz do repositório
export function arquivosDoMotor(): string[];                        // novo/src/**/*.{ts,tsx} fora de novo/src/perfil/
export function arquivosDeTesteDoMotor(legado: readonly string[]): string[]; // novo/tests/**/*.{ts,tsx} fora de novo/tests/perfil/ e dos prefixos de `legado`
export function importsProibidos(texto: string): string[];          // especificadores que apontam pra dentro do perfil e nomes de "@perfil" fora da lista
export function idsCitados(texto: string, ids: ReadonlySet<string>): string[];
export function nomesCitados(texto: string, nomes: readonly string[]): string[];
export function idsDoPerfil(p: Perfil): Set<string>;
export const VOCABULARIO_DO_MOTOR: ReadonlySet<string>;
```

- [ ] **Step 1: Escrever os testes que falham**

`novo/tests/perfil/fronteira.test.ts`, primeiro os auto-testes da varredura (com ids de mentira, `new Set(["academia-1", "gingado", "abdutora", "peso", "inferior-a", "cobre", "academia"])`):

```ts
expect(idsCitados('const a = "academia-1";', S)).toEqual(["academia-1"]);
expect(idsCitados('lerEstado("nivel:gingado")', S)).toEqual(["gingado"]);
expect(idsCitados("const v = { abdutora: 1 };", S)).toEqual(["abdutora"]);
expect(idsCitados("const k = ctx.medidas.peso;", S)).toEqual(["peso"]);
expect(idsCitados('navigate("/treino/inferior-a")', S)).toEqual(["inferior-a"]);
expect(idsCitados('const t = "Treino na academia-1 hoje";', S)).toEqual([]);   // frase com espaço
expect(idsCitados('import { x } from "../cobre/y";', S)).toEqual([]);         // caminho de import
expect(idsCitados("// a onda é cobre", S)).toEqual([]);                        // comentário
expect(idsCitados('gravarEstado("academia", a)', S)).toEqual([]);            // vocabulário do motor
expect(nomesCitados("// nada de Academia 1 aqui", ["Academia 1"])).toEqual(["Academia 1"]);
expect(importsProibidos('import { X } from "../perfil/conteudo";')).toHaveLength(1);
expect(importsProibidos('import { PERFIL, METAS_FASE } from "@perfil";')).toEqual(['"@perfil": METAS_FASE']);
```

Depois, os dois testes de verdade: "nenhum arquivo do motor importa de dentro do perfil" (`importsProibidos` vazio em todo `arquivosDoMotor()`) e "nenhum arquivo do motor cita id, nome de fase ou nome de academia do perfil" (`idsCitados(texto, idsDoPerfil(PERFIL))` e `nomesCitados(texto, [...fases.map(f => f.nome), ...Object.values(PERFIL.academias.nomes)])` vazios, mensagem `<arquivo>: <id>`).

`novo/tests/dados/academia.test.ts` (sem id do perfil): sem registro, `lerAcademia()` é `PERFIL.academias.padrao`; com `gravarEstado("academia", "nao-existe")`, também; com `PERFIL.academias.ids[1]` gravado, devolve esse.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/perfil/fronteira.test.ts novo/tests/dados/academia.test.ts`
Expected: FAIL — `varredura.ts` não existe; depois de criada, o teste do motor acusa ao menos `src/rotina/useDia.ts: fundacao`, `src/rotina/useConquistas.ts: preparacao`, `src/dados/academia.ts: academia-1`, `src/treino/useSessao.ts: academia-1`, `src/rotina/niveis.ts: peso` e nomes em comentário ("Fundação", "Preparação", "Academia 1").

- [ ] **Step 3: Implementar `varredura.ts`**

`idsDoPerfil` junta ids de fases, critérios (saída e níveis), atributos, itens, chaves de `instrucoes`, exercícios, treinos, academias, grupos e medidas. `VOCABULARIO_DO_MOTOR` são as chaves e prefixos de `estado` do contrato (`faseAtual`, `faseDesde`, `nivel`, `comemorado`, `fase`, `chegou-la`, `fimDeSemana`, `referenciaA`, `troca`, `academia`, `variante`, `som`, `ligado`, `volume`, `diaDeMedir`, `ultimoBackupEm`, `semente`, `medidas`, `adiamento`, `medir`, `sono`, `inicioRampa`, `limpezaAntigo`), as tabelas do Dexie, os 4 `Periodo`, os `alvo.tipo` (`treino`, `medir`, `refeicao`, `sono`, `posicao`, `tom`), os `RegraCalculada.tipo` e os segmentos de rota (`item`, `exercicio`, `lista`, `progresso`, `ajustes`, `compras`, `inicio`); id nesse conjunto não é acusado. `idsCitados`, nesta ordem:

```ts
// 1. tira as linhas de import/export … from "…" e os comentários (/* … */ e // até o fim da linha, fora de string)
// 2. literais de string e de template cujo conteúdo não tem espaço nem maiúscula: quebra em /[^a-z0-9-]+/ e confere cada pedaço
// 3. chave de objeto sem aspas: /(?<![\w.$-])([a-z][A-Za-z0-9]*)\s*:(?!:)/
// 4. acesso a propriedade: /(?<!\.)\.([a-z][A-Za-z0-9]*)\b/
// devolve os ids (sem repetir, na ordem em que aparecem) que estão em `ids` e não estão em VOCABULARIO_DO_MOTOR
```

`nomesCitados` procura cada nome como palavra inteira (com acento), diferenciando maiúscula, no texto **com** comentários. `importsProibidos` acusa especificador que contém `/perfil/`, termina em `/perfil` ou começa com `@perfil/`, e nome importado de `"@perfil"` fora de `PERFIL`, `Academia`, `Grupo`, `IdMedida`, `Cor` (formato `"@perfil": <nome>`).

- [ ] **Step 4: Implementar a leitura pelo `PERFIL` e limpar o motor**

Os seis arquivos da lista, como em "Produces". Reescrever os comentários acusados sem o nome dela (ex.: `useDia.ts` "nada de nome de fase ou variante que vira outra coisa"; `academia.ts` "a academia padrão do perfil sem registro ou com valor inválido").

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS.

- [ ] **Step 6: Commit**

```bash
git add -- novo/tests/perfil/varredura.ts novo/tests/perfil/fronteira.test.ts novo/tests/dados/academia.test.ts novo/src/dados/academia.ts novo/src/telas/Sessao.tsx novo/src/treino/useSessao.ts novo/src/rotina/useDia.ts novo/src/rotina/useConquistas.ts novo/src/rotina/niveis.ts
git commit -m "refactor(novo): motor lê academia, fase inicial, grande e medidas do perfil; teste de fronteira

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Somar ao `git add` os arquivos do motor cujo comentário foi reescrito, um por um.)

---

### Task 4: Marca no build — cores, nome, manifesto e ícones

**Files:**
- Create: `novo/src/perfil/marca.ts`, `novo/src/perfil/icones.ts`, `novo/src/ui/medidas.ts`, `novo/tests/perfil/marca.test.ts`, `novo/tests/perfil/icones.test.tsx`
- Move (`git mv`): `novo/public/` → `novo/src/perfil/publico/`
- Modify: `novo/src/catalogo/perfil.ts`, `novo/src/perfil/index.ts`, `novo/src/catalogo/tipos.ts` (`Cor`), `novo/src/catalogo/validar.ts` (`validarPerfil`), `novo/src/ui/tema.ts`, `novo/src/ui/particulas.ts`, `novo/src/ui/icones.tsx`, `novo/tailwind.config.ts`, `novo/src/index.css`, `novo/index.html`, `novo/vite.config.ts`, `novo/scripts/gerar-icones.mjs`, `.gitignore`, `novo/tests/config.test.ts`, `novo/tests/ui/icones.test.tsx`, `novo/tests/ui/ajuda.ts`, `novo/tests/telas/polimento.test.tsx`, `novo/tests/perfil/varredura.ts`, `novo/tests/perfil/fronteira.test.ts`, `novo/tests/catalogo/validar-perfil.test.ts`

**Interfaces:**
- Produces (`catalogo/perfil.ts`):

```ts
export interface CoresTema { creme: string; card: string; acao: string; concluido: string; concluidoFundo: string; texto: string; textoSecundario: string; trilho: string; divisoria: string }
export interface Marca {
  nome: string;      // name e short_name do manifesto ("Treino prévia" até a E7)
  titulo: string;    // <title> do index.html ("Treino")
  descricao: string; // description do manifesto
  cores: CoresTema;
  coresAtributo: Readonly<Record<string, string>>; // as chaves são o tipo Cor do perfil
  festa: { cores: readonly string[]; onda: string };
  fontes: { titulo: readonly string[]; corpo: readonly string[] };
}
// Perfil ganha:
marca: Marca;
icones: Readonly<Record<string, string>>; // "atributo:<id>" → miolo do SVG 24×24 (sem a tag <svg>)
```

- Produces (`perfil/marca.ts`): `export const MARCA = { … } as const satisfies Marca`, só com `import type { Marca } from "../catalogo/perfil"`; valores copiados: os 9 de `TEMA.cores`, os 7 de `COR_ATRIBUTO`, `TEMA.fontes`, `nome: "Treino prévia"`, `titulo: "Treino"`, `descricao: "App pessoal de treino e rotina"`, `festa: { cores: [acao, concluido, cobre], onda: cobre }`. `perfil/index.ts`: `export type Cor = keyof typeof MARCA.coresAtributo`; `PERFIL.marca = MARCA`, `PERFIL.icones = DESENHOS_ATRIBUTO`.
- Produces (`perfil/icones.ts`): `DESENHOS_ATRIBUTO: Readonly<Record<string, string>>`, as 22 entradas `"atributo:*"` tiradas de `ui/icones.tsx` sem mudar um caractere.
- Produces (motor): `ui/medidas.ts` `MEDIDAS_UI = { toqueMinPx: 44, animacaoMaxMs: 300 } as const` (sem import); `TEMA = { cores: PERFIL.marca.cores, fontes: PERFIL.marca.fontes, ...MEDIDAS_UI }` e `COR_ATRIBUTO: Readonly<Record<Cor, string>> = PERFIL.marca.coresAtributo` (mesmos nomes de hoje); `CORES_FESTA = PERFIL.marca.festa.cores`, onda `PERFIL.marca.festa.onda`; `ICONES = { ...abas, ...PERFIL.icones }` embrulhados pelo `svg()` de hoje (as 3 `aba:*` ficam no motor); `validarPerfil` acusa `Perfil: atributo "<id>" sem ícone`.
- Produces (`novo/tests/ui/ajuda.ts`): `conferirDesenhoIcone(id: string, svg: string): void` — as asserções de forma (24×24, traço 2, `currentColor`, sem cor fixa) que hoje estão no laço de `icones.test.tsx`.

- [ ] **Step 1: Escrever os testes que falham**

`novo/tests/perfil/marca.test.ts`:
- tokens do Tailwind iguais aos de antes: `resolveConfig(config).theme` com `colors.creme "#F6F0E8"`, `card "#FFFFFF"`, `acao "#B3122A"`, `concluido { DEFAULT "#1F4D3A", fundo "#E4EFE8" }`, `texto { DEFAULT "#1F1612", secundario "#7A655B" }`, `trilho "#E6DACD"`, `divisoria "#F2EBE3"`, `atributo { tijolo "#9C2B1E", floresta "#1F4D3A", petroleo "#0F4C5C", berinjela "#3F1D4E", cobre "#8B4A2B", oliva "#556B2F", marinho "#14213D" }`, `minHeight.toque` e `minWidth.toque` `"44px"`, `fontFamily.titulo` `["Georgia", '"Times New Roman"', "serif"]`;
- `MARCA.nome === "Treino prévia"`, `MARCA.titulo === "Treino"`, `MARCA.festa.cores` igual a `["#B3122A", "#1F4D3A", "#8B4A2B"]`;
- **rosa nunca:** `ehRosa(hex)` = em HSL, matiz em [290°, 345°] com luminosidade > 0,30, ou matiz em (345°, 360°) ∪ [0°, 15°] com luminosidade ≥ 0,70; nenhuma cor de `MARCA.cores`, `MARCA.coresAtributo` e `MARCA.festa` é rosa; e `ehRosa("#F4A6C0") === true`, `ehRosa("#B3122A") === false`;
- vindos de `config.test.ts`: os 3 PNGs em `novo/src/perfil/publico/icons` com o tamanho certo, `logo.svg` e `favicon.svg` existem e só usam `MARCA.cores.acao`, `.creme`, `.concluido` (minúsculas), `none` ou `currentcolor`;
- `vite.config.ts` contém `name: MARCA.nome`, `short_name: MARCA.nome`, `theme_color: MARCA.cores.creme` e `publicDir`; `index.html` contém `%COR_FUNDO%` e `%TITULO_APP%`.

`novo/tests/perfil/icones.test.tsx`: todo atributo de `PERFIL.catalogo.atributos` tem `ICONES["atributo:" + id]`; `conferirDesenhoIcone` em todo `ICONES`; as 22 do teste de hoje continuam lá. `novo/tests/ui/icones.test.tsx` fica só com as 3 abas, o laço `conferirDesenhoIcone(id, svg)` e o componente `<Icone>`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/perfil/marca.test.ts novo/tests/perfil/icones.test.tsx`
Expected: FAIL — `perfil/marca` não existe.

- [ ] **Step 3: Implementar**

`marca.ts`, `icones.ts`, `ui/medidas.ts`, campos novos do `Perfil`, `Cor` derivado em `tipos.ts`. Build:
- `tailwind.config.ts` importa `./src/perfil/marca` e `./src/ui/medidas` (o Tailwind carrega o arquivo sem o alias; nada de `./src/ui/tema`), com as mesmas chaves de hoje;
- `index.css`: `body { margin: 0; background: theme("colors.creme"); }`;
- `index.html`: `content="%COR_FUNDO%"` e `<title>%TITULO_APP%</title>`;
- `vite.config.ts`: importa `./src/perfil/marca`; `publicDir: path.resolve(aqui, "src/perfil/publico")`; manifesto com `name`/`short_name: MARCA.nome`, `description: MARCA.descricao`, `theme_color`/`background_color: MARCA.cores.creme` (os `icons` continuam literais); plugin `{ name: "marca-no-html", transformIndexHtml: { order: "pre", handler: (html) => html.replaceAll("%COR_FUNDO%", MARCA.cores.creme).replaceAll("%TITULO_APP%", MARCA.titulo) } }`;
- `.gitignore`: `!novo/public/icons/*.png` vira `!novo/src/perfil/publico/icons/*.png`;
- `gerar-icones.mjs`: `DESTINO` = `novo/src/perfil/publico/icons`; `CREME`/`CORES` saem de `MARCA` (`import { MARCA } from "../src/perfil/marca.ts"`, hex → `[r, g, b]`; precisa de Node com remoção de tipos, ≥ 22.18; o CI não roda o script).

`config.test.ts` perde os testes de nome e de ícones (agora em `marca.test.ts`); continua com base, escopo, fallback, deploy, 404 e os `src` dos ícones no manifesto. `polimento.test.tsx`: a asserção da festa vira `expect(CORES_FESTA).toEqual(PERFIL.marca.festa.cores)` (a cor exata mora em `marca.test.ts`). `validar-perfil.test.ts` ganha `{ ...PERFIL, icones: {} }` → `Perfil: atributo "<primeiro id>" sem ícone`. Fronteira: `idsDoPerfil` passa a incluir as chaves de `marca.coresAtributo`, e um teste novo acusa hex (`/#[0-9A-Fa-f]{3}(?:[0-9A-Fa-f]{3})?\b/`) em `arquivosDoMotor()`, `novo/index.html`, `novo/src/index.css`, `novo/tailwind.config.ts` e `novo/vite.config.ts`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS.

- [ ] **Step 5: Os ícones gerados não mudaram**

Run: `npm run icones:novo && git status --short novo/src/perfil/publico`
Expected: nenhum arquivo modificado (só os renomeados do `git mv`).

- [ ] **Step 6: Commit**

```bash
git add -- novo/src/perfil novo/public novo/src/catalogo/perfil.ts novo/src/catalogo/tipos.ts novo/src/catalogo/validar.ts novo/src/ui/medidas.ts novo/src/ui/tema.ts novo/src/ui/particulas.ts novo/src/ui/icones.tsx novo/tailwind.config.ts novo/src/index.css novo/index.html novo/vite.config.ts novo/scripts/gerar-icones.mjs .gitignore novo/tests/config.test.ts novo/tests/ui/icones.test.tsx novo/tests/ui/ajuda.ts novo/tests/telas/polimento.test.tsx novo/tests/perfil novo/tests/catalogo/validar-perfil.test.ts
git commit -m "refactor(novo): cores, nome, manifesto e ícones vêm do perfil na hora do build

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Testes que fixam o conteúdo dela vão pro perfil; fronteira nos testes

**Files:**
- Move (`git mv`): `novo/tests/catalogo/catalogo-real.test.ts`, `novo/tests/catalogo/objetivo-treino.test.ts`, `novo/tests/catalogo/treino-conteudo.test.ts`, `novo/tests/catalogo/discricao.test.ts`, `novo/tests/objetivo/metas.test.ts` → `novo/tests/perfil/` (mesmo nome); `novo/tests/dados/contexto-treino.test.ts` → `novo/tests/perfil/contexto-real.test.ts`
- Create: `novo/tests/legado.ts`, `novo/tests/perfil/telas.test.tsx`
- Modify: `novo/tests/perfil/fronteira.test.ts`

**Interfaces:**
- Consumes: `PERFIL`, `validarPerfil`, `varredura.ts` (Tasks 1–4).
- Produces (`novo/tests/legado.ts`, sem nenhum import): `export const LEGADO: readonly string[]` — prefixos de caminho (a partir da raiz) dos testes do motor que ainda citam o perfil dela; `export const comoGlob = (p: string) => (p.endsWith("/") ? `${p}**/*.test.{ts,tsx}` : p)`. Valor nesta task:

```ts
["novo/tests/catalogo/", "novo/tests/dados/", "novo/tests/rotina/", "novo/tests/treino/", "novo/tests/ui/",
 "novo/tests/telas/sessao.test.tsx", "novo/tests/telas/sessao-polimento.test.tsx", "novo/tests/telas/sessao-marcadas-carregando.test.tsx",
 "novo/tests/telas/exercicio.test.tsx", "novo/tests/telas/exercicio-nota.test.tsx", "novo/tests/telas/inicio-treino.test.tsx",
 "novo/tests/telas/inicio.test.tsx", "novo/tests/telas/niveis.test.tsx", "novo/tests/telas/conquistas.test.tsx", "novo/tests/telas/casca.test.tsx",
 "novo/tests/telas/navegacao.test.tsx", "novo/tests/telas/polimento.test.tsx", "novo/tests/telas/polimento-e1.test.tsx", "novo/tests/telas/item-aberto.test.tsx"]
```

- [ ] **Step 1: Escrever os testes que falham**

`fronteira.test.ts` ganha "nenhum teste do motor cita o perfil dela": `importsProibidos`, `idsCitados` e `nomesCitados` vazios em `arquivosDeTesteDoMotor(LEGADO)` (hoje sobram `novo/tests/config.test.ts`, `novo/tests/relogio.test.ts`, `novo/tests/setup.ts`, que precisam passar limpos) e "o LEGADO não tem prefixo morto" (todo prefixo casa ao menos um arquivo).

`novo/tests/perfil/telas.test.tsx` fixa as telas dela antes de os testes de tela irem pro perfil de exemplo (relógio falso, banco limpo, como em `telas/inicio.test.tsx` e `telas/sessao.test.tsx`):
- Início na segunda 2026-12-21, sem registro: mostra `"Fundação"`, a linha `` `Meta: cintura fina até ${v(METAS_FASE.fundacao.cinturaFinaMax)} cm · hoje ${v(PARTIDA.medidas.cinturaFina)} cm` `` (com `const v = (x: number) => String(x).replace(".", ",")`, como o `inicio.test.tsx` de hoje) e o nome de todo item de `itensDoDia(PERFIL.catalogo, "fundacao", segunda)`;
- com `faseAtual = "construcao"` gravado: mostra `"Construção"`;
- `/treino/inferior-a`: 6 blocos, com os nomes das preferidas do treino `inferior-a` na ordem, e o segmentado com `"Academia 1"` pressionado;
- `useConquistas(PERFIL.catalogo, "preparacao", ctx com as duas declarações de saída)`: `{ texto: "Você chegou lá", subtexto: "Todos os critérios da Preparação cumpridos." }`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/perfil/fronteira.test.ts`
Expected: FAIL — `novo/tests/legado.ts` não existe.

- [ ] **Step 3: Implementar**

Criar `legado.ts`. `git mv` dos seis testes; dentro deles, imports por `@perfil` (`PERFIL`, `METAS_FASE`, `PARTIDA`, `SERIES_SEMANA_FUNDACAO`, `contrariaObjetivo`, `EXPOE`/`expoe` …) e pelo motor (`@/catalogo`, `@/rotina/niveis`); `validarCatalogo(CATALOGO)` vira `validarPerfil(PERFIL)`; as guardas que leem a pasta do conteúdo passam a ler `novo/src/perfil/conteudo` (o caminho, não a lógica). `novo/tests/objetivo/` deixa de existir.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS; a contagem de testes é a de antes mais os novos (nenhum sumiu na mudança).

- [ ] **Step 5: Commit**

```bash
git add -- novo/tests/catalogo novo/tests/objetivo novo/tests/dados/contexto-treino.test.ts novo/tests/perfil novo/tests/legado.ts
git commit -m "test(novo): testes do conteúdo dela vão pro perfil; fronteira também nos testes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Perfil de exemplo, projetos do Vitest, tsconfig do motor; `catalogo/` e `dados/` migrados

**Files:**
- Create: `novo/tests/exemplo/vocabulario.ts`, `novo/tests/exemplo/marca.ts`, `novo/tests/exemplo/conteudo.ts`, `novo/tests/exemplo/perfil.ts`, `novo/tests/exemplo/alias.test.ts`, `tsconfig.novo-motor.json`
- Modify: `novo/vite.config.ts` (`test.projects`), `tsconfig.novo.json` (`include`), `tsconfig.json` (referência nova), `package.json` (`build:novo`), `novo/tests/legado.ts` (saem `catalogo/` e `dados/`), `novo/tests/catalogo/*`, `novo/tests/dados/*`

**Interfaces:**
- Consumes: `Perfil`, `Marca`, `validarPerfil` (Tasks 1–4).
- Produces (`novo/tests/exemplo/perfil.ts`): as mesmas exportações do `index` dela — `PERFIL: Perfil` e os tipos `Academia`, `Grupo`, `IdMedida`, `Cor` —, nada mais. Os testes do motor leem o exemplo **só** por `@perfil`.
- Produces (o perfil de exemplo, os valores que os testes do motor usam):
  - academias `ids ["norte", "sul"]`, `nomes { norte: "Norte", sul: "Sul" }`, padrão `"norte"`;
  - grupos `["quadril-tras", "quadril-lado", "coxa-frente", "coxa-dentro", "coxa-tras", "tronco-tras", "tronco-frente", "ombro-tras"]`;
  - medidas `["massa", "volta-cintura", "volta-quadril", "volta-ombro"]`, `massa` em kg (peso do corpo), as outras em cm; partida `{ data: "2026-12-16", medidas: { massa: 80, "volta-cintura": 90, "volta-quadril": 100, "volta-ombro": 110 } }`;
  - `faseInicial "etapa-um"`, `faseDaGrande "etapa-tres"`; `expoe = (t) => /\bsegredo\b/i.test(t)`; `contrariaObjetivo` devolve `["proibido no exemplo"]` quando o nome normalizado contém `proibido`;
  - marca: `nome "App de exemplo"`, `titulo "Exemplo"`, cores próprias (nenhuma igual às dela), `coresAtributo { vinho, musgo, ardosia }`, `festa { cores: [acao, concluido, musgo], onda: musgo }`; `icones` com `atributo:<id>` pra todo atributo (um círculo simples).
- Produces (conteúdo do exemplo). Cada linha diz o id e o nome novos e de qual elemento dela vem a **forma** (período, dias, variante, alvo, tipo de regra, séries/reps/descanso/`ladoExtra`/`parciaisNaUltima`/`semParciais`, grupo traduzido pela lista de grupos acima) no HEAD em que esta task começa. Instruções são de uma linha, por um construtor `instrucaoDeExemplo(nome)` que preenche os 8 campos. Números de meta são os listados, nunca os dela.

| Dela | Exemplo (id · nome) | Forma |
|---|---|---|
| fases `fundacao`, `construcao`, `preparacao`, `adaptacao`, (`forma`+`manutencao`) | `etapa-um` · Etapa um, `etapa-dois` · Etapa dois, `etapa-tres` · Etapa três, `etapa-quatro` · Etapa quatro, `etapa-cinco` · Etapa cinco | saída um: `saida-um-cintura` volta-cintura ≤ 85 ("Volta da cintura até 85 cm"), `saida-um-massa` massa ≤ 75, `saida-um-treinos` 3 treinos × 4 semanas; dois: `saida-dois-cintura` ≤ 82, `saida-dois-quadril` volta-quadril ≥ 104, `saida-dois-razao` ≤ 0,79; três: declarados `saida-tres-a` "Papelada pronta", `saida-tres-b` "Data escolhida"; quatro: `saida-quatro` "Um ano completo"; cinco: sem saída. Itens: todos; atributos: todos, menos `jogo` na etapa um |
| atributos `cintura`, `inferior`, `gingado`, `rpg`, `desenho`, `comida` | `medida` · Medida (vinho), `pernas` · Pernas (musgo), `ritmo` · Ritmo (ardosia), `jogo` · Jogo (musgo), `rabisco` · Rabisco (vinho), `prato` · Prato (musgo) | medida: `medida-n2` volta-cintura ≤ 87, `medida-n3` ≤ 84; pernas: `pernas-n2-treinos` 2 × 3 semanas + `pernas-n2-carga` `qualquer` (elevacao-maquina 0,5 · elevacao-barra 0,5, 8 reps), `pernas-n3-carga` (1 · 1); ritmo: `ritmo-n2`, `ritmo-n3` declarados; jogo: `jogo-n2` declarado; rabisco: `rabisco-n2` dias-feitos item `rabisco` 3 em 28; prato: `prato-n2` dias-feitos item `almoco-pronto` 16 em 28 |
| itens `cafe`, `protetor`, `mobilidade-quadril`, `marmita`, `pausas`, `desenho`, `mesa-rpg`, `lanche-mesa`, `amendoim`, `cozinhar`, `sobremesa`, `pc-desligado`, `luz-apagada`, `pele-noite` | `manha` · Chá da manhã, `alongar-cedo` · Alongar cedo, `respirar` · Respirar fundo, `almoco-pronto` · Almoço pronto, `pausa` · Pausa de pé, `rabisco` · Rabisco, `jogo-mesa` · Mesa de jogo, `petisco-mesa` · Petisco da mesa, `castanha` · Castanha porcionada, `cozinhar-junto` · Cozinhar junto, `doce` · Doce, `tela-desligada` · Tela desligada, `apagar-luz` · Apagar a luz, `creme-noite` · Creme da noite | a do item dela ao lado; atributo: comida → prato, desenho → rabisco, rpg → jogo, o resto → ritmo |
| itens `treino-inferior-a`, `-superior-a`, `-inferior-b`, `-inferior-c` | `treino-pernas-seg` · Treino · Pernas A, `treino-tronco-ter` · Treino · Tronco A, `treino-pernas-qua` · Treino · Pernas B, `treino-pernas-sex` · Treino · Pernas C | alvo no treino correspondente; instrução `i-treino-pernas` / `i-treino-tronco`; atributo `pernas` |
| treino `inferior-a` | `pernas-seg` · Pernas A (seg) | as 6 prescrições dela na ordem: `ponte-um-lado`[`ponte-um-lado-banco`] · `elevacao-maquina`[`elevacao-barra`, `elevacao-chao`] · `prensa`[`prensa-sentada`] · `abertura`[`abertura-polia`] · `fechamento`[`fechamento-polia`] · `dobra-sentada`[`dobra-deitada`] |
| treino `superior-a` | `tronco-ter` · Tronco A (ter) | `remada-polia`[`remada-apoiada`] · `empurrar-inclinado`[`empurrar-polia`] · `abrir-polia`[`abrir-elastico`] |
| treino `inferior-b` | `pernas-qua` · Pernas B (qua) | `dobra-deitada`[`levantamento-halter`] · `prensa-sentada`[`afundo-banco`] · `abertura`[`abertura-polia`], as duas primeiras com `parciaisNaUltima` |
| treino `inferior-c` | `pernas-sex` · Pernas C (sex) | `prensa`[`agachamento-halter`] · `elevacao-maquina`[`elevacao-barra`, `elevacao-chao`], ambas com `parciaisNaUltima` |
| exercícios dela usados nos testes | `hip-thrust-maquina` → `elevacao-maquina` · Elevação de quadril na máquina; `hip-thrust` → `elevacao-barra` · Elevação de quadril com barra; `ponte-barra-chao` → `elevacao-chao` · Elevação de quadril no chão; `ponte-unilateral` → `ponte-um-lado` · Ponte de um lado; `leg-press` → `prensa` · Prensa 45°; `leg-press-horizontal` → `prensa-sentada` · Prensa sentada; `abdutora` → `abertura` · Cadeira de abrir; `abducao-polia` → `abertura-polia` · Abertura na polia; `flexora-sentada` → `dobra-sentada` · Dobra de joelho sentada; `flexora-deitada` → `dobra-deitada` · Dobra de joelho deitada; `stiff-halteres` → `levantamento-halter` · Levantamento com halter; `agachamento-bulgaro` → `afundo-banco` · Afundo com o pé no banco; `agachamento-goblet` → `agachamento-halter` · Agachamento com halter; `remada-baixa` → `remada-polia` · Remada na polia | `semParciais` nos três de peso livre, como os dela |
| academias `academia-1`, `academia-2`; cores `tijolo`, `floresta`, `cobre` | `norte` · Norte, `sul` · Sul; `vinho`, `musgo`, `musgo` | — |

- [ ] **Step 1: Escrever o teste que falha**

`novo/tests/exemplo/alias.test.ts`:

```ts
import { PERFIL } from "@perfil";
import { validarPerfil } from "@/catalogo";
it("o motor roda com o perfil de exemplo", () => {
  expect(PERFIL.faseInicial).toBe("etapa-um");
  expect(PERFIL.academias.padrao).toBe("norte");
  expect(validarPerfil(PERFIL)).toEqual([]);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- novo/tests/exemplo/alias.test.ts`
Expected: FAIL — `expected "fundacao" to be "etapa-um"`.

- [ ] **Step 3: Implementar o exemplo, os projetos e os tsconfig**

Os quatro arquivos de `novo/tests/exemplo/` pela tabela. Em `vite.config.ts`, `test.include` sai e entram os projetos (as opções comuns continuam no `test` de cima):

```ts
import { LEGADO, comoGlob } from "./tests/legado";
const legado = LEGADO.map(comoGlob);
projects: [
  { extends: true, test: { name: "perfil", include: ["novo/tests/perfil/**/*.test.{ts,tsx}", ...legado] } },
  { extends: true, resolve: { alias: { "@perfil": path.resolve(aqui, "tests/exemplo/perfil.ts") } },
    test: { name: "motor", include: ["novo/tests/**/*.test.{ts,tsx}"], exclude: ["**/node_modules/**", "novo/tests/perfil/**", ...legado] } },
],
```

Se o `alias.test.ts` mostrar que o alias de cima venceu, declarar o `resolve.alias` de cima como lista (`[{ find: "@perfil", … }, { find: "@", … }]`) e o do projeto `motor` também como lista com o `@perfil` do exemplo primeiro. `tsconfig.novo.json`: `include` = `["novo/src", "novo/tests/perfil", "novo/tests/setup.ts", "novo/tests/legado.ts"]` + os prefixos do `LEGADO`. `tsconfig.novo-motor.json`: `extends` o `tsconfig.novo.json`, `tsBuildInfoFile` próprio, `paths` = `{ "@/*": ["novo/src/*"], "@perfil": ["novo/tests/exemplo/perfil.ts"] }`, `include` `["novo/src", "novo/tests"]`, `exclude` `["novo/src/perfil", "novo/tests/perfil"]` + os prefixos do `LEGADO`. `tsconfig.json` ganha `{ "path": "./tsconfig.novo-motor.json" }`. `build:novo` = `tsc -p tsconfig.novo.json && tsc -p tsconfig.novo-motor.json && vite build --config novo/vite.config.ts`.

- [ ] **Step 4: Migrar `tests/catalogo/` e `tests/dados/`**

Tirar `"novo/tests/catalogo/"` e `"novo/tests/dados/"` do `LEGADO` (e dos dois `tsconfig`). Em cada arquivo das duas pastas, trocar id e nome dela pelo do exemplo, pela tabela (grupo, cor e academia também: `base()` vira `etapa-um`/`medida`/`manha`, grupo `quadril-tras`, cor `vinho`; mensagens esperadas como `Fase "fundacao"` viram `Fase "etapa-um"`). Número que era dela vem do `PERFIL` de exemplo (`PERFIL.partida.medidas.massa`), nunca literal.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npx tsc -p tsconfig.novo-motor.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS; a saída do Vitest lista os projetos `perfil` e `motor`; a fronteira acusa nada em `novo/tests/exemplo/**`, `novo/tests/catalogo/**` e `novo/tests/dados/**`.

- [ ] **Step 6: Commit**

```bash
git add -- novo/tests/exemplo novo/tests/legado.ts novo/tests/catalogo novo/tests/dados novo/vite.config.ts tsconfig.novo.json tsconfig.novo-motor.json tsconfig.json package.json
git commit -m "test(novo): perfil de exemplo e motor testado sem o perfil dela (catálogo e dados)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Migrar `rotina/`, `treino/` e `ui/`

**Files:**
- Modify: `novo/tests/rotina/*`, `novo/tests/treino/*`, `novo/tests/ui/*`, `novo/tests/legado.ts`, `tsconfig.novo.json`, `tsconfig.novo-motor.json`

**Interfaces:**
- Consumes: o perfil de exemplo e a tabela da Task 6. Nenhuma interface nova.

- [ ] **Step 1: Tirar as três pastas do legado (o teste que falha)**

Tirar `"novo/tests/rotina/"`, `"novo/tests/treino/"` e `"novo/tests/ui/"` do `LEGADO` e dos dois `tsconfig`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- --project motor && npm run test:novo -- novo/tests/perfil/fronteira.test.ts`
Expected: FAIL — testes de `rotina/`, `treino/` e `ui/` quebram com o catálogo de exemplo, e a fronteira acusa os ids da tabela (ex.: `novo/tests/rotina/do-dia.test.ts: fundacao`, `novo/tests/treino/linhas.test.ts: hip-thrust-maquina`).

- [ ] **Step 3: Migrar**

Pela tabela. Pontos que não são troca direta: em `rotina/niveis.test.ts` as chaves de medida (`cinturaFina`, `quadril`, `peso`) viram `volta-cintura`, `volta-quadril`, `massa`, e `P = PERFIL.partida.medidas`; em `rotina/do-dia.test.ts` os itens A/B e de véspera seguem a tabela; em `treino/linhas.test.ts` a linha `inferior-c`/`agachamento-goblet` do caso I2 vira `pernas-sex`/`prensa`/`agachamento-halter`; em `ui/barra.test.tsx` o rótulo `"Fundação"` vira `"Etapa um"`; `COR_ATRIBUTO.floresta` vira `COR_ATRIBUTO.musgo`. Contagem que dependia do conteúdo dela é recontada no exemplo.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npx tsc -p tsconfig.novo-motor.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS.

- [ ] **Step 5: Commit**

```bash
git add -- novo/tests/rotina novo/tests/treino novo/tests/ui novo/tests/legado.ts tsconfig.novo.json tsconfig.novo-motor.json
git commit -m "test(novo): rotina, treino e ui testados com o perfil de exemplo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Migrar as telas de treino

**Files:**
- Modify: `novo/tests/telas/sessao.test.tsx`, `novo/tests/telas/sessao-polimento.test.tsx`, `novo/tests/telas/sessao-marcadas-carregando.test.tsx`, `novo/tests/telas/exercicio.test.tsx`, `novo/tests/telas/exercicio-nota.test.tsx`, `novo/tests/telas/inicio-treino.test.tsx`, `novo/tests/legado.ts`, `tsconfig.novo.json`, `tsconfig.novo-motor.json`

**Interfaces:**
- Consumes: o perfil de exemplo e a tabela da Task 6.

- [ ] **Step 1: Tirar os seis arquivos do legado (o teste que falha)**

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- --project motor novo/tests/telas`
Expected: FAIL nos seis arquivos (ex.: `/treino/inferior-a` mostra "Treino não encontrado").

- [ ] **Step 3: Migrar**

Pela tabela: rota `/treino/pernas-seg`, `carregada()` continua esperando 6 blocos (a forma do `pernas-seg` é a do `inferior-a`), `bloco-elevacao-maquina`, nomes "Elevação de quadril na máquina"/"… com barra", segmentado "Norte"/"Sul", o `vi.mock("@/catalogo")` dá `notaAcademia: { norte: "pino 4, encosto na altura da cintura" }` à `elevacao-maquina`, item `treino-pernas-seg`, fase `etapa-um`. Em `sessao-polimento.test.tsx` o laço dos 5 treinos vira `for (const t of PERFIL.catalogo.treinos.map((x) => x.id))`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npx tsc -p tsconfig.novo-motor.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS.

- [ ] **Step 5: Commit**

```bash
git add -- novo/tests/telas/sessao.test.tsx novo/tests/telas/sessao-polimento.test.tsx novo/tests/telas/sessao-marcadas-carregando.test.tsx novo/tests/telas/exercicio.test.tsx novo/tests/telas/exercicio-nota.test.tsx novo/tests/telas/inicio-treino.test.tsx novo/tests/legado.ts tsconfig.novo.json tsconfig.novo-motor.json
git commit -m "test(novo): telas de treino testadas com o perfil de exemplo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Migrar as telas da rotina e acabar com o legado

**Files:**
- Modify: `novo/tests/telas/inicio.test.tsx`, `novo/tests/telas/niveis.test.tsx`, `novo/tests/telas/conquistas.test.tsx`, `novo/tests/telas/casca.test.tsx`, `novo/tests/telas/navegacao.test.tsx`, `novo/tests/telas/polimento.test.tsx`, `novo/tests/telas/polimento-e1.test.tsx`, `novo/tests/telas/item-aberto.test.tsx`, `novo/vite.config.ts`, `novo/tests/perfil/fronteira.test.ts`, `tsconfig.novo.json`, `tsconfig.novo-motor.json`
- Delete: `novo/tests/legado.ts`

**Interfaces:**
- Consumes: o perfil de exemplo e a tabela da Task 6.
- Produces: `arquivosDeTesteDoMotor()` sem parâmetro (todo teste fora de `novo/tests/perfil/`); projetos do Vitest e `tsconfig` sem lista de legado.

- [ ] **Step 1: Apagar o legado (o teste que falha)**

Apagar `novo/tests/legado.ts` e o uso dele em `vite.config.ts`, `fronteira.test.ts` e nos dois `tsconfig`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo`
Expected: FAIL nos oito arquivos de tela e na fronteira (ex.: `novo/tests/telas/conquistas.test.tsx: preparacao`).

- [ ] **Step 3: Migrar**

Pela tabela. A linha da meta no Início vira `` `Meta: volta da cintura até 85 cm · hoje ${PERFIL.partida.medidas["volta-cintura"]} cm` ``; "Café da manhã: feito" vira "Chá da manhã: feito"; a grande sai em `etapa-tres` com `"Todos os critérios da Etapa três cumpridos."`; o `vi.mock("@/dados/contexto")` de `conquistas.test.tsx` lê as metas da saída da `etapa-um` de `PERFIL.catalogo.fases[0].criteriosSaida` (não há `METAS_FASE` no exemplo); `polimento*.test.tsx` e `casca.test.tsx` continuam derivando contagens de `CATALOGO`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npx tsc -p tsconfig.novo.json --noEmit && npx tsc -p tsconfig.novo-motor.json --noEmit && npm test && npm run build:novo`
Expected: tudo PASS; a fronteira varre todo `novo/src` fora do perfil e todo `novo/tests` fora de `novo/tests/perfil/` sem acusar nada.

- [ ] **Step 5: Commit**

```bash
git add -- novo/tests/telas novo/tests/legado.ts novo/tests/perfil/fronteira.test.ts novo/vite.config.ts tsconfig.novo.json tsconfig.novo-motor.json
git commit -m "test(novo): telas da rotina com o perfil de exemplo; fronteira sem exceções

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Conferir que nada mudou pra ela

**Files:**
- Nenhum arquivo do app muda. Se algo diferir, o conserto entra na task dona (1–4) com commit próprio, e esta task roda de novo.

**Interfaces:**
- Consumes: a foto "antes" (Task 1, Step 1) em `node_modules/.tmp/perfil-antes/`.

- [ ] **Step 1: Build e comparação do que o navegador recebe primeiro**

```bash
npm run build:novo
diff node_modules/.tmp/perfil-antes/manifest.webmanifest dist/novo/manifest.webmanifest
cat dist/novo/assets/*.css | diff node_modules/.tmp/perfil-antes/app.css -
diff <(sed -E 's#assets/[^"]+#assets/X#g' node_modules/.tmp/perfil-antes/index.html) <(sed -E 's#assets/[^"]+#assets/X#g' dist/novo/index.html)
```

Expected: os três `diff` sem saída (manifesto, CSS e HTML iguais byte a byte, fora o nome com hash dos arquivos).

- [ ] **Step 2: O app gerado é o dela, não o de exemplo**

Run: `grep -l "Fundação" dist/novo/assets/*.js; grep -l "Etapa um\|App de exemplo" dist/novo/assets/*.js`
Expected: o primeiro acha um arquivo; o segundo não acha nenhum.

- [ ] **Step 3: Dados iguais aos de antes**

Recriar o `novo/tests/zz-foto.test.ts` (não commitado, dentro de `novo/tests/perfil/` pra rodar no projeto `perfil`) gravando `node_modules/.tmp/perfil-antes/depois.json` com as mesmas chaves da foto, agora lidas de `PERFIL.catalogo`, `PERFIL.partida`, `PERFIL.academias.nomes`, `ICONES`, `TEMA`, `COR_ATRIBUTO`, `EXPOE.source` (de `@perfil`) e `PERFIL.grupos`; rodar; apagar.
Run: `git diff --no-index --stat node_modules/.tmp/perfil-antes/dados.json node_modules/.tmp/perfil-antes/depois.json`
Expected: nenhuma diferença. Se o HEAD gravado em `perfil-antes/HEAD` não é ancestral direto sem commits de conteúdo do outro agente no meio (`git log --oneline $(cat node_modules/.tmp/perfil-antes/HEAD)..HEAD -- novo/src/perfil/conteudo novo/src/perfil/objetivo`), a diferença só pode ser a desses commits.

- [ ] **Step 4: Conferência à mão**

Run: `npm run dev:novo` e abrir em 360×740: Início (fase, chips com ícone e cor, meta), um item aberto, `/treino/inferior-a` (segmentado Academia 1/Academia 2) e a cor de fundo antes do JavaScript carregar (recarregar com a rede lenta).
Expected: igual ao app de antes da Task 1.

---

### Task 11: Contrato e planos E4–E7 escrevem dentro do perfil

**Files:**
- Modify: `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`, `docs/superpowers/plans/2026-12-16-app-novo-entrega-4-progresso-medir.md`, `docs/superpowers/plans/2026-12-16-app-novo-entrega-5-lista-compras.md`, `docs/superpowers/plans/2026-12-16-app-novo-entrega-6-conteudo.md`, `docs/superpowers/plans/2026-12-16-app-novo-entrega-7-troca.md`

**Interfaces:**
- Consumes: o que as Tasks 1–10 entregaram de fato (conferir no código antes de escrever, como manda a regra de processo do contrato).

- [ ] **Step 1: Contrato**

- **Layout de pastas:** entram `novo/src/perfil/` (`index.ts`, `vocabulario.ts`, `marca.ts`, `icones.ts`, `discricao.ts`, `conteudo.ts`, `conteudo/`, `objetivo/metas.ts`, `objetivo/evitar.ts`, `publico/icons/`), `novo/tests/perfil/` e `novo/tests/exemplo/`; saem `catalogo/conteudo/` e `objetivo/`.
- **Seção nova "Perfil e fronteira":** o tipo `Perfil`/`Marca`/`CoresTema` (`catalogo/perfil.ts`) com todos os campos; as duas portas (`@perfil` pro app, `perfil/marca.ts` só pro build); o que o motor pode importar de `@perfil`; os tipos `Academia`, `Grupo`, `IdMedida`, `Cor` derivados do perfil; `validarCatalogo(c, regras = PERFIL)` e `validarPerfil(p)`; os projetos `perfil`/`motor` do Vitest, os dois `tsconfig` e o `build:novo` com dois `tsc`; as regras do teste de fronteira (ids, nomes de fase e academia, imports, hex, `VOCABULARIO_DO_MOTOR`); regra "conteúdo novo e número novo nascem dentro de `novo/src/perfil/`; teste que fixa conteúdo dela mora em `novo/tests/perfil/`; teste do motor usa o perfil de exemplo, que ganha o mínimo que a entrega precisa".
- **Seções que mudam:** "Tipos do catálogo" (as uniões viram tipos do perfil), "Onde o conteúdo mora" (caminhos novos; a guarda de número literal lê `novo/src/perfil/conteudo`), "Discrição" (`perfil/discricao.ts`, motor usa `expoe` de `@/catalogo`), "Números-alvo" (`novo/src/perfil/objetivo/metas.ts`), tabela de chaves de `estado` (padrão de `faseAtual` = `PERFIL.faseInicial`, de `academia` = `PERFIL.academias.padrao`; nenhuma chave mudou), `NOME_ACADEMIA = PERFIL.academias.nomes`, "UI comum" (`TEMA` = marca + `MEDIDAS_UI`, `ICONES` = abas + `PERFIL.icones`, `CORES_FESTA` da marca, regra rosa nunca em `tests/perfil/marca.test.ts`), "Prévia" (nome em `marca.ts`, ícones em `novo/src/perfil/publico/icons`, `.gitignore`, `config.test.ts` dividido com `tests/perfil/marca.test.ts`).
- **Registro de mudanças:** entrada "2026-12-17 — entrega Perfil" com o resumo acima e os commits.

- [ ] **Step 2: Planos E4–E7**

- **E4:** `Medida` do catálogo em `novo/src/perfil/conteudo/medidas.ts`; `validarPerfil` exige `catalogo.medidas` com os mesmos ids de `PERFIL.medidas.ids` e a mesma unidade de `PERFIL.medidas.unidade`; `semearPartida` lê `PERFIL.partida`; `DIA_DE_MEDIR_PADRAO` = dia da semana de `PERFIL.partida.data`; `/ajustes` monta o segmentado por `PERFIL.academias.ids` e `NOME_ACADEMIA`; testes que fixam as 12 medidas dela vão pra `novo/tests/perfil/`; o perfil de exemplo ganha as 4 medidas dele no catálogo.
- **E5:** produtos, receitas, cardápios, áreas e murais em `novo/src/perfil/conteudo/`; `VERBA_CUIDADO_MES` em `perfil/objetivo/metas.ts`; `Lugar`, `Momento`, `Secao` continuam do motor; o perfil de exemplo ganha um cardápio mínimo; testes que fixam o cardápio dela em `novo/tests/perfil/`.
- **E6:** as fatias moram em `novo/src/perfil/conteudo/` (a guarda de número literal passa a ler a pasta com recursão se uma fatia virar subpasta); entram **todas as fases**: treinos da Construção com peso livre preferido (decisão dela, 2026-12-17) e itens `treino-*` por fase; nas fases depois da TH (Adaptação, Forma, Manutenção) a melhor estimativa de hoje e o aviso "revisar com o seu corpo de agora" ao chegar nelas (decisão dela, 2026-12-17, opção 1) — `Fase.revisarAoChegar?: true` no motor, preenchido no perfil; **regra do objetivo por fase:** `Evitar` ganha `fases?: Id[]` e `Perfil.contrariaObjetivo(e, fase: Id)`; o validador confere cada exercício na fase de cada treino que o usa; braço (roscas, tríceps, pegada, carregamentos) sai da lista da Fundação e fica permitido leve e pra força a partir da Construção (decisão dela, 2026-12-17, `docs/OBJETIVO.md` §2); as faixas semanais da Construção (`SERIES_SEMANA_CONSTRUCAO`) em `perfil/objetivo/metas.ts`.
- **E7:** o nome volta a "Treino" em `novo/src/perfil/marca.ts` (`nome` e `titulo`), não no `vite.config.ts`; ao subir `novo/` pra raiz, o alias vira `src/perfil/index.ts`/`tests/exemplo/perfil.ts`, `tsconfig.novo-motor.json` vira `tsconfig.motor.json`, `publicDir` `src/perfil/publico`, exceção do `.gitignore` e `DESTINO` do `gerar-icones.mjs` seguem; a checagem final da troca inclui a Task 10 desta entrega (CSS, HTML e manifesto iguais).

- [ ] **Step 3: Conferir que não sobrou caminho velho**

Run: `grep -nE "catalogo/conteudo|src/objetivo/|catalogo/discricao|novo/public/icons" docs/superpowers/plans/2026-12-16-app-novo-*.md`
Expected: só linhas do "Registro de mudanças" (histórico).

- [ ] **Step 4: Commit**

```bash
git add -- docs/superpowers/plans/2026-12-16-app-novo-contratos.md docs/superpowers/plans/2026-12-16-app-novo-entrega-4-progresso-medir.md docs/superpowers/plans/2026-12-16-app-novo-entrega-5-lista-compras.md docs/superpowers/plans/2026-12-16-app-novo-entrega-6-conteudo.md docs/superpowers/plans/2026-12-16-app-novo-entrega-7-troca.md
git commit -m "docs: contrato e planos E4–E7 escrevem conteúdo dentro do perfil

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Self-review (feito)

- **Cobertura do spec:** pasta com tudo dela (Tasks 1, 2, 4); uma entrada tipada (Task 1–2; a porta de build é a exceção registrada); fronteira em código e testes (Tasks 3, 5, 9); testes de conteúdo junto do perfil e motor com exemplo (Tasks 5–9); cores, nome e ícones no build (Task 4); chaves do banco intactas (Global Constraints, Task 3); nada muda (Tasks 1, 4, 5, 10); contrato e E4–E7 (Task 11).
- **Tipos:** `Perfil`, `Marca`, `CoresTema`, `RegrasDoCatalogo`, `validarPerfil`, `MEDIDAS_UI`, `DESENHOS_ATRIBUTO`, `LEGADO`/`comoGlob` e as funções de `varredura.ts` têm o mesmo nome em todas as tasks.
- **Review Focus:** cada item tem teste na task dona.
