# App novo — Entrega 4: Progresso, dia de medir e backup — Implementation Plan

> **EXECUTADO (2026-12-17, `f408748..6f60f91` em `feat/app-novo`; nada publicado).** O código venceu este texto onde divergiu; a fonte da verdade é o contrato (entrada "E4 CONSTRUÍDA" do "Registro de mudanças"). Desvios principais: nomes `TipoMedir = "pesagem" | "completo"`, `Vista` com `"tras"` (rótulo "Costas") e `Medida.figura`; `Perfil.medir` com `faixas`, `lado` e `minutos`; chave `medir:<inicio>` (e `pesagemPulada` na do ciclo) e `diaDeMedirDesde`; o dia de medir vira às 4h (`hojeDeMedir`); "Sem balança hoje" depois do adiamento gasto; adiar pede confirmação e `/ajustes` ganha "Medir hoje"; `<CorrigirMedida>` pra número errado; backup em `.txt`, gerado sempre (linha ilegível fica de fora e é contada) e entregue em dois toques, com `ultimoBackupEm` só quando o arquivo saiu; `/medir` fora da casca e da trava.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o dia de medir que trava o app (peso → 3 fotos → fita, cada medida com o "como medir" e desenho), a aba Progresso (KPIs, gráfico do peso contra a meta da fase, medidas, galeria e comparação) e `/ajustes` com dia de medir, academia e backup local cifrado.

**Architecture:**
- **Catálogo:** as 12 medidas viram entidades `Medida` no catálogo de fonte única, cada uma com `Instrucao` completa e desenho SVG gerado por funções puras. O `validarCatalogo` passa a exigir as 12.
- **Calendário puro:** um módulo sem relógio decide qual é o ciclo de medição vigente e o próximo, a partir da data da partida e do dia da semana escolhido. Um módulo assíncrono cruza isso com o banco e diz o que falta medir. A trava e o Progresso só leem essa situação.
- **Dados só no aparelho:** medições e fotos (Blob) vivem no Dexie `"trein-novo"` numa versão nova. O backup exporta **todas** as tabelas do banco (as das próximas entregas entram sozinhas) num arquivo cifrado com senha, e a importação só apaga alguma coisa depois de decifrar, validar e ela confirmar.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind 3, react-router-dom 7, Dexie 4 + dexie-react-hooks, `motion`, Web Crypto (AES-GCM + PBKDF2), Vitest + happy-dom + Testing Library + fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (§5.2 Progresso e Dia de medir, §5.3, §5.4, §5.6, §6.1). **Contrato:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. **Conteúdo:** `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` (medidas de partida e cadência) e `C:\Users\ASCalderon\Desktop\medicoes-16-12.html` (texto das instruções de medida, já revisado). Os dois ficam fora do repo; o texto das instruções é copiado pro catálogo, os números da partida ficam só em `metas.ts`.

**Matéria-prima (só leitura, nada é importado):** `src/lib/backup.ts` (cifra), `src/lib/backup-io.ts` (Blob ↔ base64), `src/lib/backup-lembrete.ts`, `src/lib/exportar-arquivo.ts`, `src/components/RestaurarBackup.tsx`, `src/components/PhotoComparator.tsx`, `src/components/BlobImage.tsx`, `src/components/MeasurementChart.tsx`.

## Ajuste da entrega Perfil (2026-12-17) — vale acima do texto das tasks

A entrega Perfil separou o motor do perfil dela (contrato, seção "Perfil e fronteira"). Onde uma task abaixo ainda descrever o desenho antigo, vale isto:

- **Conteúdo das medidas mora no perfil.** As 12 `Medida` dela, as instruções de medir e os desenhos vão pra `novo/src/perfil/conteudo/` (`medidas.ts`, `instrucoes-medidas.ts`, `desenhos-medidas.ts`) e entram no `CONTEUDO` por `novo/src/perfil/conteudo.ts` (`catalogo.medidas`). O nome `MEDIDAS` já é a lista de ids em `perfil/vocabulario.ts`: a lista de `Medida` se chama `MEDIDAS_CATALOGO`. O motor nunca importa esses arquivos.
- **O motor lê tudo por `PERFIL`:** a ordem de medir é a ordem de `PERFIL.catalogo.medidas`; a fita é essa ordem sem `PERFIL.medidas.pesoCorporal` (função do motor `ordemDaFita(c, pesoCorporal)` em `novo/src/medir/`, no lugar do `ORDEM_FITA` fixo); `medida(id)` vira `medidaDoCatalogo(c, id)` em `novo/src/catalogo/consultas.ts`. As instruções e os desenhos das fotos e da fita chegam por um campo novo do tipo `Perfil`: `medir: { fotos: { instrucao: Id; desenho: string }; fita: { instrucao: Id; desenho: string } }` (dela: `i-medir-fotos`, `i-medir-fita`). Muda o contrato primeiro.
- **Validação:** `validarCatalogo` continua genérico (medida com instrução existente, com desenho, sem código no desenho, nome que não `expoe`). **`validarPerfil` exige `catalogo.medidas` com exatamente os ids de `PERFIL.medidas.ids` e, em cada uma, a unidade de `PERFIL.medidas.unidade`**, e que as instruções de `PERFIL.medir` existam e os desenhos não tenham código. As mensagens citam o id que vier (`Perfil: medida "<id>" não está no catálogo`, `Perfil: medida "<id>" em <unidade>, o vocabulário diz <unidade>`), nunca um id dela fixo.
- **Desenhos sem hex solto:** hex só na marca. Os desenhos (dentro do perfil) importam as cores de `../marca` (`MARCA.cores.textoSecundario` no traço, `MARCA.cores.acao` na marca da fita), não escrevem `#7A655B`/`#B3122A`.
- **Partida e metas:** `semearPartida` lê `PERFIL.partida` (data e medidas) e grava `PERFIL.medidas.ids.length` medições; `DIA_DE_MEDIR_PADRAO` = dia da semana de `PERFIL.partida.data`; o card "Fotos de {dd/mm}" da galeria formata `PERFIL.partida.data`. `CADENCIA` e `PERDA_KG_SEMANA` continuam em `novo/src/perfil/objetivo/metas.ts` e chegam ao motor por `PERFIL.metas` (`MetasDoMotor`: `cadencia`, `perdaKgSemana`; campo novo do tipo `Perfil`, contrato "Números-alvo"). O padrão da fase atual é `PERFIL.faseInicial`.
- **`/ajustes`:** o segmentado de academia é montado por `PERFIL.academias.ids`, com o rótulo de `NOME_ACADEMIA`; nenhum id ou nome de academia escrito na tela.
- **Testes:** o que fixa as 12 medidas dela (ids e ordem, unidades, "sua esquerda/direita", lado da coxa no desenho, instruções de fotos e fita, a partida com 12 medições, quarta como padrão, "Academia 1"/"Academia 2" em `/ajustes`) vai pra `novo/tests/perfil/` (projeto `perfil`). Os testes do motor (`novo/tests/medir/`, `dados/`, `telas/`, `catalogo/`, `ui/`) usam o perfil de exemplo, que **ganha as 4 medidas dele no catálogo** (`massa`, `volta-cintura`, `volta-quadril`, `volta-ombro`, com instrução e desenho de exemplo) e o `medir`/`metas` dele; nos exemplos de teste abaixo, `peso`, `cinturaFina`, `"2026-12-16"`, `academia-1`/`academia-2` etc. descrevem o perfil dela e, no teste do motor, viram os do exemplo (a data de partida do exemplo também é 2026-12-16, "calendário, não dado"). O teste de fronteira acusa id dela em teste do motor.
- **Discrição:** o motor chama `expoe` de `@/catalogo`.

## Global Constraints

- O código novo **não importa nada de `src/`**. O que for reaproveitado é copiado e adaptado em `novo/`.
- Copy em pt-BR com acentuação correta, franca, sem adoçar. **Rosa nunca.** Cores e tipografia: as da E1 (`TEMA`, `COR_ATRIBUTO`).
- Área de toque ≥ 44 px. Animações ≤ 300 ms. Com `prefers-reduced-motion: reduce` (`usaMovimentoReduzido()`), troca instantânea.
- Rótulo visível nunca casa com `EXPOE` (inclui nomes de medida, títulos de tela, legendas de foto e nomes de tabela no resumo do backup).
- **Números-alvo só em `novo/src/perfil/objetivo/metas.ts`** (`PARTIDA`, `CADENCIA`, `PERDA_KG_SEMANA`, metas de fase); o motor os lê por `PERFIL` (ver o Ajuste acima). Faixas de plausibilidade e intervalo de backup **não** são números-alvo e moram em `novo/src/medir/`.
- **Data só por `hojeISO()`** (`novo/src/rotina/data.ts`); tela lê o dia por `useHoje()` (E2). Módulos de `medir/` recebem a data como parâmetro.
- **Padrões da E2 (contrato "UI comum" e "Funções compartilhadas"):** estado que decide algo visível é lido com `useEstadoOuCarregando` (nada de mostrar o padrão e trocar); `Instrucao` só se renderiza pelo `<InstrucaoCompleta>`; camadas só na escada (barra 40 · descanso 45 · curta 55 · folha 60 · toast 65 · grande 70); toast e folga do fim pelas constantes de `ui/Desfazer.tsx`; nada de `:has()`; gravação que falha avisa `AVISO_FALHA_AO_SALVAR`. Datas são strings `AAAA-MM-DD`; toda conta de dias é feita em UTC sobre essas strings.
- **Fotos nunca saem do aparelho:** nenhum `fetch`, nenhum upload. Só IndexedDB e o arquivo de backup que ela mesma salva.
- **Dexie:** acrescentar uma versão nova; nunca editar uma versão anterior. A semente da partida tem versão (`SEMENTE_MEDIDAS_VERSAO`); mudou a semente, sobe o número.
- **Esquerda e direita são sempre as dela** (no desenho de frente, o lado esquerdo dela aparece à direita de quem olha).
- `git push origin main` publica no celular dela → nunca dar push. O trabalho fica em `feat/app-novo`.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **App reaberto do segundo plano no dia de medir** (ficou aberto desde a noite anterior). Esperado: a trava aparece sem precisar recarregar. Teste na Task 5 (`visibilitychange`).
2. **Dia de medir perdido** (abriu só na quinta, ou ficou duas semanas sem abrir, ou pulou a mensal). Esperado: a trava continua pedindo a medição do ciclo vigente; a fita e as fotos de uma mensal perdida são pedidas no ciclo seguinte. Teste nas Tasks 3 e 5.
3. **Fechar o app no meio da fita.** Esperado: ao reabrir, continua na próxima medida, sem perder nem duplicar o que já foi salvo. Teste nas Tasks 4, 5 e 6.
4. **Digitação errada no teclado do celular** (`955` em vez de `95,5`, vírgula ou ponto, campo vazio). Esperado: vírgula e ponto valem; vazio não salva; valor absurdo ou salto grande pede confirmação mostrando o valor anterior. Teste nas Tasks 2 e 6.
5. **Importar um arquivo que não é backup, corrompido ou com senha errada.** Esperado: nada é apagado e a mensagem diz o que houve. Teste na Task 9.

