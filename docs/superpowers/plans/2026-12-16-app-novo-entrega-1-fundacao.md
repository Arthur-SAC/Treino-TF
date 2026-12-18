# App novo — Entrega 1: fundação técnica e casca de 3 abas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar o app novo ao lado do antigo (pasta `novo/`). A entrega tem catálogo de fonte única validado por testes, tema, componentes de toque, check e desfazer com animação e som, a identidade visual (logo escolhido por ela, ícones do app, das abas e dos atributos) e a casca de 3 abas (Início, Lista, Progresso). Ele fica publicado como prévia em `/Treino-TF/novo/` sem afetar o app atual.

**Architecture:**
- **Projeto Vite separado:** `novo/`, com raiz própria, base `/Treino-TF/novo/` e service worker com escopo próprio. O build sai em `dist/novo/`, dentro do mesmo artefato do Pages.
- **Isolamento do antigo:** o app antigo só ganha uma exceção no `navigateFallback`, pra não engolir as rotas do novo.
- **Catálogo tipado em TS:** é a única fonte de conteúdo. As telas recebem ids e leem do catálogo. Uma função pura `validarCatalogo` roda nos testes e quebra o build se algum id não existir, se uma instrução estiver incompleta, se um vídeo não tiver conferência ou se um rótulo visível expuser algo.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind 3, react-router-dom 7, Dexie 4 (sem uso nesta entrega), `motion` (nova), vite-plugin-pwa, Vitest + happy-dom + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md`. O conteúdo vem de `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` (fora do repo; nesta entrega só entra conteúdo provisório mínimo).

**Escopo:** esta é a entrega 1 de 7 (spec §6). As entregas 2 a 7 têm planos próprios, consolidados no contrato (`docs/superpowers/plans/2026-12-16-app-novo-contratos.md`), que é a fonte dos nomes e tipos.

## Global Constraints

- O app antigo continua funcionando igual em `/Treino-TF/` e no APK. Não mexer em nada de `src/` além do `vite.config.ts` (exceção de navegação e exclusão de testes).
- O código novo **não importa nada de `src/`** (o antigo é apagado na troca). O que for reaproveitado é copiado pra `novo/`.
- Copy em pt-BR com acentuação correta, franca, sem adoçar. **Rosa nunca.**
- Cores (spec §5.1):
  - fundo creme `#F6F0E8`, card `#FFFFFF`;
  - ação vermelha `#B3122A`;
  - concluído/"pra render mais" verde-floresta `#1F4D3A`;
  - atributos: `#9C2B1E` `#1F4D3A` `#0F4C5C` `#3F1D4E` `#8B4A2B` `#556B2F` `#14213D`;
  - texto `#1F1612`, texto secundário `#7A655B`;
  - título com serifa (Georgia), corpo `system-ui`.
- Área de toque ≥ 44 px. Animações ≤ 300 ms (única exceção, registrada no contrato: a parte decorativa das comemorações `fase` e `grande` da E2). Com `prefers-reduced-motion: reduce`, sem animação.
- **Só o controle de check marca.** Toda marcação pode ser desfeita (toast "Desfazer" ~5 s + desmarcar direto).
- **Som:** só por `tocarSom` (`novo/src/ui/som.ts`), curto e suave, respeitando a preferência salva. Som é independente do movimento reduzido.
- Rótulo visível nunca casa com `EXPOE`. O regex é o final, do contrato (união das extensões da E2 e da E6), e nasce aqui: `/\bTRH\b|\bTH\b|horm|fertilidade|disforia|transi[çc][ãa]o|\btrans\b|intimidade|[íi]ntim|intimate|firmeza|sexo|sexual|safad|s[êe]men|lingerie|calcinha|suti[ãa]|silicone|estradiol|espironolactona|ciproterona|feminin|feminiz/i`.
- Relógio: a partir da E2, só `novo/src/rotina/data.ts` lê o relógio (`hojeISO()`, `agoraMs()`). Nesta entrega o `new Date()` fica só em `Inicio.tsx`, e a E2 o troca.
- `git push origin main` publica no celular dela → nunca dar push. O trabalho fica no branch `feat/app-novo`.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Service worker do app antigo** (`navigateFallback: /Treino-TF/index.html`) servindo o app antigo ao abrir `/Treino-TF/novo/`. Esperado: o novo abre. Teste na Task 1.
2. **Recarregar numa rota funda** do novo (`/Treino-TF/novo/lista`) com o app instalado. Esperado: abre o novo na mesma aba, nunca o antigo. Teste na Task 1 (fallback e escopo do SW novo).
3. **Toque duplo rápido no check** (dedo nervoso). Esperado: marca uma vez, sem voltar a desmarcar. Teste na Task 3.
4. **Tocar na linha do item, fora do check.** Esperado: abre o item e não marca. Teste na Task 3.
5. **Desfazer depois que o toast sumiu.** Esperado: ainda dá pra desmarcar direto no check. Teste na Task 3.

