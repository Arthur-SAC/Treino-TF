# App novo — Entrega 7: a troca, a limpeza e o polimento geral — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O app novo assume `/Treino-TF/` e o APK, o código antigo some do repositório e do aparelho dela (service worker, caches, IndexedDB, notificações agendadas), os docs velhos saem com a aprovação dela, e o app inteiro passa por uma última rodada de polimento antes de publicar.

**Architecture:**
- **Uma raiz só:** `novo/` vira a raiz (`src/` com `src/perfil/`, `tests/` com `tests/perfil/` e `tests/exemplo/`, `index.html`; os arquivos públicos do perfil em `src/perfil/publico/`). Há um `vite.config.ts` com dois modos: o padrão gera o PWA do Pages e `--mode app` gera o pacote do APK, sem service worker.
- **Troca do service worker sem cache misto:** o SW novo fica no mesmo endereço do antigo (`/Treino-TF/sw.js`). Como é `autoUpdate`, ele chega com `skipWaiting` e `clientsClaim`, e o `registerSW` recarrega a página quando o SW novo assume. Os caches antigos são apagados pelo nome: o SW novo usa `cacheId: "treino"` e não tem cache de documento em runtime. Em `/Treino-TF/novo/` fica um SW "kill-switch" que se desinstala e leva a janela pra `/Treino-TF/`.
- **Limpeza no aparelho, uma vez:** `limparAparelho` roda depois do primeiro render e grava `estado.limpezaAntigo`. Ela apaga só o banco `"trein-final"`, cancela as notificações agendadas pelo app antigo e pede ao módulo de lembretes da E6 que reagende as novas. No APK, `notifyAppReady` é chamado antes de tudo, e a `NATIVE_VERSION` continua 2 (sem mudança nativa, ela não reinstala).

**Tech Stack:** React 18, TypeScript, Vite 5, vite-plugin-pwa 1 (Workbox `generateSW`), Dexie 4, Capacitor 8 + `@capgo/capacitor-updater`, `@capacitor/local-notifications`, Vitest + happy-dom + fake-indexeddb, GitHub Actions/Pages, `gh`.

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (§2 anti-objetivos, §3 restrições, §6 item 7, §6.1 "Prévia" e "Limpeza"). **Contrato:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. **Plano da E1:** `docs/superpowers/plans/2026-12-16-app-novo-entrega-1-fundacao.md`, que define o projeto `novo/`, a prévia e a exceção `navigateFallbackDenylist`.

**Pré-condição:** E1–E6 concluídas em `feat/app-novo`, todas mostradas a ela, e o contrato atualizado pela regra de processo. Todos os caminhos `novo/src/...` do contrato viram `src/...` a partir da Task 1.

## Ajuste da entrega Perfil (2026-12-17) — vale acima do texto das tasks

A entrega Perfil separou o motor do perfil dela (contrato, seções "Perfil e fronteira" e "Prévia (E1) e o que a E7 desfaz"). Onde uma task abaixo ainda descrever o desenho antigo, vale isto:

- **O nome volta a "Treino" na marca:** `MARCA.nome = "Treino"` em `src/perfil/marca.ts` (`MARCA.titulo` já é "Treino"). O `vite.config.ts` continua lendo `MARCA.nome`, `MARCA.descricao` e `MARCA.cores.creme`; nenhum nome nem hex escrito nele (o teste de fronteira recusa hex no `vite.config.ts`, no `tailwind.config.ts`, no `index.html` e no `index.css`). O `index.html` continua com `%TITULO_APP%` e `%COR_FUNDO%`, trocados no build.
- **Caminhos depois da subida de `novo/`:** o alias `@perfil` aponta pra `src/perfil/index.ts` (app, build, projeto `perfil`) e `tests/exemplo/perfil.ts` (projeto `motor`); `tsconfig.novo.json` vira o `tsconfig.app.json` (inclui `src`, `tests/perfil`, `tests/setup.ts`) e `tsconfig.novo-motor.json` vira **`tsconfig.motor.json`** (estende o app, `@perfil` → exemplo, sem `src/perfil` e `tests/perfil`); o `build` e o `build:app` rodam os dois `tsc`; `publicDir: "src/perfil/publico"`; a exceção do `.gitignore` vira `!src/perfil/publico/icons/*.png`; o `DESTINO` do `scripts/gerar-icones.mjs` vira `src/perfil/publico/icons`; o Vitest continua com os projetos `perfil` e `motor` (`tests/perfil/**` e o resto de `tests/`); `tests/perfil/varredura.ts` perde o prefixo `novo/` (`RAIZ` dois níveis acima, `src/…`, `tests/…`) e o teste de hex lê `index.html`, `src/index.css`, `tailwind.config.ts`, `vite.config.ts`; `tests/perfil/marca.test.ts` espera `"Treino"` e lê os arquivos sem `novo/`. Não existe `novo/public` (os ícones já estão em `src/perfil/publico/icons` e sobem com `src`).
- **Arquivos públicos do motor (decidido na revisão final da entrega Perfil, 2026-12-17):** `404.html`, `novo/index.html` e `novo/sw.js` são do motor, não do perfil. O Vite tem um `publicDir` só, o do perfil (`PUBLICO_DO_PERFIL`); os arquivos do motor moram na pasta pública do motor, `novo/publico-motor/` (depois da Task 1, `publico-motor/`), que o plugin `publicoDoMotor` (`novo/scripts/publico-do-motor.ts`, depois `scripts/publico-do-motor.ts`) copia pro `dist` com o mesmo caminho e os mesmos bytes (`generateBundle` + `emitFile`; no dev, serve a pasta sob a base; arquivo oculto não vai; caminho repetido no perfil ou no bundle para o build). `tests/publico-do-motor.test.ts` trava o plugin e a ligação no `vite.config.ts`. A E6 já pôs lá o `sw-lembretes.js`. Nenhum arquivo do motor vai pra `src/perfil/`.
- **Discrição:** `EXPOE` mora em `src/perfil/discricao.ts`; o motor e os testes do motor usam `expoe` de `@/catalogo`. Teste de discrição que fixa o regex dela fica em `tests/perfil/`.
- **Números-alvo** em `src/perfil/objetivo/metas.ts`; conteúdo em `src/perfil/conteudo/`. O `CLAUDE.md` novo (Task 6) diz isso e a regra "conteúdo e número novos nascem dentro de `src/perfil/`; teste do motor usa o perfil de exemplo".
- **Checagem final da troca inclui a da Task 10 da entrega Perfil:** depois da Task 1 (e de novo antes do push, Task 7), construir o antes (`feat/app-novo` antes da troca, `npm run build:novo`) e o depois (`npm run build`) e comparar: CSS byte a byte igual; `index.html` igual tirando o hash do bundle, o `base` (`/Treino-TF/novo/` → `/Treino-TF/`) e o que a Task 2 acrescentar (decodificador `?/`); manifesto igual tirando `name`/`short_name` ("Treino prévia" → "Treino"), `id`, `scope`, `start_url`; os 3 PNGs e o favicon iguais byte a byte; o bundle com os nomes dela ("Fundação") e sem os do exemplo ("Etapa um", "Norte"). Diferença fora disso é achado.
- **Flake pra conferir no CI (Task 7):** `tests/telas/niveis.test.tsx`, "o voltar do Android com a grande por cima fecha só a grande", falhou uma vez (1 de 4 rodadas na entrega Perfil); a causa foi achada e consertada no teste na E4 (`12d9c22`: o voltar espera a entrada da grande no histórico). O CI é portão do deploy: conferir no primeiro run.
- **Dívidas do contrato que a E6 não resolveu (P23)** — `SEMANA_A_PADRAO`/par A/B no motor, "Pra vocês duas", sombras `rgba(80,40,20,…)` — entram na passada de polimento da Task 5 se ainda existirem: viram campo do perfil ou token da marca, ou ficam registradas no `CONTINUAR-AQUI.md` como dívida.

## Ajuste pós-E4 (2026-12-17) — vale acima do texto das tasks

A E4 foi construída (contrato, entrada "E4 CONSTRUÍDA"). O que muda aqui:

- **`npm test` do app antigo e o fuso (Task 1):** `tests/components/RecipeModal-troca.test.tsx` (app antigo) falha entre 21h e 0h no fuso dela: grava a data em UTC (`toISOString`) e o app compara com a local. Não é da E4; com `TZ=UTC` passa tudo. O runner do GitHub já roda em UTC, então o CI não vê; local, o Step 0 da Task 1 roda `TZ=UTC npm test` (ou fora desse horário). O teste some com o `tests/` antigo na própria Task 1. Decidir na Task 1, com o `deploy.yml` reescrito: **CI em UTC** (deixar `TZ: UTC` explícito no passo `npm test`, pra o resultado não depender de quem roda) **ou corrigir** o que ainda comparar data UTC com local. Os testes do app novo já fixam o relógio e passam nos dois fusos.
- **Backup no APK (Task 4, condição do contrato, "Prévia e o que a E7 desfaz"):** a assinatura real é `exportarArquivo(nome, blob, modo: "share" | "download", deps?): Promise<"compartilhado" | "baixado" | "cancelado">` (`src/medir/arquivo.ts`), chamada por `src/telas/ajustes/SecaoBackup.tsx` em dois toques ("Compartilhar (Drive, e-mail)" = `"share"`, "Salvar no celular" = `"download"`); `ultimoBackupEm` só é gravado com `"compartilhado"` ou `"baixado"`. No WebView não há `navigator.share` com arquivo e o `<a download>` de Blob não salva nada, mas devolveria `"baixado"`.
- **Dia de medir:** o dia de medir vira às 4h (`hojeDeMedir()` em `src/rotina/data.ts`); a trava, o adiar, `/medir` e a seção "Dia de medir" de Ajustes leem por ele. O lembrete de medir da E6 usa `proximaMedicao(hojeDeMedir())`. `TipoMedir = "pesagem" | "completo"`.
- **Dívidas da E4 que caem aqui:** `definirPreferenciaSom` não devolve a promessa (falha ao gravar o som não avisa) e `montarBackup`/`serializarTabelas` ainda lançam com `Date`/`NaN` (só testes usam) → Task 5; memória do backup com anos de fotos e o teste manual do backup no Android → Task 7.