---

### Task 1: Catálogo das 12 medidas, instruções, desenhos e validação

**Files:**
- Create: `novo/src/perfil/conteudo/medidas.ts`, `novo/src/perfil/conteudo/desenhos-medidas.ts`, `novo/src/perfil/conteudo/instrucoes-medidas.ts`, `novo/src/ui/Desenho.tsx`, `novo/src/medir/ordem.ts` (`ordemDaFita`)
- Modify: `novo/src/catalogo/tipos.ts` (interface `Medida`, `medidas` em `Catalogo`), `novo/src/catalogo/perfil.ts` (`Perfil.medir`), `novo/src/catalogo/consultas.ts` (`medidaDoCatalogo`), `novo/src/perfil/conteudo.ts` (junta `MEDIDAS_CATALOGO` e as instruções no `CONTEUDO`), `novo/src/perfil/index.ts` (`medir`), `novo/src/catalogo/validar.ts` (`validarCatalogo` e `validarPerfil`), `novo/tests/exemplo/` (as 4 medidas do exemplo no catálogo, `medir`)
- Test: `novo/tests/perfil/medidas.test.ts` (as 12 dela), `novo/tests/catalogo/medidas.test.ts` (validação, com o exemplo), `novo/tests/ui/desenho.test.tsx`

**Interfaces:**
- Consumes: `IdMedida` (E2, em `tipos.ts`), `Instrucao`, `Catalogo`, `validarCatalogo`, `expoe` (E1).
- Produces:
  - em `tipos.ts`: `interface Medida { id: IdMedida; nome: string; unidade: "kg" | "cm"; instrucao: Id; desenho?: string }` (exatamente o do contrato) e `Catalogo.medidas: Medida[]`;
  - em `perfil/conteudo/medidas.ts`: `MEDIDAS_CATALOGO: Medida[]` (na ordem de medir), as instruções `i-medir-fotos` e `i-medir-fita` e os desenhos das fotos e da fita, entregues ao motor por `PERFIL.medir`;
  - no motor: `ordemDaFita(c, pesoCorporal): IdMedida[]` (`medir/ordem.ts`; dela, as 11 sem o peso) e `medidaDoCatalogo(c, id): Medida` (`catalogo/consultas.ts`), no lugar do `ORDEM_FITA` e do `medida(id)` fixos;
  - `<Desenho svg: string titulo: string>` em `ui/Desenho.tsx` (contrato; `titulo` vira o `aria-label`; dono único, E5 e E6 reusam).

**Decisões de conteúdo.** Ordem, nome visível, ponto de medida (texto do `medicoes-16-12.html`, copiado) e desenho:

| id | nome | ponto (passo central) | desenho |
|---|---|---|---|
| `peso` | Peso | Depois do banheiro, sem roupa ou só com a roupa de baixo; pés no centro, parada; uma casa decimal | balança no piso, dois pés no centro, seta "piso duro, fora do tapete" |
| `pescoco` | Pescoço | Logo abaixo do pomo de adão, cabeça reta | frente, linha no pescoço |
| `ombro` | Ombro | Volta inteira na parte mais larga, por cima dos deltoides, braços soltos | frente, linha nos ombros passando por fora dos braços |
| `busto` | Busto | Parte mais projetada do peito, braços soltos | frente, linha no peito |
| `sobBusto` | Sob-busto | Logo abaixo do peito, na linha onde ele termina | frente, linha abaixo do peito |
| `cinturaFina` | Cintura fina | Parte mais estreita entre a última costela e o osso do quadril; se nenhum ponto parecer mais fino, no meio do caminho | frente, marcas na última costela e no osso do quadril, linha entre os dois |
| `cinturaUmbigo` | Cintura no umbigo | Exatamente por cima do umbigo | frente, ponto no umbigo e linha |
| `quadril` | Quadril | Pés juntos, na parte mais saliente do bumbum; olhar de lado no espelho | **lado (perfil)**, linha no ponto mais saliente |
| `coxaE` / `coxaD` | Coxa esquerda / direita | Em pé, peso igual nas duas pernas; parte mais grossa, logo abaixo da dobra do bumbum | frente, linha só na coxa daquele lado |
| `bracoE` / `bracoD` | Braço esquerdo / direito | Braço solto e relaxado, sem contrair; no meio entre ombro e cotovelo | frente, linha só no braço daquele lado |

- **Campos comuns das 11 da fita** (das "regras pra todas" do html):
  - `quanto`: "2 medidas. Se derem mais de 0,5 cm de diferença, meça a 3ª e anote a do meio.";
  - `praRenderMais`: medir no fim de uma expiração normal, sem prender o ar nem encolher;
  - `comoSaberSeEstaCerto`: fita reta e paralela ao chão no espelho, encostada sem afundar a pele;
  - `errosComuns`: incluem "Fita torta (mais alta atrás)", "Apertar até afundar a pele", "Encolher a barriga ou prender o ar";
  - `adaptar.maisFacil`: pedir ajuda pra noiva segurar a fita atrás; `adaptar.maisDificil`: marcar o ponto com caneta de olho pra repetir no mesmo lugar no próximo mês.
- **Lados:** os passos de `coxaE`/`bracoE` (e D) dizem "a **sua** esquerda (direita)".
- **Peso:** `quanto` "1 pesagem, toda semana, no mesmo dia"; `praRenderMais`: mesmo dia, hora e lugar, e o que vale é a tendência de semanas, não uma pesagem; erros: pesar depois de água ou café, mudar a balança de lugar, pesar de roupa.
- **`i-medir-fotos`** (texto do card "Fotos do corpo" do html): celular apoiado na altura do umbigo a 2–3 m, timer de 10 s (vai no `ajusteAparelho`, que é o ajuste do celular, e não num passo: o `catalogo-real.test.ts` da E2 exige `esperas` em todo passo com "N s", e o timer da câmera não é espera dela), parede lisa, luz do dia sem contraluz, braços um pouco afastados, **sem** encolher a barriga nem empinar, marcar no chão onde ficou ela e o celular; o lado é **sempre o esquerdo** virado pro celular. Desenho: celular no apoio, pessoa a 2–3 m, duas marcas no chão.
- **`i-medir-fita`** (as "regras pra todas"). Desenho: duas figuras lado a lado, "certo" (fita reta) e "errado" (fita torta, mais alta atrás).
- **Desenhos:** `perfil/conteudo/desenhos-medidas.ts` exporta funções puras que montam strings SVG a partir de uma silhueta neutra de traço (`viewBox="0 0 100 200"`, sem `width`/`height` fixos, traço `MARCA.cores.textoSecundario`, marca da fita `MARCA.cores.acao` com `data-marca`; as cores vêm de `../marca`, nunca hex escrito): `desenhoFrente(marca: { y: number; parte: "tronco" | "coxa" | "braco"; lado?: "E" | "D"; pontos?: number[] }): string`, `desenhoPerfil(y: number): string`, `desenhoBalanca(): string`, `desenhoFotos(): string`, `desenhoFita(): string`. Silhueta neutra: não sugere corpo nenhum em particular (discrição).

- [ ] **Step 1: Escrever os testes**

```ts
// novo/tests/perfil/medidas.test.ts (as dela; MEDIDAS = CATALOGO.medidas, ORDEM_FITA = ordemDaFita(CATALOGO, "peso"), medida = (id) => medidaDoCatalogo(CATALOGO, id))
it("tem as 12 medidas, uma vez cada, com peso primeiro", () => {
  expect(MEDIDAS.map(m => m.id)).toEqual(["peso","pescoco","ombro","busto","sobBusto","cinturaFina","cinturaUmbigo","quadril","coxaE","coxaD","bracoE","bracoD"]);
  expect(ORDEM_FITA).toHaveLength(11);
});
it("peso em kg, o resto em cm", () => { expect(medida("peso").unidade).toBe("kg"); expect(MEDIDAS.filter(m => m.unidade === "cm")).toHaveLength(11); });
it("o catálogo real continua válido", () => expect(validarCatalogo(CATALOGO)).toEqual([]));
it("toda medida tem desenho SVG escalável", () => { for (const m of MEDIDAS) { expect(m.desenho).toMatch(/^<svg[^>]*viewBox="0 0 \d+ \d+"/); expect(m.desenho).not.toMatch(/<svg[^>]*\swidth=/); } });
it("coxa esquerda é marcada no lado esquerdo dela (direita de quem olha)", () => {
  const doc = new DOMParser().parseFromString(medida("coxaE").desenho!, "image/svg+xml");
  const marca = doc.querySelector("[data-marca]")!;
  expect(Number(marca.getAttribute("x1"))).toBeGreaterThan(50);
});
it("passos de lado dizem 'sua esquerda' / 'sua direita'", () => {
  expect(CATALOGO.instrucoes[medida("bracoE").instrucao].passos.join(" ")).toMatch(/sua esquerda/);
  expect(CATALOGO.instrucoes[medida("coxaD").instrucao].passos.join(" ")).toMatch(/sua direita/);
});
// novo/tests/catalogo/medidas.test.ts — validarCatalogo/validarPerfil com o perfil de exemplo quebrado (ids do exemplo)
it("medida faltando", () => expect(erros).toContain('Perfil: medida "volta-ombro" não está no catálogo'));
it("medida com unidade diferente da do vocabulário", () => expect(erros).toContain('Perfil: medida "massa" em cm, o vocabulário diz kg'));
it("medida apontando pra instrução inexistente", () => expect(erros).toContain('Medida "peso": instrução "x" não existe'));
it("medida sem desenho", () => expect(erros).toContain('Medida "peso": sem desenho'));
it("desenho com script ou atributo on*", () => expect(erros).toContain('Medida "peso": desenho com código'));
it("nome de medida que expõe", () => expect(erros).toContain('Medida "busto": nome visível expõe ("…")'));
it("instruções de fotos e fita existem", () => { expect(CATALOGO.instrucoes[PERFIL.medir.fotos.instrucao]).toBeDefined(); expect(CATALOGO.instrucoes[PERFIL.medir.fita.instrucao]).toBeDefined(); }); // no perfil e no exemplo
it("instrução de medir que não existe", () => expect(erros).toContain('Perfil: instrução de medir "x" não existe'));

// desenho.test.tsx
it("renderiza o SVG com role img e aria-label", () => { /* <Desenho svg={PERFIL.medir.fita.desenho} titulo="Como medir: regras da fita"/>, com o exemplo */ expect(screen.getByRole("img", { name: "Como medir: regras da fita" }).querySelector("svg")).not.toBeNull(); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- medidas desenho`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar tipos, desenhos, instruções, `MEDIDAS_CATALOGO`, `PERFIL.medir`, `ordemDaFita` e `<Desenho>`**

