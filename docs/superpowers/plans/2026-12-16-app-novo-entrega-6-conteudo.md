# App novo — Entrega 6: conteúdo completo, lembretes e voz — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o conteúdo provisório pelo conteúdo real de todas as áreas, escrito do zero pelo resultado mais rápido e revisado pelo controlador contra o doc do objetivo, área por área (aprovação delegada por ela em 2026-12-18), e trazer do app antigo os lembretes (web e Capacitor) e o medidor de tom da voz.

**Architecture:**
- **Conteúdo em fatias por área:** cada área é um arquivo em `novo/src/perfil/conteudo/` que exporta uma `Fatia`. `juntar()` monta o `CATALOGO` a partir delas. Assim cada área é revisada e commitada sozinha.
- **Revisão fora do repositório:** uma função pura gera o markdown de uma área, que sai no Desktop. O controlador revisa esse arquivo contra o objetivo antes do commit, e ela lê quando quiser. O repositório é público, então o arquivo de revisão nunca entra nele.
- **Lembretes:** um planejador puro (`novo/src/nativo/planejar.ts`) decide tudo o que toca. Dois adaptadores finos entregam a lista: o web, que usa o service worker enquanto o app está aberto, e o Capacitor, que agenda no Android. A configuração fica na tabela `lembretes` e é editada em `/ajustes`.
- **Voz:** o detector de tom por autocorrelação é copiado do app antigo para `novo/src/voz/` e aparece no item aberto dos itens de voz.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind 3, Dexie 4, `motion`, vite-plugin-pwa (workbox `importScripts`), `@capacitor/local-notifications` 8, `@capacitor/app` 8, `@capacitor/core` 8, Vitest + happy-dom + Testing Library + fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` (inclusive §6.1). Contrato: `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`. Conteúdo: `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md` (fora do repo; **vence** em qualquer conflito). A pesquisa que embasa o conteúdo está em `C:\Users\ASCalderon\AppData\Local\Temp\claude\s\231704083951\scratchpad\pesquisa-*.md`. Se o scratchpad tiver sido limpo, use as fontes do fim do doc do objetivo e pesquisa nova (com fonte e data na revisão).

**Escopo:** esta é a entrega 6 de 7. Ela consome só o que o contrato consolidado garante e **não redefine** nada que tenha dono anterior: ids de fase, atributo, critério e item (E2), exercícios e treinos (E3), medidas (E4), tipos de cardápio e compras (E5), fim de semana A/B (E2), `<Folha>`/`<InstrucaoCompleta>` (E2). Aqui se escreve e revisa conteúdo e se acrescentam campos opcionais, itens, guias, lembretes e voz.

## Ordem de execução (pre-flight)

Pre-flight de 2026-12-18 (achados G1–G46, aplicados no texto das tasks abaixo; a Task 0 emendou este plano e o contrato). Implementadores **um por vez**, sem paralelo:

1. **Código:** 1 → 2 → 5 → **5b** → **6b** → **11c** → **14c** → **21c** → 22 → 23 → 24.
2. **Conteúdo** (cada um depois da revisão do controlador, P7): 3 → 4 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 20 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 21.
3. **Fechamento:** 25 → 26.

Dependências que a ordem respeita: 4 depois de 3; 6 depois de 5; 7 e 10 depois de 6b; 11 depois de 11c e 5b; 12 depois de 11; 13 depois de 4, 12 e 20 (mexe nas fatias delas); 14 depois de 14c; 15 depois de 14; 17 depois de 6 (lanche do cardápio A); 20 depois de 9 (`laser-rosto`); 21 depois de 21c; 22 depois de 11c e 14c; 25 só depois de toda fatia.

## Ajuste do pre-flight (2026-12-18) — vale acima de todo o resto

Decisões dela de 2026-12-18 (ledger da entrega), aplicadas no texto de cada task:

- **Conteúdo novo, pelo resultado mais rápido.** A base é o objetivo (`docs/OBJETIVO.md` e o doc de 2026-12), a rotina dela, o clima (litoral quente, sol forte, umidade; **a cidade nunca é nomeada**) e pesquisa recente. Seeds e restrições do app antigo não decidem nada; servem no máximo de referência de formato (G17). O port de **código** do app antigo (lembretes, `pitch.ts`, `PitchMeter.tsx`) continua sendo port.
- **Suplementos pelo resultado.** "Sem whey e sem iogurte" caiu: whey, iogurte, creatina ou outro suplemento entram se a evidência recente mostrar que aceleram o objetivo, com o custo por mês avisado na revisão da área (G16). O `docs/OBJETIVO.md` §9 ainda diz "sem whey, sem iogurte": o doc é dela, então a mudança vai pra lista de perguntas pra ela registrar lá com data, sem reescrever por conta própria.
- **Aprovação delegada (G18).** O P7 vira revisão do controlador pelo objetivo. A revisão `.md` continua sendo gerada em `C:\Users\ASCalderon\Desktop\revisao\`, fora do repo, pra ela ler quando quiser. A mensagem do commit diz `Revisado pelo controlador em AAAA-MM-DD (aprovação delegada por ela).` As perguntas que só ela responde vão pra uma **lista única no ledger**, mostrada a ela no fim da entrega.
- **Vídeo fica pra depois.** Nenhuma instrução da E6 ganha `video`. O P4 e o "Processo de vídeo" continuam documentados, marcados como **fora da E6, rodada própria**.
- **Calorias.** `KCAL_DIA = [2000, 2200]` (teto 2.200 no cardápio da Fundação) e proteína ≥ `PROTEINA_G[0]` (150 g) **todo dia**, nunca cortando comida: o ajuste é em carboidrato e gordura, mantendo o volume no prato. O teste de piso da E5 (`novo/tests/perfil/lista.test.ts`) passa a 2.000–2.200 na Task 6 (G15). A sexta continua isenta só do piso de kcal.
- **Privacidade (G19).** Renda, dívida, serviço de saúde, telefone, DDD e cidade dela nunca entram no plano, no conteúdo nem nos testes. A conferência usa `REVISAO_PROIBIDOS` (variável de ambiente) e padrões genéricos. Os commits antigos da branch (não publicados) ainda têm esses dados: **antes de qualquer push, perguntar a ela** se reescreve o histórico da branch.
- **Offline (G44).** O bundle não pode quebrar o precache do service worker: a Task 26 mede.
- **Teste só com título é defeito (G42):** os blocos de teste das tasks abaixo listam o que provar; o implementador escreve o corpo de cada um. Nada de `it.todo` (G31).

## Ajuste da entrega Perfil (2026-12-17) — vale acima do texto das tasks

A entrega Perfil separou o motor do perfil dela (contrato, seção "Perfil e fronteira"). Onde uma task abaixo ainda descrever o desenho antigo, vale isto:

- **As fatias moram no perfil:** `novo/src/perfil/conteudo/<area>.ts`, juntadas por `novo/src/perfil/conteudo/index.ts` (`FATIAS`) e `novo/src/perfil/conteudo.ts` (`CONTEUDO`). `juntar()` e `Fatia` (`catalogo/juntar.ts`) e `paraMarkdown` (`catalogo/revisao.ts`) são do motor e recebem tudo por parâmetro. A guarda "nenhum número-alvo literal" de `novo/tests/perfil/catalogo-real.test.ts` lê `perfil/conteudo` sem recursão; **se uma fatia virar subpasta, a guarda passa a ler a pasta com recursão** (na mesma task que cria a subpasta).
- **Testes:** o teste de cada área fixa conteúdo dela e mora em `novo/tests/perfil/conteudo/<area>.test.ts` (projeto `perfil`; `npm run test:novo -- conteudo/<area>` continua achando); o gerador da revisão também (`novo/tests/perfil/revisao.test.ts`, que lê `CATALOGO` e `FATIAS`). Os testes de código do motor (`rotina/posicao`, `rotina/sono`, `voz/`, `nativo/`, telas, validador) usam o perfil de exemplo, que ganha o mínimo que cada regra nova exige (uma fase com `revisarAoChegar`, um `Evitar` com `fases`, um treino por fase, um item de cada `alvo` novo). Ids dela nos exemplos de teste abaixo (`fundacao`, `cintura`, `i-cafe`, `luz-apagada`, `como-sentar` …) descrevem o perfil dela; no teste do motor viram os do exemplo (o teste de fronteira acusa).
- **Números-alvo** em `novo/src/perfil/objetivo/metas.ts`. O que o motor lê chega por `PERFIL.metas` (`MetasDoMotor`): `sonoRampa` e `vozHz` (postos na Task 1; usados nas Tasks 14c e 21c); `KCAL_DIA`, `PASSOS_DIA`, `PROTEINA_G` e os limiares de nível só o conteúdo usa. As faixas semanais da Construção, `SERIES_SEMANA_CONSTRUCAO` (por grupo, OBJETIVO §8 item 3), entram em `metas.ts` na Task 1.
- **Dado dela que o motor usa vira campo do `Perfil`** (a Task 1 muda o contrato primeiro, com todos de uma vez): `textos.revisarAoChegar` e `textos.praVoces` (abaixo); `posicoes: { ordem: readonly Id[]; inicioMin: number; intervaloMin: number }` (Tasks 11c e 11: a ordem das 7 posições e o horário do trabalho são dela; G8); `sono: { itemLuz: Id }` (Tasks 14c e 14: o item `luz-apagada`); `lembretes: { padrao: ConfigLembretes; itens: Partial<Record<TipoLembrete, Id>>; pausa: { inicio: string; fim: string; fimPorDia?: Partial<Record<number, string>> }; horaPorDia?: Partial<Record<TipoLembrete, Partial<Record<number, string>>>> }` (Tasks 22–24, G7: horários, janela da pausa e o item que cada lembrete abre são do dia dela; a rota sai de `rotaDoItem(item)`, e o motor monta a do treino e a do medir; `TipoLembrete`, `planejar` e os textos neutros ficam no motor); `instrucoesDeTela: { naoPerturbe: Id }` (Task 24, no lugar de `INSTRUCOES_DE_TELA` no validador). `validarPerfil` confere cada id e conta as instruções citadas como uso na regra de órfã (G10). O perfil de exemplo traz os seus.
- **Todas as fases entram no perfil** (decisão dela, 2026-12-17): o conteúdo das 6 fases (treinos, itens e o que mais cada área tiver por fase) é escrito nesta entrega, dentro do perfil. Treinos **da Construção com peso livre preferido** (decisão dela, 2026-12-17; máquina/polia como alternativa) e itens `treino-*` **por fase** (Task 4; a montagem das fases é `perfil/conteudo/fases.ts`, G2). Nas fases depois da TH (Adaptação, Forma, Manutenção), o conteúdo é **a melhor estimativa de hoje**, e ao chegar nelas o app mostra **"revisar com o seu corpo de agora"** (decisão dela, 2026-12-17, opção 1): `Fase.revisarAoChegar?: true` é tipo do motor; o perfil o preenche nas três fases e o texto vem de `PERFIL.textos.revisarAoChegar` (copy dela, como o `chegouLa`).
- **Regra do objetivo por fase:** `Evitar` (`perfil/objetivo/evitar.ts`) ganha `fases?: Id[]` (ausente = todas) e o `Perfil` passa a ter `contrariaObjetivo(e, fase: Id)`; `RegrasDoCatalogo` acompanha. O validador confere **cada exercício na fase de cada treino que o usa** (preferido e alternativas); exercício que nenhum treino usa é conferido em todas as fases. **Braço** (roscas, tríceps, pegada, carregamentos) sai da regra da Fundação pra fora: proibido só na Fundação e **permitido leve e pra força a partir da Construção** (decisão dela, 2026-12-17, `docs/OBJETIVO.md` §2). As outras linhas (puxada vertical, supino plano, carga acima da cabeça, elevação lateral/frontal, encolhimento, remada alta, oblíquo) continuam em todas as fases até ela dizer outra coisa.
- **Discrição:** o motor chama `expoe` de `@/catalogo`. O título "Pra vocês duas" (`praVoces`) era copy da vida dela no motor (dívida P23 no contrato): **decidido no pre-flight (G27)**, vira `PERFIL.textos.praVoces` já na Task 1; `<InstrucaoCompleta>` (Task 5) e `paraMarkdown` (Task 2) leem dali.
- **Dívidas do contrato que esta entrega decide (P23):** `SEMANA_A_PADRAO = "2026-W51"` e o par A/B (`rotina/fim-de-semana.ts`): se as Tasks 6 e 17 mexerem no fim de semana, a âncora passa pro perfil; sombras `rgba(80,40,20,…)` nas telas do Início: viram token da marca quando uma task tocar nessas telas.

## Ajuste pós-E4 (2026-12-17) — vale acima do texto das tasks

A E4 foi construída (contrato, entrada "E4 CONSTRUÍDA"). O que muda aqui:

- **Tipo do medir:** `TipoMedir = "pesagem" | "completo"` (`novo/src/medir/calendario.ts`); não existe `"peso"` como tipo de medição. `EstadoLembretes.proximoMedir` é `{ tipo: TipoMedir; data: string }`, importando o tipo de lá.
- **Lembrete de medir:** o "quando" vem de **`proximaMedicao(hoje)`** (`novo/src/medir/situacao.ts`), nunca de `proximoDiaDeMedir`: ela já lê o dia escolhido, o `diaDeMedirDesde`, o adiamento (adiada → a data do adiamento) e a pesagem pulada (conta como feita → a próxima), e a pendente devolve o ciclo, que pode já ter passado (toca hoje). O `hoje` é o do dia de medir, **`hojeDeMedir()`** (`novo/src/rotina/data.ts`: agora − 4 h; o dia de medir vira às 4h). `planejar` continua puro e recebe isso pronto no `estado`.
- **`/ajustes` real:** `novo/src/telas/Ajustes.tsx` monta as seções na ordem `SecaoDiaDeMedir`, `SecaoAcademia`, `SecaoSons`, `SecaoBackup`; as seções novas moram em `novo/src/telas/ajustes/` e usam `<Secao titulo id?>` e `segmento(marcado)` de `telas/ajustes/Secao.tsx` e `CARD`/`LINK` de `ui/estilos.ts`. A tela é aberta pelo Progresso e fica dentro da trava.
- **Backup:** a tabela `lembretes` entra no arquivo sozinha, mas ganha em `novo/src/medir/backup.ts` o rótulo em `ROTULO_TABELA` ("Lembretes") **e** a forma em `LINHA_VALIDA` (`id` `"geral"` ou um `TipoLembrete`, `ligado` booleano, `hora` opcional, texto, **inclusive vazio**, porque "hora apagada usa o padrão" grava `""`; `intervaloMin` opcional, número finito). Forma que não aceita o que `salvarConfigLembrete` grava deixa a linha fora do arquivo; sem forma, linha errada entra sem conferência. Teste de ida e volta.
- **Medidas no perfil:** `novo/src/perfil/conteudo/medidas.ts` (`MEDIDAS_CATALOGO`, `FAIXAS_MEDIDA`), `instrucoes-medidas.ts` (`INSTRUCOES_MEDIDAS`, com `i-medir-fotos` e `i-medir-fita`) e `desenhos-medidas.ts` (`desenhoFotos`, `desenhoFita` e os desenhos que viram `Medida.figura`). O `perfil/index.ts` lê `FAIXAS_MEDIDA`, `desenhoFotos` e `desenhoFita` pra montar `PERFIL.medir`.
- **Instrução órfã:** conta como usadas as de `catalogo.medidas[].instrucao` e as de `PERFIL.medir.fotos.instrucao`/`fita.instrucao` (dela `i-medir-fotos`/`i-medir-fita`; no exemplo `i-registrar-fotos`/`i-registrar-fita`), além de `PERFIL.instrucoesDeTela`.
- **Passo ≤ 200 caracteres** vale também pras instruções de medida: a E4 já escreveu dentro do limite (a onda final acrescentou um passo às fotos dela contando com ele).

## Ajuste pós-E5 (2026-12-18) — vale acima do texto das tasks

A E5 foi construída (contrato, entrada "E5 CONSTRUÍDA"). O que a E6 herda e o que muda aqui:

- **Cardápio provisório (Task 6 substitui):** mora em `novo/src/perfil/conteudo/lista.ts` (que a Task 2 move pra `provisorio.ts`) e tem **piso por dia** testado em `novo/tests/perfil/lista.test.ts`: todo dia, em A e em B, entre 2.000 e 2.400 kcal e proteína ≥ 150 g, com a sexta isenta do piso de kcal (a noite é livre e a refeição de fora não entra na lista; a proteína da sexta fecha com o lanche em dobro). **O teste de piso fica e vale pro cardápio real:** lista fechada que compra menos que o objetivo é cortar comida na prática. Hoje seg–qui estão em **2.321 kcal**. **Decidido por ela em 2026-12-18:** o teto é 2.200 (`KCAL_DIA = [2000, 2200]`), proteína ≥ `PROTEINA_G[0]` todo dia, nunca cortando comida (o ajuste é em carboidrato e gordura, com o volume no prato mantido). A Task 6 passa o teste de piso pra `2000 ≤ kcal ≤ KCAL_DIA[1]`, lido da constante, e tira o ×0,75 da proteína da sexta (G15).
- **Porções do casal:** `Refeicao.porcoes` são as porções **dela**. No provisório, o `cozinhar-b` (pizza de frigideira, sábado B) é 2 porções dela, a panela inteira, e a parte da noiva não entra na compra. A compra pode ter **fator do casal** num campo próprio: a **Task 6b** cria `Refeicao.porcoesCasal?: number` (porções a mais compradas pra outra pessoa), contrato primeiro, sem mudar o significado de `porcoes` (kcal e proteína do dia continuam = `porcoes × kcalPorcao`); a Task 6 preenche.
- **Adapaleno no N2 de Pele:** hoje entra na lista na 1ª semana pelo atributo. **A Task 6b** (código, antes da Task 7; G22) cria `Produto.nivelMin?: number` (contrato primeiro, "Tipos do catálogo") e o filtro em `comprasDaSemana` (produto com `nivelMin` só entra com o atributo dele nesse nível), com teste no exemplo. A Task 7 só preenche o campo.
- **Áreas da Lista ainda incompletas:** Movimento e Hábitos estão **sem atributos** (`atributos: []`, só a seção `rotina`, que hoje fica vazia; F27): a E6 dá os atributos (pelos resumos das áreas: gingado e dança; sono, leitura e RPG) quando as Tasks 12–17 escreverem essas áreas. A área Estilo tem a seção `produtos` e **nenhum produto** (mostra "Nada aqui nesta fase ainda."): a Task 10 põe os produtos neutros ou tira a seção. **Onde (G5):** `AREAS` e `MURAIS` saem de `perfil/conteudo/lista.ts` na Task 2 pra fatia `lista` (`perfil/conteudo/lista-areas.ts`, `{ areas: AREAS, murais: MURAIS }`), fora do provisório; as Tasks 10 e 12–17 editam esse arquivo e o põem no `git add`.
- **`validarLista` (Task 1, junto das regras novas):** passa a conferir `momento` ∈ `Momento` em runtime (o tipo não protege conteúdo escrito errado), refeição com `dias` vazio, ingrediente repetido na mesma receita e reposição a peso (`unidade === "kg"` com `duraDias`) sem `embalagemG` (hoje a Compras rotula "1 kg"). Cada regra com teste no exemplo.
- **Teste repetido:** `novo/tests/lista/compras-cuidado.test.ts` (~l. 581) repete um caso de `compras-comida.test.ts` (~l. 549); a Task 6b (a primeira que mexe em `comprasDaSemana`) apaga o de `compras-cuidado.test.ts`.
- **Treino do dia na Lista (`telas/lista/TreinoDoDia.tsx`):** as alternativas ("ou …") deixam um vão de ~24 px entre linhas porque cada link tem `min-h-toque` (`PRESSIONA`). Trocar por área de toque invisível (ex.: `relative after:absolute after:-inset-y-3 after:content-['']`), mantendo os 44 px; conferir na Task 26 em 360 e 320.
- **Compras:** o rótulo do total é "Na semana R$ X" (lê como continuação de "Falta aqui" logo acima; se ela estranhar, vira "Falta na semana"). O NBSP de `unidades()` só vai até o "×" (o `span` com `whitespace-nowrap` cobre o resto); rótulo novo de quantidade usa o mesmo desenho (número e unidade nunca se separam).
- **Camada modal nova:** `useMarcaFolhaAberta(aberta)` já existe em `ui/Folha.tsx` (o mural usa); camada modal da E6 que cubra a barra de abas usa ele, junto de `useFechaNoVoltar` e `useTravaRolagem`.
- **Ids provisórios mudam:** os produtos, receitas e refeições do provisório trocam de id quando as fatias entrarem. Os comprados antigos ficam no banco: o `ehCuidado` da Compras já ignora produto que saiu do catálogo (não conta na verba), e a derivação não os vê. Nada a migrar; não reaproveitar um id antigo pra produto diferente.
- **Animação das camadas:** o lado da entrada vem do tipo de navegação (`PUSH` e entrada inicial pela direita; o resto pela esquerda), então recarregar e avançar entram pela esquerda. Aceito; se a Task 26 achar estranho no aparelho, guardar a profundidade da camada no `state`.
- **Testes:** `pronto()` de `/lista/<área>` em `novo/tests/perfil/telas.test.tsx` é frouxo (espera qualquer conteúdo, não o da área): apertar quando as áreas ganharem conteúdo. `novo/tests/dados/compras.test.ts` fixa `db.verno` = 4: a Task 23 (v5) troca por `toBeGreaterThanOrEqual(4)`, como já está em `sessoes.test.ts`.
- **Nomes finais da E5 que a E6 consome:** `ItemCompra.tipo: "alimento" | "cuidado"` (nunca `"comida"`); `PERFIL.atributoComida` (dela `"comida"`, em `perfil/vocabulario.ts` como `ATRIBUTO_COMIDA`); `VERBA_CUIDADO_MES = 200`, **confirmado por ela em 2026-12-18** (cuidado e estilo juntos), lido pelo motor como `PERFIL.metas.verbaCuidadoMes`; rótulo da verba `PERFIL.textos.verba` ("Cuidado e estilo"); `useOtimista` (`dados/otimista.ts`) pra qualquer marcação nova de outra tabela; `PRESSIONA`, `SOMBRA_CARD`, `CARD` em `ui/estilos.ts`; `TelaCamada` e `camada()`; `rotuloDaSemana`; banco v4 (`comprados`, `imagensMural`), então a v5 da Task 23 é a `lembretes`; escada com a busca sticky da Lista em `z-[40]` e o rodapé da Compras em `z-[45]`.
- **Sombras:** a sombra do card agora é `SOMBRA_CARD` (`ui/estilos.ts`, ainda `rgba` literal). Sobram literais em `telas/inicio/Chips.tsx`, `FolhaAtributo.tsx`, `FolhaFase.tsx` e `ui/BarraAbas.tsx`; a dívida P23 ("viram token da marca") vira: `SOMBRA_CARD` e esses quatro.

## Global Constraints

- **Herdadas da E1:**
  - O código novo não importa nada de `src/`. O que vem do antigo é copiado e adaptado.
  - Copy em pt-BR com acentuação correta, franca e sem adoçar (`feedback_sem_amenizar`). **Rosa nunca.**
  - Área de toque ≥ 44 px. Animações ≤ 300 ms; com `prefers-reduced-motion: reduce`, nenhuma.
- **Herdadas da E2 (contrato "UI comum" e "Funções compartilhadas"):** telas leem o dia por `useHoje()`; estado que decide algo visível por `useEstadoOuCarregando`/`useAncoraFimDeSemana()` (nada de padrão que pisca); marcar item de rotina só pelo caminho da E2 (`useMarcacoesOtimistas`, que o Início e o item aberto já usam); `Instrucao` só pelo `<InstrucaoCompleta>` (títulos `h2`); camadas só na escada (barra 40 · busca sticky da Lista 40 · descanso e rodapé da Compras 45 · curta 55 · folha 60 · toast 65 · grande 70); toast e folga do fim pelas constantes de `ui/Desfazer.tsx`; nada de `:has()`; nunca `navigate()` dentro do `onFechar` de uma folha.
  - **Só o controle de check marca.** Toda marcação pode ser desfeita.
  - Nunca dar `git push`. O trabalho fica no branch `feat/app-novo`.
  - Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Discrição:**
  - Nenhum rótulo visível casa com `EXPOE` (o regex final, desde a E1). São rótulos visíveis: nomes de fase, atributo, nível, critério, item, resumo, exercício, treino, produto, receita, medida e todo texto de notificação.
  - O texto de `Instrucao` só aparece com a tela aberta e não passa pelo `EXPOE`.
  - **Nunca entram no repo** (plano, conteúdo, testes e mensagens de commit): renda, valor da dívida, nome da noiva, a cidade dela (nem cidade vizinha), endereço, telefone (inclusive de serviço que ela vai usar) e DDD, o nome do serviço de saúde dela, fotos, detalhes íntimos do casal e o doc do objetivo. O que depende do lugar é escrito sem nomear a cidade ("calor e sol forte", "na sua cidade", "o serviço de saúde da sua região"), como a E2 já fez no conteúdo provisório. A conferência automática usa `REVISAO_PROIBIDOS` (variável de ambiente, nunca a lista escrita no repo) mais padrões genéricos (telefone). As medidas de partida ficam só em `perfil/objetivo/metas.ts`, como o contrato já define.
- **Números-alvo só em `novo/src/perfil/objetivo/metas.ts`:** proteína, kcal, ritmo de perda, rampa do sono, faixa de tom, limiares de nível (`METAS_NIVEL`, da E2) e passos. O conteúdo importa daí; o motor lê por `PERFIL.metas` (ver o Ajuste). Nenhuma `RegraCalculada` do conteúdo tem número literal, e texto visível com número-alvo é montado com template a partir da constante.
- **Decisões que valem em todo o conteúdo** (spec §6.1 e decisões dela de 2026-12-18):
  - **Matéria-prima:** o objetivo, a rotina dela, o clima (litoral quente, sol forte, umidade; sem nomear a cidade) e pesquisa recente, pelo resultado mais rápido. Seeds antigos só como referência de formato.
  - TH aos ~29 (30 no máximo; respostas dela, 2026-12-18).
  - Proteína de 150 a 165 g **todo dia** e perda de 0,5 a 0,7 kg por semana. Kcal da Fundação em `KCAL_DIA = [2000, 2200]`.
  - Sexta à noite livre. Fim de semana A (RPG) e B (com a noiva).
  - **Suplementos e laticínios entram pelo resultado:** whey, iogurte, creatina ou outro só se a pesquisa recente mostrar que aceleram o objetivo, com o custo por mês na revisão da área (decisão dela, 2026-12-18; substitui "sem whey e sem iogurte na Fundação"). Sardinha de lata e azeite no lugar do óleo continuam.
  - **Nunca sugerir cortar comida.** Se a perda estiver lenta, o ajuste é mais caminhada, nunca menos prato; acertar o teto de kcal é em carboidrato e gordura, nunca em proteína nem no volume do prato.
  - Grama em toda tela de comida, separando "na panela" (cru, pra comprar) de "no prato" (pronto, pra pesar a marmita).
  - Um treino só, com exercícios que toda Smartfit tem. A diferença de aparelho entre academias vai em `notaAcademia`; quando o aparelho só existe numa academia, o exercício tem `academias`. **Toda** prescrição tem `alternativas` (≥ 1, mesmo grupo e objetivo, aparelho diferente — exceção: duas opções de chão, como `dead-bug` ↔ `perdigueiro`, porque colchonete não fica ocupado; decisão dela, 2026-12-16), trocável na sessão a qualquer momento (E3; ex.: hip thrust na máquina, com barra e barra no chão). Prescrição é sempre em repetições (nada de prancha em segundos; contrato, B9). Na Fundação, peso livre só como última alternativa (decisão dela, 2026-12-17).
- **Estrutura de toda instrução** (spec §5.3):
  - Os 8 campos, nessa ordem: pra que serve, quanto, ajuste do aparelho (quando houver), passo a passo, pra render mais, como saber se está certo, erros comuns, como adaptar.
  - Escrita para iniciante. Um movimento por passo, com no máximo 200 caracteres.
  - "Pra render mais" sempre preenchido, com `evidenciaFraca: true` quando a evidência for fraca.
  - Instrução usada como guia, posição ou instrução de produto tem `titulo` (Task 5b, G3).
  - **Sem vídeo na E6** (decisão dela, 2026-12-18): o Processo de vídeo, abaixo, fica pra uma rodada própria.
- **Lembretes:**
  - Os botões de ação na notificação saem. Tocar na notificação abre o item; marcar continua sendo o check, com desfazer (spec §2, objetivo 4).
  - Os textos ficam em `novo/src/nativo/textos.ts` e passam no `EXPOE`. Continuam neutros.
  - **Notificação que não passa batido** (pedido dela, 2026-12-16): canal próprio `lembretes` de importância alta, criado com a API do plugin que já está no APK, e um guia em `/ajustes` pro "Não perturbe" do Android com o Treino de exceção. Sem mudança nativa: `NATIVE_VERSION` continua `2` (decisão e limites na Task 23).
- **Catálogo no bundle:** o conteúdo não é semeado no Dexie. Se ao começar a E6 existir uma versão de catálogo persistida, por exemplo `VERSAO_CATALOGO`, todo commit de conteúdo sobe essa versão.

## Review Focus

1. **Notificação no Chrome do Android:** `new Notification()` lança `TypeError` no Android. Esperado: o lembrete web usa `registration.showNotification` e nunca derruba o app. Teste na Task 23.
2. **Rótulo que revela:** "Preparação TH", "Aparador Intimate", "Lingerie" e "Superior feminino". Esperado: o `EXPOE` final (desde a E1) pega todos, e nenhum conteúdo novo usa esses nomes no rótulo. Testes nas Tasks 22 e 25.
3. **Microfone que fica ligado:** ao sair do item de voz, ou depois de negar a permissão, o microfone precisa desligar. Esperado: as faixas são paradas ao desmontar, e a permissão negada vira mensagem em pt-BR. Teste na Task 21c.
4. **Sábado e domingo do mesmo fim de semana com variantes diferentes, ou sexta com jantar planejado:** esperado: os dois dias do fim de semana têm a mesma variante (a da semana ISO, E2), ela troca no fim de semana seguinte, e a sexta não tem jantar. Testes nas Tasks 5 e 6.
5. **Reagendar duplicando notificações, ou lembrete tocando para item já feito:** esperado: o id é estável por tipo, dia e sequência, e item marcado hoje não toca hoje. Testes nas Tasks 22 e 23.
6. **Lembrete que some no silêncio:** lembrete agendado sem `channelId` cai no canal `default` do plugin (importância média, fora da exceção que ela der ao canal Lembretes). Esperado: o canal `lembretes` é criado antes do primeiro `schedule` e todo lembrete vai nele. Teste na Task 23; conferência no aparelho na E7 Task 7.

---

## Protocolo de área (vale para as Tasks 3, 4 e 6 a 21)

Toda tarefa de conteúdo segue estes passos. A tarefa traz só o que é dela: ids, valores, fontes e as perguntas da revisão.

- [ ] **P1 — Teste da área.** Em `novo/tests/perfil/conteudo/<area>.test.ts`:
  - **sem erro da área no perfil inteiro (G29):** `validarPerfil(PERFIL).filter(e => idsDaArea.some(id => e.includes(`"${id}"`)))` é `[]`, com `idsDaArea` = os ids de item, instrução, guia, produto, receita e atributo que a fatia declara (nunca `validarCatalogo(juntar(fatia parcial))`, que acusa fase ou atributo de outra fatia citando ids da área);
  - mais as asserções específicas da tarefa, **sem repetir guarda que já existe** (G30): esperas, número-alvo literal (`catalogo-real.test.ts`), ≥ 2 opções por academia (validador e `treino-opcoes.test.ts`) e elevação lateral (`objetivo-treino.test.ts`) já são cobertos;
  - todo teste com corpo (G42); nada de `it.todo` (G31).
- [ ] **P2 — Ver falhar.** Run: `npm run test:novo -- conteudo/<area>`. Esperado: FAIL.
- [ ] **P3 — Escrever a fatia** em `novo/src/perfil/conteudo/<area>.ts`:
  - **Matéria-prima (G17, decisão dela de 2026-12-18):** o objetivo (`docs/OBJETIVO.md` e o doc de 2026-12), a rotina dela, o clima (calor, sol forte, umidade; sem nomear a cidade) e a pesquisa recente (os `pesquisa-*.md` e o que mais faltar, com fonte e data na revisão). Seeds e restrições do app antigo **não decidem nada**; servem no máximo de referência de formato. Pelo resultado mais rápido.
  - Remover da fatia `provisorio` tudo o que esta área substitui.
  - **Fases (G2):** todo item novo entra nas fases em `novo/src/perfil/conteudo/fases.ts` (a montagem das 6 fases; as fatias nunca importam `fases.ts`).
  - **Áreas da Lista (G5):** se a área dá atributo ou seção a uma área da Lista, edita `novo/src/perfil/conteudo/lista-areas.ts`.
  - **Guias e posições (G3):** toda instrução usada como guia, posição ou instrução de produto tem `titulo`.
  - **Consumíveis (G21):** todo produto que acaba (protetor, sabonete, finalizador, creme, máscara, lâminas) tem `duraDias`; sem ele, é compra única e nunca volta pra lista.
  - **Esperas:** todo passo com tempo de espera (aquecer, segurar, pausa entre alongamentos, produto secando ou agindo antes do próximo) leva a entrada em `esperas` com os mesmos segundos do texto. Quem confere é o `catalogo-real.test.ts` da E2 ("toda instrução com passo que cita minuto(s)/segundo(s) tem esperas nesse passo", com o piso de 5 s que a E3 pôs), que já cobre toda fatia: o teste da área não repete essa regra. Tempo que não é espera dela (timer da câmera, validade do produto) não vai no passo.
- [ ] **P4 — Vídeo: fora da E6 (rodada própria).** Vídeos ficam pra uma rodada separada (decisão dela, 2026-12-18); nenhuma instrução da E6 ganha `video`. Pular este passo.
- [ ] **P5 — Ver passar.** Run: `npm run test:novo`. Esperado: PASS.
- [ ] **P6 — Gerar a revisão** (G40: a última parte limpa as variáveis da sessão):

```powershell
$env:REVISAO_AREA='<area>'; $env:REVISAO_SAIDA='C:\Users\ASCalderon\Desktop\revisao'; npm run test:novo -- revisao; Remove-Item Env:REVISAO_AREA, Env:REVISAO_SAIDA
```

  O arquivo sai em `C:\Users\ASCalderon\Desktop\revisao\<area>.md`. Ele fica fora do repositório, pra ela ler quando quiser.
- [ ] **P7 — REVISÃO DO CONTROLADOR (aprovação delegada por ela em 2026-12-18; G18):**
  - O executor **para aqui**. Ele devolve ao controlador o caminho do `.md` e as perguntas da tarefa, e não commita.
  - O controlador revisa o `.md` contra o objetivo e as perguntas da tarefa. Registra no ledger as respostas que der e, numa **lista única "pra ela"**, as que só ela pode responder.
  - As correções que o controlador pedir voltam ao P3.
  - Só a revisão do controlador libera o P8.
- [ ] **P8 — Commit** (G28: caminhos explícitos de **tudo** o que a task mudou; nunca `git add .`, nunca os não rastreados dela):

```bash
git add novo/src/perfil/conteudo/<area>.ts novo/src/perfil/conteudo/provisorio.ts novo/src/perfil/conteudo/fases.ts novo/tests/perfil/conteudo/<area>.test.ts <mais cada arquivo que a task listou em Files>
git commit -m "conteudo(<area>): <resumo>