## Ajuste pós-E6 (2026-12-18) — vale acima do texto das tasks

A E6 foi construída (contrato, entrada "E6 CONSTRUÍDA"). O que a E7 herda:

- **Publicar é só por squash:** o histórico da branch tem dado pessoal, então a Task 7 publica um commit único (como no `main` atual), nunca o histórico. **Antes de publicar, ela precisa responder a pergunta de privacidade:** limpar ou não os docs antigos que já estão públicos no `origin/main` e se reescreve o histórico (decisão dela, irreversível). Rodar também a varredura de dado pessoal (cidade, estado, bairro, nome de serviço, telefone, idade, renda) na árvore e nos docs do app novo; ela tem que dar vazio.
- **Conferências no aparelho (Task 7, Step 6):**
  - lembretes no APK: o seletor de hora do Android grava ao sair do campo (conferir que salva e reagenda), alarme exato ("Permitir horário exato"), canal `lembretes` (visibilidade privada na tela de bloqueio), permissão negada duas vezes (não abre as configurações sem mudança nativa), "Testar em 10 s", e a permissão `RECORD_AUDIO` no manifesto pro medidor de tom;
  - medidor de tom com voz corrida de verdade (a precisão só se vê no aparelho); `AudioContext` criado depois do `await` (pode nascer suspenso no iOS; ela usa Android, só vale se isso mudar);
  - toque invisível das alternativas do treino do dia: sobrepõe cerca de 12 px entre elas e não tem teste; tocar nas duas pontas de cada alternativa;
  - âncora `#backup` com a seção de lembretes crescendo (reserva de 12rem, tamanho real ~40rem);
  - a hora de PC e leitura em Ajustes com a tela aberta só atualiza na troca de noite ou do banco: marcar na mesma noite e conferir.
- **Motor e dívidas que a E7 pega:**
  - corrida blur × switch na mesma linha de `LinhaTipo` (e o rascunho que fica se salvar falhar);
  - chaves `liberado:<data>` acumulam no banco (limpar as antigas);
  - aviso do vite de chunk > 500 kB (o maior está em 627 kB; offline ok, precache 1039 KiB);
  - o critério `leitura-n3` ainda diz "30 min antes de dormir" e a rampa dá 25 (alinhar o texto com `SONO_RAMPA.leituraMin`);
  - temperos, fermento e canela fora da lista de compras;
  - critério calculado com trava pra trocar o `pele-n2` declarado; `ItemRotina.nivelMin` e dias por nível (o gel da noite volta a ser item); lanche pré e pós-treino no mesmo bloco; produto "comprar a partir de"; reposição contada a partir da compra de outro produto; aviso com a conta da manutenção ao chegar na Construção;
  - a Task 1 sobe os arquivos novos da E6 sem caso especial: `src/nativo/`, `publico-motor/sw-lembretes.js`, `src/rotina/{posicao,sono}.ts`, `src/dados/{lembretes,sono}.ts`, `src/telas/ajustes/SecaoLembretes.tsx`, `src/telas/blocos/` e os testes em `tests/nativo/`, `tests/perfil/` e `tests/telas/`; o banco é a v5 (`lembretes`), com backup.
- **Verificação de partida:** `test:novo` 2231 + 2 pulados com a variável de guarda de dado pessoal; com `PUBLICAR=1`, 2221 + 14 pulados; `npm test` 1965; `build` e `build:novo` ok; precache de 18 entradas, 1039 KiB; `build.test` com `EXIGIR_BUILD` 6/6.

## Ajuste pós-E5 (2026-12-18) — vale acima do texto das tasks

A E5 foi construída (contrato, entrada "E5 CONSTRUÍDA"). O que toca a E7:

- **Banco v4 e backup (Task 7):** a E5 acrescentou `comprados` ("Compras marcadas") e `imagensMural` ("Imagens do mural", com `Blob`), as duas com rótulo em `ROTULO_TABELA` e forma em `LINHA_VALIDA` e teste de ida e volta. O teste manual do backup no celular (Step 6) passa a incluir **imagens do mural** (2 ou 3 adicionadas do celular, no mural do Cabelo ou do Estilo) e **compras marcadas**: depois de restaurar num perfil limpo, as imagens voltam no mesmo mural e na mesma ordem e os checks da Compras da semana voltam marcados, com a verba do mês igual. A medida de memória do backup soma as imagens do mural às fotos (cada uma comprimida a 1280 px no lado maior).
- **`fotosPorData` (Task 7, já registrado no "Ajuste pós-E4" e no contrato):** a E5 Task 10 conferiu e não mudou; medir a galeria do Progresso com o histórico real junto com o backup. Se pesar, ler as datas sem os Blobs e carregar as fotos de cada card ao montar.
- **Conferências no aparelho (Task 7, Step 6):** o ponto de cor de 10 px nas entradas das camadas da Lista (legível ao sol?); a grade da Lista na carga fria (a captura da E5 viu ~1 s até os cards ficarem opacos, atribuído à `TravaDeMedir` e ao servidor de desenvolvimento, não à animação de ≤ 240 ms; confirmar no build publicado); o toast "Desfazer" cobre o rodapé de totais da Compras pelos 5 s dele (aceito na E5).
- **Primeiro CI (Task 7):** o `test:novo` tem 1530 testes no fim da E5 (o `npm test` do app antigo, 1965); anotar o tempo do `npm test` unificado no primeiro run.
- **Roteiro da Task 5:** a área Treino da Lista tem só a seção `treino`, então o caminho é Treino → fase → Treino → dia (não "Rotina"); a linha da verba na Compras se chama "Cuidado e estilo" (`PERFIL.textos.verba`) e o limite é `PERFIL.metas.verbaCuidadoMes` (R$ 200, confirmado por ela em 2026-12-18).
- **Subida de `novo/` (Task 1):** os arquivos novos da E5 sobem junto, sem caso especial: `src/lista/`, `src/telas/lista/`, `src/telas/Camada.tsx`, `src/ui/SeletorFimDeSemana.tsx`, `src/dados/{compras,mural,otimista}.ts`, `src/catalogo/validar-lista.ts`, `src/perfil/conteudo/lista.ts` (ou o que a E6 deixar no lugar) e os testes em `tests/lista/`, `tests/telas/` e `tests/perfil/`.

## Global Constraints

- **Publicar é perguntar:** `git push origin main` publica no celular dela. Push só na Task 7, depois do "sim" explícito dela. Antes disso, nada de push de nenhum branch.
- **Conta do push:** `gh auth switch --user Arthur-SAC` antes do push e `gh auth switch --user ASC-1-DEV` logo depois, mesmo se o push falhar.
- **Arquivos dela não são tocados:** `imagens.rar`, `skills-antigravity.rar`, `design/`, `agentes_especialistas_antigravity.md`, `imagens/`, `roupa/`, as imagens `*.jpeg` na raiz e em `docs/`, `docs/superpowers/plans/Treino_261114_235748.pdf`, `.superpowers/` e `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` enquanto ele não for versionado. **Nunca** `git clean`, `git add -A`, `git add .` ou `git stash -u`. Todo `git add`/`git rm` usa caminhos explícitos.
- **Banco:** só o banco de nome exato `"trein-final"` é apagado. O `"trein-novo"` nunca é aberto pela limpeza nem passado a `deleteDatabase`.
- **Caches:** o app só apaga caches que não começam com `treino-`. O kill-switch da prévia só apaga caches cujo nome contém `/Treino-TF/novo/`.
- **`NATIVE_VERSION` continua `2`**, a menos que a Task 4 encontre plugin ou permissão nativa nova. Nesse caso sobe pra `3`, e o handoff diz que ela reinstala o APK. O canal `lembretes` da E6 não muda isso: é criado pela API do `@capacitor/local-notifications` que já está no APK v2 (decisão da E6, Task 23: sem alarme e sem som próprio, que exigiriam mudança nativa).
- **Anti-objetivo da spec:** nenhum código, tela, seed, teste ou rota do app antigo sobrevive escondido.
- **Discrição:** nenhum rótulo visível, título de aba (`document.title`), nome do manifesto nem texto de notificação casa com `EXPOE` (`src/perfil/discricao.ts`, lido pelo motor via `expoe` de `@/catalogo`). Título fixo: **"Treino"** (`MARCA.titulo` e `MARCA.nome`).
- **Animação ≤ 300 ms.** Com `prefers-reduced-motion: reduce`, nenhuma animação.
- **Cores:** as da marca (`src/perfil/marca.ts`): fundo `MARCA.cores.creme` (dela, `#F6F0E8`; também em `theme_color`, `background_color` e `<meta name="theme-color">`, via `%COR_FUNDO%` no build), ação `MARCA.cores.acao` (dela, `#B3122A`). Hex só na marca. Rosa nunca (`tests/perfil/marca.test.ts`).
- **Copy e comentários** em pt-BR com acentuação correta, francos, sem adoçar.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **PWA antigo aberto offline logo depois do deploy.** Esperado: abre inteiro o app velho ou inteiro o novo, nunca o `index.html` de um com o JS do outro. Assim que houver rede, a próxima abertura é o app novo. O teste `cachesParaApagar` e o teste de config sem cache de documento ficam na Task 2.
2. **Prévia `/Treino-TF/novo/` instalada como ícone.** Esperado: abrir leva a `/Treino-TF/` e o SW da prévia some, sem continuar servindo a prévia velha. O teste do kill-switch fica na Task 2.
3. **APK: o pacote novo precisa chamar `notifyAppReady` em ~10 s.** Se não chamar, o capgo volta pro pacote antigo, e na próxima abertura acontece tudo de novo. Esperado: `iniciarAtualizacao()` roda antes de qualquer `await`, seed ou render. Teste de ordem no `main.tsx` na Task 4.
4. **Banco antigo bloqueado por outra aba aberta**, ou apagar o `trein-novo` por engano. Esperado: o novo abre normal, tenta de novo na próxima abertura e nunca chama `deleteDatabase("trein-novo")`. Teste na Task 3.
5. **Notificação agendada pelo app antigo tocando depois da troca.** O texto pode expor e o botão "Feito" já não tem quem trate. Esperado: na primeira abertura do novo no APK, todas as pendentes são canceladas e só as da E6 voltam. Teste na Task 3.