---

### Task 1: Projeto `novo/` com build, testes e prévia publicada

**Files:**
- Create: `novo/index.html`, `novo/src/main.tsx`, `novo/src/index.css`, `novo/vite.config.ts`, `novo/tailwind.config.ts`, `novo/postcss.config.js`, `novo/tests/setup.ts`, `novo/tests/config.test.ts`, `tsconfig.novo.json`
- Modify: `tsconfig.json` (referência a `tsconfig.novo.json`), `package.json` (scripts), `vite.config.ts` (denylist + exclude), `.github/workflows/deploy.yml` (build do novo)

**Interfaces:**
- Produces:
  - scripts `npm run dev:novo`, `npm run build:novo` (saída `dist/novo/`), `npm run test:novo`;
  - alias `@` → `novo/src`;
  - setup de teste com jest-dom e fake-indexeddb.

- [ ] **Step 1: Escrever o teste de configuração**

`novo/tests/config.test.ts`. Lê os arquivos como texto e testa:

```ts
it("o service worker antigo não engole as rotas do novo", () => {
  const antigo = readFileSync("vite.config.ts", "utf8");
  expect(antigo).toMatch(/navigateFallbackDenylist:\s*\[\s*\/\^\\\/Treino-TF\\\/novo\\\//);
});
it("o novo tem base, escopo e fallback próprios", () => {
  const novo = readFileSync("novo/vite.config.ts", "utf8");
  expect(novo).toContain('base: "/Treino-TF/novo/"');
  expect(novo).toContain('scope: "/Treino-TF/novo/"');
  expect(novo).toContain('navigateFallback: "/Treino-TF/novo/index.html"');
  expect(novo).toContain('outDir: "../dist/novo"');
});
it("o deploy constrói o novo antes de empacotar", () => {
  const wf = readFileSync(".github/workflows/deploy.yml", "utf8");
  expect(wf.indexOf("npm run build:novo")).toBeGreaterThan(wf.search(/run: npm run build\r?\n/));
  expect(wf.indexOf("npm run build:novo")).toBeLessThan(wf.indexOf("upload-pages-artifact"));
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run --config novo/vite.config.ts`. Esperado: falha, porque a config ainda não existe.

- [ ] **Step 3: Criar o projeto**

- **`novo/vite.config.ts`:**
  - `root: "novo"` e `base: "/Treino-TF/novo/"`;
  - `build: { outDir: "../dist/novo", emptyOutDir: true }`;
  - `resolve.alias['@'] = novo/src`.
- **`VitePWA`:**
  - `manifest`: name "Treino", `scope` e `start_url` em `/Treino-TF/novo/`, `theme_color`/`background_color` `#F6F0E8`, ícones provisórios copiados de `public/icons` pra `novo/public/icons` (a Task 4 troca pelos da identidade visual);
  - `workbox.navigateFallback` `"/Treino-TF/novo/index.html"`.
- **Bloco `test`:**
  - environment happy-dom, setupFiles `novo/tests/setup.ts`;
  - `include: ["novo/tests/**/*.test.{ts,tsx}"]`;
  - nos testes, os arquivos são lidos com caminho absoluto a partir da raiz do repo: `const raiz = path.resolve(__dirname, "../..")` e `readFileSync(path.join(raiz, "vite.config.ts"), "utf8")`. Assim nada depende do diretório de onde o vitest roda.
- **Raiz do repo:**
  - `vite.config.ts` antigo: `workbox.navigateFallbackDenylist: [/^\/Treino-TF\/novo\//]` e `test.exclude: [...configDefaults.exclude, "novo/**"]`.
  - Scripts: `"dev:novo": "vite --config novo/vite.config.ts"`, `"build:novo": "tsc -p tsconfig.novo.json && vite build --config novo/vite.config.ts"`, `"test:novo": "vitest run --config novo/vite.config.ts"`.
  - `deploy.yml`: `- run: npm run build:novo` logo depois de `npm run build`.