Revisado pelo controlador em AAAA-MM-DD (aprovação delegada por ela).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Processo de vídeo — fora da E6, rodada própria

> Decisão dela de 2026-12-18: os vídeos ficam pra depois. Este processo fica documentado pra rodada própria; nenhuma task da E6 o executa.

**Quem confere e quem aprova:**
- O executor (Claude) **pré-confere**.
- **Ela aprova.**
- Vídeo sem a aprovação dela não entra. Por isso `conferidoPor` é sempre `"ela"`.

**Os passos:**

1. **Buscar.** Use o WebSearch ou o YouTube, com o nome do exercício em pt-BR e em inglês e o aparelho. No máximo 3 candidatos por instrução.
2. **Pré-conferir cada candidato:**
   - Abra o vídeo no Chrome (skill `claude-in-chrome`) e escolha o trecho que mostra o movimento: `inicioS` e `fimS`.
   - Tire 3 capturas: posição inicial, ponto de maior amplitude e posição final.
   - Compare as capturas com a instrução escrita, item por item:
     - **aparelho e pegada:** os mesmos;
     - **posição dos pés e apoio:** iguais aos passos;
     - **amplitude:** a do texto;
     - **pausa e tempo:** os do "pra render mais", quando aparecem;
     - **lado:** o mesmo, quando unilateral.
   - Qualquer item que divergir descarta o candidato.
3. **Registrar os candidatos aprovados no pré-check** em `C:\Users\ASCalderon\Desktop\revisao\videos-<area>.md`, fora do repo. Cada linha tem: instrução, url, trecho, as 3 capturas e a frase `mostra`, que descreve em uma linha o que aparece (ex.: "hip thrust no banco, barra no quadril, pés na largura do quadril, pausa de 1 s no topo").
4. **Ela assiste ao trecho** e responde sim ou não no checkpoint P7 da área.
5. **No "sim",** preencha `video: { url, mostra, conferidoEm: <data do sim>, conferidoPor: "ela", trecho: { inicioS, fimS } }`.
6. **No "não", ou sem candidato,** a instrução fica sem vídeo. Desenho SVG simples continua bem-vindo onde ajudar.

---

### Task 1: Tipos da E6 e validação com todas as exigências ligadas

**Files:**
- Modify (contrato **primeiro**, todos os campos de uma vez): `docs/superpowers/plans/2026-12-16-app-novo-contratos.md`; `novo/src/catalogo/tipos.ts` (`Fase.revisarAoChegar`, `ItemRotina.alvo` estendido, `Receita.ingredientes[].noPrato`), `novo/src/catalogo/perfil.ts` (`contrariaObjetivo(e, fase)`, `metas.sonoRampa`/`vozHz`, `textos.revisarAoChegar`/`textos.praVoces`, `posicoes`, `sono`, `lembretes`, `instrucoesDeTela`), `novo/src/catalogo/validar.ts` (`validarCatalogo` e `validarPerfil`), `novo/src/catalogo/validar-lista.ts` (regras do Ajuste pós-E5; G38), `novo/src/perfil/objetivo/metas.ts`, `novo/src/perfil/objetivo/evitar.ts` (`Evitar.fases`; braço só na Fundação), `novo/src/perfil/index.ts` (`textos.praVoces` = "Pra vocês duas"; `textos.revisarAoChegar`; metas novas), `novo/tests/exemplo/perfil.ts` e `novo/tests/exemplo/conteudo.ts` (G12: `Evitar` com `fases: ["etapa-um"]`, um treino numa 2ª fase, `textos.praVoces` e `textos.revisarAoChegar` próprios, uma fase com `revisarAoChegar`), `novo/tests/perfil/varredura.ts` (`VOCABULARIO_DO_MOTOR`: `"lembretes"`, `"geral"`, `"manha"`, `"pausa"`, `"pc"`, `"ler"`, `"guias"`, `"guia"`, com registro no contrato; G3/G6)
- Create: `novo/src/nativo/tipos.ts` só com os tipos que o `Perfil` precisa (G6/G7): `TIPOS_LEMBRETE = ["manha", "pausa", "treino", "pc", "ler", "medir"] as const`, `TipoLembrete`, `ConfigLembrete`, `ConfigLembretes` (a Task 22 acrescenta o resto)
- Test: `novo/tests/catalogo/validar-e6.test.ts` (com o exemplo), `novo/tests/catalogo/validar-lista.test.ts` (regras novas da Lista), `novo/tests/catalogo/validar-treino.test.ts` (só se uma mensagem mudar; G11), `novo/tests/perfil/objetivo-treino.test.ts` (G12: as chamadas de 1 argumento, l.62/119/125/127, passam a fase; braço proibido na Fundação, permitido na Construção)

**Interfaces:**
- Consumes: tipos e `validarCatalogo` da E1 a E5 (contrato). `EXPOE` já é o final desde a E1; `Video` (com `conferidoPor` e `trecho?`), `Instrucao.praVoces?`, `Atributo.guias?` e `ItemRotina.variante?` já existem desde a E1; os tipos de cardápio são da E5. Nada disso é redeclarado aqui.
- Produces (contrato):
  - `ItemRotina.alvo` estendido: `| { tipo: "refeicao"; momento: Momento /* E5 */ } | { tipo: "sono" } | { tipo: "posicao" } | { tipo: "tom" }`;
  - `Receita.ingredientes[].noPrato?: number` (G26): gramas prontas da **panela inteira**, mesma base de `gramas` (que continua cru, na panela); a tela divide pelas porções como `gramasPorPorcao`;
  - em `perfil/objetivo/metas.ts`: `KCAL_DIA = [2000, 2200]` (Fundação; decidido por ela em 2026-12-18), `PASSOS_DIA = 7000`, `SONO_RAMPA = { inicio: METAS_NIVEL.sono[0], alvo: METAS_NIVEL.sono[2], passoMin: 15, diasPraAvancar: 5, leituraMin: 30 }`, `VOZ_HZ = [165, 220]` e `SERIES_SEMANA_CONSTRUCAO` (faixas por grupo da Construção, OBJETIVO §8 item 3, como o `SERIES_SEMANA_FUNDACAO`); `SONO_RAMPA` e `VOZ_HZ` também em `PERFIL.metas` (`sonoRampa`, `vozHz`). As faixas de kcal das outras fases (`KCAL_DIA_CONSTRUCAO` …) entram na Task 6;
  - `Fase.revisarAoChegar?: true` (motor) e `PERFIL.textos.revisarAoChegar` (dela: "Revisar com o seu corpo de agora"); `validarPerfil` exige o texto (não vazio, sem `expoe`) se alguma fase tiver a marca;
  - `PERFIL.textos.praVoces` (G27; dela "Pra vocês duas", o exemplo tem o seu): `validarPerfil` exige não vazio e sem `expoe` se alguma instrução tem `praVoces`;
  - `Evitar.fases?: Id[]` e `Perfil.contrariaObjetivo(e: { id; nome }, fase: Id): string[]` (`fase` obrigatório; o tsc acusa os chamadores); o `validarCatalogo` passa a chamar `regras.contrariaObjetivo(e, treino.fase)` pra cada exercício de cada treino (preferido e alternativas) e com cada fase pros exercícios que nenhum treino usa;
  - os campos do `Perfil` listados no Ajuste (`posicoes`, `sono`, `lembretes` na forma da G7, `instrucoesDeTela`), opcionais até a task que os preenche e exigidos por `validarPerfil` dali em diante. Os limiares de nível continuam só em `METAS_NIVEL` (E2); não existe `LIMIARES_NIVEL`.
  - **Instrução órfã é regra só do `validarPerfil` (G10).** Conta como uso: item, exercício, `catalogo.medidas[].instrucao`, guia de atributo, `Produto.instrucao` (Task 6b), `PERFIL.medir.fotos.instrucao`/`fita.instrucao`, `PERFIL.instrucoesDeTela` e `PERFIL.posicoes.ordem`. O id nunca fica escrito no motor. O `validarCatalogo` (que as fatias e o `lista.test.ts` usam) não acusa órfã.