---

### Task 1: Uma raiz só — apagar o antigo e mover `novo/` pra raiz

**Files:**
- Delete (`git rm -r`): `src/`, `tests/`, `index.html`, `public/` (o antigo), `scripts/generate-icons.mjs` (o ícone "T" antigo), `tailwind.config.ts`, `postcss.config.js`, `tsconfig.novo.json`, `novo/vite.config.ts`
- Move (`git mv`): `novo/src` → `src` (com `src/perfil/`, inclusive `src/perfil/publico/icons`, os ícones da identidade visual da E1), `novo/tests` → `tests` (com `tests/perfil/` e `tests/exemplo/`), `novo/index.html` → `index.html`, `novo/scripts/gerar-icones.mjs` → `scripts/gerar-icones.mjs`, `novo/scripts/publico-do-motor.ts` → `scripts/publico-do-motor.ts`, `novo/publico-motor` → `publico-motor` (pasta pública do motor, com o `sw-lembretes.js` da E6), `novo/tailwind.config.ts` → `tailwind.config.ts`, `novo/postcss.config.js` → `postcss.config.js`, `tsconfig.novo-motor.json` → `tsconfig.motor.json`
- Modify: `vite.config.ts` (reescrito), `tsconfig.app.json` (opções e `paths` do `tsconfig.novo.json` sem `novo/`, `include: ["src", "tests/perfil", "tests/setup.ts"]`), `tsconfig.motor.json` (`paths` sem `novo/`, `@perfil` → `tests/exemplo/perfil.ts`, `include: ["src", "tests"]`, `exclude: ["src/perfil", "tests/perfil"]`), `src/perfil/marca.ts` (`nome: "Treino"`), `tests/perfil/varredura.ts`, `tests/perfil/fronteira.test.ts` e `tests/perfil/marca.test.ts` (caminhos sem `novo/`; o nome esperado vira "Treino"), `tsconfig.json` (só `app` e `node`; resolve o adiado da E1 em que o `tsc -b` do antigo checava o `tsconfig.novo.json`), `package.json` (scripts), `.github/workflows/deploy.yml`, `.github/workflows/android.yml`, `tailwind.config.ts` (`content`), `scripts/gerar-icones.mjs` (caminhos), `.gitignore` (exceção dos ícones)
- Test: `tests/config.test.ts` (substitui `novo/tests/config.test.ts`), `tests/sem-app-antigo.test.ts`

**Interfaces:**
- Consumes: o projeto `novo/` das E1–E6 e o contrato atualizado.
- Produces:
  - scripts `dev`, `build` (`tsc -b && tsc -p tsconfig.motor.json && vite build`, saída `dist/`), `build:app` (`tsc -b && tsc -p tsconfig.motor.json && vite build --mode app`, saída `dist-app/`), `preview`, `test`, `test:watch`, `icones`. Saem `dev:novo`, `build:novo`, `test:novo` e `icones:novo`;
  - alias `@` → `src` e `@perfil` → `src/perfil/index.ts` (no projeto `motor` do Vitest e no `tsconfig.motor.json`, `tests/exemplo/perfil.ts`);
  - `src/nativo/versao-nativa.ts` (movido de `src/lib/` do antigo, mesmo formato de linha): `export const NATIVE_VERSION = 2;` e `BUNDLE_VERSION`.

- [ ] **Step 0: Conferir a pré-condição**

Run: `git status --short && git log --oneline -15 && npm run test:novo && TZ=UTC npm test && npm run build && npm run build:novo`.
Esperado:
- tudo verde (o `TZ=UTC` é pelo `RecipeModal-troca.test.tsx` do app antigo, que falha entre 21h e 0h no fuso dela; ver "Ajuste pós-E4"; sem `TZ`, só essas 2 falhas são aceitas, e só nesse horário);
- os commits das E1–E6 aparecem no log;
- os únicos não versionados são os da Global Constraints.

Ler o "Registro de mudanças" do contrato e anotar os nomes que mudaram desde a consolidação de 2026-12-16. Se algum nome usado nas Tasks 3–5 mudou (`reagendarLembretes`, `planejar`, `PADRAO_LEMBRETES`, `carregarEstado`, `isNativo`, tabela `estado`), usar o nome do contrato.

Marcar o último estado do app antigo: `git tag app-antigo-final main`. A tag fica local e só sobe na Task 7.

- [ ] **Step 1: Escrever os testes de configuração**

`tests/config.test.ts` lê os arquivos como texto a partir de `const raiz = path.resolve(__dirname, "..")`:

```ts
it("o PWA assume /Treino-TF/ com escopo, id e fallback da raiz", () => {
  const c = ler("vite.config.ts");
  expect(c).toContain('base: app ? "/" : "/Treino-TF/"');
  expect(c).toContain('scope: "/Treino-TF/"');
  expect(c).toContain('id: "/Treino-TF/"');
  expect(c).toContain('navigateFallback: "/Treino-TF/index.html"');
  expect(c).not.toMatch(/Treino-TF\/novo/);           // a exceção da E1 sai
});
it("o modo app sai em dist-app e sem service worker", () => {
  const c = ler("vite.config.ts");
  expect(c).toMatch(/app \? \[\] : \[VitePWA\(/);
  expect(c).toContain('outDir: "dist-app"');
});
it("deploy e APK leem a versão nativa do caminho novo", () => {
  for (const wf of ["deploy.yml", "android.yml"]) {
    const t = ler(`.github/workflows/${wf}`);
    expect(t).toContain("src/nativo/versao-nativa.ts");
    expect(t).not.toContain("src/lib/versao-nativa.ts");
    expect(t).not.toContain("build:novo");
  }
});
it("não sobrou pasta novo/ nem config duplicada", () => {
  expect(existsSync(path.join(raiz, "novo"))).toBe(false);
  expect(existsSync(path.join(raiz, "tsconfig.novo.json"))).toBe(false);
});
it("deploy roda um passo de teste só, `npm test`, depois do npm ci e antes do primeiro build", () => {
  const t = ler(".github/workflows/deploy.yml");
  expect(t).not.toContain("test:novo");
  expect(t.match(/run: npm test\b/g)).toHaveLength(1);
  expect(t.indexOf("npm ci")).toBeLessThan(t.indexOf("npm test"));
  expect(t.indexOf("npm test")).toBeLessThan(t.indexOf("npm run build"));
});
it("manifesto lê a marca, Tailwind e ícones sem novo/", () => {
  expect(ler("vite.config.ts")).toContain("name: MARCA.nome");      // o "Treino" mora em src/perfil/marca.ts (tests/perfil/marca.test.ts confere)
  expect(ler("vite.config.ts")).toContain('const PUBLICO_DO_PERFIL = path.resolve(aqui, "src/perfil/publico");');
  expect(ler("vite.config.ts")).toContain("publicDir: PUBLICO_DO_PERFIL");   // a pasta do motor: tests/publico-do-motor.test.ts
  expect(ler("tailwind.config.ts")).not.toContain("novo/");
  expect(ler("scripts/gerar-icones.mjs")).not.toContain("novo/");
  expect(ler(".gitignore")).toContain("!src/perfil/publico/icons/*.png");
});
it("dois tsconfig e dois projetos do Vitest, com o alias certo em cada um", () => {
  expect(existsSync(path.join(raiz, "tsconfig.motor.json"))).toBe(true);
  expect(ler("tsconfig.motor.json")).toContain('"@perfil": ["tests/exemplo/perfil.ts"]');
  expect(ler("package.json")).toMatch(/"build": "[^"]*tsc -p tsconfig\.motor\.json/);
  expect(ler("vite.config.ts")).toContain('"@perfil": path.resolve(aqui, "src/perfil/index.ts")');
  expect(ler("vite.config.ts")).toContain('path.resolve(aqui, "tests/exemplo/perfil.ts")');
});
```

`tests/sem-app-antigo.test.ts` varre o texto de todo arquivo em `src/` e `tests/`, exceto `src/nativo/limpeza.ts`, `tests/nativo/limpeza.test.ts` e este próprio teste:

```ts
const RESTOS = [/from ["'].*\/lib\/(seed|db|objetivo|nucleo|conquistas)["']/, /\btrein-final\b/, /\bConquistas\b/, /\bmodo carro\b/i, /\bVitalidade\b/, /\bChun-Li\b/, /\bseedDatabase\b/, /navigateFallbackDenylist/];
it("nenhum resto do app antigo em src/ ou tests/", () => { expect(achados).toEqual([]); });
```

`achados` é a lista `"arquivo: padrão"`.

- [ ] **Step 2: Rodar e ver falhar**

Os dois testes são escritos em `novo/tests/` (substituindo o `config.test.ts` da E1, que trava a prévia: "Treino prévia", o ramo `/novo/` do `404.html` e o `test:novo` no deploy; ver "Prévia (E1) e o que a E7 desfaz" no contrato) e vão pra `tests/` junto com a pasta no Step 3. O teste do 404 é da Task 2.

Run: `npm run test:novo -- config sem-app-antigo`. Esperado: falha, porque a config ainda é a da prévia e `novo/` ainda existe.

- [ ] **Step 3: Fazer a troca de estrutura**

- Rodar `git rm -r` e `git mv` exatamente na lista de **Files**, nessa ordem: primeiro apagar o antigo, depois mover.
- **`vite.config.ts` reescrito** a partir do de `novo/`, no formato do antigo:
  - `mode === "app"`;
  - `base: app ? "/" : "/Treino-TF/"`;
  - `build: app ? { outDir: "dist-app" } : undefined`.
- **`VitePWA`**, só no modo web:
  - `registerType: "autoUpdate"`;
  - manifesto com `name`/`short_name` `MARCA.nome` (agora "Treino"), `description` `MARCA.descricao`, `id`, `scope` e `start_url` `"/Treino-TF/"`, cores `MARCA.cores.creme`; o plugin `marca-no-html`, o `publicDir` do perfil e o plugin `publicoDoMotor` (pasta `publico-motor`) continuam (o `publicoDoMotor` vale também no modo `app`).