- A regra "desenho com código" do `validarCatalogo` procura `<script`, `on\w+=` e `javascript:`; ela existe porque `<Desenho>` injeta o SVG com `dangerouslySetInnerHTML`.
- A partir desta entrega, o `validarPerfil` exige as medidas de `PERFIL.medidas.ids` (dela, as 12) e o `validarCatalogo`, desenho em todas.
- `<Desenho>`: `span role="img"` com `aria-label={titulo}`, SVG com `width: 100%` e `max-height: 36vh` (o campo de digitar tem que caber com o teclado aberto).

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS (incluindo os testes de catálogo da E1–E3).

- [ ] **Step 5: Commit**

```bash
git add novo/src/catalogo novo/src/perfil/conteudo novo/src/perfil/conteudo.ts novo/src/perfil/index.ts novo/src/medir/ordem.ts novo/src/ui/Desenho.tsx novo/tests/catalogo novo/tests/perfil/medidas.test.ts novo/tests/exemplo novo/tests/ui/desenho.test.tsx
git commit -m "feat(novo): catálogo das 12 medidas com instrução de iniciante e desenho"
```

---

### Task 2: Ler e validar o valor digitado

**Files:**
- Create: `novo/src/medir/valor.ts`
- Test: `novo/tests/medir/valor.test.ts`

**Interfaces:**
- Consumes: `IdMedida`, `medida()` (Task 1).
- Produces:
  - `lerNumero(texto: string): number | null` (aceita vírgula ou ponto; arredonda a 1 casa; vazio, negativo, zero ou texto inválido → `null`);
  - `FAIXA_PLAUSIVEL: Record<IdMedida, [number, number]>`: peso [35, 250]; pescoço [25, 60]; ombro [80, 170]; busto [70, 160]; sob-busto [60, 140]; cintura fina [50, 160]; cintura no umbigo [50, 170]; quadril [70, 170]; coxas [35, 90]; braços [18, 55];
  - `LIMITE_SALTO = { kg: 3, cm: 5 }`;
  - `type Validacao = { ok: true } | { ok: false; motivo: "fora-da-faixa" | "salto"; mensagem: string }`;
  - `validarValor(id: IdMedida, valor: number, anterior?: number): Validacao`;
  - `formatar(valor: number, unidade: "kg" | "cm"): string` ("95,5 kg", "102 cm") e `formatarDelta(delta: number, unidade): string` ("▼ 0,7 kg", "▲ 1 cm", "= 0 cm").

- [ ] **Step 1: Escrever os testes**

```ts
it.each([["95,5", 95.5], ["95.5", 95.5], [" 102 ", 102], ["94,86", 94.9]])("lerNumero(%s) = %s", (t, n) => expect(lerNumero(t)).toBe(n));
it.each(["", "abc", "9,5,5", "-3", "0"])("lerNumero(%s) = null", t => expect(lerNumero(t)).toBeNull());
it("520 kg pede confirmação por estar fora da faixa", () => expect(validarValor("peso", 520, 95.5)).toEqual({ ok: false, motivo: "fora-da-faixa", mensagem: "520 kg está fora do esperado pra peso (35–250 kg). Confere?" }));
it("cintura 10 cm pede confirmação", () => expect(validarValor("cinturaFina", 10)).toMatchObject({ ok: false, motivo: "fora-da-faixa" }));
it("955 em vez de 95,5 cai fora da faixa", () => expect(validarValor("peso", 955, 95.5).ok).toBe(false));
it("salto de peso acima de 3 kg pede confirmação com o anterior", () => expect(validarValor("peso", 91, 95.5)).toEqual({ ok: false, motivo: "salto", mensagem: "Da última vez foi 95,5 kg. 91 kg é uma diferença de 4,5 kg. Confere?" }));
it("salto de 6 cm no quadril pede confirmação", () => expect(validarValor("quadril", 118, 112).ok).toBe(false));
it("variação normal passa", () => { expect(validarValor("peso", 94.8, 95.5)).toEqual({ ok: true }); expect(validarValor("quadril", 111, 112)).toEqual({ ok: true }); });
it("sem anterior só confere a faixa", () => expect(validarValor("peso", 120)).toEqual({ ok: true }));
it("formata em pt-BR", () => { expect(formatar(95.5, "kg")).toBe("95,5 kg"); expect(formatar(102, "cm")).toBe("102 cm"); expect(formatarDelta(-0.7, "kg")).toBe("▼ 0,7 kg"); expect(formatarDelta(1, "cm")).toBe("▲ 1 cm"); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- valor`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar `valor.ts`**

A faixa é conferida antes do salto. O nome na mensagem vem de `medida(id).nome` em minúsculas.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- valor`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir/valor.ts novo/tests/medir/valor.test.ts
git commit -m "feat(novo): leitura de número com vírgula e confirmação de valor absurdo ou salto"
```

---

### Task 3: Calendário de medir (puro)

**Files:**
- Create: `novo/src/medir/calendario.ts`
- Test: `novo/tests/medir/calendario.test.ts`

**Interfaces:**
- Consumes: `PERFIL.partida.data` e `PERFIL.metas.cadencia` (o `CADENCIA` de `perfil/objetivo/metas.ts`, entregue pelo `index` do perfil) de `@perfil`.
- Produces:
  - `type TipoMedir = "peso" | "completo"`;
  - `DIA_DE_MEDIR_PADRAO: number`: o dia da semana de `PERFIL.partida.data` (0 = domingo; dela, 16/12/2026, quarta → 3; o exemplo usa a mesma data);
  - `cicloVigente(hoje: string, diaSemana: number): { tipo: TipoMedir; data: string } | null`: o dia agendado mais recente ≤ `hoje`, ou `null` se não houver nenhum depois da semana da partida;
  - `proximoDiaDeMedir(hoje: string, diaSemana: number = DIA_DE_MEDIR_PADRAO): { tipo: TipoMedir; data: string }`: o dia agendado mais próximo ≥ `hoje` (inclusivo);
  - `ultimoDiaCompleto(hoje: string, diaSemana: number): string | null`: o dia `completo` agendado mais recente ≤ `hoje`.

**Regra do agendamento** (decide o que a assinatura não decide):
- As semanas são contadas a partir da **segunda-feira da semana da partida** (14/12/2026): `k = floor((d − segunda) / 7)`.
- Os dias agendados são os dias com `getUTCDay() === diaSemana` e `k ≥ 1`. A semana da partida (`k = 0`) nunca é agendada, porque a partida já foi medida.
- O tipo é `completo` quando `k % (cadencia.fitaEFotosDias / cadencia.pesoDias) === 0` (`cadencia = PERFIL.metas.cadencia`); senão, `peso`.
- Como `k` conta semanas e não dias, trocar o dia da semana não desloca o ciclo mensal.

- [ ] **Step 1: Escrever os testes**

```ts
it("o padrão é o dia da semana da partida (quarta)", () => expect(DIA_DE_MEDIR_PADRAO).toBe(3));
it("na semana da partida não há ciclo vigente", () => { expect(cicloVigente("2026-12-16", 3)).toBeNull(); expect(cicloVigente("2026-12-22", 3)).toBeNull(); });
it("23/12 é pesagem", () => expect(cicloVigente("2026-12-23", 3)).toEqual({ tipo: "peso", data: "2026-12-23" }));
it("dois dias depois, o ciclo vigente ainda é 23/12", () => expect(cicloVigente("2026-12-25", 3)).toEqual({ tipo: "peso", data: "2026-12-23" }));
it("13/01/2027 é completo, 28 dias depois da partida", () => expect(cicloVigente("2027-01-13", 3)).toEqual({ tipo: "completo", data: "2027-01-13" }));
it("o próximo é inclusivo", () => { expect(proximoDiaDeMedir("2026-12-16", 3)).toEqual({ tipo: "peso", data: "2026-12-23" }); expect(proximoDiaDeMedir("2026-12-23", 3)).toEqual({ tipo: "peso", data: "2026-12-23" }); });
it("o próximo atravessa o ano", () => expect(proximoDiaDeMedir("2027-01-07", 3)).toEqual({ tipo: "completo", data: "2027-01-13" }));
it("com uma só data, usa o dia padrão", () => expect(proximoDiaDeMedir("2026-12-16")).toEqual({ tipo: "peso", data: "2026-12-23" }));
it("domingo pertence à semana que começou na segunda anterior", () => { expect(proximoDiaDeMedir("2026-12-16", 0)).toEqual({ tipo: "peso", data: "2026-12-27" }); expect(cicloVigente("2027-01-17", 0)).toEqual({ tipo: "completo", data: "2027-01-17" }); });
it("trocar o dia não desloca o mês", () => expect(cicloVigente("2027-01-15", 5)).toEqual({ tipo: "completo", data: "2027-01-15" }));
it("último completo", () => { expect(ultimoDiaCompleto("2027-01-20", 3)).toBe("2027-01-13"); expect(ultimoDiaCompleto("2027-01-12", 3)).toBeNull(); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- calendario`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar `calendario.ts`**

Conta de dias com `Date.UTC` sobre as partes da string. Nada de `new Date()` sem argumento.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- calendario`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir/calendario.ts novo/tests/medir/calendario.test.ts
git commit -m "feat(novo): calendário de medir (peso semanal, completo a cada 4 semanas)"
```

---

### Task 4: Banco — medições, fotos, partida semeada e `ultimaMedicao`

**Files:**
- Create: `novo/src/dados/medicoes.ts`, `novo/src/dados/fotos.ts`
- Modify: `novo/src/dados/banco.ts` (E2; acrescenta `version(3)`), `novo/src/dados/contexto.ts` (E2; preenche as medidas)
- Test: `novo/tests/dados/medicoes.test.ts`, `novo/tests/dados/fotos.test.ts`