- [ ] **Step 1: Escrever os testes**

```ts
// validar-e6.test.ts — parte de um catálogo mínimo completo (base(), com ids do exemplo) e quebra uma coisa por teste.
// Os ids abaixo ("i-cafe", "cintura", "fundacao", "pizza", "frango") são de leitura: no teste do motor viram ids do exemplo.
it("base completa não tem erros", () => expect(validarCatalogo(base())).toEqual([]));
it.each([
  ["praQueServe", 'Instrução "i-cafe": sem "pra que serve"'],
  ["quanto", 'Instrução "i-cafe": sem "quanto"'],
  ["comoSaberSeEstaCerto", 'Instrução "i-cafe": sem "como saber se está certo"'],
])("instrução sem %s", (campo, erro) => { /* campo = "" */ expect(erros).toContain(erro); });
it("sem erros comuns", () => expect(erros).toContain('Instrução "i-cafe": sem erros comuns'));
// G11: as mensagens de "como adaptar" continuam as de hoje (validar.ts:29–30; validar-treino.test.ts:24)
it("adaptar incompleto", () => { expect(erros).toContain('Instrução "i-cafe": sem "mais fácil"'); expect(erros).toContain('Instrução "i-cafe": sem "mais difícil"'); });
it("passo longo", () => expect(erros).toContain('Instrução "i-cafe": passo 1 longo demais (201 > 200)'));
it("vídeo sem mostra ou com trecho inválido", () => {
  expect(erros).toContain('Instrução "i-cafe": vídeo sem "mostra"');
  expect(erros).toContain('Instrução "i-cafe": vídeo com trecho inválido'); // fimS <= inicioS
});
it("vídeo fora do YouTube", () => expect(erros).toContain('Instrução "i-cafe": vídeo fora do YouTube'));
// G10: órfã pelo validarPerfil do exemplo; validarCatalogo não acusa
it("instrução órfã", () => expect(validarPerfil(p)).toContain('Instrução "i-solta": órfã (nada aponta pra ela)'));
it("instruções do perfil não são órfãs (medir, instrucoesDeTela, posicoes.ordem)", () => { /* i-registrar-fotos e i-registrar-fita do exemplo fora dos erros */ });
// já passa hoje (validar.ts:194): é guarda de regressão, não precisa falhar primeiro
it("guia inexistente", () => expect(erros).toContain('Atributo "cintura": guia "x" não existe'));
it("cardápio sem café ou almoço num dia, ou sem jantar fora da sexta", () => expect(erros).toContain('Cardápio "fundacao": dia 2 sem almoco'));
it("item de refeição sem cardápio na fase", () => expect(erros).toContain('Item "almoco": fase "fundacao" sem cardápio'));
it("noPrato ≤ 0", () => expect(erros).toContain('Receita "pizza": "frango" com noPrato inválido (0)'));
// regra do objetivo por fase, com o exemplo (Evitar com fases: ["etapa-um"])
it("exercício proibido só na fase 1 passa num treino da fase 2 e é recusado num treino da fase 1");
it("exercício que nenhum treino usa é conferido em todas as fases");
it("fase com revisarAoChegar e o perfil sem textos.revisarAoChegar", () => expect(validarPerfil(p)).toContain("Perfil: texto de revisar ao chegar vazio"));
it("instrução com praVoces e o perfil sem textos.praVoces", () => expect(validarPerfil(p)).toContain('Perfil: texto de "pra vocês" vazio'));
// validar-lista.test.ts (Ajuste pós-E5), uma regra por teste, no exemplo
it("momento fora de Momento em runtime");
it("refeição com dias vazio");
it("ingrediente repetido na mesma receita");
it("reposição a peso (unidade kg com duraDias) sem embalagemG");
```

  Cada teste tem corpo (G42): monta o catálogo quebrado e confere a mensagem exata.
- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- catalogo`. Esperado: FAIL nos testes novos (menos o "guia inexistente", que já passa).
- [ ] **Step 3: Implementar.**
  - **`validarCatalogo`:** ganha as regras acima (menos a órfã, que é do `validarPerfil`). O cardápio completo só é exigido para fases que tenham item com `alvo.tipo === "refeicao"`. As regras de cardápio da E5 (sexta sem jantar, receita ou rodízio, fim de semana só em sábado/domingo) continuam lá; aqui não se repetem.
  - **`validarLista`:** as 4 regras do Ajuste pós-E5.
  - **Exigências de E2 a E5:** as que estavam opcionais ficam obrigatórias: instrução completa (os 8 campos) em **toda** instrução, não só nas de exercício.
  - **Chamadores de `contrariaObjetivo` (G12):** `validar.ts:38`, `tests/exemplo/perfil.ts:27` e `tests/perfil/objetivo-treino.test.ts` (l.62, 119, 125, 127) passam a fase.
  - **Braço por fase:** em `perfil/objetivo/evitar.ts`, a linha do braço ganha `fases: ["fundacao"]` e o `porque` diz "na Fundação"; o comentário que previa esta mudança sai. O padrão de hoje pega roscas, tríceps, mergulho e paralelas; o OBJETIVO §2 põe também **pegada** e **carregamentos** (farmer, carregamento frontal) no braço, então o padrão passa a cobri-los (só na Fundação), sem pegar nome que só descreve a pegada de outro exercício ("pegada neutra" numa remada: o padrão casa o exercício de pegada, não a palavra solta; teste com os dois casos). `novo/tests/perfil/objetivo-treino.test.ts` passa a conferir que "Rosca direta" contraria o objetivo na Fundação e não na Construção.
- [ ] **Step 4: Ver passar.** Run: `npm run test:novo`. Esperado: PASS. **Nada de `it.todo` (G31):** se um teste do catálogo real falhar por conteúdo provisório (ex.: órfã no provisório), corrige o conteúdo provisório ou o teste no mesmo commit, anotando na mensagem.
- [ ] **Step 5: Commit** `feat(novo): validação com todas as exigências ligadas, objetivo por fase, alvos e metas da E6`, com o contrato no mesmo commit. `git add` com os caminhos explícitos dos Files acima.

---

### Task 2: Fatias por área e revisão em markdown

**Files:**
- Create: `novo/src/catalogo/juntar.ts`, `novo/src/catalogo/revisao.ts` (motor; só os testes o importam, nunca entra no bundle: G44), `novo/src/perfil/conteudo/index.ts` (`FATIAS`, `AreaConteudo`; monta também a fatia `medidas` a partir de `medidas.ts`/`instrucoes-medidas.ts`, sem arquivo novo), `novo/src/perfil/conteudo/provisorio.ts`, `novo/src/perfil/conteudo/treino.ts` (fatia do treino; G28), `novo/src/perfil/conteudo/lista-areas.ts` (fatia `lista`: `AREAS` e `MURAIS`; G5), `novo/tests/perfil/revisao.test.ts`
- Modify: `novo/src/perfil/conteudo.ts` (passa a ser só `export const CONTEUDO = juntar(...Object.values(FATIAS))`, importando de `./conteudo/index` explícito, porque `./conteudo` resolve pro próprio arquivo; o `catalogo/index.ts` continua `CATALOGO = CONTEUDO`), `novo/src/perfil/conteudo/fases.ts` (G2: vira a montagem das 6 fases, importando as listas de itens de cada fatia), `novo/src/perfil/conteudo/atributos.ts` (fica onde está e já é a fatia `atributos`; a Task 3 a revisa no lugar)
- Delete (movidos pro `provisorio.ts`, sem mudar o conteúdo): `novo/src/perfil/conteudo/itens.ts`, `novo/src/perfil/conteudo/instrucoes.ts`, `novo/src/perfil/conteudo/lista.ts` (menos `AREAS`/`MURAIS`, que vão pra `lista-areas.ts`)
- Test: `novo/tests/catalogo/juntar.test.ts`, `novo/tests/catalogo/revisao-md.test.ts` (motor, com o exemplo e nomes de área inventados; G1)

**Interfaces:**
- Produces:
  - **motor** (`catalogo/juntar.ts`): `type Fatia = Partial<Catalogo>`; `juntar(...fatias: Fatia[]): Catalogo`: concatena as listas e une `instrucoes`, lançando `Error('Instrução duplicada entre fatias: "<id>"')` se a mesma chave vier de duas fatias;
  - **motor** (`catalogo/revisao.ts`, G1): `paraMarkdown(c: Catalogo, area: string, fatia: Fatia, opcoes?: { tituloPraVoces: string }): string`. A tabela de comida sai quando `fatia.cardapios?.length` (nunca por `area === "comida"`); o título de `praVoces` vem de `opcoes.tituloPraVoces` (dela, `PERFIL.textos.praVoces`);
  - **perfil** (`perfil/conteudo/index.ts`, G1): `export const FATIAS = { … } satisfies Record<string, Fatia>; export type AreaConteudo = keyof typeof FATIAS;`. O motor nunca vê os nomes de área (são ids dela). `FATIAS` nasce **com todas as chaves** (G28): `atributos`, `treino`, `comida`, `pele`, `cabelo`, `pelos`, `estilo`, `trabalho`, `gingado`, `mobilidade`, `sono`, `leitura`, `desenho`, `rpg`, `conteudo`, `financas`, `consultas`, `voz`, `medidas`, `lista`, `ajustes`, `provisorio`; fatia ainda vazia = `{}` (cada task de área cria o arquivo e troca o `{}`);
  - **`fases.ts` não é fatia de área nem vai pro provisório (G2):** é a montagem das 6 fases. Importa as listas de itens de cada arquivo de fatia (as fatias nunca importam `fases.ts`, sem ciclo) e diz, por fase, quais itens e atributos entram. `FATIAS.atributos = { atributos: ATRIBUTOS, fases: FASES }`. Toda task de área que cria item o põe nas fases em `fases.ts`.

- [ ] **Step 1: Escrever os testes** (cada um com corpo; G42)

```ts
// motor, com o exemplo e áreas de nome inventado ("area-x"); G1
it("juntar concatena listas e une instruções", ...);
it("juntar lança com instrução duplicada entre fatias", () => expect(() => juntar(a, a)).toThrow('Instrução duplicada entre fatias: "<id do exemplo>"'));
it("paraMarkdown traz os 8 campos de cada instrução, na ordem", () => {
  const md = paraMarkdown(c, "area-x", fatia);
  expect(md.indexOf("Pra que serve")).toBeLessThan(md.indexOf("Quanto"));
  // … Passo a passo < Pra render mais < Como saber se está certo < Erros comuns < Como adaptar
});
it("paraMarkdown marca evidência fraca e mostra praVoces sob o título de opcoes.tituloPraVoces");
it("paraMarkdown com fatia.cardapios tem tabela por dia com gramas na panela e no prato, kcal e proteína do dia; sem cardapios, não tem");
it("paraMarkdown lista vídeo com mostra, trecho e conferidoEm");
it("paraMarkdown abre com os rótulos visíveis da área (nome do item, resumo, nível) numa seção 'O que aparece na tela'");
// perfil
it("CATALOGO igual ao de antes da divisão", () => { /* ids de cada coleção, na mesma ordem, iguais à lista gravada no teste antes de mover; validarPerfil(PERFIL) igual ao da Task 1 */ });
it("toda fase tem os mesmos itens de antes (fases.ts monta a partir das fatias)");
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- catalogo/juntar catalogo/revisao-md revisao`.
- [ ] **Step 3: Implementar.**
  - **Antes de mover qualquer arquivo,** grave no teste do perfil a lista de ids de cada coleção do `CATALOGO` atual e os itens de cada fase (é a prova de que a divisão não mudou nada; prova mais forte que só comparar `validarCatalogo`).
  - **`provisorio.ts`:** recebe, sem mudar nada, o conteúdo da E2 em `conteudo/{itens,instrucoes}.ts` (os 2 arquivos somem) e o da E5 em `perfil/conteudo/lista.ts` **menos** `AREAS` e `MURAIS` (o arquivo some). `conteudo/ajuda.ts` **fica**: são os construtores (`num`, `decl`, `calc`, `diasFeitos`, `medidaMax`, `treinosSemana`, `niveis`) que as fatias continuam usando. `atributos.ts` e `fases.ts` **ficam** (G2). As Tasks 6–21 tiram daqui os itens, instruções e produtos de cada área.
  - **`fases.ts`:** hoje faz `itens = ITENS.map(...)`; passa a importar as listas de itens das fatias (por enquanto, do `provisorio.ts` e do `treino.ts`) e dar a cada fase os mesmos itens de hoje.
  - **`lista-areas.ts` (G5):** `AREAS` e `MURAIS`, movidos sem mudança; `FATIAS.lista = { areas: AREAS, murais: MURAIS }`. As Tasks 10 e 12–17 editam este arquivo; a Task 25 apaga o provisório sem levar as áreas junto.
  - **`treino`:** a fatia (`conteudo/treino.ts`) junta o conteúdo da E3, que mora **solto** em `conteudo/` (não existe `catalogo/treino/`): `EXERCICIOS_INFERIOR`/`INSTRUCOES_INFERIOR` (`exercicios-inferior.ts`), `EXERCICIOS_SUPERIOR`/`INSTRUCOES_SUPERIOR` (`exercicios-superior.ts`) e `TREINOS` (`treinos.ts`); esses três arquivos ficam onde estão. Os 5 itens `treino-*` (helper `treino()` de `conteudo/itens.ts`) e as instruções `i-treino-inferior`/`i-treino-superior` (`conteudo/instrucoes.ts`) vão pra esta fatia, não pro provisório. Nenhuma subpasta em `conteudo/`: a guarda de número-alvo do `catalogo-real.test.ts` lê a pasta sem recursão. As fases continuam dando os itens `treino-*` a **todas** as fases (contrato, B4) até existirem treinos da Construção (a Task 4 revisa).
  - **`medidas`:** montada em `conteudo/index.ts` a partir dos arquivos da E4 que já moram em `perfil/conteudo/` (`medidas.ts` com `MEDIDAS_CATALOGO`; `instrucoes-medidas.ts` com `INSTRUCOES_MEDIDAS`, inclusive `i-medir-fotos` e `i-medir-fita`): `{ medidas: MEDIDAS_CATALOGO, instrucoes: INSTRUCOES_MEDIDAS }`, sem arquivo novo. Os arquivos não mudam de lugar nem são reescritos (o `perfil/index.ts` continua importando `FAIXAS_MEDIDA` e os dois desenhos pra `PERFIL.medir`), só validados na Task 25.
  - **`revisao.test.ts`:**
    - `it.runIf(process.env.REVISAO_AREA)`;
    - escreve `paraMarkdown(CATALOGO, area, FATIAS[area as AreaConteudo], { tituloPraVoces: PERFIL.textos.praVoces })` em `${REVISAO_SAIDA}/${area}.md`, criando a pasta;
    - mora em `novo/tests/perfil/` (lê o conteúdo dela).
- [ ] **Step 4: Ver passar.** Run: `npm run test:novo`. Esperado: PASS, com o `CATALOGO` igual ao de antes (teste acima) e o fronteira verde (`AreaConteudo` só no perfil).
- [ ] **Step 5: Commit** `feat(novo): catálogo em fatias por área e revisão em markdown fora do repo`. `git add` com os caminhos explícitos dos Files (inclusive os apagados: `git add -A novo/src/perfil/conteudo novo/src/catalogo/juntar.ts novo/src/catalogo/revisao.ts novo/src/perfil/conteudo.ts novo/tests/catalogo novo/tests/perfil/revisao.test.ts`).

---

### Task 3: Atributos, níveis e fases (revisão do conteúdo da E2)

Segue o Protocolo de área, com `area = "atributos"`.

**Files:** `novo/src/perfil/conteudo/atributos.ts` (a fatia: só `ATRIBUTOS`), `novo/src/perfil/conteudo/fases.ts` (textos das fases e `revisarAoChegar`; G2), `novo/tests/perfil/conteudo/atributos.test.ts`.

**Interfaces:**
- Consumes: as 6 fases, os 22 atributos e os critérios da E2 (Task 4 da E2: tabela de fases e de atributos); `METAS_FASE`, `METAS_NIVEL`, `HABITO`, `HABITO_UTIL`, `PARTIDA`, `SONO_RAMPA` de `metas.ts`; `RegraCalculada` (contrato); `PERFIL.textos.revisarAoChegar` (Task 1). A tela que mostra o aviso é da Task 5 (G20).
- Produces: `FATIAS.atributos = { atributos: ATRIBUTOS, fases: FASES }` revisada. **A E2 é dona dos ids** de fase, atributo e critério (são a chave das declarações). Aqui se revisam: `nome` (só se a revisão do controlador pedir), `Fase.descricao`, `Nivel.nome`, a `descricao` dos critérios declarados e as instruções de cada atributo. Os `guias` entram nas Tasks 7 a 21.
- **O modelo de nível é o da E2:** nível 1 = "Partida", sem critério; os critérios começam no N2. Não há atributo "que começa no N2".
- **Fases:** as 6 da E2 (`fundacao`, `construcao`, `preparacao`, `adaptacao`, `forma`, `manutencao`), com os nomes neutros "Fundação", "Construção", "Preparação", "Adaptação", "Forma", "Manutenção". O pré-TH é a trilha do atributo `consultas`, ativo desde a Fundação (spec §6.1); as fases 3–6 já existem com critérios declarados. **Adaptação, Forma e Manutenção** (depois da TH) ganham `revisarAoChegar: true` e a descrição deixa claro que é a melhor estimativa de hoje (decisão dela, 2026-12-17, opção 1).
- **Critérios que dependem de item desta entrega (G35):** a troca de `mobilidade-n2` (declarado → `dias-feitos` de `core-profundo`) é da **Task 13**, e a de `sono-n*` (→ `luz-apagada`) é da **Task 14**, porque esses itens só nascem lá. O **id do critério fica** e só a `regra` e o `tipo` mudam; a declaração antiga deixa de contar. Cada troca é registrada no contrato pela task que a faz. Esta task não troca nada.
- **Limiares numéricos:** todos vêm de `METAS_NIVEL` / `METAS_FASE`. A `descricao` de critério com número é montada com template.

- [ ] **P1, asserções específicas** (a guarda de número literal já existe no `catalogo-real.test.ts:90`; não repetir, G30):
  - os 22 ids e os ids de critério da E2 continuam existindo (lista fixa no teste);
  - `fundacao.atributos` não contém `peito` nem `voz` (a `danca` entra já, opcional: decisão dela, 2026-12-18; o `fases.ts` deixa de filtrar `danca` da Fundação);
  - `revisarAoChegar` exatamente em `adaptacao`, `forma` e `manutencao`;
  - todo nível a partir do 2 tem ≥ 1 critério.
- [ ] **P3, fontes:** doc §4 e §2 do objetivo; pesquisa recente onde couber. `src/data/milestones-seed.ts` e `src/data/horizontes-seed.ts` só como referência de formato (G17).
- [ ] **P7, perguntas da revisão** (o controlador responde pelo objetivo; o que só ela decide vai pra lista "pra ela"):
  - o texto do aviso das fases depois da TH ("Revisar com o seu corpo de agora") e onde ele aparece (folha da fase e comemoração média ao chegar) estão bons?
  - os nomes neutros servem ("Mobilidade avançada", "Gingado", "Trabalho" ou "Postura no trabalho", "Consultas", e as fases "Preparação", "Adaptação", "Forma", "Manutenção")?
  - os níveis de Estilo e Voz estão certos?
  - Cães merece níveis ou fica só como hábito?

---

### Task 4: Treino, passos e cães (revisão do treino da E3)

Segue o Protocolo de área, com `area = "treino"`.

**Files (G13):**
- Modify: `novo/src/perfil/conteudo/treino.ts`, `novo/src/perfil/conteudo/exercicios-inferior.ts`, `novo/src/perfil/conteudo/exercicios-superior.ts`, `novo/src/perfil/conteudo/treinos.ts` (onde a revisão mexer), `novo/src/perfil/conteudo/fases.ts` (cada fase só com os `treino-*` dela; G2)
- Test (estende os da E3, sem duplicar): `novo/tests/perfil/treino-conteudo.test.ts` (o `toHaveLength(37)` da l.362 vira "37 da Fundação"; "todo exercício usado" (l.205) e as regras de peso livre (l.180/361) passam a valer por fase), `novo/tests/perfil/objetivo-treino.test.ts` (l.61: a regra aplicada com a fase de cada treino; blocos novos por fase); Create só `novo/tests/perfil/conteudo/treino-fases.test.ts` (o que é novo: itens por fase, `SERIES_SEMANA_CONSTRUCAO`, braço a partir da Construção). **Não** criar `treino.test.ts` que repita alternativas, ≥ 2 opções, ponte na direita e parciais (já cobertos).
- Se a fatia `treino` virar subpasta (`perfil/conteudo/treino/`), a guarda de número literal passa a ler com recursão na mesma task.

**Interfaces:** Consumes os exercícios da Fundação (35 no fim da E3; **37 hoje**, depois de 70f03df e 9ef90f4: sem puxada vertical, com adutor, remada pelo meio das costas, glúteo médio separado do máximo — conferir lista e números no código, não aqui; o hip thrust com `hip-thrust-maquina`, `hip-thrust` e `ponte-barra-chao`), os 5 treinos (`inferior-a`, `superior-a`, `inferior-b`, `superior-b`, `inferior-c`) e os 5 itens `treino-<treinoId>` da E3 (ids fixos: esta task **revisa**, não recria); `Exercicio.semParciais` (E3); `SERIES_GLUTEO_SEMANA`/`SERIES_SEMANA_FUNDACAO` e `SERIES_SEMANA_CONSTRUCAO` (Task 1); `contrariaObjetivo(e, fase)` (Task 1); atributos e fases da Task 3; `PASSOS_DIA`.

**Todas as fases (entrega Perfil, decisões dela de 2026-12-17):**
- **Construção:** treinos próprios (`Treino.fase = "construcao"`, ids novos, ex. `construcao-inferior-a`), com **peso livre preferido** — stiff, búlgaro, goblet, hip thrust com barra, **supino inclinado com halteres** (`supino-inclinado-halteres`; supino plano continua proibido, G33) e remada com halter — e máquina/polia como alternativa (a regra "peso livre sempre a última alternativa" vale só na Fundação). Séries por grupo dentro de `SERIES_SEMANA_CONSTRUCAO`. **Braço** entra leve e pra força (roscas, tríceps, pegada, carregamentos), permitido pela regra do objetivo por fase. Parciais só em exercício sem `semParciais`.
- **Preparação:** treinos próprios ou os da Construção repetidos por fase (a revisão do controlador decide), dentro do perfil.
- **Adaptação, Forma e Manutenção:** a melhor estimativa de hoje (o mesmo desenho da fase anterior, sem inventar o corpo depois da TH); essas fases têm `revisarAoChegar` (Task 3) e o app mostra "revisar com o seu corpo de agora" ao chegar.
- **Itens `treino-*` por fase:** um item por treino (`treino-<treinoId>`, `alvo: { tipo: "treino", treino }`), e `fases.ts` dá a cada fase só os itens dos treinos dela (fim do B4). Os 5 ids da Fundação **não mudam** (marcações guardam por id). A Lista da E5 mostra os dias de cada fase sem código novo.
- A "última vez" continua por exercício (atravessa treinos e fases).

- **Semana (G17):** 5 dias, 3 de baixo (seg, qua, sex) e 2 de cima (ter, qui), como os 5 treinos da Fundação já no código. Fase `fundacao`.
- **Baixo:**
  - hip thrust como principal em todo dia de baixo: na máquina onde a academia tem, com barra no banco e barra no chão como alternativas (decisão dela, 2026-12-16; ids da E3, não mudar);
  - agachamento ou leg press, stiff/RDL, búlgaro, abdutora e coice na polia;
  - glúteo dentro de `SERIES_GLUTEO_SEMANA` (máximo + médio; o número está em `perfil/objetivo/metas.ts`, não aqui) e cada grupo em `SERIES_SEMANA_FUNDACAO`, contadas pelas prescrições (qualquer variante feita conta, porque toda alternativa é do mesmo grupo);
  - última série de cada principal com "parciais alongadas", com `evidenciaFraca: true` — **nunca** em exercício com `semParciais` (hoje `stiff-halteres`, `agachamento-bulgaro`, `agachamento-goblet`: peso livre não vai à falha; a instrução diz "pare uma repetição antes"). Na Fundação, stiff e búlgaro existem só como última alternativa.
- **Ponte de uma perna na direita** (`ponte-unilateral`, id da E3):
  - 2 séries antes de todo treino de baixo, com `ladoExtra: "direito"` e 2 s de pausa no topo;
  - dicas: encaixar o quadril, apoiar o calcanhar e não afastar demais o pé;
  - `evidenciaFraca: true`, com o aviso honesto do doc §3.
- **Cima:** remada (pelo meio das costas), peito de cima (supino inclinado, atributo `peito`) e ombro de trás. **Sem puxada vertical** (decisão dela, 2026-12-17; a regra do objetivo recusa), **sem** elevação lateral e, na Fundação, **sem** braço.
- **Alternativas (decisão dela, 2026-12-16):** toda prescrição continua com ≥ 1 alternativa equivalente (mesmo grupo, mesmo objetivo, aparelho diferente da preferida, comum em Smartfit). A revisão pode trocar uma alternativa por outra melhor (é conteúdo), nunca tirar. Cada alternativa tem instrução completa própria, escrita com o mesmo cuidado da preferida.
- **Ajuste do aparelho:**
  - Toda instrução de máquina tem `ajusteAparelho`.
  - Nota por academia (`academia-1`, `academia-2`) só onde o aparelho difere. **Hoje nenhum exercício tem `notaAcademia`** (H1: falta ela dizer o que muda de pino, banco ou trava entre as duas). Sem a lista dela, continua vazio; não inventar nota. O validador exige `ajusteAparelho` em exercício com nota.
  - A lista da Academia 2 não bloqueia (§6.1).
- **Itens do dia:**
  - `mobilidade-quadril` (E2): borboleta, 90/90 e adutor, 4 min. Antes do trabalho (os `dias` podem mudar; o id fica).
  - `caminhada-inclinada`: 10–20 min depois do treino, "quando der".
  - `passos`: `${PASSOS_DIA}` passos, sem corrida.
  - `caes` (E2): passeio dos cães, que conta como passo, no depois do trabalho.
  - Os itens de treino da E3 com `alvo: { tipo: "treino" }` ficam.
  - Item novo entra nas fases em `fases.ts`.

- [ ] **P1, asserções específicas** (no `treino-fases.test.ts` e nos dois testes estendidos; sem repetir o que o validador e `treino-opcoes.test.ts` já cobram, G30):
  - toda fase tem ≥ 1 treino e só os itens `treino-*` dos treinos dela; os 5 ids da Fundação continuam iguais;
  - na Construção, as preferidas de stiff, búlgaro, goblet, hip thrust, supino inclinado e remada são de peso livre, e as séries por grupo ficam em `SERIES_SEMANA_CONSTRUCAO`;
  - nenhum exercício de braço em treino da Fundação; braço só leve (faixa de reps de força, sem parciais) a partir da Construção;
  - séries de glúteo por semana dentro de `SERIES_GLUTEO_SEMANA` (soma das prescrições dos exercícios de grupo `gluteo`, sem `ladoExtra`), em cada fase com treino;
  - todo treino de baixo começa por `ponte-unilateral` com `ladoExtra: "direito"`;
  - toda instrução de exercício **em máquina ou polia** tem `ajusteAparelho` (os de peso do corpo, halteres e caneleira não têm; o "ajuste" deles, quando existir, vai nos passos);
  - nenhuma instrução de exercício `semParciais` fala em meias repetições; nenhuma prescrição em segundos;
  - `ponte-unilateral` e as parciais alongadas com `evidenciaFraca: true`.
- [ ] **P3, fontes (G17):** doc §3 do objetivo; pesquisa-treino-dieta §2, §3, §4 e §6 e pesquisa recente sobre hipertrofia de glúteo; `exercises-seed.ts`, `workout-plan-seed.ts`, `execucao-sequencias.ts` e `src/lib/troca-aparelho.ts` só como referência de formato. **O joelho na parede é refeito do zero, para iniciante, com desenho SVG** (o erro que ela cometeu).
- [ ] **P4:** sem vídeo (fora da E6). A lista antiga de vídeos do treino saiu (G32).
- [ ] **P7, perguntas da revisão** (controlador; o que só ela decide vai pra lista "pra ela"):
  - os treinos da Construção (peso livre preferido, braço leve) e o desenho da Preparação estão bons? E a estimativa das fases depois da TH?
  - a troca de dias entre baixo e cima está boa?
  - a caminhada inclinada cabe depois do treino?
  - cada alternativa existe nas duas academias e costuma estar livre quando a preferida está ocupada? (pra ela)
  - perdigueiro e elevação de quadril na prancha lateral no lugar das pranchas (B9) estão bons, ou ela prefere prancha (aí entra prescrição por tempo, mudança de contrato)? (pra ela)
- [ ] **Textos do treino que o controlador revisa (P7, junto com a revisão em markdown):**
  - os nomes visíveis dos exercícios, dos treinos e dos itens ("Treino · Inferior A" …, com o resumo de cada um);
  - as instruções `i-treino-inferior` e `i-treino-superior` (o que fazer antes e depois do treino);
  - as dicas de cada exercício ("pra render mais", erros comuns, como adaptar), com as `evidenciaFraca`;
  - o texto das parciais ("na parte esticada (o começo do movimento, com o músculo alongado)") e as frases próprias: flexoras "com a perna quase reta", leg press sentado "com os joelhos dobrados, a plataforma perto", leg press 45° "com a plataforma embaixo, os joelhos perto do peito";
  - os textos de segurança do peso livre ("pare a série uma repetição antes…" no stiff e no goblet; "antes de perder o equilíbrio" no búlgaro) e o "um passo grande" do búlgaro;
  - os dois exercícios de core (perdigueiro e elevação de quadril na prancha lateral).
- [ ] **P8:** `git add` inclui os arquivos de exercício e treinos que mudaram, `fases.ts`, `treino-conteudo.test.ts`, `objetivo-treino.test.ts` e `conteudo/treino-fases.test.ts`.

---

### Task 5: Cardápio do dia, bloco da refeição, item aberto com alvo de bloco e aviso de revisar ao chegar

**Files:**
- Create: `novo/src/catalogo/cardapio.ts`, `novo/src/telas/blocos/BlocoDoAlvo.tsx`, `novo/src/telas/blocos/BlocoRefeicao.tsx`
- Modify: `novo/src/telas/ItemAberto.tsx` (G4: só `treino`/`medir` navegam; renderiza `<BlocoDoAlvo>` logo depois de "Pra que serve": como essa seção mora dentro do `<InstrucaoCompleta>`, o bloco entra por uma prop opcional nova dele, `bloco?: ReactNode`, registrada no contrato), `novo/src/ui/InstrucaoCompleta.tsx` (E2: acrescenta a seção de `praVoces` com o título `PERFIL.textos.praVoces` (G27), o mesmo `h2` das outras seções, e a prop do bloco), `novo/src/telas/lista/Receita.tsx` (E5: mostra "no prato" quando houver), `novo/src/telas/inicio/FolhaFase.tsx` e a comemoração média (`useConquistas`/`<Comemoracao>`; G20: aviso `PERFIL.textos.revisarAoChegar`), `novo/tests/exemplo/` (um item de cada `alvo` novo, uma fase com `revisarAoChegar`, uma instrução com `praVoces`), `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (prop `bloco`)
- Test: `novo/tests/catalogo/cardapio.test.ts`, `novo/tests/telas/bloco-refeicao.test.tsx`, `novo/tests/ui/instrucao-completa-e6.test.tsx`, `novo/tests/telas/item-aberto-alvo.test.tsx`, `novo/tests/telas/revisar-ao-chegar.test.tsx`