- O bloco `workbox` é da Task 2. Aqui fica só `navigateFallback: "/Treino-TF/index.html"`.
- **Bloco `test`:** os dois projetos de hoje sem o prefixo `novo/` — `perfil` (`tests/perfil/**/*.test.{ts,tsx}`) e `motor` (o resto de `tests/`, com o alias `@perfil` → `tests/exemplo/perfil.ts`) —, `setupFiles: ["./tests/setup.ts"]`, happy-dom, `disableIframePageLoading` e `testTimeout: 10_000`.
- **Workflows:**
  - `deploy.yml`: sai `npm run build:novo`; o `npm run test:novo` da E1 vira `npm test`, um passo só, no mesmo lugar (depois do `npm ci`, antes do build), com `env: TZ: UTC` explícito se a decisão for "CI em UTC" (ver "Ajuste pós-E4"); o `grep` passa a ler `src/nativo/versao-nativa.ts`.
  - `android.yml`: o filtro `paths` troca `src/lib/versao-nativa.ts` por `src/nativo/versao-nativa.ts` e o `grep` aponta pro caminho novo.
- **Imports:** trocar todo `novo/` restante nos testes, que liam arquivos com `../..`, pela raiz nova.
- **Resto da prévia da E1:**
  - `tailwind.config.ts`: `content` com `index.html` e `src/**/*.{ts,tsx}` resolvidos a partir do próprio arquivo (`path.resolve(__dirname, ...)`), não do cwd (adiado da E1);
  - `scripts/gerar-icones.mjs`: `raiz` = `..`, import da marca `../src/perfil/marca.ts` e `DESTINO` padrão `src/perfil/publico/icons`; script `icones` no `package.json`;
  - `.gitignore`: a exceção `!novo/src/perfil/publico/icons/*.png` vira `!src/perfil/publico/icons/*.png` (`!docs/logo/gemini/*.jpeg` fica);
  - `src/perfil/marca.ts`: `nome: "Treino"` (o comentário da prévia sai);
  - fronteira e marca: `tests/perfil/varredura.ts` (`RAIZ`, `SRC`, `TESTES`, os prefixos `novo/src`/`novo/tests` e a resolução de `@/`), `tests/perfil/fronteira.test.ts` (arquivos de build sem `novo/`), `tests/perfil/marca.test.ts` (caminhos sem `novo/`; `MARCA.nome` "Treino").

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test && npm run build && npm run build:app`.
Esperado:
- tudo PASS (os dois projetos do Vitest; o teste de fronteira continua verde com os caminhos novos);
- a comparação da Task 10 da entrega Perfil (ver o Ajuste no topo) contra o build de antes da troca: só as diferenças esperadas;
- existem `dist/index.html` e `dist/sw.js`;
- `dist-app/` não tem `sw.js` nem `registerSW.js`;
- `git ls-files src tests | grep -E "pages/|components/|lib/seed"` não imprime nada.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts tsconfig.json tsconfig.app.json tsconfig.motor.json package.json package-lock.json .github/workflows/deploy.yml .github/workflows/android.yml .gitignore src tests index.html scripts tailwind.config.ts postcss.config.js
git commit -m "feat!: o app novo vira a raiz; app antigo, testes e seeds antigos apagados"
```

---

### Task 2: Service worker único, caches antigos e a prévia `/novo/`

**Files:**
- Modify: `vite.config.ts` (bloco `workbox`), `src/main.tsx` (chamada da limpeza de caches), `index.html` (decodificador `?/` e `theme-color`). O `src/rotas.tsx` **não muda**: a rota `*` → `<Navigate to="/" replace />` e o `errorElement` `<ErroTela>` já existem desde a E1.
- Create: `src/nativo/caches.ts`, `publico-motor/404.html`, `publico-motor/novo/index.html`, `publico-motor/novo/sw.js` (arquivos do motor, na pasta pública do motor; o plugin `publicoDoMotor` os leva pro `dist`: ver o Ajuste no topo)
- Test: `tests/nativo/caches.test.ts`, `tests/nativo/prevista-kill-switch.test.ts`, `tests/config.test.ts` (acréscimos), `tests/telas/rota-coringa.test.tsx`

**Interfaces:**
- Produces:
  - `PREFIXO_CACHE = "treino"` em `src/nativo/caches.ts`;
  - `cachesParaApagar(nomes: string[]): string[]`: devolve os nomes que não começam com `` `${PREFIXO_CACHE}-` ``;
  - `limparCachesAntigos(cs: Pick<CacheStorage, "keys" | "delete"> = caches): Promise<number>`: devolve quantos apagou e nunca lança erro;
  - o caminho de um link do app antigo até o roteador (404 → `?/` → `index.html` → `history.replaceState`), onde o `*` da E1 manda pro Início.

- [ ] **Step 1: Escrever os testes**

```ts
// caches.test.ts
it("apaga o precache e o runtime do workbox antigo e mantém os do novo", () => {
  expect(cachesParaApagar([
    "workbox-precache-v2-https://arthur-sac.github.io/Treino-TF/",
    "workbox-runtime-https://arthur-sac.github.io/Treino-TF/",
    "treino-precache-v2-https://arthur-sac.github.io/Treino-TF/",
    "treino-imagens",
  ])).toEqual(["workbox-precache-v2-https://arthur-sac.github.io/Treino-TF/", "workbox-runtime-https://arthur-sac.github.io/Treino-TF/"]);
});
it("limparCachesAntigos engole erro do CacheStorage e devolve 0", async () => { /* keys rejeita */ });

// prevista-kill-switch.test.ts — roda publico-motor/novo/sw.js num self falso
// const codigo = readFileSync("publico-motor/novo/sw.js"); new Function("self", "caches", codigo)(selfFalso, cachesFalso);
it("instala com skipWaiting", () => { /* dispara 'install' */ expect(selfFalso.skipWaiting).toHaveBeenCalled(); });
it("no activate apaga só caches da prévia, desinstala e leva as janelas pra /Treino-TF/", async () => {
  // cachesFalso.keys → ["workbox-precache-v2-https://x/Treino-TF/novo/", "treino-precache-v2-https://x/Treino-TF/", "workbox-runtime-https://x/Treino-TF/"]
  expect(cachesFalso.delete).toHaveBeenCalledTimes(1);
  expect(cachesFalso.delete).toHaveBeenCalledWith("workbox-precache-v2-https://x/Treino-TF/novo/");
  expect(selfFalso.registration.unregister).toHaveBeenCalled();
  expect(janela.navigate).toHaveBeenCalledWith("/Treino-TF/");
});

// config.test.ts (acréscimos)
it("workbox com cacheId treino, sem cache de documento e sem precachear /novo/ e /android/", () => {
  const c = ler("vite.config.ts");
  expect(c).toContain('cacheId: "treino"');
  expect(c).toContain("cleanupOutdatedCaches: true");
  expect(c).not.toMatch(/destination === "document"/);
  expect(c).toMatch(/globIgnores:\s*\[\s*"novo\/\*\*",\s*"android\/\*\*"\s*\]/);
});
it("404.html manda /Treino-TF/novo/... pra /Treino-TF/ e o resto pro decodificador ?/", () => {
  // avalia a função redirecionar(pathname) exportada no script do 404 via new Function
  expect(redirecionar("/Treino-TF/novo/lista")).toBe("/Treino-TF/");
  expect(redirecionar("/Treino-TF/progresso/medidas")).toBe("/Treino-TF/?/progresso/medidas");
});
it("título e theme-color vêm da marca no build", () => {
  const h = ler("index.html");
  expect(h).toContain("<title>%TITULO_APP%</title>");
  expect(h).toContain('name="theme-color" content="%COR_FUNDO%"');
  // o valor ("Treino", MARCA.cores.creme) é conferido em tests/perfil/marca.test.ts e no dist (Task 7)
});

// rota-coringa.test.tsx — trava, com os caminhos reais do app antigo, o `*` que a E1 já tem (o `navegacao.test` da E1 só cobre um caminho qualquer)
it("rota do app antigo (/beleza/estilo/intimo) cai no Início sem mostrar o caminho", () => { /* createMemoryRouter(rotas) */ });
it("/novo/lista cai no Início");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- nativo config rota-coringa`. Esperado: `nativo` e `config` falham por import ou arquivo inexistente; `rota-coringa` já passa (a rota é da E1) e fica como trava.

- [ ] **Step 3: Implementar**

- **`workbox`:**
  - `cacheId: "treino"`, `cleanupOutdatedCaches: true`, `navigateFallback: "/Treino-TF/index.html"`, `globIgnores: ["novo/**", "android/**"]`;
  - `runtimeCaching` só pra `script`/`style`/`image`/`font` (`StaleWhileRevalidate`, `cacheName: "treino-recursos"`);
  - **sem** regra pra `document`: a navegação sai sempre do precache, que o `autoUpdate` troca inteiro. É isso que impede `index.html` velho com JS novo ou vice-versa.
- **`src/main.tsx`:** depois do render, `if ("caches" in window) void limparCachesAntigos();`. Desde a E2 o render mora dentro do `.finally()` de `iniciarSomNoMaximo(1500)` (sem top-level await, pra o app abrir mesmo com o IndexedDB travado): "depois do render" é logo após o `createRoot(...).render(...)`, dentro desse callback.
- **`publico-motor/novo/sw.js`:** JS puro, sem import.
  - `install` → `self.skipWaiting()`.
  - `activate` → `event.waitUntil(...)`, que faz três coisas:
    1. apaga os nomes de `caches.keys()` que contêm `/Treino-TF/novo/`;
    2. `self.registration.unregister()`;
    3. `self.clients.matchAll({ type: "window" })` e `navigate("/Treino-TF/")` em cada janela.
  - Um comentário no topo explica por que o arquivo existe e quando pode sair: quando nenhum aparelho tiver a prévia, a partir de 2027-03.