- **Tailwind do novo:** `content: ["novo/index.html", "novo/src/**/*.{ts,tsx}"]`.
- **Dependência:** `npm i motion`.
- **`main.tsx` mínimo:** renderiza `<h1>` "Treino" no fundo creme.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo && npm test && npm run build && npm run build:novo`.
Esperado:
- os testes novos e antigos passam;
- existem `dist/index.html` e `dist/novo/index.html`;
- `dist/novo/sw.js` não referencia `/Treino-TF/index.html`.

- [ ] **Step 5: Commit**

```bash
git add novo tsconfig.json tsconfig.novo.json package.json package-lock.json vite.config.ts .github/workflows/deploy.yml
git commit -m "feat(novo): projeto do app novo ao lado do antigo, com prévia em /Treino-TF/novo/"
```

---

### Task 2: Catálogo de fonte única e `validarCatalogo`

**Files:**
- Create: `novo/src/catalogo/tipos.ts`, `novo/src/catalogo/discricao.ts`, `novo/src/catalogo/validar.ts`, `novo/src/catalogo/conteudo.ts`, `novo/src/catalogo/index.ts`
- Test: `novo/tests/catalogo/validar.test.ts`, `novo/tests/catalogo/discricao.test.ts`, `novo/tests/catalogo/catalogo-real.test.ts`

**Interfaces:**
- Produces:
  - **Tipos em `tipos.ts`:**

```ts
export type Id = string;
export type Periodo = "antes-trabalho" | "no-trabalho" | "depois-trabalho" | "antes-dormir";
export type Cor = "tijolo" | "floresta" | "petroleo" | "berinjela" | "cobre" | "oliva" | "marinho";
export interface Video {
  url: string /* só YouTube (a E6 valida) */; mostra: string /* variação que aparece */;
  conferidoEm: string /* AAAA-MM-DD */; conferidoPor: "ela";
  trecho?: { inicioS: number; fimS: number };
}
export interface Instrucao {
  praQueServe: string; quanto: string; ajusteAparelho?: string;
  passos: string[]; praRenderMais: string; evidenciaFraca?: boolean;
  comoSaberSeEstaCerto: string; errosComuns: string[];
  adaptar: { maisFacil: string; maisDificil: string };
  video?: Video;
  praVoces?: string /* E6 preenche: aparece sob "Pra vocês duas", só com a tela aberta */;
}
export interface ItemRotina {
  id: Id; nome: string; resumo: string; periodo: Periodo; dias: number[] /* 0=dom */; instrucao: Id; atributo: Id;
  variante?: "A" | "B" /* E2 valida e filtra: só em itens de sábado/domingo */;
}
export interface Criterio { id: Id; descricao: string; tipo: "calculado" | "declarado" }
export interface Nivel { numero: number; nome: string; criterios: Criterio[] }
export interface Atributo { id: Id; nome: string /* rótulo visível, neutro */; cor: Cor; niveis: Nivel[]; guias?: Id[] /* E6 preenche: instruções avulsas do atributo */ }
export interface Fase { id: Id; nome: string; descricao: string; atributos: Id[]; itens: Id[] }
export interface Catalogo {
  fases: Fase[]; atributos: Atributo[]; itens: ItemRotina[];
  instrucoes: Record<Id, Instrucao>;
}
```

  Os campos opcionais acima (`Video.trecho`, `Instrucao.praVoces`, `ItemRotina.variante`, `Atributo.guias`) nascem aqui pra nenhuma entrega posterior precisar mexer na forma do tipo. Quem os preenche e valida está no contrato. `ItemRotina.alvo` entra na E3 (treino e medir) e a E6 estende.

  - **Funções:**
    - `EXPOE: RegExp` (o regex final das Global Constraints) e `expoe(texto: string): boolean` em `discricao.ts`;
    - `validarCatalogo(c: Catalogo): string[]` em `validar.ts`, que devolve uma lista de erros legíveis em pt-BR (vazia = ok);
    - `CATALOGO: Catalogo` em `index.ts`.

- [ ] **Step 1: Escrever os testes de `validarCatalogo`**

Cada teste parte de um catálogo mínimo válido (1 fase, 1 atributo, 1 item, 1 instrução) e quebra uma coisa:

```ts
it("catálogo mínimo válido não tem erros", () => expect(validarCatalogo(base())).toEqual([]));
it("item apontando pra instrução inexistente", () => { /* item.instrucao = "x" */ expect(erros).toContain('Item "cafe": instrução "x" não existe'); });
it("item apontando pra atributo inexistente", () => { expect(erros).toContain('Item "cafe": atributo "x" não existe'); });
it("fase listando item ou atributo inexistente", () => { expect(erros).toContain('Fase "fundacao": item "x" não existe'); });
it("instrução sem passos ou sem pra-render-mais", () => { expect(erros).toContain('Instrução "i-cafe": sem passos'); expect(erros).toContain('Instrução "i-cafe": sem "pra render mais"'); });
it("vídeo sem conferência", () => { /* video.conferidoEm = "" */ expect(erros).toContain('Instrução "i-cafe": vídeo sem data de conferência'); });
it("rótulo visível que expõe", () => { /* atributo.nome = "Preparação TRH" */ expect(erros).toContain('Atributo "prep": nome visível expõe ("Preparação TRH")'); });
it("ids duplicados na mesma coleção", () => { /* dois itens "cafe" */ expect(erros).toContain('Id duplicado: "cafe"'); });
it("o mesmo id em coleções diferentes não é duplicado", () => { /* atributo "leitura" e item "leitura" */ expect(validarCatalogo(c)).toEqual([]); });
it("dia fora de 0–6", () => { expect(erros).toContain('Item "cafe": dia 7 inválido'); });
```

**Ids:** a checagem de duplicado é **por coleção** (fases, atributos, itens, chaves de `instrucoes`; depois exercícios, treinos, medidas, produtos, receitas, áreas, murais, pinos). Item e atributo podem ter o mesmo id (`leitura`, `caes`, `desenho`), porque as rotas e as referências sempre dizem o tipo.

`discricao.test.ts`, com o regex final:

```ts
it.each(["Força e flexibilidade íntima", "Preparação TH", "Preparação TRH", "Aparador Intimate", "Lingerie de renda", "Calcinha XG", "Sutiã",
  "Congelar sêmen", "Ambulatório trans", "Superior feminino", "Silicone", "Estradiol"])("%s expõe", (t) => expect(expoe(t)).toBe(true));