**Interfaces:**
- Consumes: `db` (`novo/src/dados/banco.ts`) e a tabela `estado` (`{ chave: string; valor: unknown }`) da E2; `PERFIL.partida: { data: string; medidas: Readonly<Record<IdMedida, number>> }` (entrega Perfil); `contextoAvaliacao` (E2).
- Produces:
  - **`db.version(3)`** (E2 = 1, E3 = 2, E4 = 3): `medicoes: "++id, data, [medida+data]"` e `fotos: "++id, data, [data+vista]"`. O Blob fica num campo **não indexado**;
  - `interface Medicao { id?: number; medida: IdMedida; valor: number; data: string }`;
  - `type Vista = "frente" | "lado" | "costas"`, `VISTAS: Vista[]` e `interface Foto { id?: number; data: string; vista: Vista; blob: Blob }`;
  - em `medicoes.ts`:
    - `SEMENTE_MEDIDAS_VERSAO = 1`;
    - `semearPartida(): Promise<void>`: idempotente, guiada pela chave de estado `semente:medidas`;
    - `gravarMedicao(medida: IdMedida, valor: number, data: string): Promise<void>`: um valor por medida por dia (substitui);
    - `medicoesDesde(data: string): Promise<Medicao[]>`;
    - `historico(medida: IdMedida): Promise<Medicao[]>` (data crescente);
    - `ultimaMedicao(): Promise<Partial<Record<IdMedida, number>>>` (contrato);
  - em `fotos.ts`:
    - `gravarFoto(data: string, vista: Vista, blob: Blob): Promise<void>`: uma por vista por dia (substitui);
    - `fotosDesde(data: string): Promise<Foto[]>`;
    - `fotosPorData(): Promise<{ data: string; vistas: Partial<Record<Vista, Foto>> }[]>` (data decrescente).

- [ ] **Step 1: Escrever os testes**

Cada teste abre o banco limpo (`await db.delete(); await db.open()`).

```ts
// medicoes.test.ts
it("a partida entra como primeira medição", async () => { await semearPartida(); expect(await ultimaMedicao()).toEqual(PERFIL.partida.medidas); expect(await db.medicoes.count()).toBe(PERFIL.medidas.ids.length); });
it("semear duas vezes não duplica", async () => { await semearPartida(); await semearPartida(); expect(await db.medicoes.count()).toBe(PERFIL.medidas.ids.length); });
it("semente com versão antiga é refeita só na data da partida", async () => {
  await semearPartida(); await gravarMedicao("peso", 94, "2026-12-23");
  await db.estado.put({ chave: "semente:medidas", valor: 0 }); await semearPartida();
  expect(await db.medicoes.count()).toBe(PERFIL.medidas.ids.length + 1);
});
it("gravar duas vezes no mesmo dia substitui", async () => { await gravarMedicao("peso", 94, "2026-12-23"); await gravarMedicao("peso", 93.8, "2026-12-23"); expect((await historico("peso")).filter(m => m.data === "2026-12-23")).toEqual([expect.objectContaining({ valor: 93.8 })]); });
it("ultimaMedicao pega a mais recente de cada medida", async () => { await semearPartida(); await gravarMedicao("peso", 93.8, "2026-12-23"); expect(await ultimaMedicao()).toMatchObject({ peso: 93.8, cinturaFina: 102 }); });
it("historico vem em ordem de data", async () => { /* grava 30/12 e depois 23/12 */ expect((await historico("peso")).map(m => m.data)).toEqual(["2026-12-16", "2026-12-23", "2026-12-30"]); });
it("contextoAvaliacao traz as últimas medidas", async () => { await semearPartida(); expect((await contextoAvaliacao("2026-12-16")).medidas).toEqual(PERFIL.partida.medidas); });
it("as tabelas da E2 e da E3 continuam lá", () => { expect(db.tables.map(t => t.name)).toEqual(expect.arrayContaining(["marcacoes", "estado", "sessoes", "medicoes", "fotos"])); });

// fotos.test.ts (o fake-indexeddb não devolve Blob com métodos: os testes conferem data e vista, não os bytes)
it("uma foto por vista por dia", async () => { await gravarFoto("2027-01-13", "frente", new Blob(["a"])); await gravarFoto("2027-01-13", "frente", new Blob(["b"])); expect(await db.fotos.count()).toBe(1); });
it("fotosPorData agrupa e ordena da mais nova pra mais antiga", async () => { /* 16/12 frente+lado, 13/01 frente */ expect((await fotosPorData()).map(g => [g.data, Object.keys(g.vistas).sort()])).toEqual([["2027-01-13", ["frente"]], ["2026-12-16", ["frente", "lado"]]]); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- dados/medicoes dados/fotos`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar**

- **Versão do Dexie:** `version(3)` acrescenta só as duas tabelas novas.
- **`semearPartida`:** se `estado["semente:medidas"]` < `SEMENTE_MEDIDAS_VERSAO`, apaga as medições com `data === PERFIL.partida.data`, grava as da partida (`PERFIL.partida.medidas`; dela, 12) e grava a versão, tudo numa transação. Mudou a partida no perfil → sobe `SEMENTE_MEDIDAS_VERSAO`.
- **Chamada:** `semearPartida()` é chamada no `main.tsx`, antes do primeiro render, **na mesma corrente do `iniciarSomNoMaximo(1500)` da E2** (sem top-level await; com teto; nunca rejeita: semente que falha ou trava não deixa a tela em branco, e o `contextoAvaliacao` já cobre a semente ausente com `PERFIL.partida`), e depois de restaurar um backup (Task 9). Teste: com `semearPartida` rejeitando, o app ainda renderiza.
- **`contextoAvaliacao`:** o campo `medidas` passa a ser `{ ...PERFIL.partida.medidas, ...(await ultimaMedicao()) }` (a partida cobre o caso de semente ainda não gravada), lido **dentro** da função: o `useContextoAvaliacao` é liveQuery, então salvar uma medida atualiza meta, barra e níveis do Início sem recarregar.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS (incluindo os testes da E2 e da E3).

- [ ] **Step 5: Commit**

```bash
git add novo/src/dados novo/src/main.tsx novo/tests/dados
git commit -m "feat(novo): medições e fotos no Dexie, partida de 16/12 semeada com versão"
```

---

### Task 5: Situação do dia de medir (o que falta, adiar, pular, retomada)

**Files:**
- Create: `novo/src/medir/situacao.ts`, `novo/src/medir/useSituacaoDoDia.ts`
- Test: `novo/tests/medir/situacao.test.ts`, `novo/tests/medir/use-situacao.test.tsx`

**Interfaces:**
- Consumes: `cicloVigente`, `proximoDiaDeMedir`, `ultimoDiaCompleto`, `DIA_DE_MEDIR_PADRAO` (Task 3); `medicoesDesde`, `fotosDesde`, `Vista`, `VISTAS` (Task 4); `ordemDaFita(PERFIL.catalogo, PERFIL.medidas.pesoCorporal)` (Task 1); `db.estado`; `useHoje()` (E2).
- Produces:

```ts
type Etapa = { etapa: "peso" } | { etapa: "fotos" } | { etapa: "fita"; medida: IdMedida };
type SituacaoMedir =
  | { status: "livre"; proximo: { tipo: TipoMedir; data: string }; adiadoAte?: string }
  | { status: "pendente"; ciclo: string; tipo: TipoMedir; atrasado: boolean; podeAdiar: boolean;
      feito: { peso: boolean; fotos: Vista[]; fita: IdMedida[]; pulados: IdMedida[]; fotosPuladas: boolean };
      proxima: Etapa };
```

  - `lerDiaDeMedir(): Promise<number>` (estado `diaDeMedir`, padrão `DIA_DE_MEDIR_PADRAO`) e `gravarDiaDeMedir(dia: number): Promise<void>`;
  - `situacaoDoDia(hoje: string): Promise<SituacaoMedir>`;
  - `adiar(ciclo: string, hoje: string): Promise<boolean>`: grava `adiamento:<ciclo>` = dia seguinte; devolve `false` se já existe;
  - `pularMedida(ciclo: string, medida: IdMedida): Promise<void>` e `pularFotos(ciclo: string): Promise<void>`: gravam em `medir:<ciclo>` (`{ pulados: IdMedida[]; fotosPuladas: boolean }`);
  - `useSituacaoDoDia(): SituacaoMedir | undefined` (`undefined` = carregando).

**Regras** (decidem o que os tipos não decidem):
- **Ciclo vigente:** sem ciclo vigente, a situação é `livre`.
- **Mensal perdida:** se o ciclo vigente é `peso`, mas `ultimoDiaCompleto` existe e não há `cinturaFina` com `data ≥` ele, o tipo vira `completo`. A fita e as fotos contam a partir desse dia completo. O peso conta a partir do ciclo.
- **Feito:**
  - peso: há `peso` com `data ≥ ciclo`;
  - fotos: as vistas com `data ≥ início`;
  - fita: as medidas da ordem da fita (`ordemDaFita`) com `data ≥ início`.
- **Concluído:** quando há peso e, se `completo`, as 3 vistas (ou fotos puladas) e cada medida da fita feita ou pulada. Concluído → `livre`.
- **Adiado:** se `adiamento:<ciclo>` existe e `hoje <` o valor dele, a situação é `livre` com `adiadoAte`. `podeAdiar` é `false` quando a chave existe.
- **`atrasado`:** `hoje > ciclo`.
- **Peso não se pula** (é a medida da semana; pra um dia ruim existe o adiar).
- **Hook:** `useLiveQuery` sobre `situacaoDoDia(hoje)`, com `hoje = useHoje()` da E2 (relido no `visibilitychange`, no `focus` e a cada minuto). Nada de segundo relógio aqui.

- [ ] **Step 1: Escrever os testes**

Partida semeada e dia de medir padrão (quarta) em todos.