- **`publico-motor/novo/index.html`:** `<meta http-equiv="refresh" content="0; url=/Treino-TF/">` e `location.replace("/Treino-TF/")`. É pra quem abre a prévia sem SW nenhum.
- **`publico-motor/404.html`:** substitui o do antigo (`public/404.html`, que sai com o `public/` antigo na Task 1), que a E1 tinha remendado com um ramo `/Treino-TF/novo/*` → `/Treino-TF/novo/` (esse ramo some). O script vira uma função `redirecionar(pathname: string): string` (testável) mais a chamada `location.replace(...)`. Prefixo `/Treino-TF/novo` vai pra `/Treino-TF/`; o resto segue o esquema `?/` do antigo.
- **`index.html`:** recebe o decodificador `?/` do antigo; `theme-color` e `<title>` continuam `%COR_FUNDO%`/`%TITULO_APP%` (a marca preenche no build; nenhum hex no `index.html`).

- [ ] **Step 4: Rodar e ver passar e construir**

Run: `npm test && npm run build`.
Esperado:
- PASS;
- `dist/novo/sw.js`, `dist/novo/index.html` e `dist/404.html` existem e são iguais byte a byte aos de `publico-motor/` (`cmp`);
- `dist/sw.js` contém `treino-precache` e não contém `novo/index.html`.

- [ ] **Step 5: Ensaio da troca no navegador (manual, local)**

1. Fazer checkout de `app-antigo-final` numa worktree temporária (`git worktree add ../tf-antigo app-antigo-final`), rodar `npm ci && npm run build && npx vite preview --base /Treino-TF/ --port 4173` e abrir `http://localhost:4173/Treino-TF/` no Chrome.
2. Instalar o SW antigo e navegar um pouco.
3. Parar o preview antigo. Na worktree principal, rodar `npm run build && npx vite preview --port 4173` e recarregar a aba.
4. Conferir em DevTools → Application:
   - um SW só, o novo;
   - nenhum cache `workbox-*`;
   - a página recarregou sozinha uma vez;
   - o app novo aparece.
5. Repetir com a prévia: build da E6 em `/Treino-TF/novo/` com o SW dela instalado e depois o build novo. Abrir `/Treino-TF/novo/` precisa terminar em `/Treino-TF/`, sem SW registrado em `/Treino-TF/novo/`.
6. Remover a worktree: `git worktree remove ../tf-antigo`.

- [ ] **Step 6: Commit**

```bash
git add vite.config.ts src/nativo/caches.ts src/main.tsx index.html publico-motor/404.html publico-motor/novo tests/nativo tests/config.test.ts tests/telas/rota-coringa.test.tsx
git commit -m "feat: um service worker só; caches do app antigo apagados; prévia /novo/ se desinstala e leva pro app"
```

---

### Task 3: Limpeza do aparelho — banco antigo e notificações antigas

**Files:**
- Create: `src/nativo/limpeza.ts`
- Modify: `src/main.tsx`
- Test: `tests/nativo/limpeza.test.ts`

**Interfaces:**
- Consumes:
  - tabela `estado` (E2);
  - `reagendarLembretes(): Promise<void>` (E6, `src/nativo/useLembretes.ts`);
  - `isNativo()` (E6, `src/nativo/plataforma.ts`);
  - `LocalNotifications` de `@capacitor/local-notifications`.
- Produces, em `src/nativo/limpeza.ts`:
  - `NOME_BANCO_ANTIGO = "trein-final"`;
  - `CHAVE_LIMPEZA = "limpezaAntigo"`.
  - `apagarBancoAntigo(idb: IDBFactory): Promise<"apagado" | "bloqueado" | "erro">`. Chama `idb.deleteDatabase(NOME_BANCO_ANTIGO)` e resolve:
    - `onsuccess` → `"apagado"`. Inclui o caso em que o banco não existia;
    - `onblocked` → `"bloqueado"`;
    - `onerror` → `"erro"`.
  - `interface DepsLimpeza { idb: IDBFactory; nativo: boolean; pendentes(): Promise<{ id: number }[]>; cancelar(ids: number[]): Promise<void>; reagendar(): Promise<void>; jaFeita(): Promise<boolean>; marcarFeita(): Promise<void> }`
  - `limparAparelho(d: DepsLimpeza): Promise<void>`. Só marca a limpeza como feita se o banco voltou `"apagado"`; senão tenta de novo na próxima abertura. Nunca lança erro.
  - `iniciarLimpeza(): void`: monta as dependências reais e roda `limparAparelho` sem bloquear o render.

- [ ] **Step 1: Escrever os testes**

```ts
// com fake-indexeddb
it("apaga o trein-final e não toca no trein-novo", async () => {
  await abrirECriar("trein-final"); await abrirECriar("trein-novo");
  expect(await apagarBancoAntigo(indexedDB)).toBe("apagado");
  expect((await indexedDB.databases()).map((d) => d.name)).toEqual(["trein-novo"]);
});
it("banco antigo ausente conta como apagado", async () => { expect(await apagarBancoAntigo(indexedDB)).toBe("apagado"); });
it("bloqueado por outra conexão aberta devolve 'bloqueado' e não marca como feita", async () => {
  // conexão aberta ao trein-final sem onversionchange → onblocked
  await limparAparelho(deps); expect(deps.marcarFeita).not.toHaveBeenCalled();
});
it("nunca chama deleteDatabase com outro nome", async () => {
  const espiao = { deleteDatabase: vi.fn(() => pedidoQueTermina()) } as unknown as IDBFactory;
  await limparAparelho({ ...deps, idb: espiao });
  expect(espiao.deleteDatabase).toHaveBeenCalledTimes(1);
  expect(espiao.deleteDatabase).toHaveBeenCalledWith("trein-final");
});
it("no APK cancela todas as notificações pendentes do app antigo e reagenda as novas, nessa ordem", async () => {
  deps.nativo = true; deps.pendentes.mockResolvedValue([{ id: 101 }, { id: 7 }]);
  await limparAparelho(deps);
  expect(deps.cancelar).toHaveBeenCalledWith([101, 7]);
  expect(deps.reagendar.mock.invocationCallOrder[0]).toBeGreaterThan(deps.cancelar.mock.invocationCallOrder[0]);
});
it("no navegador não mexe em notificações", async () => { deps.nativo = false; await limparAparelho(deps); expect(deps.pendentes).not.toHaveBeenCalled(); });
it("já feita: não faz nada", async () => { deps.jaFeita.mockResolvedValue(true); await limparAparelho(deps); expect(deps.cancelar).not.toHaveBeenCalled(); });
it("falha de notificação não impede apagar o banco nem lança", async () => { deps.pendentes.mockRejectedValue(new Error("x")); await expect(limparAparelho(deps)).resolves.toBeUndefined(); });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- limpeza`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar e ligar**

- **Notificações antes do banco:** em `limparAparelho`, o cancelamento e o reagendamento vêm antes de apagar o banco. Assim, um banco bloqueado não deixa notificação velha tocando.
- **`iniciarLimpeza`:** é chamada em `src/main.tsx` depois de `createRoot(...).render(...)` (dentro do callback do `.finally()` da corrente da E2) e depois de `iniciarAtualizacao()` (Task 4).
- **Comentário em `limpeza.ts`:** diz que ela confirmou não ter histórico (spec §2, não-objetivos) e que o arquivo pode sair junto com o kill-switch da prévia.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`. Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/nativo/limpeza.ts src/main.tsx tests/nativo/limpeza.test.ts
git commit -m "feat: limpeza única do aparelho — banco antigo e notificações antigas, sem tocar no trein-novo"
```

---

### Task 4: APK — atualização pelo capgo e decisão da versão nativa

**Files:**
- Create: `src/nativo/atualizacao.ts` (portado do antigo, já apagado; o texto está na tag `app-antigo-final:src/lib/atualizacao.ts`)
- Modify: `src/main.tsx`, `capacitor.config.ts` (só o comentário que aponta pro arquivo novo), `src/medir/arquivo.ts` (E4: ramo nativo do `exportarArquivo`)
- Test: `tests/nativo/atualizacao.test.ts`, `tests/nativo/nativo-sem-mudanca.test.ts`, `tests/medir/arquivo.test.ts` (acréscimo)

**Interfaces:**
- Consumes: `NATIVE_VERSION` e `BUNDLE_VERSION` (Task 1); `isNativo()` (E6); `exportarArquivo(nome, blob, modo: "share" | "download", deps?): Promise<"compartilhado" | "baixado" | "cancelado">` (E4) e a tela que o chama, `src/telas/ajustes/SecaoBackup.tsx`.
- Produces:
  - `URL_MANIFESTO = "https://arthur-sac.github.io/Treino-TF/android/latest.json"`;
  - `interface Pacote` e `interface DepsAtualizacao`, idênticas às do antigo;
  - `verificarAtualizacao(deps: DepsAtualizacao, versaoAtual: string): Promise<{ apkNovo: boolean }>`;
  - `iniciarAtualizacao(): void`.
  - `exportarArquivo` (E4) ganha o ramo nativo, **na mesma assinatura** (com `modo`): com `isNativo()`, grava o arquivo com `@capacitor/filesystem` (`Directory.Cache`) e abre o compartilhar com `@capacitor/share`, como no antigo `src/lib/exportar-arquivo.ts` (tag `app-antigo-final`). Os dois plugins já estão no APK v2, então não há mudança nativa. Regras do ramo:
    - `"share"` → `"compartilhado"` só com o `Share.share` resolvido; ela fechar a folha → `"cancelado"`; falha de `writeFile` ou de `share` **lança** (a tela avisa e não grava `ultimoBackupEm`), nunca cai no `<a download>`;
    - `"download"` no APK: o `<a download>` de Blob não salva nada no WebView, então **nunca** devolve `"baixado"` por ele. Ou grava com `Filesystem.writeFile` num lugar que ela acha no app de arquivos e devolve `"baixado"` só com o `writeFile` resolvido (sem permissão nova: permissão nova é mudança nativa e sobe `NATIVE_VERSION`), ou a tela esconde "Salvar no celular" no APK e deixa só o compartilhar (a folha do Android já oferece "Salvar em…"). Decidir conferindo no aparelho; anotar no commit;
    - **condição (contrato):** sem o ramo, o APK não pode marcar backup feito: o lembrete do Progresso continua cobrando;
  - **Sai** `useApkNovo`: o aviso de APK novo saiu por decisão dela (spec §6.1). Se um dia a versão nativa subir, quem avisa é quem publicar.