**Interfaces:**
- Consumes: `Cardapio`, `Refeicao`, `Momento`, `Receita` (E5); `refeicoesDaSemana`, `gramasPorPorcao`, `comprasDaSemana` (E5, a única derivação de compras); `varianteFimDeSemana`, `indiceRodizio`, `AncoraFimDeSemana`, `useAncoraFimDeSemana` (`undefined` enquanto carrega: o bloco não mostra prato até ter a âncora), `noiteLivre` (E2); `useHoje` (o `hoje` que o `ItemAberto` já tem), `semanaISO` (E2); `<InstrucaoCompleta>` (E2); `rotaDoItem` (E3); `PERFIL.textos.praVoces` e `PERFIL.textos.revisarAoChegar` (Task 1).
- Produces:
  - `refeicaoDoDia(c: Catalogo, faseId: Id, data: string, momento: Momento, ancora: AncoraFimDeSemana): { receitas: { receita: Receita; porcoes: number }[]; livre: boolean }`: filtra `refeicoesDaSemana(c, faseId, semanaISO(data), ancora)` pelo dia e pelo momento; `livre` é `true` no jantar de sexta.
  - `totaisDoDia(c, faseId, data, ancora): { kcal: number; proteina: number; livre: boolean }`.
  - `<BlocoDoAlvo item hoje>` (despacha por `alvo.tipo`; as Tasks 11c, 14c e 21c acrescentam os ramos `posicao`, `sono` e `tom`) e `<BlocoRefeicao momento hoje>`. `noPrato` é da panela inteira (G26): o bloco divide pelas porções da receita, como `gramasPorPorcao`, e multiplica pelas porções dela no dia.
  - **Item aberto (G4):** `const navega = item.alvo?.tipo === "treino" || item.alvo?.tipo === "medir"`. Botão de navegação ("Abrir o treino"/"Ir medir", por `rotaDoItem`) só com `navega`; `<Check aparencia="botao">` no resto; `<BlocoDoAlvo>` pros alvos de bloco. Assim todo item com alvo de bloco continua marcável e desfazível.
  - `<InstrucaoCompleta>` passa a mostrar `praVoces` sob o título `PERFIL.textos.praVoces`, depois de "Pra render mais".
  - **Aviso de revisar ao chegar (G20):** a folha da fase mostra `PERFIL.textos.revisarAoChegar` nas fases com a marca, e a comemoração média ao chegar numa delas o traz como subtexto.
  - **Vídeo na `<InstrucaoCompleta>`: fora da E6** (rodada própria, junto do Processo de vídeo).
- **Sem lógica nova de fim de semana:** o A/B e o rodízio são os da E2, usados pela E5. O rodízio de 8 pratos em 4 fins de semana B sai do modelo da E5: duas refeições de jantar B, uma no sábado (`rodizio` com os pratos 1, 3, 5, 7) e uma no domingo (2, 4, 6, 8); sobremesa B com `rodizio` de 4.

- [ ] **Step 1: Escrever os testes** (com o exemplo; datas e ids abaixo são de leitura, no teste viram os do exemplo; cada um com corpo, G42)

```ts
it("sábado e domingo do mesmo fim de semana usam a mesma variante", () => { /* refeicaoDoDia em 19/12 e 20/12 com ANCORA_PADRAO: as duas A */ });
it("sexta: jantar livre", () => expect(refeicaoDoDia(c, "<fase do exemplo>", "2026-12-18", "jantar", ANCORA_PADRAO).livre).toBe(true));
it("rodízio passa pelos 8 pratos em 4 fins de semana B, sem repetir", ...);
it("BlocoRefeicao mostra cada ingrediente com 'na panela' e 'no prato' em gramas (noPrato dividido pelas porções) e o total de kcal e proteína");
it("BlocoRefeicao na sexta à noite mostra 'Noite livre' e nenhuma grama");
it("InstrucaoCompleta mostra a seção de praVoces com o título do perfil só quando há praVoces, depois de 'Pra render mais'");
// G4
it("item com alvo { tipo: 'sono' } mostra o Check no item aberto, marca e desfaz; nenhum 'Abrir o treino'");
it("item com alvo treino ou medir continua com o botão de navegação");
// G20
it("folha da fase com revisarAoChegar mostra o texto do perfil; fase sem a marca não mostra");
it("comemoração média ao chegar numa fase com revisarAoChegar traz o texto como subtexto");
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- cardapio bloco-refeicao instrucao-completa item-aberto-alvo revisar-ao-chegar`.
- [ ] **Step 3: Implementar.** As datas são ISO; a semana vem de `semanaISO(data)`.
- [ ] **Step 4: Ver passar.** Run: `npm run test:novo`. Esperado: PASS (inclusive `fronteira.test.ts`: nenhum texto dela no motor).
- [ ] **Step 5: Commit** `feat(novo): cardápio do dia e bloco da refeição no item; item com alvo de bloco marca; 'pra vocês' e revisar ao chegar pelo perfil`. `git add` com os caminhos explícitos dos Files.

---

### Task 5b: Guias com tela, rota e busca

Código (G3). Vem antes de qualquer conteúdo com guia (Tasks 7–21) e da Task 11c, que linka as posições. Hoje `Atributo.guias` só é lido pelo validador (`validar.ts:194`), `rotas.tsx` só tem `/item/:id` e `Instrucao` não tem título: os ~30 guias da E6 não teriam caminho pra ela.