```ts
it("na semana da partida está livre, com o próximo em 23/12", async () => expect(await situacaoDoDia("2026-12-16")).toEqual({ status: "livre", proximo: { tipo: "peso", data: "2026-12-23" } }));
it("23/12 sem peso: pendente, começa pelo peso, pode adiar", async () => expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "pendente", tipo: "peso", proxima: { etapa: "peso" }, podeAdiar: true, atrasado: false }));
it("pesou: livre", async () => { await gravarMedicao("peso", 95, "2026-12-23"); expect((await situacaoDoDia("2026-12-23")).status).toBe("livre"); });
it("perdeu a quarta: na quinta continua pendente e atrasado", async () => expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", ciclo: "2026-12-23", atrasado: true }));
it("retomada: peso + frente feitos → faltam fotos", async () => { /* 13/01: peso e foto frente */ expect(await situacaoDoDia("2027-01-13")).toMatchObject({ proxima: { etapa: "fotos" }, feito: { fotos: ["frente"] } }); });
it("retomada na fita: segue a próxima da ordem", async () => { /* 13/01: peso, 3 fotos, pescoço, ombro */ expect((await situacaoDoDia("2027-01-13")).proxima).toEqual({ etapa: "fita", medida: "busto" }); });
it("pular uma medida passa pra seguinte; tudo feito ou pulado libera", async () => { /* pula busto */ expect(...proxima).toEqual({ etapa: "fita", medida: "sobBusto" }); /* grava o resto */ expect(status).toBe("livre"); });
it("adiar uma vez: livre até amanhã; amanhã trava sem poder adiar", async () => {
  expect(await adiar("2026-12-23", "2026-12-23")).toBe(true);
  expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "livre", adiadoAte: "2026-12-24" });
  expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", podeAdiar: false });
  expect(await adiar("2026-12-23", "2026-12-24")).toBe(false);
});
it("mensal perdida vira completo na semana seguinte", async () => { /* 13/01 só peso */ expect(await situacaoDoDia("2027-01-20")).toMatchObject({ status: "pendente", tipo: "completo", ciclo: "2027-01-20" }); });
it("dia de medir configurado é respeitado", async () => { await gravarDiaDeMedir(5); expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "livre", proximo: { data: "2026-12-25" } }); });

// use-situacao.test.tsx (hojeISO mockado com vi.mock("@/rotina/data"); o useHoje da E2 o relê)
it("começa undefined (carregando) e depois resolve");
it("ao voltar pro primeiro plano num dia novo, recalcula", async () => { /* hoje 22/12 → livre; muda o mock pra 23/12; dispara visibilitychange com document.visibilityState "visible" */ await waitFor(() => expect(result.current?.status).toBe("pendente")); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- situacao`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar `situacao.ts` e `useSituacaoDoDia.ts`**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo -- situacao`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir/situacao.ts novo/src/medir/useSituacaoDoDia.ts novo/tests/medir
git commit -m "feat(novo): situação do dia de medir com retomada, adiar 1 vez e mensal perdida"
```

---

### Task 6: Trava e tela `/medir`

**Files:**
- Create: `novo/src/medir/TravaDeMedir.tsx`, `novo/src/ui/imagem.ts`, `novo/src/medir/foto.ts`, `novo/src/telas/Medir.tsx`, `novo/src/telas/medir/Abertura.tsx`, `novo/src/telas/medir/PassoMedida.tsx`, `novo/src/telas/medir/EtapaFotos.tsx`, `novo/src/telas/medir/AntesDaFita.tsx`, `novo/src/telas/medir/Conclusao.tsx`
- Modify: `novo/src/rotas.tsx` (rota `/medir` irmã da rota-layout da E1, fora das abas, com o mesmo `errorElement: <ErroTela />`; o `element` do layout vira `<TravaDeMedir><App /></TravaDeMedir>`; o `*` → `/` continua o último filho do layout), `novo/src/telas/ItemAberto.tsx` (alvo `medir`)
- Test: `novo/tests/telas/medir.test.tsx`, `novo/tests/ui/imagem.test.ts`

**Interfaces:**
- Consumes: `useSituacaoDoDia`, `adiar`, `pularMedida`, `pularFotos`, `SituacaoMedir` (Task 5); `gravarMedicao`, `gravarFoto`, `historico`, `ultimaMedicao` (Task 4); `lerNumero`, `validarValor`, `formatar`, `formatarDelta` (Task 2); `PERFIL.catalogo.medidas`, `medidaDoCatalogo`, `ordemDaFita`, `PERFIL.medir` (fotos e fita: instrução e desenho), `<Desenho>` (Task 1); `CATALOGO.instrucoes`; `<Toque>`, `<Check>`, `usaMovimentoReduzido` (E1); `hojeISO` (E2).
- Produces:
  - `<TravaDeMedir>{children}</TravaDeMedir>`: situação `undefined` → tela de carregamento creme, sem conteúdo; `pendente` → `<Navigate to="/medir" replace>`; `livre` → `children`;
  - `comprimirImagem(arquivo: Blob, ladoMax: number, deps?: { decodificar?: (b: Blob) => Promise<ImageBitmap> }): Promise<Blob>` em `novo/src/ui/imagem.ts` (dono único; a E5 reusa no mural com 1280): lado maior ≤ `ladoMax`, JPEG 0,85; se o navegador não decodificar, devolve o original. As fotos do corpo usam `LADO_FOTO = 1600` (constante em `medir/foto.ts`);
  - `pedirArmazenamentoPersistente(): Promise<void>` em `novo/src/medir/foto.ts`: chama `navigator.storage?.persist?.()` (é chamada ao gravar uma foto);
  - rota `/medir`: com a situação `livre`, faz `<Navigate to="/" replace>`.

**Fluxo e copy** (do mockup `lista-progresso.html`, tela "Dia de medir"):
- **Abertura** (fundo vermelho de ação, `bg-acao`, texto `text-card`; hex só na marca):
  - kicker "Hoje é dia de medir" (se `atrasado`: "A medição de {dia da semana} ficou pra trás");
  - título "Antes de tudo, 10 minutos" (`completo`) ou "Antes de tudo, 2 minutos" (`peso`);
  - linha "O app abre depois disso. Em jejum, depois do banheiro.";
  - etapas com check de status (só leitura): "Peso", "3 fotos · mesma marca no chão", "Fita · 11 medidas, cada uma com o como". Só "Peso" quando o tipo é `peso`;
  - botão branco "Começar" ou, se algo já foi feito, "Continuar medindo";
  - link "Não deu hoje? Adiar pra amanhã (1 vez)" só com `podeAdiar`. Sem ele: "Você já adiou esta medição uma vez.";
  - adiar volta pra `/`.
- **`PassoMedida`** (peso e cada medida da fita):
  - cabeçalho com o nome e "n de 11" na fita;
  - `<Desenho>` com `titulo="Como medir: {nome}"`;
  - os passos numerados da instrução, sempre visíveis, **pelo `<InstrucaoCompleta>`** (E2, a única renderização de `Instrucao`); pra mostrar só os passos com o resto recolhido atrás do "Ver tudo", acrescentar uma prop opcional a ele (registrar no contrato), sem renderizar campo à mão. O mesmo vale pra `AntesDaFita` e `EtapaFotos`;
  - campo `inputMode="decimal"` com a unidade ao lado e o valor anterior como dica ("da última vez: 102 cm");
  - botão "Salvar" logo abaixo do campo, não fixo no rodapé, pra ficar visível com o teclado aberto;
  - "Ver tudo" expande pra render mais, como saber, erros e adaptar;
  - na fita, "Não consegui medir esta" pede confirmação e chama `pularMedida`;
  - `validarValor` falhando mostra a mensagem com "Corrigir" (devolve o foco ao campo) e "Está certo, salvar".
- **`AntesDaFita`:** aparece uma vez, antes da primeira medida da fita (quando `feito.fita` e `pulados` estão vazios). Mostra a instrução e o desenho de `PERFIL.medir.fita` (dela, `i-medir-fita`), com o botão "Entendi, começar".
- **`EtapaFotos`:**
  - instrução e desenho de `PERFIL.medir.fotos` (dela, `i-medir-fotos`);
  - 3 cartões Frente / Lado (esquerdo) / Costas, cada um com `<input type="file" accept="image/*">` **sem** `capture` (permite câmera ou galeria) e miniatura com "Trocar" depois de salva;
  - "Seguir" só habilita com as 3;
  - "Sem fotos hoje" pede confirmação e chama `pularFotos`.
- **Conclusão:**
  - "Medição concluída", com a variação de cada medida contra a anterior (`formatarDelta`);
  - se houve fotos: "As fotos só existem neste celular. Faça um backup." com link pra `/ajustes`;
  - botão "Ir pro app".
- **Salvar e avançar:** cada valor e cada foto é gravado no ato. A etapa seguinte vem sempre de `situacao.proxima`, nunca de um estado local; por isso fechar o app não perde nada.
- **Animação:** troca de etapa desliza 24 px com fade em 200 ms; com movimento reduzido, troca seca.
- **Item com `alvo: { tipo: "medir" }`:** no `ItemAberto`, o `<Check aparencia="botao">` fixo da E1/E2 dá lugar a um botão "Ir medir" no mesmo bloco preso (`min-h-toque`), que navega pra `/medir` (não marca). É o mesmo ramo do "Abrir o treino" da E3 (hoje `item.alvo?.tipo === "treino"` em `ItemAberto.tsx`): estender pra qualquer `alvo` e navegar por `rotaDoItem(item)` (`rotina/rota-item.ts`, E3, já devolve `/medir`), nunca por `/medir` escrito à mão. No Início, o toque no nome já vai por `rotaDoItem`, então um item com `alvo` medir abre `/medir` direto de lá.

- [ ] **Step 1: Escrever os testes**

`medir.test.tsx` monta as rotas reais num `MemoryRouter`, com `hojeISO` mockado, partida semeada e `@/ui/imagem` mockado (`comprimirImagem` devolve o próprio arquivo).

```ts
it("carregando: não mostra nem o Início nem a trava (sem piscar)", () => { expect(screen.queryByText("Fundação")).toBeNull(); expect(screen.queryByText("Hoje é dia de medir")).toBeNull(); });
it("dia de medir: abrir '/' cobre o app, sem a barra de abas", async () => { expect(await screen.findByText("Hoje é dia de medir")).toBeVisible(); expect(screen.queryByRole("link", { name: "Início" })).toBeNull(); });
it("dia livre: /medir volta pro Início", async () => { /* hoje 2026-12-16 */ expect(await screen.findByText("Fundação")).toBeVisible(); });
it("o passo do peso mostra o como medir e o desenho", async () => { /* Começar */ expect(screen.getByRole("img", { name: "Como medir: Peso" })).toBeVisible(); expect(screen.getByText(/Depois do banheiro/)).toBeVisible(); });
it("520 pede confirmação; Corrigir mantém no passo; 'Está certo' salva", async () => { /* digita 520 → Salvar */ expect(screen.getByText(/fora do esperado/)).toBeVisible(); /* Corrigir */ expect(await db.medicoes.where({ data: "2026-12-23" }).count()).toBe(0); });
it("dia de peso: '95,1' + Salvar conclui e libera o app", async () => { expect(await screen.findByText("Medição concluída")).toBeVisible(); expect(screen.getByText("▼ 0,4 kg")).toBeVisible(); /* Ir pro app → Início */ });
it("campo vazio não salva", async () => { expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled(); });
it("retomada no meio da fita", async () => { /* 13/01 com peso, 3 fotos, pescoço gravados */ /* Continuar medindo */ expect(await screen.findByRole("heading", { name: "Ombro" })).toBeVisible(); expect(screen.getByText("2 de 11")).toBeVisible(); });
it("antes da primeira medida da fita aparecem as regras", async () => { expect(await screen.findByRole("img", { name: "Como medir: regras da fita" })).toBeVisible(); });
it("foto enviada aparece com 'Trocar' e pede armazenamento persistente", async () => { await userEvent.upload(screen.getByLabelText("Frente"), new File(["x"], "f.jpg", { type: "image/jpeg" })); expect(await screen.findByRole("button", { name: "Trocar frente" })).toBeVisible(); expect(persist).toHaveBeenCalled(); });
it("adiar: volta pro Início; no dia seguinte trava sem a opção de adiar", async () => { expect(await screen.findByText("Você já adiou esta medição uma vez.")).toBeVisible(); expect(screen.queryByText(/Adiar pra amanhã/)).toBeNull(); });
it("item com alvo medir mostra 'Ir medir' e não marca", async () => { /* catálogo de teste com alvo medir */ });

// imagem.test.ts
it("se o navegador não decodifica a imagem, guarda o original", async () => { const f = new Blob(["x"]); expect(await comprimirImagem(f, 1600, { decodificar: () => Promise.reject(new Error()) })).toBe(f); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas/medir imagem`. Esperado: falha.