- [ ] **Step 1: Escrever os testes**

```ts
// atualizacao.test.ts — os casos do antigo (git show app-antigo-final:tests/lib/atualizacao.test.ts), portados:
it("chama notifyAppReady primeiro, mesmo sem internet");
it("mesma versão: não baixa");
it("pacote já baixado numa abertura anterior: aplica agora (set) e não reagenda");
it("pacote novo: baixa, agenda com next e adia pro fechamento (kill)");
it("nativeVersion do manifesto maior que a instalada: não baixa e devolve apkNovo");

// atualizacao.test.ts — ordem no main.tsx
it("iniciarAtualizacao roda antes de qualquer await, seed ou render", () => {
  const m = ler("src/main.tsx");
  const i = m.indexOf("iniciarAtualizacao()");
  expect(i).toBeGreaterThan(-1);
  for (const depois of ["await ", "iniciarSomNoMaximo(", "semearPartidaNoMaximo(", "createRoot(", "iniciarLimpeza("]) { const j = m.indexOf(depois); if (j >= 0) expect(j).toBeGreaterThan(i); } // "semearPartida(" não acharia a chamada real
  expect(m.indexOf("createRoot(")).toBeGreaterThan(i); // o render sempre existe
});

// nativo-sem-mudanca.test.ts
const PLUGINS_DO_APK_V2 = ["@capacitor/android", "@capacitor/app", "@capacitor/core", "@capacitor/filesystem", "@capacitor/local-notifications", "@capacitor/share", "@capgo/capacitor-updater"];
it("nenhum plugin nativo novo (senão NATIVE_VERSION sobe e ela reinstala)", () => {
  const deps = Object.keys(JSON.parse(ler("package.json")).dependencies).filter((d) => /^@capacitor\/|^@capgo\//.test(d));
  for (const d of deps) expect(PLUGINS_DO_APK_V2).toContain(d);
});
it("NATIVE_VERSION continua 2", () => expect(NATIVE_VERSION).toBe(2));

// arquivo.test.ts (acréscimo)
it("no APK grava com Filesystem e compartilha com Share, sem <a download>", async () => { /* isNativo mockado true; plugins falsos; devolve "compartilhado" */ });
it("no APK, fechar a folha devolve 'cancelado'; writeFile ou share que falham lançam, e nenhum dos dois cria <a download>");
it("no APK, 'download' nunca devolve 'baixado' sem arquivo gravado de verdade");
// telas/ajustes.test.tsx (acréscimo), com isNativo mockado true: cancelado ou erro não mudam ultimoBackupEm
it("o manifesto Android não ganhou permissão", () => {
  expect(ler("android/app/src/main/AndroidManifest.xml").match(/uses-permission/g)).toHaveLength(7);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- atualizacao nativo-sem-mudanca`. Esperado: falha por import inexistente.

- [ ] **Step 3: Implementar**

- **Port:** `verificarAtualizacao` e `iniciarAtualizacao` vêm sem mudar a lógica, só sem o `useApkNovo` e os ouvintes. Os comentários do porquê, como o do "app preso de 2026-11-03", ficam.
- **`src/main.tsx`:** `if (isNativo()) iniciarAtualizacao();` como primeira instrução depois dos imports, antes de abrir o Dexie (o `Promise.all([iniciarSomNoMaximo(1500), semearPartidaNoMaximo(1500)])` da E2/E4 já abre) e de renderizar. A corrente da E2 continua sem top-level await.
- **Se o teste de plugins falhar:** quer dizer que a E6 trouxe plugin ou permissão nativa. Nesse caso:
  1. subir `NATIVE_VERSION` pra `3`;
  2. atualizar `PLUGINS_DO_APK_V2` (renomear pra `PLUGINS_DO_APK`) e a contagem de permissões;
  3. registrar no handoff da Task 7: **"ela baixa o `Treino.apk` de novo e instala por cima"**. A atualização web não chega num APK v2, porque o manifesto vai dizer `nativeVersion: 3`.
- **Canal de lembretes (E6):** `createChannel` e `channelId` são API do plugin já instalado; nenhum arquivo em `android/` muda (sem `res/raw`, sem permissão). Se alguém tiver acrescentado som em `res/raw`, `LocalNotifications.sound` no `capacitor.config.ts` ou um plugin de alarme, é mudança nativa: segue os 3 passos acima (versão 3 e ela reinstala).
- **Vibração:** fica de fora de propósito. O manifesto não tem `VIBRATE`, e o `<Check>` só vibra quando `navigator.vibrate` existe e funciona. Acrescentar a permissão é mudança nativa. Isso vira uma pergunta pra ela no handoff, não algo que este plano decide.

- [ ] **Step 4: Rodar, construir e simular o pacote**

Run: `npm test && npm run build:app`, e depois o mesmo bloco "Pacote de atualização do APK" do `deploy.yml`, local, com `VITE_BUNDLE_VERSION=teste01`.
Esperado:
- `dist/android/latest.json` com `"nativeVersion":2`;
- o zip contém `index.html` na raiz e nenhum `sw.js`.

- [ ] **Step 5: Commit**

```bash
git add src/nativo/atualizacao.ts src/main.tsx src/medir/arquivo.ts capacitor.config.ts tests/nativo/atualizacao.test.ts tests/nativo/nativo-sem-mudanca.test.ts tests/medir/arquivo.test.ts
git commit -m "feat: APK recebe o app novo pelo capgo; notifyAppReady primeiro; versão nativa continua 2"
```

---

### Task 5: Polimento geral do app inteiro

**Files:**
- Modify: o que o roteiro abaixo apontar (telas em `src/telas/`, componentes em `src/ui/`); os ícones já vêm da E1 (identidade visual), aqui só se confere
- Modify (dívidas da E4): `src/ui/som.ts` e `src/dados/som.ts` (`definirPreferenciaSom` devolve a promessa da gravação e `SecaoSons` avisa `AVISO_FALHA_AO_SALVAR` quando falha, com teste); `src/medir/backup.ts` (`montarBackup`/`serializarTabelas`: apagar se só os testes usam, ou passar pela mesma conferência de `gerarArquivoDeBackup`, sem lançar com `Date`/`NaN`)
- Create: `tests/polimento/discricao-app.test.tsx`, `tests/polimento/duracoes.test.ts`, `scripts/medir-bundle.mjs`
- Test: os dois acima

**Interfaces:**
- Consumes:
  - `expoe` (E1);
  - todas as rotas do contrato;
  - `planejar(agora: Date, cfg: ConfigLembretes, estado: EstadoLembretes, c: Catalogo): Lembrete[]` e `PADRAO_LEMBRETES` (E6, `src/nativo/planejar.ts` e `src/nativo/tipos.ts`), com `CATALOGO`.
- Produces: `npm run medir` → `node scripts/medir-bundle.mjs`. Ele imprime o JS inicial em KB gzip e sai com código 1 acima de **180 KB**.

- [ ] **Step 1: Escrever os testes**

```ts
// discricao-app.test.tsx — renderiza cada rota do contrato com o catálogo real e banco fake-indexeddb semeado com a PARTIDA
const ROTAS = ["/", "/item/<1º item do catálogo>", "/lista", "/lista/compras", "/lista/<cada área>", "/treino/<1º treino>", "/exercicio/<1º exercício>", "/progresso", "/progresso/medidas", "/progresso/fotos/<data da partida>", "/medir", "/ajustes"];
it.each(ROTAS)("%s: nenhum texto visível fora de tela aberta expõe, e o título é 'Treino'", async (rota) => {
  // texto de: [role=tab], nav, h1, h2, chips, botões, títulos de card — NÃO o corpo de Instrucao
  expect(textosVisiveis.filter(expoe)).toEqual([]);
  expect(document.title).toBe("Treino");
});
it("nenhum lembrete planejado expõe no título ou no corpo, numa semana inteira", () => {
  // estado fixo: fundacao, nada feito, sem treino hoje, semanasSono 0, proximoMedir { tipo: "completo", data: "2026-12-23" } (TipoMedir: "pesagem" | "completo")
  // proximoMedir é o que carregarEstado montaria com proximaMedicao(hojeDeMedir()): às 05:00 já passou da virada das 4h, então o dia de medir é o do relógio;
  // se este teste mudar o relógio pra antes das 4h, o dia de medir é o anterior e o estado fixo muda junto. Repetir o laço com proximoMedir { tipo: "pesagem", … }
  for (const l of planejar(new Date(2026, 11, 21, 5, 0), PADRAO_LEMBRETES, estado, CATALOGO)) { expect(expoe(l.titulo)).toBe(false); expect(expoe(l.corpo)).toBe(false); }
});
it("o manifesto do PWA não expõe", () => { expect(expoe(nomeEDescricaoDoManifesto)).toBe(false); });

// duracoes.test.ts — varre src/ por duration/transition
it("nenhuma animação passa de 300 ms", () => {
  // casa `duration: <n>` (segundos, motion), `duration-<n>` (tailwind), `<n>ms` em CSS/TS
  // exceção do contrato: a parte decorativa das comemorações `fase` e `grande` (src/ui/Comemoracao*.tsx, src/ui/Festa.tsx, src/ui/particulas.ts)
  expect(acimaDe300ms).toEqual([]);
});
it("todo uso de motion passa por usaMovimentoReduzido ou MotionConfig reducedMotion='user'", () => {
  // a E2 não tem MotionConfig: cada componente com motion chama usaMovimentoReduzido(). Vale um dos dois:
  // ou o App tem MotionConfig reducedMotion="user", ou todo arquivo de src/ que importa de "motion/react" chama usaMovimentoReduzido.
  expect(semMovimentoReduzido).toEqual([]);
});
it("nenhum z- fora da escada da E2 (40 · 45 · 55 · 60 · 65 · 70, mais z-10 interno) e nenhum :has em src/", () => {});
```

- [ ] **Step 2: Rodar e consertar o que falhar**

Run: `npm test -- polimento`. Cada falha é um conserto pequeno na tela ou componente apontado, com commit próprio.

- [ ] **Step 3: Ícones da identidade visual**