**Files:**
- Modify (contrato **primeiro**): `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (`Instrucao.titulo?`, rota `/guia/:id`, `rotaDoGuia`, `Secao` com `"guias"`); `novo/src/catalogo/tipos.ts` (`Instrucao.titulo?: string`; `Secao` ganha `"guias"`), `novo/src/catalogo/validar.ts` (toda instrução usada como guia exige `titulo` não vazio e que não `expoe`; no `validarPerfil`, também as de `PERFIL.posicoes.ordem` e as de `Produto.instrucao`), `novo/src/rotas.tsx` (`/guia/:id` antes do `*`), `novo/src/telas/inicio/FolhaAtributo.tsx` (lista os guias do atributo, cada um um link), `novo/src/lista/camadas.ts` (seção `"guias"`: os guias dos atributos da área, na ordem), `novo/src/lista/busca.ts` (indexa os guias **pelo título**, nunca pelo texto), `novo/tests/perfil/varredura.ts` (`"guias"` e `"guia"` no `VOCABULARIO_DO_MOTOR`, se a Task 1 não tiver posto), `novo/tests/exemplo/conteudo.ts` (um atributo com um guia com `titulo`)
- Create: `novo/src/rotina/rota-guia.ts` (`rotaDoGuia(id): string` = `/guia/${id}`, a regra única), `novo/src/telas/TelaGuia.tsx`
- Test: `novo/tests/telas/guia.test.tsx`, `novo/tests/lista/guias.test.ts`, `novo/tests/catalogo/validar-guia.test.ts`

**Interfaces:**
- Consumes: `<InstrucaoCompleta>` (E2), `<Voltar>`/voltar da casca (E1), `camada()` e `buscar` (E5), `expoe` de `@/catalogo`.
- Produces:
  - `Instrucao.titulo?: string` (exigido em guia, posição e instrução de produto; passado pelo `expoe`, porque é rótulo visível);
  - `rotaDoGuia(id: Id): string`: a única regra de pra onde o toque num guia leva (folha do atributo, camada `guias`, busca, `BlocoPosicao` da Task 11c);
  - `/guia/:id` → `<TelaGuia>`: `h1` = `titulo`, `<InstrucaoCompleta instrucao>`, voltar (`navigate(-1)` com histórico, `replace` pra `/` sem); id que não é guia nem posição → "Não achei isso." com voltar pro Início;
  - camada `"guias"` na Lista (a área que tiver `"guias"` em `secoes` mostra os guias dos atributos dela) e busca pelos títulos.

- [ ] **Step 1: Escrever os testes** (com o exemplo; cada um com corpo, G42)

```ts
it("/guia/<id do exemplo> mostra o título como h1 e os 8 campos pela InstrucaoCompleta");
it("/guia/<id inexistente> mostra 'Não achei isso.' e o voltar leva ao Início");
it("a folha do atributo lista os guias pelo título e o toque abre /guia/:id");
it("a camada 'guias' da área lista os guias dos atributos dela");
it("a busca acha o guia pelo título e nunca por palavra que só existe no texto da instrução");
it("validador: guia sem título dá erro; título que expoe dá erro");
it("rotaDoGuia é a única montagem de /guia/ (nenhum '/guia/' escrito à mão nas telas)");
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- guia`.
- [ ] **Step 3: Implementar.** As instruções das fatias provisórias que já são guias ganham `titulo` no mesmo commit (senão o validador acusa).
- [ ] **Step 4: Ver passar.** Run: `npm run test:novo`. Esperado: PASS.
- [ ] **Step 5: Commit** `feat(novo): guias com tela própria, rota, folha do atributo, camada e busca`. `git add` com os caminhos explícitos dos Files.

---

### Task 6: Comida — cardápio de todas as fases, 8 pratos, 4 sobremesas e produtos de mercado

Segue o Protocolo de área, com `area = "comida"`.

**Files:** `novo/src/perfil/conteudo/comida.ts`, `novo/src/perfil/conteudo/fases.ts` (itens de refeição por fase), `novo/src/perfil/conteudo/provisorio.ts` (sai o cardápio provisório), `novo/src/perfil/objetivo/metas.ts` (faixas de kcal das outras fases; G14), `novo/tests/perfil/conteudo/comida.test.ts`, `novo/tests/perfil/lista.test.ts` (G15: piso, ids, TACO e whey).

**Interfaces:** Consumes Task 5; `PROTEINA_G`, `KCAL_DIA`; `Produto`, `Receita`, `Refeicao` (com `porcoesCasal?`, Task 6b), `Cardapio` e `comprasDaSemana` (E5). O cardápio é escrito no modelo da E5 (`Cardapio.refeicoes: Refeicao[]`) e **substitui** o cardápio provisório da E5.

- **Itens:**
  - `marmita` (E2): antes do trabalho, seg–sex. Pesar a marmita.
  - `cafe`, `almoco`, `lanche` (E2): `alvo: { tipo: "refeicao", momento }`.
  - **Jantar sem duplicar (G25):** `jantar` (novo) seg–qui, comum (`dias: [1,2,3,4]`), e `jantar-fds` (novo) com `variante: "A"`, `dias: [0,6]`; `cozinhar` (E2) `dias: [0,6]`, `variante: "B"`, momento `jantar`. Sexta sem item de jantar. Nenhum dia tem dois itens de jantar, em A nem em B.
  - `lanche-mesa` (A, momento `lanche`) e `sobremesa` (B, momento `sobremesa`), da E2, também ganham o `alvo`.
  - A instrução diz como montar e pesar, sem repetir gramas: elas só existem nas receitas.
  - Todo item de refeição entra nas fases em `fases.ts`.
- **Cardápio de todas as fases (G14):** toda fase com item de refeição tem cardápio (o validador da Task 1 exige).
  - **Fundação** (`KCAL_DIA`, decidido por ela em 2026-12-18: 2.000–2.200, mirando o teto, 2.100–2.200 nos dias úteis; G34):
    - seg–qui: 4 refeições;
    - sexta: 3 refeições, com o jantar livre e a sobra que não vira refeição do dia seguinte;
    - sábado e domingo **A**: almoço e jantar normais, mais o lanche do RPG. O jogo no playground leva marmita quente. Na casa do amigo vão wrap frio, pipoca de panela, fruta e chá sem açúcar. O amendoim vai porcionado em 30 g.
    - sábado e domingo **B**: o prato do rodízio no jantar (duas `Refeicao` com `fimDeSemana: "B"` e `rodizio`, uma em `[6]` e outra em `[0]`) e a sobremesa da vez (`rodizio` de 4).
    - Hoje seg–qui estão em 2.321: o acerto é em carboidrato e gordura, **nunca** em proteína nem no volume do prato.
  - **Construção e seguintes:** melhor estimativa de hoje a partir do OBJETIVO §5 (manutenção/superávit da Construção), com `KCAL_DIA_CONSTRUCAO` (e as das fases seguintes, se diferirem) em `metas.ts`; proteína ≥ `PROTEINA_G[0]` em todas. As fases depois da TH já têm `revisarAoChegar`.
- **Rodízio B, 8 pratos:** pizza de frigideira, hambúrguer caseiro, escondidinho de frango, strogonoff light, tacos, bolonhesa, parmegiana no forno, cuscuz recheado. **Sobremesas, 4:** morango ou banana com chocolate, pudim, bolo, torta. Todos com grama por ingrediente (`gramas` cru, da panela inteira; o peso pronto sai do `Produto.pronto` de cada alimento que muda no preparo — o `noPrato` saiu na Task 5), porções, kcal e proteína por porção. O prato a dois leva `porcoesCasal` (Task 6b) pra parte da noiva entrar na compra sem entrar nas kcal dela.
- **Base de resultado (G16, decisões de 2026-12-18):** acém seg/qua/sex (ela trocou o patinho pelo acém em 2026-11-11; nada de 2026-12 trouxe o patinho de volta), sardinha de lata ter/qui, frango, ovos, feijão, arroz, cuscuz, azeite, fruta. **Whey liberado por ela (2026-12-18)**: pode fechar parte da proteína no lugar de frango (o teste "sem whey" de `novo/tests/perfil/lista.test.ts` e o comentário de `lista.ts` caem; avisar o custo do mês na revisão); iogurte e soja seguem fora até ela dizer o contrário. Suplemento (creatina etc.) só com evidência recente de que acelera o objetivo, com o custo. Números pela TACO. Fontes (G17): objetivo §5 e §7, pesquisa-treino-dieta e pesquisa recente; `meal-plan-seed.ts` (a versão atual, com acém), `listas-de-troca-seed.ts` e `marmita-domingo-seed.ts` só como fonte de ideia e formato, nunca de regra.
- **Regras que o cardápio de verdade herda da revisão da E5 (2026-12-18):** proteína do dia dentro de `PROTEINA_G` (teto testado, não só o piso); todo alimento que muda no preparo tem `pronto` (a tela mostra o peso pronto, que é o que ela põe na balança; a compra conta cru); o lanche de segunda a sexta é depois do treino (item "lanche"); fruta no cardápio; semana das compras começa no domingo (`PERFIL.diaDasCompras`).
- **Clima quente em tudo (pedido dela em 2026-11-09, reafirmado em 2026-12-18; o repo é público: escrever "clima quente", nunca a cidade).** O objetivo de 2026-12 não fala de clima, mas não revogou o kit de 2026-11 (memória `cabelo_clima_agua_2026_11`, commit b9f28d8 no app antigo): ele é fonte, com preço conferido de novo.
  - Cabelo: calor, sol, umidade e maresia no guia (Task 8 já prevê); finalizador que segura em umidade (o kit tinha #todecacho Mix Verde como gel).
  - Pele: protetor toque seco no rosto e reaplicação à tarde (o app antigo tinha às 15h30); protetor de corpo barato (o kit: Vagano/Sundown; rosto: Anasol ou Principia GL-01 como alternativa); acne nas costas e axila no clima úmido.
  - Água: **decisão dela (2026-12-18): fica, com 3 litros por dia.** Vira item do dia (meta 3.000 ml em `perfil/objetivo/metas.ts`); a Task 23 não pode tirar o lembrete de água sem trocar por esse item.
  - Comida: marmita sempre na bolsa gelada; fruta e comida que aguentam calor no lanche da rua; mais água no dia de treino.
- **Produtos:** um por ingrediente, com `lugar: "mercado"` (suplemento pode ser `online`), `precoRef` de mercado local (sem nomear a cidade) e `atributo: "comida"`. O whey, se entrar, é comida e fica fora da verba de cuidado (G39).

- [ ] **P1, asserções específicas** (em `comida.test.ts`; o piso por dia fica no `lista.test.ts`):
  - seg–qui e os 4 dias de fim de semana (A e B) da Fundação têm `totaisDoDia` com proteína ≥ `PROTEINA_G[0]` e kcal dentro de `KCAL_DIA`;
  - na sexta, as 3 refeições planejadas somam proteína ≥ `PROTEINA_G[0]` (G15: sem o ×0,75; a sexta só é isenta do piso de kcal);
  - toda fase com item de refeição tem cardápio, com proteína ≥ `PROTEINA_G[0]` todo dia;
  - a união dos `rodizio` dos jantares B tem 8 receitas distintas e o `rodizio` da sobremesa B tem 4;
  - nenhum dia, em A nem em B, tem dois itens de jantar (G25);
  - todo ingrediente tem `gramas > 0`, e todo produto que muda no preparo tem `pronto` (o `noPrato` saiu na Task 5);
  - nenhum produto casa com `/óleo de soja|\bPTS\b/i` (G16); produto de suplemento tem o custo do mês na revisão;
  - o custo do mês (soma do `valor` dos itens de comida de `comprasDaSemana` em 4 semanas seguidas) é informado no markdown de revisão, não testado contra número.
- [ ] **`lista.test.ts` (G15), no mesmo commit:**
  - piso por dia: `2000 ≤ kcal ≤ KCAL_DIA[1]` (lido da constante; era 2.000–2.400), sexta isenta só do piso de kcal; proteína ≥ `PROTEINA_G[0]` todo dia, inclusive a sexta;
  - l.45 (`marmita-frango`/`pizza-frigideira` e `jantar` com dias `[0..4]`): trocadas pelas asserções do cardápio real;
  - l.86–88 (proibia whey/iogurte): passa a `/óleo de soja|\bPTS\b/i`;
  - l.93 (TACO com 8 produtos): estendida, uma linha por ingrediente novo.
- [ ] **P7, perguntas da revisão** (controlador; o que só ela decide vai pra lista "pra ela"):
  - os pratos e as sobremesas são os que vocês cozinham? (pra ela)
  - o custo do mês cabe? (pra ela, com o número)
  - o lanche do RPG funciona nas duas mesas? (pra ela)
  - whey entrou? Com que custo por mês e quanto de proteína ele fecha? (registrar; a mudança no OBJETIVO §9 é dela)
- [ ] **P8:** `git add` inclui `comida.ts`, `fases.ts`, `provisorio.ts`, `metas.ts`, `comida.test.ts` e `lista.test.ts`.

---

### Task 6b: Produto com nível mínimo, instrução própria e porção do casal

Código (G21, G22 e a dívida "porções do casal" da E5). Vem antes das Tasks 7–10, que preenchem os campos.

**Files:**
- Modify (contrato **primeiro**): `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` ("Tipos do catálogo": `Produto.nivelMin?`, `Produto.instrucao?`, `Refeicao.porcoesCasal?`; "Funções compartilhadas": `ContextoCompras.niveis?`); `novo/src/catalogo/tipos.ts`, `novo/src/catalogo/validar-lista.ts` (`nivelMin` inteiro ≥ 2 e ≤ número de níveis do atributo do produto; `instrucao` existente; `porcoesCasal` inteiro ≥ 1), `novo/src/catalogo/validar.ts` (no `validarPerfil`, `Produto.instrucao` conta como uso na regra de órfã), `novo/src/lista/compras.ts` (`comprasDaSemana` recebe `ctx.niveis?: Record<Id, number>`: produto com `nivelMin` só entra com o atributo dele nesse nível; compra de alimento soma `porcoes + (porcoesCasal ?? 0)`, kcal e proteína do dia continuam por `porcoes`), `novo/src/lista/camadas.ts` (a camada "produtos" mostra o produto com `nivelMin` acima do nível atual como "A partir do nível N", sem o tirar da lista de consulta), `novo/src/telas/lista/Compras.tsx` (lê `useContextoAvaliacao` + `nivelAtual` e passa `niveis`), `novo/src/telas/lista/Produto.tsx` (com `instrucao`, mostra a `<InstrucaoCompleta>` dela), `novo/tests/exemplo/conteudo.ts` (um produto com `nivelMin: 2`, um com `instrucao`, uma refeição com `porcoesCasal`)
- Delete: o caso repetido em `novo/tests/lista/compras-cuidado.test.ts` (~l.581; G38), que repete `compras-comida.test.ts` (~l.549)
- Test: `novo/tests/lista/compras-nivel.test.ts`, `novo/tests/telas/produto-instrucao.test.tsx`, `novo/tests/catalogo/validar-lista.test.ts` (regras novas)

**Interfaces:**
- Consumes: `comprasDaSemana`, `camada()` (E5); `useContextoAvaliacao`, `nivelAtual` (E2); `<InstrucaoCompleta>` (E2).
- Produces:
  - `Produto.nivelMin?: number` e `Produto.instrucao?: Id` (a marca ou o nome real que não pode ir no rótulo mora aqui, no texto da instrução, que não passa pelo `expoe`);
  - `Refeicao.porcoesCasal?: number` (porções a mais compradas pra outra pessoa; não entram em `totaisDoDia`);
  - `ContextoCompras.niveis?: Record<Id, number>` (sem `niveis`, ninguém é filtrado: o comportamento da E5 fica igual).

- [ ] **Step 1: Escrever os testes** (com o exemplo; cada um com corpo, G42)

```ts
it("produto com nivelMin 2 não entra na compra com o atributo no nível 1 e entra no nível 2");
it("sem niveis no contexto, comprasDaSemana igual à da E5");
it("porcoesCasal entra nas gramas da compra e não nas kcal/proteína do dia");
it("Compras passa o nível atual de cada atributo e esconde o produto acima do nível");
it("camada de produtos mostra 'A partir do nível 2' no produto acima do nível");
it("a tela do produto com instrucao mostra a InstrucaoCompleta; sem instrucao, não");
it("validador: nivelMin fora dos níveis do atributo, instrucao inexistente e porcoesCasal < 1 dão erro");
it("Produto.instrucao conta como uso: a instrução não é órfã no validarPerfil");
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- compras-nivel produto-instrucao validar-lista`.
- [ ] **Step 3: Implementar.** O item `adapaleno` (rotina) é conteúdo: a Task 7 decide se ele fica fora da Fundação ou diz "a partir do N2" no texto (G22).
- [ ] **Step 4: Ver passar.** Run: `npm run test:novo`. Esperado: PASS.
- [ ] **Step 5: Commit** `feat(novo): produto por nível, instrução do produto e porção do casal na compra`. `git add` com os caminhos explícitos dos Files.

---

### Task 7: Pele

Segue o Protocolo de área, com `area = "pele"`. Depende da Task 6b (`nivelMin`, `instrucao` no produto); esta task só preenche os campos (G22).

**Files:** `novo/src/perfil/conteudo/pele.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/pele.test.ts`.

- **Itens:**
  - `protetor` (E2): antes do trabalho, todo dia. FPS 50+ toque seco (sol forte o ano todo). Rosto, orelhas e pescoço.
  - `pele-noite` (E2): antes de dormir, todo dia. Gel suave.
  - `adapaleno` (novo): antes de dormir, seg/qua/sex. 0,1%, começando 2–3 noites por semana. Uma ervilha no rosto seco, longe dos olhos. Pergunte na farmácia se pede receita. **Nível (G22):** o produto tem `nivelMin: 2`; o item entra só nas fases em que o N2 de Pele é alcançável ou fica na Fundação com o texto "a partir do N2" — o controlador decide pelo objetivo e registra no ledger.
- **Guia:** `pele-cicatrizes` (dermatologista, microagulhamento ou laser fracionado, R$ 2–8 mil, meta de médio prazo), com `titulo`.
- **Produtos** (todo consumível com `duraDias`; G21):
  - `protetor` ("Protetor", farmácia, R$ 30–64, `duraDias`; a marca recomendada vai na `instrucao` do produto);
  - `gel-limpeza` ("Sabonete de rosto", `duraDias`);
  - `adapaleno` ("Gel da noite", R$ 36–54, `duraDias` 75, `nivelMin: 2`).
- **Fontes (G17):** doc §6 do objetivo; pesquisa-cabelo-pele-cores §2 e pesquisa recente pra pele em calor e sol forte; `skincare-routines-seed.ts` só como referência de formato (as rotinas de clareamento por área antigas não voltam sem evidência).

- [ ] **P1, asserções:** os 3 itens nesses períodos e dias; `adapaleno.dias` = [1,3,5]; produtos de farmácia, todos com `duraDias`; o produto `adapaleno` com `nivelMin: 2`.
- [ ] **P7, perguntas da revisão:**
  - o adapaleno entra já ou depois de 30 dias de protetor? (o controlador decide pelo objetivo)
  - as rotinas de clareamento antigas voltam como guia? (só com evidência; senão, pra lista "pra ela")

---

### Task 8: Cabelo

Segue o Protocolo de área, com `area = "cabelo"`.

**Files:** `novo/src/perfil/conteudo/cabelo.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/cabelo.test.ts`.

- **Itens:**
  - `cabelo-lavar`: depois do trabalho, seg/qua/sex/dom. Shampoo só no couro, condicionador do meio às pontas, leave-in e gelatina no cabelo encharcado.
  - `mascara`: domingo, junto com a lavagem.
  - `cabelo-noite`: antes de dormir, todo dia. Abacaxi frouxo ou touca de cetim.
- **Guias** (com `titulo`):
  - `cabelo-corte`: só o contorno a cada 3–4 meses; cortar não acelera.
  - `cabelo-cronograma`: hidratação toda semana e nutrição a cada 2 semanas, com `evidenciaFraca`.
  - `cabelo-meta`: rabinho em 10–14 meses e rabo alto com a faixa vermelha em 18–24.
- **Produtos** (todo consumível com `duraDias`; G21): "Finalizador" (~R$ 26), "Creme de pentear", "Máscara", "Touca" (R$ 15–40, online; compra única). Marcas na `instrucao` do produto, nunca no nome.
- **Fontes (G17):** doc §6 do objetivo; pesquisa-cabelo-pele-cores §1 e pesquisa recente pra cacheado em calor, sol forte e umidade (sem o nome da cidade no texto); `hair-guide-seed.ts` só como referência de formato.

- [ ] **P1, asserções:** `cabelo-lavar.dias.length` entre 3 e 4; o cronograma tem `evidenciaFraca: true`; todo consumível com `duraDias`.
- [ ] **P7, pergunta da revisão:** os dias de lavar batem com os dias de academia?

---

### Task 9: Pelos

Segue o Protocolo de área, com `area = "pelos"`.

**Files:** `novo/src/perfil/conteudo/pelos.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/pelos.test.ts`.

- **Itens:**
  - `aparador`: sábado, antes de dormir. Virilha, axila e parte íntima com o aparador. **Lâmina nunca nessas áreas.**
  - `pernas`: quinzenal, aos sábados, com o depilador. O cuidado com a foliculite fica na instrução.
- **Guias** (com `titulo`):
  - `foliculite`;
  - `laser-rosto` (N2: a barba é o que mais pesa, pode começar antes da TH, pedir orçamento na sua cidade, sem nomeá-la no texto);
  - `laser-corpo` (N3, a ~R$ 1.200–2.200 por pacote de virilha).
- **Produtos:** "Aparador" (o modelo recomendado, ~R$ 290, e a alternativa QP2824, R$ 210–275, aparecem **só** na `instrucao` do produto; `lugar: "online"`; compra única) e "Lâminas do aparador" (`duraDias`). **Verba (G39):** o aparador estoura a verba de `VERBA_CUIDADO_MES` no mês da compra: a revisão avisa e o guia de finanças sugere a "Reserva".
- **Fontes (G17):** doc §6 do objetivo; pesquisa-th-saude §5 e §6 e pesquisa recente; `depilacao-strategy-seed.ts` e `foliculite-guide-seed.ts` só como referência de formato.

- [ ] **P1, asserções:**
  - o nome do produto é exatamente "Aparador";
  - nenhum rótulo da área expõe;
  - a instrução `aparador` contém "lâmina" em `errosComuns`.
- [ ] **P7, pergunta da revisão:** pernas a cada 15 dias está bom?

---

### Task 10: Cores e estilo

Segue o Protocolo de área, com `area = "estilo"`.

**Files:** `novo/src/perfil/conteudo/estilo.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/lista-areas.ts` (área Estilo: seção Produtos e, se fizer sentido, `"guias"`; G5), `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/estilo.test.ts`.

- **Guias (8 campos cada, com `titulo`):**
  - `teste-branco-creme`, `teste-tijolo-vinho`, `teste-aluminio-cobre`:
    - na luz da janela e sem maquiagem;
    - "como saber se está certo": o tom que acende a pele;
    - erro comum: luz amarela de lâmpada.
  - `paleta`:
    - funciona em qualquer resultado: preto-café, chocolate, vinho, vermelho verdadeiro, verde-floresta, verde-garrafa, azul-petróleo, marinho e berinjela;
    - se der quente: tijolo, ferrugem, terracota, mostarda escura, oliva, e creme no lugar do branco;
    - evitar perto do rosto: **rosa**, lavanda, pastel e tons lavados.
  - `estilo-degraus`: R$ ${VERBA_CUIDADO_MES}/mês de cuidado e estilo (confirmado por ela em 2026-12-18; o texto usa a constante); cozy girl, artista e geek; vermelho sim, rosa nunca; tecido que respira no calor.
  - `estilo-medidas`: tamanho pela medida do quadril.
- **Item:** `estilo-semana`, no sábado, depois do trabalho. Nome "Peça da semana", resumo "Olhar a lista e escolher 1 peça". Entra nas fases em `fases.ts`.
- **Produtos:** só o que entra na verba de `VERBA_CUIDADO_MES` (a área Estilo da Lista já tem a seção Produtos, vazia até aqui), todos com nome neutro: "Peça de roupa", "Roupa de casa". A lingerie entra como "Roupa de casa", com o nome real só na `instrucao` do produto (G21).
- **Fontes (G17):** doc §6 do objetivo; pesquisa-cabelo-pele-cores §3; `palette-seed.ts`, `estilo-degraus-seed.ts`, `tamanhos-seed.ts`, `garments-seed.ts` só como referência de formato (o rosa e o "neutral" antigos não voltam).

- [ ] **P1, asserções:**
  - os 3 testes existem como guias de `estilo`;
  - na `paleta`, as palavras "rosa", "lavanda" e "pastel" só aparecem no trecho "evitar" (em `errosComuns`), nunca em `passos` como cor recomendada;
  - nenhum produto expõe; a área Estilo tem produto na seção Produtos (ou não tem a seção).
- [ ] **P7, perguntas da revisão:**
  - você já fez os 3 testes? Qual deu? (pra ela)
  - o mural do Estilo deve abrir pela paleta ou pelos degraus?

---

### Task 11: Postura no trabalho — como sentar, 7 posições e pausas (conteúdo)

Segue o Protocolo de área, com `area = "trabalho"`. O código (`posicaoDaVez`, `<BlocoPosicao>`) é da **Task 11c**, que vem antes; os guias abrem pela rota da Task 5b.

**Files:** `novo/src/perfil/conteudo/trabalho.ts`, `novo/src/perfil/index.ts` (`PERFIL.posicoes` dela), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/trabalho.test.ts`.