// Os nomes neutros escolhidos nos planos E2–E6 não podem casar:
it.each(["Mobilidade avançada", "Consultas", "Trabalho", "Postura no trabalho", "Gingado", "Aparador", "Roupa de casa", "Peça de roupa",
  "Gel da noite", "Sabonete de rosto", "Telefonema", "Core profundo", "Reserva", "Peito", "Hip thrust", "Thrust", "Pele", "Sob-busto", "Busto",
  "Fundação", "Construção", "Preparação", "Adaptação", "Forma", "Manutenção", "Transporte"])("%s não expõe", (t) => expect(expoe(t)).toBe(false));
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- catalogo`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar `tipos.ts`, `discricao.ts` e `validar.ts`**

Rótulos visíveis checados com `expoe`: `Atributo.nome`, `Fase.nome`, `ItemRotina.nome`, `ItemRotina.resumo`, `Nivel.nome`. O texto de `Instrucao` **não** é checado, porque só aparece com a tela aberta (spec §6.1).

- [ ] **Step 4: Teste do catálogo real e conteúdo provisório mínimo**

- `catalogo-real.test.ts`: `expect(validarCatalogo(CATALOGO)).toEqual([])`, `CATALOGO.fases[0].id === "fundacao"` e pelo menos 1 item em cada um dos 4 períodos.
- `conteudo.ts` tem conteúdo provisório mínimo: fase `fundacao` ("Fundação"), atributos `cintura` ("Cintura", tijolo) e `inferior` ("Inferior", floresta), cada um com nível 1, e 4 itens, um por período.
- A instrução de `mobilidade-quadril` usa o texto do mockup aprovado:
  - pra que serve: abrir o quadril;
  - passos de borboleta e 90/90;
  - pra render mais: "Solte o ar devagar e deixe os joelhos caírem sozinhos. Nada de empurrar.";
  - como saber: "Puxa na parte de dentro da coxa, sem dor no joelho.";
  - sem vídeo.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 6: Commit**

```bash
git add novo/src/catalogo novo/tests/catalogo
git commit -m "feat(novo): catálogo de fonte única validado (ids, instrução completa, vídeo conferido, discrição)"
```

---

### Task 3: Tema, toque, check com desfazer, animação e som

**Files:**
- Create: `novo/src/ui/tema.ts`, `novo/src/ui/Toque.tsx`, `novo/src/ui/Check.tsx`, `novo/src/ui/Desfazer.tsx` (provider e toast), `novo/src/ui/movimento.ts`, `novo/src/ui/ItemLinha.tsx`, `novo/src/ui/som.ts`
- Modify: `novo/tailwind.config.ts` (tokens de `tema.ts`)
- Test: `novo/tests/ui/check.test.tsx`, `novo/tests/ui/item-linha.test.tsx`, `novo/tests/ui/desfazer.test.tsx`, `novo/tests/ui/som.test.ts`

**Interfaces:**
- Consumes: `ItemRotina` (Task 2).
- Produces:
  - `TEMA` em `tema.ts`, com as cores da Global Constraints e um mapa `COR_ATRIBUTO: Record<Cor, string>`;
  - `<Toque onPress className? aria-label?>`: área ≥ 44 px que afunda ao pressionar;
  - `<Check feito: boolean onChange(feito: boolean) rotulo: string som?: TipoSom | null>`: único controle que marca; ao marcar toca `som` (padrão `"check"`; `null` cala), nunca ao desmarcar;
  - `<ProvedorDesfazer>` e `useDesfazer(): { avisar(texto: string, desfazer: () => void): void }`;
  - `<ItemLinha item: ItemRotina feito: boolean onMarcar(feito: boolean) onAbrir()>`;
  - `usaMovimentoReduzido(): boolean` em `movimento.ts`;
  - em `som.ts`, exatamente o bloco "sons" do contrato: `TipoSom`, `PreferenciaSom`, `SOM_PADRAO`, `tocarSom`, `preferenciaSom`, `definirPreferenciaSom`, `ArmazenamentoSom`, `usarArmazenamentoSom`. Pedido dela (2026-12-16): sons de interface sutis e agradáveis (check, série concluída, fim do descanso, período completo, subir de nível, comemorações). As entregas seguintes só chamam `tocarSom`.

**Decisão da preferência de som:** a tabela `estado` só nasce na E2. Nesta entrega a preferência mora no `localStorage` (`"trein-novo:som"`, JSON `{ ligado, volume }`), lida uma vez ao carregar o módulo; sem registro, `SOM_PADRAO`. A E2 migra pro `estado` (`som:ligado`, `som:volume`) e troca o armazenamento com `usarArmazenamentoSom`. A chave e o volume na tela ficam em `/ajustes` (E4); até lá vale o padrão, ligado.

- [ ] **Step 1: Escrever os testes**

```ts
// check.test.tsx
it("toque marca uma vez e chama onChange(true)");
it("toque duplo em menos de 300 ms conta como um só", async () => { /* 2 cliques rápidos */ expect(onChange).toHaveBeenCalledTimes(1); });
it("toque num check feito desmarca (onChange(false))");
it("tem papel checkbox, aria-checked e área mínima de 44 px", () => { expect(el).toHaveAttribute("role", "checkbox"); expect(el.className).toMatch(/min-h-\[44px\]/); });
it("vibra ao marcar quando navigator.vibrate existe", () => { expect(vibrate).toHaveBeenCalledWith(10); });