Os ícones são os da E1 (logo escolhido por ela), em `src/perfil/publico/icons` (subiram com `src` na Task 1). Conferir: o manifesto aponta pra `icons/icone-192.png`, `icone-512.png` e `icone-maskable-512.png`; o favicon é `icons/favicon.svg`; nenhum arquivo do ícone "T" antigo sobrou; o maskable não corta o logo no círculo do Android (Chrome DevTools → Application → Manifest). O ícone e o splash do APK **não** mudam: são nativos e mudar exigiria APK novo. Isso vira pergunta pra ela no handoff (o APK fica com o ícone antigo até uma mudança nativa).

- [ ] **Step 4: Desempenho de abertura**

Run: `npm run build && npm run medir`. Esperado: JS inicial ≤ 180 KB gzip.

Se passar disso, carregar com `React.lazy` as rotas `/treino/*`, `/progresso/*`, `/lista/*` e `/medir`. O Início fica no pacote inicial.

Depois: `npx vite preview` e Lighthouse mobile no Chrome (Slow 4G, CPU 4×). Esperado: Performance ≥ 90 e LCP ≤ 2,5 s. Anotar os números no commit.

- [ ] **Step 5: Roteiro de ponta a ponta como usuária**

Com `npm run dev` no Chrome, emulação touch, em **360×740** e depois em **320×640**. Começar com o IndexedDB limpo e passar uma vez com `prefers-reduced-motion: reduce` (DevTools → Rendering).

Em cada linha, conferir: nada estoura na horizontal, o primeiro toque responde, o alvo tem ≥ 44 px e nenhum rótulo expõe.

| # | Fluxo | O que tem que acontecer |
|---|---|---|
| 1 | Primeira abertura (E2/E4) | Início com fase, semana, meta em uma linha, barra da fase e chips "Nv 1". Se hoje for dia de medir, a trava aparece antes |
| 2 | Marcar e desmarcar no Início (E2) | Só o círculo marca; toast "Desfazer" ~5 s; contador "x de y" muda; tocar o nome abre e não marca |
| 3 | Fechar um período (E2) | Comemoração curta (≤ 300 ms; nenhuma com movimento reduzido); o próximo toque não espera a animação |
| 4 | Item aberto (E2/E6) | "Quanto" como etiqueta abaixo do nome (não é seção); as seções na ordem da §5.3 (7, mais "Pra vocês duas" quando houver); cronômetro nos passos com espera; "Marcar como feito" fixo → "Desfazer"; fechar o período por aqui comemora; vídeo só se conferido |
| 5 | Subir de nível e de fase (E2) | Critério declarado pede confirmação; calculado não tem botão; destaque de nível; subir de nível comemora uma vez (cair e voltar não repete); "Desfazer" de critério declarado avisa "Declaração desfeita" e o desfazer devolve a data; avançar de fase mostra a comemoração média uma vez e "Voltar pra {anterior}" devolve a fase sem comemorar; a grande ("Você chegou lá", forçada pelo estado) cobre a tela, fecha em "Continuar" e fica parada com movimento reduzido |
| 6 | Treino (E3) | Abrir pelo item do dia; "última vez", kg/reps editáveis, só o check da série marca, descanso começa sozinho e pausa; "ⓘ como fazer" com ajuste do aparelho e nota da academia (só se ela tiver dado as notas; H1); trocar de variante no meio; resumo no fim |
| 7 | Dia de medir (E4) | A trava vira às 4h (abrir à 00:20 do dia de medir não trava). Peso com o campo primeiro e "Como pesar" recolhido → 3 fotos → fita, cada uma com "como medir" e desenho; "Adiar pra amanhã" pede confirmação e some depois de usado no ciclo; no dia seguinte, "Sem balança hoje" pula a pesagem com Desfazer; o Início mostra "Medição adiada pra amanhã · Medir hoje" enquanto adiada; número errado se corrige na conclusão |
| 8 | Progresso (E4) | KPIs, gráfico contra a meta (legenda com o número e a unidade), medidas com mudança e Corrigir, fotos desfocadas no card e lado a lado na comparação; o lembrete de backup leva a Ajustes `#backup` |
| 9 | Lista e busca (E5) | Busca acha exercício, produto, receita e medida; camadas Treino → Fundação → Treino → dia e Comida → Fundação → Cardápio → dia → receita; o "‹" sobe uma camada e o voltar do Android também; mural de estilo com imagem adicionada do celular e "Desfazer" |
| 10 | Compras (E5) | Mercado/Farmácia/Online; gramas em todo item de comida ("conta:" quando o comprado difere da soma); "Falta aqui" e "Na semana"; a linha "Cuidado e estilo" com a parte dos R$ 200 do mês; seletor A/B igual ao do Início; marcar comprado desfaz; número e "R$" nunca quebram no fim da linha em 320 |
| 11 | Ajustes (E4/E6) | Dia de medir (com "Medir hoje" enquanto adiada), academia, sons, lembretes, backup em dois toques ("Gerar backup" → "Compartilhar" ou "Salvar no celular"; o último backup só muda quando o arquivo saiu) e restaurar com o cartão "Vai substituir"; nenhum texto de lembrete expõe |
| 12 | Voz (E6) | Medidor de tom dentro do atributo Voz; pede microfone só ao tocar |
| 13 | Rota velha e prévia | `/beleza/estilo` e `/novo/lista` caem no Início |
| 14 | Voltar do Android/navegador | Volta uma camada, nunca sai do app no meio de uma sessão de treino sem aviso |

Cada problema achado vira conserto com teste, quando der pra testar, e commit próprio. Anotar a tabela preenchida (ok/consertado) no commit final da task.

- [ ] **Step 6: Rodar tudo**

Run: `npm test && npm run build && npm run build:app && npm run medir`. Esperado: tudo verde.

- [ ] **Step 7: Commit**

```bash
git add tests/polimento scripts/medir-bundle.mjs package.json src
git commit -m "polish: discrição em todas as rotas e lembretes, animações ≤300 ms, abertura medida e roteiro 360/320 conferido"
```

---

### Task 6: Docs — lista pra ela aprovar, limpeza e docs do app novo

**Files:**
- Delete (`git rm`), **só o que ela aprovar**: a "Lista de docs a apagar", no fim deste plano
- Modify: `CLAUDE.md`, `docs/CONTINUAR-AQUI.md`, `docs/APK.md`, `README.md`
- Test: `tests/docs.test.ts`

**Interfaces:**
- Consumes: os caminhos finais das Tasks 1–4. Os números-alvo ficam em `src/perfil/objetivo/metas.ts`, o conteúdo em `src/perfil/conteudo/` e a versão nativa em `src/nativo/versao-nativa.ts`.

- [ ] **Step 1: CHECKPOINT — mostrar a lista a ela e esperar a resposta**

Mostrar a ela a "Lista de docs a apagar", com o comando que gera a lista exata (`git ls-files docs/superpowers | grep -v 2026-12-16`). Perguntar item a item onde a lista agrupa.

**Não apagar nada antes do "pode" dela.** Registrar no commit o que ela aprovou e o que ela segurou.

- [ ] **Step 2: Escrever o teste dos docs**

```ts
it("CLAUDE.md aponta pro app novo e não pro antigo", () => {
  const c = ler("CLAUDE.md");
  expect(c).toContain("src/perfil/objetivo/metas.ts");
  expect(c).toContain("src/perfil/");
  expect(c).toContain("docs/superpowers/specs/2026-12-16-app-novo-design.md");
  expect(c).not.toMatch(/src\/lib\/objetivo\.ts|OBJETIVO\.md|Chun-Li|sem TRH/);
});
it("nenhum doc versionado cita caminho que não existe mais", () => {
  // varre CLAUDE.md, README.md, docs/*.md por `src/...` e `tests/...` entre crases e confere existsSync
  expect(quebrados).toEqual([]);
});
it("APK.md não fala mais da migração do Chrome nem do aviso de APK novo", () => {
  expect(ler("docs/APK.md")).not.toMatch(/Migrar do app do Chrome|Tem versão nova do app/);
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- docs`. Esperado: falha.

- [ ] **Step 4: Apagar o aprovado e reescrever**

- **`git rm`** só nos caminhos aprovados.
- **`CLAUDE.md`:**
  - descrição curta do app (PWA + APK, dados só no aparelho);
  - "antes de mexer, leia" a spec do app novo, o contrato e `docs/CONTINUAR-AQUI.md`. O conteúdo fica em `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md`, fora do repo porque o repo é público;
  - regras: seed mudou → sobe a versão; push no main publica → perguntar antes; números-alvo só em `src/perfil/objetivo/metas.ts`; conteúdo e número novos nascem dentro de `src/perfil/` (o motor só lê `PERFIL` por `@perfil`; teste que fixa conteúdo dela em `tests/perfil/`, teste do motor com o perfil de exemplo; o teste de fronteira cobra); rótulo visível nunca casa com `EXPOE`; `NATIVE_VERSION` só sobe com mudança nativa, e aí ela reinstala.
- **`docs/CONTINUAR-AQUI.md`:** reescrito do zero, curto:
  - estado (app novo no ar, com data e sha preenchidos na Task 7);
  - mapa de pastas do contrato;
  - decisões dela que valem (spec §5 e §6.1, TH aos ~29, proteína 150–165, rosa nunca, sem cortar comida, gramas em toda tela de comida);
  - dívidas: kill-switch e `limpeza.ts` saem a partir de 2027-03; vibração no APK espera a próxima mudança nativa;
  - como retomar.
- **`docs/APK.md`:**
  - saem "Migrar do app do Chrome" e o aviso de APK novo;
  - a tabela de lembretes passa a ser gerada a partir de `planejar` com `PADRAO_LEMBRETES` (E6), com nomes neutros;
  - ficam "Atualizações" (abrir duas vezes: a primeira baixa, a segunda aplica), "A chave" e "Backup".