- [ ] **Step 3: Implementar trava, telas, `imagem.ts` e `foto.ts`**

`comprimirImagem` usa `createImageBitmap` e um `<canvas>` (`toBlob("image/jpeg", 0.85)`). As miniaturas usam `URL.createObjectURL`, com `revokeObjectURL` no desmontar.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir novo/src/ui/imagem.ts novo/src/telas novo/src/rotas.tsx novo/tests
git commit -m "feat(novo): dia de medir trava o app (peso, fotos, fita) com como medir e retomada"
```

---

### Task 7: Progresso — KPIs, gráfico do peso e medidas

**Files:**
- Create: `novo/src/medir/resumo.ts`, `novo/src/medir/grafico.ts`, `novo/src/ui/GraficoPeso.tsx`, `novo/src/telas/ProgressoMedidas.tsx`
- Modify: `novo/src/telas/Progresso.tsx` (substitui o `<EmBreve titulo="Progresso">` da E1; o `<h1>` "Progresso" continua, o `casca.test.tsx` da E1 procura esse título), `novo/src/rotas.tsx` (`/progresso/medidas`, filha do layout, antes do `*`)
- Test: `novo/tests/medir/resumo.test.ts`, `novo/tests/medir/grafico.test.ts`, `novo/tests/telas/progresso.test.tsx`

**Interfaces:**
- Consumes: `historico`, `Medicao` (Task 4); `formatar`, `formatarDelta` (Task 2); `PERFIL.catalogo.medidas` (Task 1); `PERFIL.partida` e `PERFIL.metas.perdaKgSemana` (o `PERDA_KG_SEMANA` do perfil); a fase atual (estado `faseAtual`, padrão `PERFIL.faseInicial`) e `Fase.criteriosSaida` (E2).
- Produces:
  - `interface Kpi { atual: number; delta: number | null }`;
  - `kpis(h: Record<IdMedida, Medicao[]>): { peso: Kpi; cintura: Kpi; cq: Kpi | null }`, em `resumo.ts`:
    - cintura = `cinturaFina`;
    - `cq` = cintura fina ÷ quadril da mesma data, com 2 casas;
    - o `delta` é contra a medição anterior da mesma medida;
  - `numeroDaMedicao(h): { n: number; data: string }`: n = quantas datas têm `cinturaFina`; a data é a mais recente delas;
  - `metaDePeso(fase: Fase): number | null`: o `valor` do critério de saída `{ tipo: "medida-max", medida: "peso" }`, ou `null`;
  - `pesoSemanal(pesos: Medicao[]): Medicao[]`: um ponto por semana (segunda a domingo), o último da semana;
  - `geometriaGrafico(e: { pesos: Medicao[]; partida: { data: string; valor: number }; meta: number | null; perdaKgSemana: [number, number]; largura: number; altura: number }): { pontos: { x: number; y: number; data: string; valor: number }[]; linha: string; metaY: number | null; faixa: string; yMin: number; yMax: number }`, em `grafico.ts`;
  - `<GraficoPeso>`: SVG próprio, com a linha na cor de ação (`TEMA.cores.acao`), a meta tracejada em `TEMA.cores.concluido` e a faixa esperada na mesma cor a 12% de opacidade (cores lidas do `TEMA`, nunca hex escrito: o teste de fronteira recusa hex no motor). Tem `role="img"` e `aria-label` com o resumo em texto ("Peso de 95,5 em 16/12 a 93,1 em 13/01. Meta da fase: 87.").

**Regras do gráfico:**
- O eixo x vai da data da partida até o mais tarde entre a última pesagem e a partida + 8 semanas.
- O eixo y cobre os pesos, a meta e a faixa, com 1 kg de folga.
- A faixa esperada sai da partida: na semana n, o limite de cima é `max(meta, partida − 0,5·n)` e o de baixo é `max(meta, partida − 0,7·n)`. Os números vêm de `PERDA_KG_SEMANA`.

**Tela Progresso** (mockup `lista-progresso.html`):
- kicker "Medição {n} · {dd/mm}" e título "Progresso" (serifa);
- link "Ajustes" no topo à direita, pra `/ajustes`;
- 3 KPIs: Peso, Cintura e "C ÷ Q", com o delta pelo `formatarDelta` em texto secundário e neutro. A cor não julga;
- card do gráfico com a legenda "peso semanal · tracejado = meta da fase · faixa = ritmo esperado";
- card de medidas: Quadril, Cintura no umbigo e "Coxa E / D", no formato "partida → atual", e o link "ver todas as medidas ›";
- `/progresso/medidas`: as 12 medidas em ordem, cada uma com atual, data e "desde 16/12: {delta}".

- [ ] **Step 1: Escrever os testes**

```ts
// resumo.test.ts
it("só com a partida, deltas nulos e C ÷ Q 0,91", () => expect(kpis(hPartida)).toEqual({ peso: { atual: 95.5, delta: null }, cintura: { atual: 102, delta: null }, cq: { atual: 0.91, delta: null } }));
it("delta contra a anterior", () => expect(kpis(hCom2327).peso).toEqual({ atual: 94.8, delta: -0.7 }));
it("metaDePeso lê o critério de saída", () => { expect(metaDePeso(faseCom({ tipo: "medida-max", medida: "peso", valor: 87 }))).toBe(87); expect(metaDePeso(faseSemPeso)).toBeNull(); });
it("pesoSemanal fica com a última pesagem da semana", () => expect(pesoSemanal([p("2026-12-21", 95), p("2026-12-23", 94.6)]).map(m => m.valor)).toEqual([94.6]));
it("numeroDaMedicao conta as completas", () => expect(numeroDaMedicao(hCom0113)).toEqual({ n: 2, data: "2027-01-13" }));

// grafico.test.ts
it("só a partida: um ponto na margem esquerda", () => { const g = geometriaGrafico(...); expect(g.pontos).toHaveLength(1); expect(g.pontos[0].x).toBeLessThan(20); });
it("pontos em ordem de x e meta dentro do eixo", () => { expect(xs).toEqual([...xs].sort((a, b) => a - b)); expect(g.metaY).toBeGreaterThan(0); expect(g.metaY).toBeLessThan(altura); });
it("a faixa nunca desce abaixo da meta", () => { /* 30 semanas → todos os y da faixa ≤ metaY (y cresce pra baixo) */ });
it("sem meta: metaY null e não quebra", () => expect(geometriaGrafico({ ...e, meta: null }).metaY).toBeNull());

// progresso.test.tsx
it("mostra os KPIs da partida", async () => { expect(await screen.findByText("95,5")).toBeVisible(); expect(screen.getByText("102")).toBeVisible(); expect(screen.getByText("0,91")).toBeVisible(); });
it("depois de uma pesagem mostra a variação", async () => expect(await screen.findByText("▼ 0,7 kg")).toBeVisible());
it("o gráfico descreve a meta da fase", async () => expect(await screen.findByRole("img", { name: /Meta da fase: 87/ })).toBeVisible());
it("'ver todas as medidas' abre as 12", async () => { /* clica */ expect(await screen.findAllByRole("listitem")).toHaveLength(12); });
it("tem acesso a Ajustes", async () => expect(await screen.findByRole("link", { name: "Ajustes" })).toHaveAttribute("href", expect.stringContaining("/ajustes")));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- resumo grafico progresso`. Esperado: falha.

- [ ] **Step 3: Implementar `resumo.ts`, `grafico.ts`, `<GraficoPeso>` e as telas**

A barra do gráfico e a do KPI animam a entrada (≤ 300 ms). Com movimento reduzido, aparecem prontas.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir novo/src/ui/GraficoPeso.tsx novo/src/telas novo/src/rotas.tsx novo/tests
git commit -m "feat(novo): Progresso com KPIs, gráfico do peso contra a meta da fase e medidas"
```

---

### Task 8: Galeria por data e comparação lado a lado

**Files:**
- Create: `novo/src/ui/FotoBlob.tsx`, `novo/src/telas/ProgressoFotos.tsx`, `novo/src/telas/progresso/Galeria.tsx`
- Modify: `novo/src/telas/Progresso.tsx` (galeria abaixo das medidas), `novo/src/rotas.tsx` (`/progresso/fotos/:data`)
- Test: `novo/tests/telas/fotos.test.tsx`

**Interfaces:**
- Consumes: `fotosPorData`, `gravarFoto`, `Vista`, `VISTAS` (Task 4); `comprimirImagem`, `LADO_FOTO`, `pedirArmazenamentoPersistente` (Task 6); `PERFIL.partida.data`.
- Produces:
  - `<FotoBlob blob: Blob alt: string className?>`: cria a URL do Blob e a revoga ao desmontar;
  - rota `/progresso/fotos/:data`.

**Decisões:**
- **Discrição:** as miniaturas na galeria ficam desfocadas (`blur-md`), cada card com o rótulo "{dd/mm} · {n} fotos". A foto nítida só aparece na tela de comparação, que é aberta com um toque.
- **Comparação:** abas Frente / Lado / Costas (padrão Frente). Duas colunas, "{data anterior}" à esquerda e "{esta data}" à direita. A anterior é a data mais recente **antes** desta que tenha a mesma vista.
  - Sem anterior: só esta, com "Primeira série. A comparação aparece na próxima."
  - Vista ausente nesta data: "Sem foto de {vista} nesse dia."