// item-linha.test.tsx
it("tocar no nome ou na seta abre e não marca", () => { expect(onAbrir).toHaveBeenCalled(); expect(onMarcar).not.toHaveBeenCalled(); });
it("tocar no check marca e não abre");

// desfazer.test.tsx (com fake timers)
it("marcar mostra 'Desfazer' e tocar nele reverte", () => { /* avisar → clicar Desfazer → função de desfazer chamada */ });
it("o toast some depois de 5 s");
it("depois que o toast some, o check ainda desmarca direto");
it("com prefers-reduced-motion, usaMovimentoReduzido() é true", () => { /* mock de matchMedia */ });

// som.test.ts (AudioContext falso injetado no globalThis; contador de osciladores e ganhos)
it("cada TipoSom programa ao menos um oscilador e termina em ≤ 400 ms (fase e grande ≤ 1,2 s)");
it("desligado não cria AudioContext; volume 0 também não");
it("sem AudioContext (happy-dom puro) tocarSom não lança");
it("com o documento em segundo plano não toca");
it("o ganho máximo é proporcional ao volume e nunca passa de 0,25");
it("com prefers-reduced-motion o som toca igual (som não é movimento)");
it("definirPreferenciaSom grava em 'trein-novo:som' e um módulo recarregado lê de volta");
it("usarArmazenamentoSom troca onde grava: a próxima definirPreferenciaSom chama o armazenamento novo");
// check.test.tsx (acréscimo; som.ts mockado)
it("marcar toca 'check'; desmarcar não toca; som={null} não toca; som='serie' toca 'serie'");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- ui`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar**

- Animações com `motion`: o check faz "pop" (escala 1 → 1.2 → 1, 200 ms) e o `Toque` faz `whileTap` com escala 0.97.
- Tudo é desligado quando `usaMovimentoReduzido()`.
- O check usa `button` com `role="checkbox"`.
- A trava de toque duplo fica no próprio `Check`: ignora mudanças a menos de 300 ms da última (o toque ignorado também não toca som).
- **Som (`som.ts`):** um `AudioContext` só, criado no primeiro `tocarSom` (que vem de um toque, então o navegador libera) e retomado com `resume()` se estiver suspenso; tudo em `try/catch`, nunca lança. Cada tipo é uma receita de notas sintetizadas (seno/triângulo, ataque ~5 ms, decaimento exponencial), sem arquivo de áudio e sem nada de terceiros: `check` duas notas curtas subindo; `serie` um "toc" mais grave; `descanso-fim` três notas suaves; `periodo` arpejo curto; `nivel` quatro notas subindo; `fase` e `grande` um acorde que abre. Ganho = `0,25 × volume`. Toca pelo áudio de mídia (o padrão do Web Audio). Não olha `usaMovimentoReduzido()`. Com `document.visibilityState !== "visible"`, não toca. Um som novo corta o anterior (fade de ~30 ms), então o check seguido da comemoração do período não embola.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add novo/src/ui novo/tests/ui novo/tailwind.config.ts
git commit -m "feat(novo): tema, toque, check com trava de toque duplo, desfazer, movimento reduzido e sons de interface"
```