- **`README.md`:** comandos novos (`dev`, `build`, `build:app`, `test`, `medir`) e stack com `motion`; sai a instrução de instalar pelo Chrome como caminho principal.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`. Esperado: PASS.

- [ ] **Step 6: Commit**

```bash
git add CLAUDE.md README.md docs/CONTINUAR-AQUI.md docs/APK.md tests/docs.test.ts
git rm <só os caminhos aprovados>
git commit -m "docs: docs do app novo; docs do app antigo apagados com o ok dela"
```

---

### Task 7: Publicação — perguntar, juntar, publicar e conferir no celular

**Files:**
- Modify: `docs/CONTINUAR-AQUI.md` (sha e data da publicação)

- [ ] **Step 1: Verificação final no branch**

Run: `npm ci && npm test && npm run build && npm run build:app && npm run medir && git status --short`.
Esperado:
- tudo verde;
- `git status` mostra só os arquivos não versionados dela, sem nada modificado.

Pedir revisão do branch inteiro (`superpowers:requesting-code-review`) antes do checkpoint.

- [ ] **Step 2: CHECKPOINT — perguntar a ela antes do push**

Mensagem a ela, franca e sem adoçar:
- **o que muda:** o endereço e o APK passam a abrir o app novo;
- **o que some:** o app antigo e tudo que está nele. Se ela quiser guardar alguma foto do app antigo, é agora, pelo backup do app antigo;
- **APK:** abrir duas vezes (a primeira baixa, a segunda troca). Reinstalação só se a Task 4 subiu a versão nativa;
- **prévia:** o ícone da prévia, se ela instalou, pode ser removido; ele já leva pro app;
- **lembretes:** os antigos são cancelados na primeira abertura do APK e os novos entram no lugar, no canal "Lembretes". Pra só o Treino tocar com o celular quieto, ela segue uma vez o guia do Não perturbe em Ajustes; no silencioso ou no vibrar, o Android não deixa nenhum app tocar;
- **volta atrás:** possível com um revert, mas os dados antigos já terão sido apagados.

**Sem "sim" explícito, parar aqui.**

- [ ] **Step 3: Juntar no main**

```bash
git checkout main
git pull --ff-only origin main
git merge --no-ff feat/app-novo -m "feat: app novo assume /Treino-TF/ e o APK (entregas 1–7)"
npm ci && npm test && npm run build && npm run build:app
```

Merge com `--no-ff`, não squash: os commits de cada entrega ficam no histórico e são citados no `CONTINUAR-AQUI.md`.

- [ ] **Step 4: Push com a conta certa e volta da conta**

```bash
gh auth switch --user Arthur-SAC
git push origin main && git push origin app-antigo-final
gh auth switch --user ASC-1-DEV
```

Se o push falhar, rodar o `gh auth switch --user ASC-1-DEV` mesmo assim antes de investigar.

- [ ] **Step 5: Acompanhar o deploy e o APK**

Run: `gh run list --repo Arthur-SAC/Treino-TF --limit 3` e `gh run watch <id do Deploy>`. Esperado: sucesso.

Se o `android.yml` disparar (o `package.json` mudou), esperar ele também. Release `apk-v2` atualizada, ou `apk-v3` se a versão nativa subiu.

Conferir:
- `curl -s https://arthur-sac.github.io/Treino-TF/android/latest.json` → `version` é o sha curto do merge e `nativeVersion` é `2` (ou `3`);
- `curl -sI https://arthur-sac.github.io/Treino-TF/novo/sw.js` → 200;
- `curl -s https://arthur-sac.github.io/Treino-TF/ | grep -c "<title>Treino</title>"` → 1.

- [ ] **Step 6: Conferência no celular, com ela**

1. **APK:** abrir, fechar de verdade e abrir de novo. O app novo aparece e Ajustes mostra a versão com o sha novo. Depois de 1 min, conferir que o app não voltou sozinho pro antigo (rollback do capgo).
2. **Lembretes:** a lista de pendentes só tem os novos. Um lembrete de teste toca com o app fechado. Em Configurações › Apps › Treino › Notificações aparece o canal "Lembretes" com prioridade alta.
3. **Não perturbe, com ela:** seguir o guia de Ajustes no celular dela; com o Não perturbe ligado, "Testar em 10 s" toca e uma mensagem de outro app não. Se a marca dela não tiver exceção por app, anotar e levar a ela a pergunta do alarme (APK novo, `NATIVE_VERSION` 3).
4. **Chrome, se ela ainda tiver o PWA:** abrir `/Treino-TF/`. Ele recarrega uma vez e mostra o novo.
5. **Prévia:** abrir `/Treino-TF/novo/` termina em `/Treino-TF/`.
6. **Som e vibração, com ela (adiado da E2 por decisão dela):** marcar o último item de um período toca e vibra; subir de nível e avançar de fase tocam; o cronômetro de um passo com espera vibra e toca uma vez no fim, também com a tela apagada.
7. **Treino no aparelho real (adiado da E3; só dá pra ver no celular):**
   - **teclado numérico:** tocar no kg abre o teclado com vírgula, tocar nas reps abre o numérico; com o teclado aberto, o **primeiro** toque no check da série marca (não serve só pra fechar o teclado) e a linha não fica escondida atrás dele;
   - **tela bloqueada no descanso:** marcar uma série, bloquear a tela por 2 min e desbloquear: a barra mostra o tempo certo (conta pelo horário de fim) ou "Descanso acabou"; se acabou com a tela apagada, a vibração e o som saem uma vez, e voltar mais de 10 s depois do fim só mostra, sem vibrar;
   - **sensação do check (M9):** o check da série não é otimista (pinta depois da gravação); conferir com ela se a demora é perceptível. Se for, a série passa pro desenho otimista, pelo núcleo genérico `useOtimista` (E5, `dados/otimista.ts`), nunca por uma cópia;
   - **flake conhecido (entrega Perfil, consertado na E4 em `12d9c22`):** no log do mesmo run, `tests/telas/niveis.test.tsx` "o voltar do Android com a grande por cima fecha só a grande" passou? Ele falhou 1 vez em 4 rodadas locais; a causa (o voltar antes de a grande empilhar a entrada) foi consertada no teste. Se falhar no CI, investigar a causa antes de qualquer novo push (não marcar `skip`, não aumentar `retry`);
   - **tempo do `npm test` no primeiro run do CI (M11):** no log do Actions do merge, o passo de testes passou sem timeout? O `testTimeout` é 10 s e o teste mais lento leva ~2,5 s local; se algum chegar perto, corrigir a causa (não só subir o teto).

8. **Backup, com ela (adiado da E4):**
   - **Chrome do Android:** com 3 fotos no app, "Gerar backup" → "Compartilhar (Drive, e-mail)": a folha abre com o `treino-AAAA-MM-DD.txt`; mandar pro Drive. Depois "Salvar no celular": o arquivo aparece em Downloads. Restaurar num perfil limpo (outra conta do Chrome ou dados do site apagados) com a senha: medições, fotos e ajustes voltam e "Backup restaurado." aparece; com 2 ou 3 imagens no mural e compras marcadas na semana antes de gerar, as imagens voltam no mesmo mural e na mesma ordem e os checks da Compras voltam marcados, com a mesma verba do mês (ver "Ajuste pós-E5");
   - **APK (ramo nativo da Task 4):** o mesmo, pelo compartilhar do Android; fechar a folha sem escolher não muda "Último backup";
   - **memória:** gerar o backup com as fotos reais dela no celular dela e anotar o tamanho do arquivo e o tempo. O arquivo é montado inteiro na memória (texto, base64 das fotos, cifra); se demorar muito ou o app fechar, registrar no `CONTINUAR-AQUI.md` como dívida (backup em partes = mudança de formato, contrato primeiro).

Se algo falhar, o caminho de volta é `git revert -m 1 <merge>` e push, **de novo com o ok dela**.

- [ ] **Step 7: Registrar e fechar**

- Atualizar `docs/CONTINUAR-AQUI.md` com a data e o sha publicados.
- Fazer commit no `main` e push com o mesmo ritual de conta do Step 4 (ela já aprovou a publicação; este commit é só doc).
- Atualizar a memória do projeto: troca feita, `NATIVE_VERSION`, dívidas de 2027-03, a pergunta sobre vibração no APK e o resultado do Não perturbe no celular dela (se precisar de alarme de verdade, é a próxima mudança nativa).

```bash
git add docs/CONTINUAR-AQUI.md
git commit -m "docs: app novo publicado"
```

---

## Lista de docs a apagar (para ela aprovar na Task 6)

Gerar a lista exata com `git ls-files docs/superpowers | grep -v 2026-12-16`. Hoje são 87 arquivos.

| Grupo | Arquivos | Por que sai | Proposta |
|---|---|---|---|
| Objetivo antigo | `docs/OBJETIVO.md` | Chun-Li macia, BBL aos 29, "TRH sem data"/TH aos 30, proteína 150–160/161–165, tetos e fases antigas. O objetivo agora mora fora do repo (`objetivo-2026-12.md`) e na spec | **apagar** |
| Specs antigas | 42 em `docs/superpowers/specs/` de 2026-05-26 a 2026-12-10 (app de transição, ondas, silhueta, três modos, vitalidade, Chun-Li, Smartfit, visual e progressão, linha do tempo, estilo em degraus, treino de 5 dias) | Descrevem telas e regras que não existem mais (6/4 abas, três modos, Conquistas, modo carro, verba de comer fora como tela) | **apagar** (ficam no histórico do git) |
| Planos antigos | 45 em `docs/superpowers/plans/` de 2026-05-26 a 2026-12-10 | Planos de código apagado | **apagar** (ficam no histórico do git) |
| Docs a reescrever | `CLAUDE.md`, `docs/CONTINUAR-AQUI.md`, `docs/APK.md`, `README.md` | Apontam pro app antigo | **reescrever** (Task 6) |
| Ficam | `docs/superpowers/specs/2026-12-16-app-novo-design.md`, o contrato e os planos E1–E7 de 2026-12-16 | São o app novo | **manter** |
| Não versionados, seus | `docs/superpowers/plans/Treino_261114_235748.pdf`, `docs/WhatsApp Image 2026-11-04 at 08.06.24.jpeg` | Estão fora do git (`.gitignore`) | **não toco**; apague você se quiser |
| Observação | `.claude/settings.local.json` está versionado | É configuração local do Claude Code e, num repo público, não deveria estar lá | **pergunta a ela**; fora do escopo se ela não quiser mexer |

---

Consolidado no contrato em 2026-12-16.