- **Fotos da partida:** se não houver nenhuma foto com `data === PERFIL.partida.data`, a galeria mostra o card "Fotos de {dd/mm da partida}" (dela, "Fotos de 16/12") com "Adicionar". Ele abre os mesmos 3 cartões da `EtapaFotos` (reaproveitar o componente com a data como prop), gravando com a data da partida. As fotos que ela tirou em 16/12 entram pela galeria do celular.

- [ ] **Step 1: Escrever os testes**

```ts
it("sem fotos: oferece adicionar as de 16/12 e grava com a data da partida", async () => { /* Adicionar → upload Frente */ expect((await db.fotos.toArray())[0].data).toBe("2026-12-16"); });
it("galeria agrupa por data, mais nova primeiro, desfocada", async () => { const cards = await screen.findAllByRole("link", { name: /fotos/ }); expect(cards[0]).toHaveAccessibleName("13/01 · 3 fotos"); expect(cards[0].querySelector("img")!.className).toMatch(/blur-md/); });
it("tocar abre a comparação com a anterior", async () => { /* clica 13/01 */ expect(await screen.findByText("16/12")).toBeVisible(); expect(screen.getByText("13/01")).toBeVisible(); expect(screen.getAllByRole("img")).toHaveLength(2); });
it("trocar de vista troca as duas fotos", async () => { /* aba Lado */ expect(screen.getByRole("tab", { name: "Lado" })).toHaveAttribute("aria-selected", "true"); });
it("primeira série sem anterior avisa", async () => expect(await screen.findByText("Primeira série. A comparação aparece na próxima.")).toBeVisible());
it("revoga as URLs ao sair", async () => { /* unmount */ expect(URL.revokeObjectURL).toHaveBeenCalled(); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas/fotos`. Esperado: falha.

- [ ] **Step 3: Implementar galeria, comparação e `<FotoBlob>`**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/ui/FotoBlob.tsx novo/src/telas novo/src/rotas.tsx novo/tests/telas/fotos.test.tsx
git commit -m "feat(novo): galeria de fotos por data (discreta) e comparação lado a lado"
```

---

### Task 9: Backup local — formato, cifra, exportar e restaurar

**Files:**
- Create: `novo/src/medir/backup.ts`, `novo/src/medir/cifra.ts`, `novo/src/medir/arquivo.ts`, `novo/src/medir/backup-lembrete.ts`
- Test: `novo/tests/medir/backup.test.ts`, `novo/tests/medir/cifra.test.ts`, `novo/tests/medir/arquivo.test.ts`

**Interfaces:**
- Consumes: `db` (todas as tabelas, via `db.tables`), `semearPartida` (Task 4). As tabelas `sessoes` e `series` (E3, banco v2) já existem e entram sozinhas; os rótulos delas já estão em `ROTULO_TABELA` abaixo. Restaurar com um rascunho de treino aberto em outra aba não é caso (uma janela só); restaurar substitui as sessões, inclusive rascunhos.
- Produces:
  - **`cifra.ts`:**
    - `cifrar(texto: string, senha: string): Promise<string>` e `decifrar(base64: string, senha: string): Promise<string>`;
    - AES-GCM, chave por PBKDF2-SHA256 com 250 000 iterações, `salt(16) || iv(12) || cifra` em base64 (copiado de `src/lib/backup.ts`).
  - **`backup.ts`:**
    - `class ErroBackup extends Error { tipo: "formato" | "senha" }`;
    - `interface ConteudoBackup { formato: 1; criadoEm: string; versaoBanco: number; tabelas: Record<string, unknown[]> }`;
    - `montarBackup(criadoEm: string): Promise<ConteudoBackup>`: todas as tabelas de `db.tables`. Todo valor `instanceof Blob`, em qualquer campo, vira `{ __blob: base64, tipo }`;
    - `gerarArquivoDeBackup(criadoEm: string, senha: string): Promise<{ nome: string; blob: Blob }>`:
      - nome `treino-AAAA-MM-DD.backup` (neutro);
      - conteúdo `{"app":"treino-novo","formato":1,"criadoEm":…,"dados":<cifrado>}`;
    - `lerArquivoDeBackup(texto: string, senha: string): Promise<ConteudoBackup>`. Lança `ErroBackup("formato")` com "Esse arquivo não é um backup deste app." e `ErroBackup("senha")` com "Senha errada ou arquivo danificado.";
    - `interface LinhaResumo { tabela: string; rotulo: string; noBackup: number; aqui: number }`;
    - `resumirSubstituicao(c: ConteudoBackup): Promise<{ linhas: LinhaResumo[]; ignoradas: string[]; criadoEm: string }>`;
    - `ROTULO_TABELA: Record<string, string>`: medicoes "Medições", fotos "Fotos", marcacoes "Itens marcados", declaracoes "Níveis declarados", estado "Ajustes", sessoes "Treinos", series "Séries"; tabela sem rótulo → "Outros dados ({nome})";
    - `restaurarBackup(c: ConteudoBackup): Promise<void>`: numa transação única, limpa e repõe **só** as tabelas presentes no backup e existentes no banco. Tabela do banco ausente no backup fica intacta; tabela do backup ausente no banco vai pra `ignoradas`. Depois chama `semearPartida()`.
  - **`arquivo.ts`:** `exportarArquivo(nome: string, blob: Blob, deps?: { compartilhar?: (f: File) => Promise<void>; podeCompartilhar?: (f: File) => boolean }): Promise<void>`. Com `navigator.canShare({ files })`, usa `navigator.share`; senão, `<a download>`. O ramo nativo do APK (Capacitor Filesystem + Share, como no `src/lib/exportar-arquivo.ts`) entra na E7, quando o novo assume o APK.
  - **`backup-lembrete.ts`:** `INTERVALO_BACKUP_DIAS = 15`, `diasSemBackup(ultimo: string | null, hoje: string): number | null` e `backupVencido(ultimo: string | null, hoje: string): boolean`. A data do último backup fica no estado `ultimoBackupEm`.

- [ ] **Step 1: Escrever os testes**

```ts
// cifra.test.ts
it("ida e volta", async () => expect(await decifrar(await cifrar("oi", "segredo1"), "segredo1")).toBe("oi"));
it("senha errada lança", async () => await expect(decifrar(await cifrar("oi", "segredo1"), "outra123")).rejects.toThrow());

// backup.test.ts
it("o backup cobre todas as tabelas do banco (as das próximas entregas entram sozinhas)", async () => expect(Object.keys((await montarBackup("2026-12-16")).tabelas).sort()).toEqual(db.tables.map(t => t.name).sort()));
it("Blob vira base64 e volta (serialização pura, Blob do Node)", async () => { /* serializarValor/desserializarValor exportados pra teste */ expect(await volta.text()).toBe("abc"); expect(volta.type).toBe("image/jpeg"); });
it("arquivo ida e volta com senha", async () => { const { nome, blob } = await gerarArquivoDeBackup("2026-12-16", "segredo1"); expect(nome).toBe("treino-2026-12-16.backup"); expect((await lerArquivoDeBackup(await blob.text(), "segredo1")).tabelas.medicoes).toHaveLength(12); });
it("arquivo que não é backup", async () => await expect(lerArquivoDeBackup("{\"x\":1}", "s")).rejects.toMatchObject({ tipo: "formato" }));
it("texto qualquer", async () => await expect(lerArquivoDeBackup("lixo", "s")).rejects.toMatchObject({ tipo: "formato" }));
it("senha errada", async () => await expect(lerArquivoDeBackup(texto, "errada12")).rejects.toMatchObject({ tipo: "senha", message: "Senha errada ou arquivo danificado." }));
it("resumo mostra o que vai substituir", async () => expect((await resumirSubstituicao(c)).linhas).toContainEqual({ tabela: "medicoes", rotulo: "Medições", noBackup: 24, aqui: 13 }));
it("tabela desconhecida vai pra ignoradas", async () => expect((await resumirSubstituicao({ ...c, tabelas: { ...c.tabelas, futura: [] } })).ignoradas).toEqual(["futura"]));
it("restaurar substitui as tabelas do backup e preserva as ausentes", async () => { /* backup sem 'sessoes'; aqui há 2 sessões */ await restaurarBackup(c); expect(await db.medicoes.count()).toBe(24); expect(await db.sessoes.count()).toBe(2); });
it("falha no meio não apaga nada", async () => { vi.spyOn(db.fotos, "bulkPut").mockRejectedValueOnce(new Error("x")); await expect(restaurarBackup(c)).rejects.toThrow(); expect(await db.medicoes.count()).toBe(13); });
it("lembrete: nunca fez ou 15 dias vencem", () => { expect(backupVencido(null, "2026-12-16")).toBe(true); expect(backupVencido("2026-12-01", "2026-12-16")).toBe(true); expect(backupVencido("2026-12-02", "2026-12-16")).toBe(false); });

// arquivo.test.ts
it("compartilha quando o navegador aceita arquivo", async () => { await exportarArquivo("a.backup", blob, { podeCompartilhar: () => true, compartilhar }); expect(compartilhar).toHaveBeenCalledWith(expect.objectContaining({ name: "a.backup" })); });
it("senão baixa com <a download>", async () => { /* spy em HTMLAnchorElement.prototype.click */ });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- backup cifra arquivo`. Esperado: falha.

- [ ] **Step 3: Implementar**

- **Validação antes da transação:** `lerArquivoDeBackup` confere o envelope (`app === "treino-novo"`, `formato === 1`), decifra e confere que `tabelas` é um objeto de arrays. A transação de `restaurarBackup` só começa com o conteúdo já validado.
- **Blob no fake-indexeddb:** a conversão de Blob é testada com funções puras, porque o fake-indexeddb não devolve Blob com métodos.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/medir novo/tests/medir
git commit -m "feat(novo): backup local cifrado de todas as tabelas, com resumo do que substitui"
```

---

### Task 10: `/ajustes` — dia de medir, academia, sons, backup e lembrete

**Files:**
- Create: `novo/src/telas/Ajustes.tsx`, `novo/src/telas/ajustes/SecaoBackup.tsx`, `novo/src/telas/ajustes/SecaoSons.tsx`
- Modify: `novo/src/rotas.tsx` (`/ajustes`, dentro do layout com abas, antes do `*`), `novo/src/ui/BarraAbas.tsx` (a regra `ativa` da aba Progresso passa a aceitar `/ajustes`), `novo/src/telas/Progresso.tsx` (card do lembrete)
- Test: `novo/tests/telas/ajustes.test.tsx`