---

### Task 4: Identidade visual — logo e ícones

**Files:**
- Create: `docs/logo/proposta-{1,2,3}.svg` e `docs/logo/escolha.html` (página só pra ela comparar; fora do build e fora de `novo/`, que a E7 move), `novo/public/icons/logo.svg`, `novo/public/icons/favicon.svg`, `novo/public/icons/icone-192.png`, `novo/public/icons/icone-512.png`, `novo/public/icons/icone-maskable-512.png`, `novo/scripts/gerar-icones.mjs`, `novo/src/ui/icones.tsx`
- Modify: `novo/vite.config.ts` (manifesto com os ícones novos), `novo/index.html` (favicon), `package.json` (`sharp` em devDependencies; script `icones:novo`)
- Test: `novo/tests/ui/icones.test.tsx`, `novo/tests/config.test.ts` (acrescenta)

**Interfaces:**
- Consumes: `TEMA` (Task 3); `expoe` (Task 2).
- Produces (contrato, "UI comum"): os arquivos de ícone acima; `ICONES: Record<string, string>` (conteúdo SVG 24×24 de cada ícone) e `<Icone id: string titulo?: string className?>` (`currentColor`, `aria-hidden` sem `titulo`, `role="img"` + `aria-label` com `titulo`). Ids: `aba:inicio`, `aba:lista`, `aba:progresso` e `atributo:<id>` para os 22 ids de atributo da tabela da E2 (`cintura`, `inferior`, `pele`, `superior`, `mobilidade`, `gingado`, `comida`, `sono`, `trabalho`, `pelos`, `cabelo`, `estilo`, `consultas`, `caes`, `leitura`, `desenho`, `rpg`, `conteudo`, `financas`, `peito`, `danca`, `voz`).

**Decisões:**
- **Regras do logo:** marca simples, legível em 48 px (e reconhecível no favicon de 16 px), só a paleta do tema — vermelho `#B3122A`, creme `#F6F0E8`, verde-floresta `#1F4D3A`. Nada que revele transição, corpo ou tratamento (sem símbolo de gênero, sem silhueta, sem borboleta, sem as cores de bandeira). O nome visível do app continua neutro: "Treino".
- **Três propostas de direção diferente** (ex.: monograma geométrico do "T"; forma abstrata de movimento/subida; selo ou emblema com textura de traço). Cada uma em SVG puro (sem fonte externa: letra vira caminho), mostrada em `escolha.html` lado a lado em 512, 192, 48 e 16 px, no fundo creme e no escuro, e dentro do círculo do maskable.
- **CHECKPOINT com ela:** mostrar `escolha.html` (pela skill `run` ou abrindo o arquivo no navegador) e esperar a escolha. Ela pode pedir ajuste numa proposta, misturar duas, ou **trazer um logo feito em outra IA**: aí o arquivo dela (SVG de preferência; PNG ≥ 512 px serve) entra no lugar das propostas, e o executor só o limpa (paleta do tema, margem segura do maskable, legibilidade em 48 px), mostrando o resultado de novo antes de seguir. Nada é gerado antes do "é esse".
- **A partir do escolhido:** `logo.svg` (mestre); `favicon.svg`; PNGs 192 e 512 e o maskable 512 (logo dentro dos 80% centrais, fundo creme cheio) gerados por `gerar-icones.mjs` com `sharp`. Os PNGs ficam versionados (o build não depende de rodar o script).
- **Ícones de aba e de atributo num estilo único:** grade 24×24, traço 2 px com ponta e junta redondas, sem preenchimento, `currentColor`, mesma altura ótica. Derivam da linguagem do logo escolhido (ex.: mesmo canto arredondado). Atributos com desenho neutro e literal da atividade (fita métrica pra Cintura, haltere pra Inferior, lua pra Sono, livro pra Leitura, pata pra Cães, dado pra RPG…). Nenhum desenha corpo ou parte do corpo: Peito, Pelos, Consultas e Pele usam objetos neutros (ex.: banco inclinado, aparador, prancheta, gota).
- Os ícones de atributo vivem aqui, na E1, porque são identidade visual; a E2 só os usa nos chips e testa que todo atributo do catálogo tem um.