**Interfaces:**
- Consumes: `posicaoDaVez`, `<BlocoPosicao>` (Task 11c); `PERFIL.posicoes` (tipo da Task 1); `Instrucao.titulo` e `rotaDoGuia` (Task 5b).
- Produces: `ORDEM_POSICOES: readonly Id[]` em `perfil/conteudo/trabalho.ts` = `["sentar-apoiada","sentar-ativa","sentar-tornozelos","sentar-pernas-cruzadas","sentar-de-lado","sentar-pe-recolhido","em-pe"]`, entregue ao motor como `PERFIL.posicoes = { ordem: ORDEM_POSICOES, inicioMin, intervaloMin }` com o horário do trabalho dela (início e intervalo da pausa; números em `metas.ts` ou no vocabulário do perfil, nunca no motor). O motor não importa a fatia. As 7 posições contam como uso na regra de órfã pelo `posicoes.ordem` (G10).

- **Guia `como-sentar`** (doc §3, completo, com `titulo`):
  - pés apoiados inteiros no chão, com caixa ou resma se não alcançar;
  - joelhos mais ou menos na altura do quadril;
  - quadril no fundo do assento e encosto a 100–110° apoiando a lombar;
  - cotovelos a ~90° no apoio, com os ombros soltos;
  - topo do monitor na altura dos olhos;
  - se cruzar as pernas, alternar o lado;
  - "a melhor postura é a próxima".
- **As 7 instruções de `ORDEM_POSICOES`:**
  - cada uma com 8 campos, "como adaptar" e `titulo` (G3: abrem em `/guia/:id`);
  - `sentar-ativa` traz o limite de 5–10 min;
  - `em-pe` diz "quando der".
- **Itens (ids da E2):**
  - `como-sentar` ("Posição da vez"): ganha `alvo: { tipo: "posicao" }`; a instrução é o guia completo de sentar acima;
  - `pausas`: levantar a cada pausa e a contração de glúteo em pé ou 1 série de ponte em casa;
  - `olhos` ("20-20-20"): olhar 20 s pra algo a ~6 m.
- **Fontes (G17):** doc §3 do objetivo e pesquisa recente sobre pausas ativas; `micro-pausas-seed.ts` e `postura-progression.ts` só como referência de formato.

- [ ] **P1, asserções:**
  - `ORDEM_POSICOES` tem 7 ids, todos instruções existentes com `titulo`;
  - `PERFIL.posicoes.ordem === ORDEM_POSICOES`;
  - o item `como-sentar` tem `alvo.tipo === "posicao"`;
  - o texto de `como-sentar` cita "resma", "100" e "alterne".
- [ ] **P7, pergunta da revisão:** a ordem das 7 posições faz sentido no dia dela?

---

### Task 11c: Posição da vez (código)

Código, antes da Task 11 (conteúdo) e da Task 22 (planejador). Usa o perfil de exemplo.

**Files:**
- Create: `novo/src/rotina/posicao.ts`, `novo/src/telas/blocos/BlocoPosicao.tsx`
- Modify: `novo/src/telas/blocos/BlocoDoAlvo.tsx` (ramo `alvo.tipo === "posicao"`), `novo/tests/exemplo/` (`PERFIL.posicoes` do exemplo com 3 instruções com `titulo` e horário próprio; um item com `alvo: { tipo: "posicao" }`)
- Test: `novo/tests/rotina/posicao.test.ts`, `novo/tests/telas/bloco-posicao.test.tsx`

**Interfaces:**
- Consumes: `PERFIL.posicoes` (Task 1), `rotaDoGuia` (Task 5b), `useHoje`/`agoraMs` (E2). Aqui o bloco usa `PERFIL.posicoes.intervaloMin`; a **Task 23** troca pelo intervalo **configurado** da pausa (`useConfigLembretes`), caindo no do perfil sem config (G8).
- Produces:
  - `posicaoDaVez(p: { ordem: readonly Id[]; inicioMin: number; intervaloMin: number }, data: string, hhmm: string): { agora: Id; depois: Id }` (G8: nada dela no motor). As contas:
    - `seq = max(0, floor((min(hhmm) − p.inicioMin) / p.intervaloMin))`;
    - `dia` = dias desde uma âncora fixa de calendário, documentada no módulo (constante do motor, não data dela);
    - `idx = (dia * 3 + seq) % p.ordem.length`.
    - **Implementado (Task 11c): vale a fórmula do contrato, `idx = (dia + seq) % p.ordem.length`.** O passo de 3 por dia repetia o começo de todo dia com `n` múltiplo de 3.
  - `<BlocoPosicao hoje agora>`: "Agora" e "Depois", cada um com o `titulo` da instrução e link por `rotaDoGuia(id)`. O planejador (Task 22) e o bloco usam o mesmo `intervaloMin`, pra o "Depois:" da notificação bater com a tela.

- [ ] **Step 1: Testes** (com o exemplo; cada um com corpo, G42)

```ts
it("a posição muda a cada pausa do intervalo dado", () => { /* duas horas separadas por p.intervaloMin dão posições diferentes */ });
it("'depois' é a seguinte na ordem, com volta ao início");
it("antes de p.inicioMin usa a primeira pausa do dia");
it("dias seguidos não começam na mesma posição");
it("intervalo diferente muda a sequência (o planejador e o bloco passam o mesmo)");
it("BlocoPosicao mostra 'Agora' e 'Depois' pelo título, com link /guia/:id de cada uma");
```

- [ ] **Step 2: Ver falhar, implementar `posicao.ts` e `BlocoPosicao`, ver passar.** Run: `npm run test:novo -- posicao`.
- [ ] **Step 3: Ver passar tudo.** Run: `npm run test:novo`. Esperado: PASS (inclusive `fronteira.test.ts`).
- [ ] **Step 4: Commit** `feat(novo): posição da vez a cada pausa`. `git add` com os caminhos explícitos dos Files.

---

### Task 12: Gingado e dança

Segue o Protocolo de área, com `area = "gingado"`. Depende da Task 11 (posições) e da 5b (guias com tela).

**Files:** `novo/src/perfil/conteudo/gingado.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/lista-areas.ts` (área Movimento ganha os atributos `gingado` e `danca` e a seção `"guias"`; G5), `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/gingado.test.ts`.

- **Guias de `gingado`** (com `titulo`, abertos em `/guia/:id`; G3):
  - `postura-em-pe`;
  - `caminhada` (natural, sem passarela; pelve com desnível funcional: alongar o lado puxado e trabalhar o glúteo médio);
  - `sentar-com-presenca`, que **referencia** `sentar-tornozelos`, `sentar-pernas-cruzadas` e `sentar-de-lado` da Task 11, sem copiar o texto.
- **Item `gingado-caminhada`:** depois do trabalho, seg–sex, durante o passeio dos cães. São 2 min de atenção à caminhada.
- **Dança (decisão dela, 2026-12-18; substitui G24 "nenhum na Fundação"):** na Fundação, só um item opcional leve, "uma música, dia livre, sem cobrança" (não conta contra hábito nem nível, não gera atraso; sem sábado fixo, que é A/B); o atributo `danca` já está na Fundação desde a Task 3. Da Construção em diante, completo ([F2]):
  - item `rebolado` (resistência);
  - guia `uma-musica`.
- **Fontes (G17):** objetivo (fio e §3), pesquisa recente e a memória `pelve_desnivel_funcional`; `sequences-seed.ts` e `postura-progression.ts` só como referência de formato.

- [ ] **P1, asserções:**
  - `gingado.guias` contém os 3 ids de posição da Task 11 (por referência, sem instrução duplicada);
  - `rebolado` em nenhum item da Fundação e em todas as fases a partir da Construção; na Fundação, de dança, só o item opcional;
  - a área Movimento tem os atributos `gingado` e `danca`.
- [ ] **P7, pergunta da revisão:** ~~a dança fica só a partir da Construção, ou entra já na Fundação como opcional?~~ Respondida por ela em 2026-12-18: entra já, opcional.

---

### Task 13: Mobilidade avançada e o fio entre os atributos

Segue o Protocolo de área, com `area = "mobilidade"`. Roda **depois** das Tasks 4, 12 e 20 (edita as fatias delas).

**Files (G28):** `novo/src/perfil/conteudo/mobilidade.ts`, `novo/tests/perfil/conteudo/mobilidade.test.ts`; Modify: `novo/src/perfil/conteudo/treino.ts` e os arquivos de exercício do hip thrust e do supino inclinado (só `praVoces`), `novo/src/perfil/conteudo/gingado.ts` e `novo/src/perfil/conteudo/consultas.ts` (só `praVoces`), `novo/src/perfil/conteudo/atributos.ts` (troca de critério `mobilidade-n2`; G35), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (registro da troca de critério).

- **Item `core-profundo`:**
  - antes de dormir, todo dia, com nome "Core profundo" e resumo "Contrair e soltar".
  - A instrução ensina o assoalho pélvico: contrair, segurar e **soltar por completo**, com o reverse Kegel.
- **Critério (G35):** `mobilidade-n2` passa de declarado a `dias-feitos` de `core-profundo` (limiar de `HABITO`/`METAS_NIVEL`); o id fica, só `regra` e `tipo` mudam; registrar no contrato.
- **Guias** (com `titulo`):
  - `borboleta-teste`, com a medida em cm e a meta `METAS_NIVEL.mobilidadeBorboletaMaxCm`;
  - `ponte-60` (tempo de `METAS_NIVEL.mobilidadePonteS`);
  - `posicoes`: resistência e posições.
  - Os nomes visíveis são neutros.
- **O fio** ("o que isso traz pra vocês duas"):
  - vai em `praVoces` das instruções de `core-profundo`, das duas do hip thrust (máquina e barra), `rebolado`, supino inclinado e do guia de conversa de `consultas`;
  - fala de duração, intensidade, abertura de quadril, resistência, beijo e "ela primeiro".
- **Fontes (G17):** doc §4 do objetivo (fio); a memória `project_vitalidade_sexual` (o que é load-bearing pro casal mora lá; nada íntimo dela entra no repo); pesquisa recente sobre assoalho pélvico; `vitalidade-guide-seed.ts` só como referência de formato.

- [ ] **P1, asserções:**
  - `praVoces` existe em ≥ 5 instruções de ≥ 4 atributos diferentes;
  - nenhum rótulo visível da área expõe;
  - a instrução `core-profundo` cita "soltar" em `passos`;
  - `mobilidade-n2` é `calculado` com `dias-feitos` de `core-profundo`.
- [ ] **P7, pergunta da revisão:** o tom do "pra vocês duas" está certo, sem ser explícito demais pra uma tela que alguém pode ver aberta?
- [ ] **P8:** `git add` inclui todas as fatias editadas, `atributos.ts`, `fases.ts`, o teste e o contrato.

---

### Task 14: Sono — rampa do horário de deitar (conteúdo)

Segue o Protocolo de área, com `area = "sono"`. O código (`rotina/sono.ts`, `<BlocoSono>`, `hojeDaNoite`) é da **Task 14c**, que vem antes.

**Files:** `novo/src/perfil/conteudo/sono.ts`, `novo/src/perfil/index.ts` (`PERFIL.sono` dela, se a 14c não tiver posto), `novo/src/perfil/conteudo/atributos.ts` (troca de critério `sono-n*`; G35), `novo/src/perfil/conteudo/lista-areas.ts` (área Hábitos ganha o atributo `sono` e a seção `"guias"`; G5), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/sono.test.ts`, `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (registro da troca de critério).

- **Itens** (ids e dias da E2: antes de dormir, dom a qui, vésperas de dia útil; os dois ganham `alvo: { tipo: "sono" }`):
  - `pc-desligado`;
  - `luz-apagada` (a hora vem do bloco e não fica escrita no texto).
- O item `leitura` é da Task 15.
- **Critério (G35):** `sono-n*` passa a contar `luz-apagada` (`dias-feitos`, limiar de `HABITO`/`METAS_NIVEL`); o id fica, só `regra` e `tipo` mudam; registrar no contrato.
- **Fontes (G17):** objetivo, pesquisa recente sobre sono e luz (calor à noite incluso); seeds antigos só como referência de formato.
- [ ] **P1, asserções:**
  - nenhum texto de instrução de sono contém um horário literal `\d\d:\d\d` (o horário vem do bloco);
  - `PERFIL.sono.itemLuz === "luz-apagada"`;
  - os critérios `sono-n*` são `calculado` com `dias-feitos` de `luz-apagada`.
- [ ] **P7, pergunta da revisão:** a rampa vale só nas vésperas de dia útil (dom a qui), com sexta e sábado livres?

---

### Task 14c: Rampa do sono (código)

Código, antes da Task 14 (conteúdo) e da Task 22 (planejador). Testes com a `sonoRampa` do exemplo, nunca com os horários dela (G9).

**Decisão antes de implementar (G9; o controlador decide e registra no ledger, aprovação delegada):** (b) completo — itens do período antes de dormir marcados entre 00:00 e 04:00 contam pra noite anterior, por `hojeDaNoite()` (recomendado), ou o mínimo — só `semanasCumpridas` aceita a marca de D+1 antes das 04:00 como noite D. O texto abaixo descreve o (b); com o mínimo, `hojeDaNoite` some e o teste do Início e do item aberto também.

**Files:**
- Modify (contrato **primeiro**): `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (assinaturas abaixo; padrão da chave `sono:inicioRampa`; `hojeDaNoite` em "Relógio e data"); `novo/src/rotina/data.ts` (`hojeDaNoite()`), `novo/src/telas/blocos/BlocoDoAlvo.tsx` (ramo `alvo.tipo === "sono"`), o Início e o `ItemAberto` (usam `hojeDaNoite()` só pros itens do período de antes de dormir, entre 00:00 e 04:00), `novo/tests/exemplo/` (`PERFIL.sono` e `metas.sonoRampa` do exemplo, um item com `alvo: { tipo: "sono" }`)
- Create: `novo/src/rotina/sono.ts`, `novo/src/telas/blocos/BlocoSono.tsx`
- Test: `novo/tests/rotina/sono.test.ts`, `novo/tests/telas/bloco-sono.test.tsx`, `novo/tests/rotina/hoje-da-noite.test.ts`

**Interfaces:**
- Consumes: `PERFIL.metas.sonoRampa` (Task 1); a tabela `marcacoes` (item `PERFIL.sono.itemLuz`); `estado` com a chave `sono:inicioRampa` (no bloco, por `useEstadoOuCarregando`: sem hora até carregar); `agoraMs` (E2).
- Produces (puros, recebem a rampa por parâmetro):
  - `horaDeDormir(rampa: { inicio: string; alvo: string; passoMin: number }, semanasCumpridas: number): string`: cada semana cumprida adianta `passoMin` e para no `alvo`.
  - `semanasCumpridas(rampa: { diasPraAvancar: number }, inicioRampa: string, hoje: string, diasFeitos: string[]): number`: conta as semanas completas desde o início com ≥ `diasPraAvancar` dias de luz apagada marcados (as marcas já chegam pela data da noite).
  - `horaPcDesliga(hora: string, leituraMin: number): string`: `hora − leituraMin`. O PC desliga e a leitura começa.
  - `hojeDaNoite(): string` em `rotina/data.ts` (agora − 4 h, como `hojeDeMedir`).
  - **`sono:inicioRampa`:** padrão = a primeira data em que o `<BlocoSono>` abriu, gravada uma vez por `gravarEstado` se ausente.
  - `<BlocoSono hoje>`: "Hoje: PC <hora> · deitar <hora>" e a semana da rampa.

- [ ] **Step 1: Testes** (com a `sonoRampa` do exemplo; cada um com corpo, G42)

```ts
it("começa no inicio da rampa", () => expect(horaDeDormir(rampa, 0)).toBe(rampa.inicio));
it("as semanas cumpridas chegam ao alvo e não passam");
it("semana com menos de diasPraAvancar dias feitos não avança");
it("PC desliga leituraMin antes da hora de deitar");
it("luz apagada marcada às 00:30 conta pra noite anterior (hojeDaNoite) e soma na semana certa");
it("sono:inicioRampa é gravado uma vez na primeira abertura do bloco e não muda depois");
it("BlocoSono mostra 'Hoje: PC <hora> · deitar <hora>' e a semana da rampa; sem hora enquanto carrega");
```

- [ ] **Step 2: Implementar e ver passar.** Run: `npm run test:novo -- sono hoje-da-noite`, depois `npm run test:novo`.
- [ ] **Step 3: Commit** `feat(novo): rampa do sono e a noite que passa da meia-noite`. `git add` com os caminhos explícitos dos Files.

---

### Task 15: Leitura

Segue o Protocolo de área, com `area = "leitura"`.

**Files (G28):** `novo/src/perfil/conteudo/leitura.ts`, `novo/src/perfil/conteudo/lista-areas.ts` (área Hábitos ganha o atributo `leitura`), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/leitura.test.ts`.

- **Item `leitura` (E2):** antes de dormir, nos dias da E2 (dom a qui). São `SONO_RAMPA.leituraMin` min na cama, com papel ou e-reader e luz baixa.
- **Níveis:** os da E2 (`leitura-n2` dias-feitos, `leitura-n3` declarado); só o texto é revisado.
- **Fontes (G17):** objetivo e pesquisa recente sobre leitura antes de dormir; seeds só como formato.
- [ ] **P1, asserção:** a instrução usa o template com `leituraMin`.
- [ ] **P7, pergunta da revisão:** o que ela está lendo agora, pra virar o exemplo da instrução? (pra ela; sem resposta, exemplo genérico)

---

### Task 16: Desenho

Segue o Protocolo de área, com `area = "desenho"`.

**Files (G28):** `novo/src/perfil/conteudo/desenho.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/desenho.test.ts`.

- **Item `desenho` (E2):** sábado, depois do trabalho. Uma lição dos cursos do Brush Rush por semana, ligada à identidade visual do Conteúdo.
- [ ] **P7, pergunta da revisão:** sábado é o melhor dia?

---

### Task 17: RPG

Segue o Protocolo de área, com `area = "rpg"`. Depois da Task 6 (o lanche referencia o cardápio A).

**Files (G28):** `novo/src/perfil/conteudo/rpg.ts`, `novo/src/perfil/conteudo/lista-areas.ts` (área Hábitos ganha o atributo `rpg`), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/rpg.test.ts`.

- **Item `rpg-preparo` (E2):** no trabalho (os `dias` podem ir pra seg–qui). Preparação no tempo parado.
- **Guias** (com `titulo`):
  - `rpg-mesas` (as duas mesas e o lanche, que **referencia** o cardápio A da Task 6);
  - `rpg-sistemas` (N2, com a noiva; o nome dela não entra).
- **Fim de semana (P23):** se esta task mexer no A/B, a âncora `SEMANA_A_PADRAO` passa pro perfil (contrato primeiro); sem mexer, fica.
- [ ] **P7, pergunta da revisão:** o RPG é a cada 15 dias nas duas mesas? (pra ela)

---

### Task 18: Conteúdo e jogos

Segue o Protocolo de área, com `area = "conteudo"`.

**Files (G28):** `novo/src/perfil/conteudo/conteudo-area.ts` (exporta a fatia `conteudo`; o nome do arquivo evita confusão com `perfil/conteudo.ts`), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/conteudo.test.ts`.

- **Itens:**
  - `identidade-visual`: domingo, ~1 h/semana.
  - `gravar` (E2): domingo, notícias e memes.
  - `postar`: sexta.
- **Guia:** `gameplay` (N3), com `titulo`.
- [ ] **P7, pergunta da revisão:** gravar no domingo e postar na sexta continua? (pra ela)

---

### Task 19: Finanças

Segue o Protocolo de área, com `area = "financas"`.

**Files (G28):** `novo/src/perfil/conteudo/financas.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/financas.test.ts`.