**Interfaces:**
- Consumes: `lerDiaDeMedir`, `gravarDiaDeMedir` (Task 5); `proximoDiaDeMedir` (Task 3); `gerarArquivoDeBackup`, `lerArquivoDeBackup`, `resumirSubstituicao`, `restaurarBackup`, `ErroBackup` (Task 9); `exportarArquivo` (Task 9); `diasSemBackup`, `backupVencido` (Task 9); `Academia`, `useAcademia`, `salvarAcademia`, `NOME_ACADEMIA` (E3, `dados/academia.ts`); `hojeISO` (E2); `preferenciaSom`, `definirPreferenciaSom`, `tocarSom` (E1, `ui/som.ts`; a E2 já liga a gravação ao `estado`).
- Produces: a tela `/ajustes`, com as seções "Dia de medir", "Academia", "Sons" e "Backup" (âncora `#backup`). A E6 acrescenta "Lembretes" (com o guia do "Não perturbe").

**Decisões:**
- **Dia de medir:**
  - 7 botões "dom seg ter qua qui sex sáb" com `aria-pressed`;
  - embaixo, "Próxima: {dia da semana}, {dd/mm} ({só peso | peso, fotos e fita})";
  - nota: "Se a pesagem desta semana ainda não foi feita no dia novo, o app pede hoje.";
  - trocar o dia grava `diaDeMedir` e mostra o toast de confirmação;
  - dia e sons são lidos com `useEstadoOuCarregando` (E2) e a academia com `useAcademia()` (E3, liveQuery; `undefined` enquanto carrega): enquanto carrega, nenhum segmento aparece marcado.
- **Academia:** um botão por academia de `PERFIL.academias.ids`, na ordem, com o rótulo de `NOME_ACADEMIA` (dela, "Academia 1" / "Academia 2"; nada de texto solto) e `aria-pressed`. Lê por `useAcademia()` e grava só por `salvarAcademia` (E3, padrão `PERFIL.academias.padrao`, também com valor inválido guardado). A sessão de treino tem o mesmo segmentado e lê pelo mesmo hook: trocar aqui aparece lá sem remontar. A escolha de variante por academia (`variante:<academia>:<prescrição>`) não aparece em `/ajustes`.
- **Sons** (pedido dela, 2026-12-16; o módulo é da E1):
  - chave "Sons do app" (liga/desliga, ≥ 44 px) e, com ela ligada, um controle de volume (`<input type="range">` de 0 a 100, passo 10, com o número ao lado);
  - soltar o volume toca `tocarSom("check")` no volume novo, pra ela ouvir; botão "Ouvir" faz o mesmo;
  - nota: "Os sons saem pelo volume de mídia do celular. Eles tocam mesmo com as animações reduzidas.";
  - grava com `definirPreferenciaSom` (vai pro `estado`, chaves `som:ligado`/`som:volume`, e entra no backup).
- **Backup / Exportar:**
  - texto "Seus dados e fotos só existem neste celular. O backup é um arquivo protegido por senha que você guarda onde quiser (Drive, e-mail pra você).";
  - campos "Senha" e "Repita a senha", com os erros "Use pelo menos 6 caracteres." e "As senhas não batem.";
  - botão "Fazer backup" (mostra "Gerando…" e fica desabilitado enquanto gera);
  - sucesso grava `ultimoBackupEm = hoje`;
  - linha de status "Último backup: hoje" / "há {n} dias" / "nunca".
  - **Aviso franco:** "Sem a senha, o backup não abre. Anote a senha num lugar seguro."
- **Backup / Importar:**
  - botão "Restaurar de um arquivo" (`<input type="file">` **sem** `accept`, porque o `accept` quebra o seletor no APK) e campo de senha;
  - depois de ler, mostra o cartão "Vai substituir", com uma linha por tabela no formato "{rótulo}: {noBackup} no arquivo · {aqui} aqui", "Backup de {dd/mm/aaaa}" e as ignoradas, se houver;
  - botões "Substituir tudo" (vermelho) e "Cancelar";
  - só "Substituir tudo" chama `restaurarBackup`. O sucesso mostra "Backup restaurado."; o erro mostra a mensagem do `ErroBackup` e nada muda;
  - depois de restaurar, chamar `iniciarSom()` (E2): a preferência de som fica em memória desde a abertura e só assim a restaurada vale sem reabrir o app. As chaves de nível e de comemoração (`nivel:*`, `comemorado:*`, `faseDesde*`) voltam junto com o `estado`; isso é esperado.
- **Lembrete no Progresso:** se `backupVencido`, aparece um card no topo da lista: "Você ainda não fez backup." ou "Seu último backup foi há {n} dias.", com o link "Fazer agora" pra `/ajustes#backup`.

- [ ] **Step 1: Escrever os testes**

```ts
it("trocar o dia de medir grava e mostra a próxima", async () => { /* hoje 2026-12-16; toca 'sex' */ expect(screen.getByRole("button", { name: "sex" })).toHaveAttribute("aria-pressed", "true"); expect(await lerDiaDeMedir()).toBe(5); expect(screen.getByText("Próxima: sexta, 25/12 (só peso)")).toBeVisible(); });
it("academia grava o estado", async () => { /* com o exemplo: toca "Sul" */ expect((await db.estado.get("academia"))?.valor).toBe("sul"); }); // "Academia 1"/"Academia 2" num teste em novo/tests/perfil/
it("desligar 'Sons do app' grava som:ligado false e esconde o volume; ligar de novo mostra", async () => {});
it("mudar o volume pra 30 grava som:volume 0.3 e toca 'check' uma vez (som.ts mockado)", async () => {});
it("senhas diferentes não exportam", async () => expect(await screen.findByText("As senhas não batem.")).toBeVisible());
it("exportar grava o último backup", async () => { /* exportarArquivo mockado */ expect(await screen.findByText("Último backup: hoje")).toBeVisible(); expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe("2026-12-16"); });
it("importar mostra o que vai substituir e Cancelar não muda nada", async () => { expect(await screen.findByText("Medições: 24 no arquivo · 13 aqui")).toBeVisible(); /* Cancelar */ expect(await db.medicoes.count()).toBe(13); });
it("Substituir tudo restaura", async () => { expect(await screen.findByText("Backup restaurado.")).toBeVisible(); expect(await db.medicoes.count()).toBe(24); });
it("restaurar um backup com som:ligado false desliga o som na hora", async () => { expect(preferenciaSom().ligado).toBe(false); });
it("senha errada no importar avisa e não muda nada", async () => expect(await screen.findByText("Senha errada ou arquivo danificado.")).toBeVisible());
it("Progresso mostra o lembrete quando nunca fez backup", async () => expect(await screen.findByText("Você ainda não fez backup.")).toBeVisible());
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- ajustes`. Esperado: falha.

- [ ] **Step 3: Implementar a tela e o card do lembrete**

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/telas novo/src/rotas.tsx novo/tests/telas/ajustes.test.tsx
git commit -m "feat(novo): ajustes com dia de medir, academia, sons, backup e lembrete de backup"
```

---

### Task 11: Polimento forte (obrigatório)

**Files:**
- Modify: o que a verificação apontar em `novo/src/telas/`, `novo/src/medir/`, `novo/src/ui/`
- Test: `novo/tests/telas/polimento-e4.test.tsx`

**Interfaces:**
- Consumes: todas as telas desta entrega; `expoe` (E1); `usaMovimentoReduzido` (E1).
- Produces: nada novo; só correções.

- [ ] **Step 1: Escrever os testes de polimento**

```ts
it.each(["/medir (abertura)", "/medir (peso)", "/medir (fita)", "/progresso", "/progresso/medidas", "/progresso/fotos/2027-01-13", "/ajustes"])("nenhum texto visível expõe em %s", async () => expect(expoe(document.body.textContent ?? "")).toBe(false));
it("botões de ação das telas novas têm área ≥ 44 px", () => { for (const b of screen.getAllByRole("button")) expect(b.className).toMatch(/min-h-toque/); }); // token da E1
it("nenhum z- fora da escada da E2 e nenhum :has nas telas novas", () => {});
it("com movimento reduzido, trocar de etapa no /medir é instantâneo", async () => { /* matchMedia reduce; Salvar peso → a etapa seguinte já está no DOM no mesmo tick, sem elemento com transform de animação */ });
it("o primeiro toque em Salvar salva (sem precisar de foco prévio nem toque duplo)", async () => { /* um único userEvent.click */ });
```

- [ ] **Step 2: Rodar e ver falhar o que falhar**

Run: `npm run test:novo -- polimento-e4`. Corrigir até passar.

- [ ] **Step 3: Verificação visual em 360×740 e 320×640**

Run: `npm run dev:novo` e abrir com a skill `run` ou o navegador, com dados de exemplo (partida + 13/01 completo com fotos). Conferir em cada largura:
- **Telas:** abertura do `/medir`, passo do peso, regras da fita, um passo de fita, fotos, conclusão, Progresso, medidas, comparação de fotos e Ajustes (com o cartão "Vai substituir" aberto);
- **Largura:** nada estoura na horizontal, os 3 KPIs cabem lado a lado em 320 px (o número reduz a fonte, sem quebrar) e os 7 botões de dia cabem numa linha;
- **Teclado aberto** (emulação mobile): o desenho encolhe e o campo e o "Salvar" continuam visíveis;
- **Primeiro toque:** "Começar", "Salvar", "Está certo, salvar", "Seguir", as abas de vista, os dias da semana, "Fazer backup" e "Substituir tudo" respondem no primeiro toque e afundam ao pressionar;
- **Animação:** a troca de etapa desliza em ≤ 300 ms, o check da etapa estala e o gráfico entra animado; com `prefers-reduced-motion: reduce` emulado, tudo é instantâneo;
- **Trava:** recarregar em `/progresso` no dia de medir vai direto pra trava, sem piscar o Início.

Anotar no commit o que foi conferido e corrigido.

- [ ] **Step 4: Rodar tudo e construir**

Run: `npm run test:novo && npm test && npm run build && npm run build:novo`. Esperado: tudo passa; `dist/novo/index.html` existe.

- [ ] **Step 5: Commit**

```bash
git add novo
git commit -m "fix(novo): polimento da entrega 4 (360/320 px, primeiro toque, teclado, movimento reduzido)"
```

---

## Depois desta entrega

- **Regra de processo do contrato:** revisar o que foi construído contra o contrato e os planos da E5–E7 e registrar no "Registro de mudanças".
- **Mostrar pra ela:** a prévia só vai ao ar com push no main. Perguntar antes. Pedir que ela adicione as fotos de 16/12 pela galeria do Progresso e confira se as instruções de medida e os desenhos ficaram à prova de iniciante.
- **Fora desta entrega:** os testes de movimento (pelve, joelho na parede, equilíbrio, ponte, borboleta) são critérios ou itens de atributo (E2/E6), não `IdMedida`. O ramo nativo do exportar (APK) entra na E7 (Task 4).

---

Consolidado no contrato em 2026-12-16.