- [ ] **Step 1: Desenhar as 3 propostas e a página de escolha**

- [ ] **Step 2: CHECKPOINT — ela escolhe** (ou entrega o arquivo dela). Registrar a escolha no corpo do commit.

- [ ] **Step 3: Escrever os testes**

```ts
// icones.test.tsx
it("existem os ícones das 3 abas e dos 22 atributos da E2");
it("todo ícone é 24×24, traço 2, sem fill de cor fixa (só currentColor ou none)");
it("<Icone> sem título é aria-hidden; com título vira role=img com aria-label");
it("nenhum id, título ou texto dentro dos SVG casa com EXPOE");
// config.test.ts
it("manifesto aponta pros 3 PNGs (192, 512, maskable com purpose 'maskable') e o index.html pro favicon.svg");
it("os arquivos de ícone existem e os PNG têm o tamanho certo"); // lê o cabeçalho IHDR
it("logo.svg só usa as cores do tema", () => { /* todo fill/stroke ∈ {#B3122A, #F6F0E8, #1F4D3A, none, currentColor} */ });
```

- [ ] **Step 4: Gerar e implementar** — `npm run icones:novo`; `ICONES` e `<Icone>`; manifesto e favicon.

- [ ] **Step 5: Rodar e ver passar e construir**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS; `dist/novo/manifest.webmanifest` com os ícones novos.

- [ ] **Step 6: Conferir no navegador** o ícone na aba do navegador (favicon), o maskable no DevTools → Application → Manifest (não corta) e o logo a 48 px.

- [ ] **Step 7: Commit**

```bash
git add docs/logo novo/public/icons novo/scripts novo/src/ui/icones.tsx novo/tests novo/vite.config.ts novo/index.html package.json package-lock.json
git commit -m "feat(novo): identidade visual — logo escolhido, ícones do app, das abas e dos atributos"
```

---

### Task 5: Casca de 3 abas com Início provisório

**Files:**
- Create: `novo/src/App.tsx`, `novo/src/rotas.tsx`, `novo/src/ui/BarraAbas.tsx`, `novo/src/telas/Inicio.tsx`, `novo/src/telas/ItemAberto.tsx`, `novo/src/telas/Lista.tsx`, `novo/src/telas/Progresso.tsx`, `novo/src/rotina/do-dia.ts`
- Modify: `novo/src/main.tsx`
- Test: `novo/tests/rotina/do-dia.test.ts`, `novo/tests/telas/casca.test.tsx`

**Interfaces:**
- Consumes: `CATALOGO`, `validarCatalogo` (Task 2); `Toque`, `Check`, `ItemLinha`, `ProvedorDesfazer` (Task 3); `<Icone>` (Task 4) na barra de abas (ícone em cima, rótulo embaixo).
- Produces:
  - `itensDoDia(c: Catalogo, faseId: Id, data: Date): Record<Periodo, ItemRotina[]>`: filtra pelos itens da fase e pelo `dias` contendo `data.getDay()`, agrupando pelos 4 períodos, sempre com as 4 chaves;
  - rotas `/`, `/item/:id`, `/lista`, `/progresso` num `createBrowserRouter` com `basename: import.meta.env.BASE_URL`.

- [ ] **Step 1: Escrever os testes**