- **Item `gastos` (E2):** antes de dormir, todo dia. Anotar os gastos do dia, em 2 min.
- **Guias** (com `titulo`):
  - `plano-contas` (N2: guia "Plano das contas" — listar as contas e dívidas, a de juros mais alta primeiro; o título visível nunca diz "dívida");
  - `reserva-grande` (N3: laser, consultas e, depois, cirurgia, com nome neutro "Reserva"; recebe as compras únicas que estouram a verba, como o aparador da Task 9).
- **Sem números da vida dela (G19):** renda e dívida não entram no repo, nem no conteúdo nem no teste.
- [ ] **P1, asserção (G19):** o fonte da área não contém nenhum termo de `REVISAO_PROIBIDOS` (variável de ambiente que o controlador fornece, separada por `;`; a lista nunca fica escrita no repo). Sem a variável, o teste pula essa parte e o controlador roda com ela antes do P8.
- [ ] **P7, pergunta da revisão:** onde ela anota os gastos hoje (planilha, app do banco)? (pra ela)

---

### Task 20: Consultas (preparação TH)

Segue o Protocolo de área, com `area = "consultas"`. Depois da Task 9 (`laser-rosto`).

**Files:** `novo/src/perfil/conteudo/consultas.ts`, `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/consultas.test.ts`.

- **Item `consultas-passo`:**
  - no trabalho, segunda, com nome "Telefonema" e resumo "Próximo passo das consultas";
  - a instrução é o roteiro de ligação (G19), sem nome de serviço, DDD, telefone nem cidade: "ligue pro ambulatório do hospital universitário da sua região (o número está no seu doc do objetivo)", perguntar pelo ambulatório de saúde integral da pessoa trans e, se não for lá, pra onde encaminham.
- **Guias** (com `titulo`):
  - `por-que-agora`: CFM 2.427/2025 exige ≥ 1 ano de acompanhamento com psiquiatra e endocrinologista; pra começar aos ~29 é preciso entrar até os 28; a fila do SUS é longa.
  - `seis-meses-antes`: congelar sêmen (referência de 2021, ~R$ 3 mil + ~R$ 100/mês, pedir orçamento), exames e a conversa com a noiva (`praVoces`).
  - `laser-antes`: referência ao guia `laser-rosto` da Task 9, sem cópia.
  - `o-que-confirmar`: doc §8.
- **Fontes (G17):** doc §2 (fase 3) e §8 do objetivo; pesquisa-th-saude §1, §2 e §4 e pesquisa recente.

- [ ] **P1, asserções:**
  - o nome do atributo é "Consultas";
  - nenhum rótulo visível da área expõe;
  - nenhum telefone no fonte da área (padrão genérico `/\(?\d{2}\)?\s?\d{4,5}-?\d{4}/`) e nenhum termo de `REVISAO_PROIBIDOS` (G19; sem a variável, essa parte pula e o controlador roda com ela antes do P8);
  - `por-que-agora` cita "2.427/2025".
- [ ] **P7, perguntas da revisão:**
  - ela já ligou? (pra ela)
  - "Telefonema" é neutro o bastante na tela?

---

### Task 21: Voz (conteúdo)

Segue o Protocolo de área, com `area = "voz"`. O medidor de tom é da **Task 21c**, que vem antes.

**Files:** `novo/src/perfil/conteudo/voz.ts`, `novo/src/perfil/index.ts` (`metas.vozHz` dela, se a Task 1 não tiver posto), `novo/src/perfil/conteudo/fases.ts`, `novo/src/perfil/conteudo/provisorio.ts`, `novo/tests/perfil/conteudo/voz.test.ts`.

- **Fases (G24):** nenhum item de voz na Fundação; em todas as fases a partir da Construção ([F2]).
- **Itens:**
  - `voz-aquecimento`: respiração diafragmática, trilling e sirene.
  - `voz-tom`: com `alvo: { tipo: "tom" }`, pra achar e sustentar o tom em `VOZ_HZ`.
  - `voz-leitura`: ler em voz alta no tom.
- **Guias** (com `titulo`): ressonância e conversa.
- **Fontes (G17):** objetivo e pesquisa recente sobre treino de voz; `src/data/voice-seed.ts` só como referência de formato. O "sussurro" e os "sons" antigos saem ou vão pro `praVoces`: o controlador decide na revisão.
- A faixa vem de `VOZ_HZ` por template, sem número literal no texto.
- [ ] **P1, asserções:**
  - nenhum item de voz na Fundação, e os três em todas as fases a partir da Construção;
  - `voz-tom.alvo.tipo === "tom"`;
  - o fonte não contém "165" nem "220".
- [ ] **P7, perguntas da revisão:**
  - a voz começa já como opcional ou espera a Construção? (pra ela; o padrão é [F2])
  - os exercícios íntimos antigos ficam? (pra ela)

---

### Task 21c: Medidor de tom portado (código)

Código, antes da Task 21 (conteúdo). Port do app antigo (não é conteúdo; G17 não se aplica). Usa o perfil de exemplo.

**Files:**
- Create: `novo/src/voz/pitch.ts` (cópia de `src/lib/pitch.ts`), `novo/src/voz/MedidorDeTom.tsx` (adaptado de `src/components/PitchMeter.tsx`)
- Modify: `novo/src/telas/blocos/BlocoDoAlvo.tsx` (`alvo.tipo === "tom"` → `<MedidorDeTom faixaHz={PERFIL.metas.vozHz} />`), `novo/tests/exemplo/` (`metas.vozHz` do exemplo, diferente do dela; um item com `alvo: { tipo: "tom" }`)
- Test: `novo/tests/voz/pitch.test.ts` (portado de `tests/lib/pitch.test.ts`), `novo/tests/voz/medidor.test.tsx`

**Interfaces:**
- Produces:
  - `detectPitchHz(buffer: Float32Array, sampleRate: number): number | null`;
  - `classificarTom(hz: number, faixa: readonly [number, number]): "grave" | "alvo" | "agudo"`;
  - `mediaTomHz(valores: (number | null)[]): number | null`;
  - `<MedidorDeTom faixaHz: readonly [number, number]>`.
- **Microfone no happy-dom (G41):** não existem `navigator.mediaDevices` nem `AudioContext`. No teste: `Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: vi.fn() }, configurable: true })`, `vi.stubGlobal("AudioContext", …)` com `createAnalyser`/`createMediaStreamSource`/`close`, `requestAnimationFrame` falso; restaurar tudo no `afterEach`.

- [ ] **Step 1: Testes** (cada um com corpo, G42)

```ts
// pitch.test.ts — os casos do teste antigo (200 Hz e 150 Hz com erro < 5; silêncio → null; classificação nos limites da faixa do exemplo = "alvo")
// medidor.test.tsx (getUserMedia e AudioContext mockados como na G41)
it("'Ligar microfone' pede o microfone e mostra Hz");
it("desmontar o componente para todas as faixas e fecha o AudioContext", () => { unmount(); expect(track.stop).toHaveBeenCalled(); expect(ctx.close).toHaveBeenCalled(); });
it("permissão negada (NotAllowedError) mostra 'Sem acesso ao microfone. Libere nas permissões do navegador.' e o botão volta a 'Ligar'");
it("o botão tem área ≥ 44 px e mostra 'grave', 'no alvo' ou 'agudo' em texto, não só cor");
```

- [ ] **Step 2: Ver falhar, portar, ver passar.** Run: `npm run test:novo -- voz`. O visual usa o `TEMA` novo (verde-floresta no alvo).
- [ ] **Step 3: Commit** `feat(novo): medidor de tom portado pro atributo de voz`. `git add` com os caminhos explícitos dos Files.

---

### Task 22: Lembretes — planejador puro e textos neutros

**Files:**
- Create: `novo/src/nativo/planejar.ts`, `novo/src/nativo/textos.ts`
- Modify: `novo/src/nativo/tipos.ts` (criado na Task 1 com `TIPOS_LEMBRETE`, `TipoLembrete`, `ConfigLembrete`, `ConfigLembretes`; aqui ganha o resto), `novo/src/perfil/index.ts` (`PERFIL.lembretes` dela), `novo/tests/exemplo/perfil.ts` (`PERFIL.lembretes` do exemplo, com horários próprios)
- Test: `novo/tests/nativo/planejar.test.ts`, `novo/tests/nativo/textos.test.ts` (motor, com o exemplo)

**Interfaces:**
- Consumes: `CATALOGO.treinos` (`diaSemana`, `fase`); `posicaoDaVez` e `PERFIL.posicoes` (Task 11c); `PERFIL.lembretes` (Task 1; G7); `horaDeDormir`, `horaPcDesliga` e `PERFIL.metas.sonoRampa` (Task 14c); `rotaDoItem` (E3); `TipoMedir` (E4, `medir/calendario.ts`; o `proximoMedir` chega pronto no `estado`, montado pela Task 23 com `proximaMedicao`, e o planejador não chama o calendário); o `titulo` da instrução da posição vem do catálogo.
- Produces (em `tipos.ts`; G6: o tipo `"leitura"` virou `"ler"`, porque `leitura` é item e atributo dela):

```ts
export const TIPOS_LEMBRETE = ["manha", "pausa", "treino", "pc", "ler", "medir"] as const; // Task 1
export type TipoLembrete = (typeof TIPOS_LEMBRETE)[number];
export interface ConfigLembrete { id: TipoLembrete | "geral"; ligado: boolean; hora?: string; intervaloMin?: number }
export interface ConfigLembretes { geral: boolean; porTipo: Record<TipoLembrete, { ligado: boolean; hora?: string; intervaloMin?: number }> }
export interface EstadoLembretes { faseAtual: Id; feitosHoje: ReadonlySet<Id>; treinouHoje: boolean; semanasSono: number; proximoMedir: { tipo: TipoMedir /* "pesagem" | "completo", E4 */; data: string } }
export interface Lembrete { id: number; quando: Date; titulo: string; corpo: string; rota: string; dia: string }
export const PADRAO_LEMBRETES: ConfigLembretes; // = PERFIL.lembretes.padrao
export const JANELA_DIAS = 7;
```

  - **`PERFIL.lembretes` (G7; dado dela no perfil, o motor só lê):** `{ padrao: ConfigLembretes; itens: Partial<Record<TipoLembrete, Id>>; pausa: { inicio: string; fim: string; fimPorDia?: Partial<Record<number, string>> }; horaPorDia?: Partial<Record<TipoLembrete, Partial<Record<number, string>>>> }`. Dela: `itens` = manhã → `mobilidade-quadril`, pausa → `como-sentar`, pc → `pc-desligado`, ler → `leitura`; a janela da pausa do expediente, com fim mais cedo na sexta; o treino com hora própria na sexta (`horaPorDia.treino`); a hora da manhã e a do medir no `padrao`. Os números ficam no perfil, nunca no motor nem no teste do motor.
  - `planejar(agora: Date, cfg: ConfigLembretes, estado: EstadoLembretes, c: Catalogo, p = PERFIL.lembretes): Lembrete[]`;
  - `idLembrete(tipo: TipoLembrete, dia: Date, seq: number): number`, com o esquema do antigo (tipo · aammdd · seq) e `TIPO = { manha: 1, pausa: 2, treino: 3, pc: 4, ler: 5, medir: 6 }`.
  - **Rotas:** a de cada tipo com item sai de `rotaDoItem(item)` com o item de `p.itens[tipo]` (nada de rota escrita no perfil); a do `treino` é `/treino/<id do treino do dia>` e a do `medir` é `/medir`, montadas pelo motor.
  - **"Item feito hoje não toca":** o tipo toca só se `p.itens[tipo]` não está em `estado.feitosHoje` (treino: `!estado.treinouHoje`).
  - **Pausa (G8):** de `p.pausa.inicio` a `p.pausa.fim` (ou `fimPorDia[dia]`), a cada `cfg.porTipo.pausa.intervaloMin` (mínimo 30); o corpo diz a posição da vez por `posicaoDaVez({ ...PERFIL.posicoes, intervaloMin: <o configurado> }, …)`, pra bater com a tela.
  - **PC e leitura no mesmo minuto (G7; decidir aqui e registrar no ledger):** recomendado = um lembrete só às `horaPcDesliga` (tipo `pc`, corpo "PC desligado e leitura"), e `ler` toca só se o `pc` estiver desligado na config; a outra opção é `ler` 5 min depois do `pc`. Testar a escolhida.

- [ ] **Step 1: Testes** (relógio fixo numa quarta às 05:00; ids e horários do **exemplo**, nunca os dela; cada um com corpo, G42)

```ts
it("geral desligado: nada");
it("quarta: manhã na hora do padrão, pausas a cada intervalo dentro da janela, treino na hora do padrão, PC/leitura pela rampa");
it("sexta: pausas só até fimPorDia, treino na horaPorDia da sexta, sem PC nem leitura (noite livre)");
it("sábado e domingo: sem pausa e sem treino quando o catálogo não tem treino no dia");
it("o corpo da pausa diz a posição da vez pelo título da instrução (ex.: 'Depois: <título>')");
it("item feito hoje não toca hoje, mas toca amanhã", () => { /* feitosHoje com p.itens.manha */ });
it("treinou hoje: o treino de hoje não toca");
it("rota de cada tipo com item é rotaDoItem do item; treino e medir montados pelo motor");
it("PC e leitura não tocam como duas notificações no mesmo minuto");
it("medir: toca na hora do padrão no dia de proximoMedir e todo dia depois, até medir; o corpo diz 'Em jejum, antes do café'");
it("medir: proximoMedir no passado (pendente atrasada) toca hoje, não no passado");
it("nada no passado e nada além de 7 dias");
it("ids estáveis: planejar duas vezes dá os mesmos ids; todos < 2^31");
it("intervalo de pausa 0 ou < 30 vira 30 (não trava, não estoura o seq)");
it("hora apagada (string vazia) usa o padrão");
// textos.test.ts
it("todo título e corpo possível passa no EXPOE", () => { /* gera planejar numa semana inteira + todas as posições */ });
// perfil (tests/perfil/): PERFIL.lembretes dela passa no validarPerfil (itens existentes, horas HH:MM, janela com início < fim)
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- nativo/planejar nativo/textos`.
- [ ] **Step 3: Implementar.** Port de `src/lib/lembretes/planejar.ts`. Saem água, vitamina D, backup, botões de ação, modo foco e silêncio. A ordem de saída é por `quando` e depois por `id`.
- [ ] **Step 4: Ver passar e commit** `feat(novo): planejador de lembretes puro com textos neutros`. `git add` com os caminhos explícitos dos Files.

---

### Task 23: Lembretes — tabela, web e Capacitor

**Files:**
- Create: `novo/src/dados/lembretes.ts`, `novo/src/nativo/plataforma.ts`, `novo/src/nativo/estado.ts`, `novo/src/nativo/capacitor.ts`, `novo/src/nativo/web.ts`, `novo/src/nativo/useLembretes.ts`, `novo/publico-motor/sw-lembretes.js` (pasta pública do **motor**, copiada pro `dist` pelo plugin `publicoDoMotor`; não vai em `novo/src/perfil/publico/`, que é do perfil, nem em `novo/public/`, que não existe)
- Modify: `novo/src/dados/banco.ts` (E2; acrescenta `version(5)` com `lembretes: "id"`), `novo/vite.config.ts` (`workbox.importScripts: ["sw-lembretes.js"]`), `novo/src/App.tsx` (chama `useLembretes()`; o `App` já é o `element` da rota-layout, então está dentro do router), `novo/src/medir/backup.ts` (`ROTULO_TABELA` e `LINHA_VALIDA` de `lembretes`; G6/G38), `novo/src/telas/blocos/BlocoPosicao.tsx` (passa a usar o intervalo configurado da pausa por `useConfigLembretes`, caindo em `PERFIL.posicoes.intervaloMin`; G8), `novo/tests/dados/compras.test.ts` (l.138: `db.verno` 4 → `toBeGreaterThanOrEqual(4)`; G38)
- Test: `novo/tests/nativo/dados-lembretes.test.ts`, `novo/tests/nativo/capacitor.test.ts`, `novo/tests/nativo/web.test.ts`

**Interfaces:**
- Consumes: Task 22; `db` (E2, `novo/src/dados/banco.ts`); `marcacoes`, `sessoes` e `estado` (contrato); `proximaMedicao` (E4, `medir/situacao.ts`) e `hojeDeMedir` (E2/E4, `rotina/data.ts`); `ROTULO_TABELA` e `LINHA_VALIDA` (E4, `medir/backup.ts`); `semanasCumpridas` e `hojeDaNoite` (Task 14c); `TIPOS_LEMBRETE` (Task 1); `hojeISO`, `agoraMs` (E2).
- Produces:
  - `lerConfigLembretes(): Promise<ConfigLembretes>`, que mescla a tabela sobre `PADRAO_LEMBRETES`;
  - `salvarConfigLembrete(c: ConfigLembrete): Promise<void>`;
  - `useConfigLembretes(): ConfigLembretes | undefined`;
  - `isNativo(): boolean`;
  - `carregarEstado(agora: Date): Promise<EstadoLembretes>` (o `proximoMedir` é `await proximaMedicao(hojeDeMedir())`: dia escolhido, `diaDeMedirDesde`, adiamento e pesagem pulada já vêm considerados; com o banco falhando, sem lembrete de medir naquele agendamento, nunca um palpite);
  - `CANAL_LEMBRETES = "lembretes"` e `prepararCanal(plugin?: PluginNotificacoes): Promise<void>` em `capacitor.ts`: `createChannel({ id: CANAL_LEMBRETES, name: "Lembretes", description: "Lembretes da rotina", importance: 4, visibility: <ver abaixo>, vibration: true })` (G45: `visibility: 1` mostra o texto na tela bloqueada; `0`, privado, é mais discreto. Os textos são neutros; o controlador decide e registra no ledger e no contrato, recomendação `0`) (sem `sound`: o Android usa o som padrão de notificação; idempotente; se falhar, segue sem canal próprio). A importância só vale na criação: depois o Android obedece ao que ela ajustar no canal, e o app não sobrescreve;
  - `agendarNativo(lista: Lembrete[], plugin?: PluginNotificacoes): Promise<void>`: chama `prepararCanal` antes do primeiro `schedule`, cancela os pendentes, agenda exato só com `exact_alarm === "granted"`, `channelId: CANAL_LEMBRETES`, `smallIcon: "ic_stat_treino"`, `extra: { rota }`;
  - `testarLembrete(plugin?): Promise<void>`: agenda uma notificação em `new Date(agoraMs() + 10_000)` (o `relogio.test.ts` recusa `new Date()` sem argumento) no mesmo canal, título "Teste do Treino", corpo "Se tocou, está certo." (usado pelo guia da Task 24). **G37:** usa um id reservado fora do esquema (`ID_TESTE = 999999999`), que o cancelamento do `agendarNativo` preserva: um reagendar (debounce de 2 s, `appStateChange`) dentro dos 10 s não some com o teste;
  - `estadoPermissao(p?)` e `ativarLembretes(p?)`, em port de `permissao.ts`, devolvendo `"ok" | "sem-notificacao" | "sem-alarme-exato"`;
  - `dispararWeb(lista: Lembrete[], agora: Date, jaDisparados: Set<number>, reg: Pick<ServiceWorkerRegistration, "showNotification"> | null): number[]`: dispara o que venceu no último minuto e devolve os ids disparados;
  - `reagendarLembretes(): Promise<void>` em `novo/src/nativo/useLembretes.ts`: monta `agora = new Date(agoraMs())`, lê `lerConfigLembretes()` e `carregarEstado(agora)`, chama `planejar(...)` e `agendarNativo(...)`; fora do nativo não faz nada. É o que o `useLembretes` chama e o que a E7 chama depois de cancelar as notificações do app antigo;
  - `useLembretes(): void`:
    - no nativo, chama `reagendarLembretes()` ao abrir, ao voltar (`appStateChange`) e quando a configuração, as marcações, as medições/fotos ou o `estado` mudam (medir, adiar, pular a pesagem ou trocar o dia de medir tira ou move o lembrete de medir), com debounce de 2 s; ouve `localNotificationActionPerformed` → `navigate(extra.rota)`;
    - **G46:** `useLembretes` mora no layout e não roda em `/medir` (fora da casca). O controlador decide e registra: aceitar (o reagendar acontece ao voltar pro app) ou chamar `reagendarLembretes()` na conclusão de `/medir` (recomendado, uma linha, com teste);
    - na web, um tick de 60 s só com a permissão `granted` e o geral ligado.

- [ ] **Step 1: Testes**