```ts
// do-dia.test.ts
it("agrupa os itens da fase pelos 4 períodos, com as 4 chaves mesmo vazias");
it("item com dias [1,2,3,4] não aparece no sábado (getDay 6)");
// casca.test.tsx (MemoryRouter com as rotas)
it("mostra as abas Início, Lista e Progresso, cada uma com o seu ícone, e marca a atual com aria-current");
it("Início mostra 'Fundação' e um card por período com 'x de y'");
it("marcar um item atualiza o contador do período para '1 de 1' e mostra 'Desfazer'");
it("tocar no nome do item abre /item/:id com 'Pra que serve' e 'Pra render mais'");
it("em /item/:id, 'Marcar como feito' marca e vira 'Desfazer'");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm run test:novo -- telas rotina`. Esperado: falha.

- [ ] **Step 3: Implementar**

- **Layout:** segue o mockup `visual-ac-v2.html`. Topo com fase (serifa), meta provisória em uma linha, barra de fase e chips de atributo com borda `COR_ATRIBUTO`. Os cards de período vêm em seguida.
- **Estado de feito:** fica só em memória nesta entrega (`useState` no `App`), porque a persistência é da entrega 2. A data do dia vem de `new Date()` só em `Inicio.tsx`, e as funções puras recebem a data como parâmetro.
- **Lista e Progresso:** mostram um estado vazio com o título em serifa e "Chega na próxima entrega".

- [ ] **Step 4: Rodar e ver passar e construir**

Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.

- [ ] **Step 5: Verificação visual em largura de celular**

Run: `npm run dev:novo` e abrir em 360×740 e em 320×640, com a skill `run` ou o navegador. Conferir:
- nada estoura horizontalmente;
- os rótulos e ícones das abas cabem;
- o check responde no primeiro toque;
- o toast "Desfazer" aparece e não cobre a barra de abas.

Anotar no commit o que foi conferido.

- [ ] **Step 6: Commit**

```bash
git add novo
git commit -m "feat(novo): casca de 3 abas com Início provisório, item aberto e desfazer"
```

---

### Task 6: Polimento forte (obrigatório)

**Files:**
- Modify: o que a verificação apontar em `novo/src/ui/**` e `novo/src/telas/**`
- Test: `novo/tests/telas/polimento-e1.test.tsx`

**Interfaces:**
- Consumes: tudo acima. Não produz nada novo.

- [ ] **Step 1: Escrever os testes que travam o que dá pra travar em código**

```ts
it("todo botão, link e checkbox da casca tem min-h-[44px] (ou h-11+)");
it("com movimento reduzido, o check e o Toque não recebem transform de animação");
it("o primeiro toque no check marca: um único click após o render já muda o contador");
it("nenhum texto visível da casca casa com EXPOE");
```

- [ ] **Step 2: Rodar e corrigir até passar**

Run: `npm run test:novo`. Esperado: PASS.

- [ ] **Step 3: Verificação visual em 360×740 e 320×640**

Run: `npm run dev:novo` e abrir com a skill `run` ou o navegador nas duas larguras, com e sem `prefers-reduced-motion: reduce` (DevTools → Rendering). Conferir e corrigir:
- nada estoura na horizontal; os rótulos e ícones das abas cabem, com o mesmo peso de traço;
- check responde no **primeiro** toque, afunda e estala (≤ 300 ms); a linha fora do check abre o item;
- **som:** no celular (Chrome do Android, prévia local via `vite --host`), o check toca um som curto e baixo já no primeiro toque, sem estalo nem atraso perceptível; continua tocando com movimento reduzido; com `localStorage["trein-novo:som"] = {"ligado":false,"volume":0.6}`, fica mudo;
- o toast "Desfazer" não cobre a barra de abas nem o check do último item;
- com movimento reduzido, nada anima e tudo continua aparecendo.

- [ ] **Step 4: Rodar tudo**

Run: `npm run test:novo && npm test && npm run build && npm run build:novo`. Esperado: tudo passa; o app antigo não mudou.

- [ ] **Step 5: Commit**

```bash
git add novo
git commit -m "fix(novo): polimento da casca em 360 e 320 px, primeiro toque e movimento reduzido"
```

(No corpo do commit: o que foi conferido em cada largura.)

---

## Depois desta entrega

- **Mostrar pra ela:** a prévia só vai ao ar com push no main. Perguntar antes, mostrando que o app atual não muda. O logo já foi escolhido por ela na Task 4; mostrar agora os ícones das abas e dos atributos no app.
- **Próximo plano:** a entrega 2 (plano `2026-12-16-app-novo-entrega-2-inicio-niveis.md`), seguindo o contrato consolidado.

Consolidado no contrato em 2026-12-16.