```ts
it("tabela vazia: lerConfigLembretes devolve PADRAO_LEMBRETES");
it("salvar 'pausa' com intervalo 60 muda só a pausa");
it("agendarNativo cancela pendentes antes de agendar e não usa exato sem permissão", ...); // plugin falso, como no teste antigo
it("agendarNativo com lista vazia só cancela");
it("carregarEstado: adiada, proximoMedir.data é a do adiamento; pesagem pulada, é a próxima medição; às 03:00 o dia de medir ainda é o anterior (hojeDeMedir)");
it("lembretes vão e voltam no backup sem deixadas, com o rótulo 'Lembretes'");
it("agendarNativo cria o canal 'lembretes' (importance 4) antes do schedule, e todo lembrete leva channelId 'lembretes'");
it("createChannel falhando não impede o agendamento");
it("testarLembrete agenda uma notificação em 10 s no canal 'lembretes' com texto que passa no EXPOE");
it("reagendarLembretes fora do nativo não chama o plugin");
it("dispararWeb usa reg.showNotification, nunca new Notification", () => { /* window.Notification lança se construída */ });
it("dispararWeb não repete id já disparado e ignora vencidos há mais de 60 s");
it("dispararWeb sem registration não lança e devolve []");
it("sw-lembretes.js trata notificationclick abrindo/focando data.rota sob self.registration.scope (nunca base fixa; G36)", () => { /* lê o arquivo e confere addEventListener("notificationclick"), clients.openWindow e registration.scope, sem "/Treino-TF/" escrito */ });
it("o teste agendado (ID_TESTE) sobrevive a um agendarNativo logo depois (G37)");
it("LINHA_VALIDA de lembretes aceita 'geral' e todo TIPOS_LEMBRETE importado, recusa outro id (G6)");
it("BlocoPosicao usa o intervalo configurado da pausa e cai no do perfil sem config (G8)");
```

- [ ] **Step 2: Ver falhar.** Run: `npm run test:novo -- nativo`.
- [ ] **Step 3: Implementar.**
  - A tabela `lembretes` ganha, em `novo/src/medir/backup.ts`, o rótulo "Lembretes" em `ROTULO_TABELA` e a forma em `LINHA_VALIDA` (ver "Ajuste pós-E4"); o backup já a inclui por percorrer `db.tables`, mas sem a forma a linha entra sem conferência e com a forma errada fica fora do arquivo. A forma usa `id === "geral" || TIPOS_LEMBRETE.includes(id)`, com a lista **importada** de `nativo/tipos.ts`, nunca escrita de novo (G6).
  - O `sw-lembretes.js` monta a URL a partir de `self.registration.scope` + `data.rota` (G36: a E7 muda a base pra `/Treino-TF/`).
  - Os adaptadores são port de `src/lib/lembretes/agendar.ts`, `permissao.ts` e `useLembretes.ts` e de `src/lib/plataforma.ts`.
  - O `showNotification` leva `{ body, icon: BASE_URL + "icons/icone-192.png", tag: String(id), data: { rota } }`.
  - O APK só recebe o app novo na E7. Até lá, o caminho nativo é coberto pelos testes com plugin falso.
  - `PluginNotificacoes` ganha `createChannel` (já existe no `@capacitor/local-notifications` 8.3.1 que está no APK v2).

**Decisão: notificação que não passa batido no silencioso** (pedido dela, 2026-12-16: "só o app toca, o resto do celular não"). Conferido no código do plugin instalado (`node_modules/@capacitor/local-notifications`, 8.3.1) e no comportamento do Android:
- **O que dá, sem APK novo:**
  - canal próprio `lembretes` com importância alta (4: aparece por cima da tela, com som e vibração), criado pelo `createChannel` do plugin que já está no APK v2;
  - a exceção do "Não perturbe" do Android: ela põe o Treino (ou o canal "Lembretes") como app permitido. Com o Não perturbe ligado, o resto do celular fica quieto e o Treino toca. **É esse o caminho suportado pro "só o app toca".** Quem liga a exceção é ela, nas configurações do Android: um app comum não se põe de exceção sozinho (`setBypassDnd` só vale com a permissão especial de política do Não perturbe e código nativo, e o plugin não expõe isso). Por isso o guia da Task 24.
- **O que não dá:**
  - notificação comum tocar com o celular no **silencioso ou no vibrar**. O Android cala o volume de notificação nesses modos, pra todo app. O canal criado pelo plugin usa áudio de notificação (`USAGE_NOTIFICATION`, em `NotificationChannelManager.kt`), então segue a mesma regra. Por isso o guia ensina a deixar o celular no modo Som e usar o Não perturbe no lugar do silencioso;
  - **lembrete como alarme** (som pelo volume de alarme, que toca no silencioso): o plugin não cria canal com áudio de alarme pela API. O único ponto em que ele usa áudio de alarme é o canal `default`, e só se `LocalNotifications.sound` apontar pra um arquivo em `res/raw` no `capacitor.config`. Isso é recurso nativo (APK novo), só vale quando o canal nasce (o `default` já existe no celular dela, criado sem som; o Android não muda o som de um canal existente, e apagar e recriar com o mesmo id devolve as configurações antigas), e tocar no silencioso por esse caminho não é documentado e varia por marca. Alarme de verdade (`setAlarmClock`, tela cheia) exige plugin novo ou código nativo, e a permissão de tela cheia no Android 14+ é restrita a despertador e chamada;
  - **som próprio** no canal: precisa de arquivo em `res/raw`, recurso nativo, APK novo.
- **Decisão:** canal `lembretes` + guia do Não perturbe. **`NATIVE_VERSION` continua `2`**, sem plugin nem permissão nova (o teste `nativo-sem-mudanca` da E7 segue valendo). Se, usando, ela achar que o Não perturbe não resolve, o próximo passo é o alarme de verdade para treino e medir: plugin ou código nativo novo, `NATIVE_VERSION` 3, e ela reinstala o APK. Isso volta pra ela como pergunta; não entra nesta reforma.
- [ ] **Step 4: Ver passar e construir.** Run: `npm run test:novo && npm run build:novo`. Esperado: PASS, `dist/novo/sw-lembretes.js` existe e é igual byte a byte a `novo/publico-motor/sw-lembretes.js` (`cmp`), e `dist/novo/sw.js` contém `importScripts("sw-lembretes.js")`.
- [ ] **Step 5: Commit** `feat(novo): lembretes na web (service worker) e no Capacitor, com tabela de configuração`. `git add` com os caminhos explícitos dos Files (inclusive `novo/publico-motor/sw-lembretes.js`).

---

### Task 24: Lembretes em `/ajustes`

**Files:**
- Create: `novo/src/telas/ajustes/SecaoLembretes.tsx`, `novo/src/perfil/conteudo/ajustes.ts` (a instrução `i-nao-perturbe`; é a fatia `FATIAS.ajustes`, que a Task 2 criou vazia; G28), `novo/tests/perfil/conteudo/ajustes.test.ts`
- Modify: `novo/src/telas/Ajustes.tsx` (E4), pra incluir `<SecaoLembretes />` entre `<SecaoSons />` e `<SecaoBackup />` (a seção usa `<Secao titulo="Lembretes">` e `segmento` de `novo/src/telas/ajustes/Secao.tsx`); `novo/src/perfil/conteudo/index.ts` (troca o `{}` de `ajustes`); `novo/src/perfil/index.ts` (`PERFIL.instrucoesDeTela.naoPerturbe` dela, `"i-nao-perturbe"`; conta como uso na regra de órfã do `validarPerfil`, da Task 1; o id não fica escrito no motor); `novo/tests/exemplo/` (o `instrucoesDeTela` do exemplo)
- Test: `novo/tests/telas/secao-lembretes.test.tsx`
- **Revisão (G43):** o guia `i-nao-perturbe` é conteúdo: gerar `revisao/ajustes.md` pelo P6 do Protocolo (`area = "ajustes"`) e passar pela revisão do controlador (P7) antes do commit.

**Interfaces:** Consumes `useConfigLembretes`, `salvarConfigLembrete`, `estadoPermissao`, `ativarLembretes`, `isNativo`, `testarLembrete` (Task 23); `<Folha>`, `<InstrucaoCompleta>` (E2).

- **O que a seção mostra:**
  - **Chave geral:** "Lembretes".
  - **Sem permissão:**
    - botão "Permitir notificações";
    - no nativo sem alarme exato, botão "Permitir horário exato", com o texto "Sem isso o Android atrasa ou junta os lembretes."
  - **Uma linha por tipo**, com chave e hora (`<input type="time">`):
    - Manhã;
    - Pausas, com o intervalo em minutos, de 30 a 120;
    - Treino;
    - Medidas.
  - **PC e Leitura** (tipos `pc` e `ler`, como a Task 22 decidiu): chave liga/desliga e a hora da rampa só pra leitura, com "segue a rampa do sono".
  - **No nativo:** o link "Fazer só o Treino tocar com o celular quieto", que abre a `<Folha>` com `<InstrucaoCompleta>` da instrução `i-nao-perturbe`, e o botão "Testar em 10 s" (`testarLembrete`).
  - **Na web:** a nota "No navegador, os lembretes só tocam com o app aberto."
  - **Controles:** Toque e chaves com área ≥ 44 px. Salvar acontece ao mudar e confirma com o toast do E1.

**Guia `i-nao-perturbe`** (os 8 campos; franco, sem prometer o que o Android não faz):
- **Pra que serve:** "Deixar o celular quieto pra tudo, menos pros lembretes do Treino. O Android não deixa nenhum app tocar com o celular no silencioso ou no vibrar. O jeito que ele oferece é o Não perturbe com o Treino de exceção."
- **Quanto:** "Uma vez só, uns 3 minutos. Depois, quando quiser silêncio, ligue o Não perturbe no lugar do silencioso."
- **Ajuste do aparelho:** "Os nomes mudam de marca pra marca. Se não achar um item, toque na lupa das Configurações e busque 'Não perturbe' ou 'Exceções'."
- **Passo a passo:**
  1. "Toque em 'Permitir notificações' aqui em Ajustes, se ainda não permitiu."
  2. "Abra as Configurações do celular e busque 'Não perturbe' na lupa."
  3. "Entre em 'Apps' (em alguns celulares, 'Exceções' e depois 'Apps')."
  4. "Toque em 'Adicionar apps' e escolha 'Treino'."
  5. "Se o celular perguntar quais notificações, deixe 'Lembretes' ligado."
  6. "Volte e deixe o celular no modo Som, não no vibrar nem no silencioso."
  7. "Suba o volume de notificação até um nível que você escute."
  8. "Quando quiser silêncio, ligue o Não perturbe pelo painel de cima da tela."
- **Pra render mais:** "Em 'Programações' do Não perturbe, faça ele ligar sozinho nos horários de silêncio (trabalho, noite). Assim você não esquece de trocar."
- **Como saber se está certo:** "Ligue o Não perturbe e toque em 'Testar em 10 s' aqui em Ajustes. A notificação de teste tem que tocar. Uma mensagem de outro app, não."
- **Erros comuns:** "Celular no vibrar ou no silencioso: aí nem o Treino toca."; "Volume de notificação no zero."; "Liberar só chamadas e esquecer de adicionar o app."; "Economia de bateria fechando o Treino: o lembrete atrasa. Deixe o Treino sem restrição de bateria."
- **Como adaptar:** mais fácil: "Se o seu Android não tiver exceção por app, deixe o celular no modo Som com o volume de toque baixo; o canal Lembretes já é de prioridade alta."; mais difícil: "No Android 15, crie um Modo só pro trabalho, com o Treino de exceção e horário programado."

- [ ] **Step 1: Testes**

```ts
it("desligar 'Pausas' salva ligado:false e o toast permite desfazer");
it("intervalo 10 é corrigido para 30 ao sair do campo");
it("na web mostra a nota de app aberto; no nativo, não");
it("sem permissão mostra 'Permitir notificações' e tocar chama ativarLembretes");
it("PC e Leitura não têm campo de hora editável");
it("todos os rótulos da seção passam no EXPOE");
it("no nativo, o link do guia abre a folha com os 8 campos de i-nao-perturbe; na web o link não aparece");
it("'Testar em 10 s' chama testarLembrete");
it("i-nao-perturbe não é acusada como instrução órfã");
// e `novo/tests/telas/polimento-e4.test.tsx` (/ajustes: discrição, min-h-toque, z- da escada) continua verde com a seção nova
```

- [ ] **Step 2: Ver falhar, implementar, ver passar.** Run: `npm run test:novo -- secao-lembretes`, depois `npm run test:novo`.
- [ ] **Step 3: Revisão do controlador** do `i-nao-perturbe` (G43), pelo P6/P7 do Protocolo de área.
- [ ] **Step 4: Commit** `feat(novo): lembretes configuráveis em Ajustes`, com a linha `Revisado pelo controlador em AAAA-MM-DD (aprovação delegada por ela).` pelo guia. `git add` com os caminhos explícitos dos Files.

---

### Task 25: Validação final do catálogo real

**Files:**
- Modify: `novo/tests/perfil/catalogo-real.test.ts`, `novo/src/perfil/conteudo/index.ts` (remove a fatia `provisorio`), `novo/src/perfil/conteudo/fases.ts` (para de importar o provisório)
- Delete: `novo/src/perfil/conteudo/provisorio.ts` (G5: `AREAS` e `MURAIS` já moram em `lista-areas.ts` desde a Task 2, então nada da Lista some junto)
- Test: o mesmo arquivo

- [ ] **Step 1: Testes** (cada um com corpo, G42; sem repetir guarda que já existe, G30)

```ts
it("o perfil real passa validarPerfil com todas as exigências", () => expect(validarPerfil(PERFIL)).toEqual([]));
it("toda fase tem os seus treinos e só os seus itens treino-*; Adaptação, Forma e Manutenção com revisarAoChegar");
it("não sobrou fatia provisória", () => expect(Object.keys(FATIAS)).not.toContain("provisorio"));
it("toda fase tem item nos 4 períodos de seg a qui");
it("todo atributo ativo da Fundação tem ≥ 1 item ou ≥ 1 guia");
it("todo guia e toda posição têm titulo (abrem em /guia/:id)");
it("toda instrução com vídeo tem conferidoPor 'ela' e conferidoEm ≤ hoje"); // na E6 nenhuma tem: guarda pra rodada de vídeo
it("nenhum rótulo visível de todo o catálogo expõe (varredura independente do validar)");
// a guarda "nenhum número-alvo literal" já existe neste arquivo: só passa a ler com recursão se alguma fatia virou subpasta
it("nenhum dado pessoal no conteúdo (G19)", () => {
  /* varre perfil/conteudo (recursivo) com uma lista mínima NÃO pessoal que roda sempre, inclusive no CI:
     o padrão de telefone /\(?\d{2}\)?\s?\d{4,5}-?\d{4}/;
     mais REVISAO_PROIBIDOS (variável de ambiente, separada por ;) quando existir — o controlador roda com ela antes do commit */
});
it("o fim de semana A e B e a sexta livre aparecem no Início na data certa", () => { /* itensDoDia sábado A × sábado B × sexta */ });
```

- [ ] **Step 2: Rodar.** Run: `npm run test:novo`. Esperado: PASS. Cada falha é corrigida na fatia da área. **Mudança de texto visível volta pra revisão do controlador** (P6/P7 da área; G18).
- [ ] **Step 3: Rodar com a lista privada.** O controlador roda `$env:REVISAO_PROIBIDOS='<lista dele>'; npm run test:novo -- catalogo-real; Remove-Item Env:REVISAO_PROIBIDOS`. Esperado: PASS.
- [ ] **Step 4: Construir.** Run: `npm run build:novo`. Esperado: build ok.
- [ ] **Step 5: Commit** `test(novo): catálogo real completo e validado, sem conteúdo provisório`. `git add` com os caminhos explícitos dos Files (inclusive o apagado).

---

### Task 26: Polimento forte (obrigatória)

**Files:** os componentes desta entrega (`novo/src/telas/blocos/*`, `novo/src/voz/MedidorDeTom.tsx`, `novo/src/telas/ajustes/SecaoLembretes.tsx`, `novo/src/telas/ItemAberto.tsx`, `novo/src/telas/TelaGuia.tsx`), `novo/src/telas/lista/TreinoDoDia.tsx` (vão das alternativas, Ajuste pós-E5), mais o que a verificação apontar; se o bundle passar do limite, `novo/src/perfil/conteudo.ts`/`novo/src/catalogo/index.ts` (import dinâmico) ou `novo/vite.config.ts` (`workbox.maximumFileSizeToCacheInBytes`).

- [ ] **Step 1: Bundle × precache do service worker (G44).** Run: `npm run build:novo`, depois meça `dist/novo/assets/index-*.js` (antes da E6: 737 KB) e confira a saída do build e o `dist/novo/sw.js`: todo `.js` do app tem de estar no precache. Acima de 2 MiB o workbox **não precacheia** o arquivo (só avisa) e o app quebra offline. Limite de trabalho: **1,8 MiB**.
  - Se passar: carregar o conteúdo pesado (instruções, guias, cardápios) por `import()` atrás da corrente do `main.tsx` (com teto, como `iniciarSomNoMaximo`), em chunk próprio que também entra no precache; **ou** subir `workbox.maximumFileSizeToCacheInBytes` com a justificativa no commit e no contrato (tamanho medido, por que o import dinâmico não compensa).
  - Conferir que `catalogo/revisao.ts` não entrou no bundle (só os testes o importam).
  - Teste: o build lista o(s) chunk(s) do app no manifesto de precache do `sw.js` (o offline não pode quebrar).
- [ ] **Step 2: Verificação visual.** Run: `npm run dev:novo` e abra em **360×740** e **320×640** com a skill `run`. Repita **com animação** e **com movimento reduzido** (`prefers-reduced-motion: reduce` emulado). Confira cada ponto:
  1. **Item aberto com a instrução mais longa** (o hip thrust; G18, sem vídeo na E6): nada estoura na horizontal, "Marcar como feito" fica fixo e visível e "Pra render mais" tem o destaque verde-floresta (barra interna da E1, nunca borda lateral).
  2. **`BlocoRefeicao`:**
     - a tabela de "na panela" e "no prato" cabe em 320 px sem rolagem horizontal; em 320 vira lista empilhada;
     - os números ficam alinhados (`tabular-nums`);
     - a sexta mostra "Noite livre".
  3. **`BlocoPosicao`, `BlocoSono` e `/guia/:id`:** respondem no primeiro toque, o link da posição abre o guia e o guia tem `h1` e voltar.
  4. **Medidor de tom:**
     - o botão responde no primeiro toque;
     - o Hz não "pula" a largura (largura fixa);
     - sair da tela desliga o microfone (o indicador do navegador some).
  5. **Ajustes, seção Lembretes:** as chaves com ≥ 44 px, o `input time` usável no celular, o toast que não cobre a barra de abas e a folha do guia do Não perturbe legível em 320×640 (passos numerados, sem rolagem lateral).
  6. **Lembrete web real (G23):** `npm run build:novo` e `npx vite preview --config novo/vite.config.ts --port 4173`, com `adb reverse tcp:4173 tcp:4173` e o Chrome do Android abrindo `http://localhost:4173/Treino-TF/novo/` (localhost é contexto seguro; HTTP pelo IP da rede não é, e o dev não registra o service worker):
     - permitir;
     - pôr a hora da manhã pra daqui a 2 min;
     - a notificação chega com o texto neutro;
     - tocar abre o item da manhã.
     Sem adb, este ponto vai pra E7 (registrar no ledger); **nunca** publicar pra testar sem perguntar a ela.
  7. **Busca da Lista (E5) com termos sensíveis:** "sêmen", "TH", "intimate" e "lingerie" só mostram rótulos neutros, sem trecho do texto da instrução; os guias aparecem só pelo título.
  8. **Desfazer em toda marcação nova** (itens de comida, pausa, sono): no Início, toast ~5 s; no item aberto, o botão vira "Desfazer" (E1, sem toast); o desmarcar direto funciona; fechar o período pelo item aberto mostra a comemoração curta (E2).
  9. **Treino do dia na Lista:** as alternativas sem o vão de ~24 px, com a área de toque de 44 px mantida (Ajuste pós-E5).
- [ ] **Step 3: Corrigir o que falhou,** com teste quando o defeito for de lógica. Run: `npm run test:novo && npm run build:novo`. Esperado: PASS e build ok.
- [ ] **Step 4: Commit** `polish(novo): entrega 6 conferida em 360 e 320, com animação e movimento reduzido`. A mensagem lista o tamanho do bundle, os 9 pontos conferidos e o que foi corrigido. `git add` com os caminhos explícitos.

---

## Depois desta entrega

- **Regra de processo do contrato:** revisar o que foi construído contra o contrato e o plano da E7, atualizar os dois, registrar no "Registro de mudanças" e mostrar a entrega pra ela, **junto da lista única de perguntas "pra ela"** do ledger (G18) e das revisões em `Desktop\revisao\`.
- **Pra ela registrar no objetivo:** a mudança do "sem whey, sem iogurte" (OBJETIVO §9) e o teto de 2.200 kcal; o doc é dela.
- **Publicar a prévia é `git push origin main`:** perguntar antes. **Antes de qualquer push da branch (G19):** perguntar a ela se reescreve o histórico da `feat/app-novo`, porque commits antigos (ainda não publicados) têm dados pessoais no texto do plano.
- **Vídeos:** rodada própria, pelo "Processo de vídeo".
- **Pendências pra E7:**
  - o APK passa a receber o app novo, e os lembretes nativos começam a tocar, no canal `lembretes`;
  - no celular dela, seguir o guia do Não perturbe junto com ela e conferir com "Testar em 10 s" (E7 Task 7, Step 6);
  - conferir no aparelho a permissão de alarme exato e de microfone.

---

Consolidado no contrato em 2026-12-16.
