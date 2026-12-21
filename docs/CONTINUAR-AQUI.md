# Continuar aqui

**Última atualização:** 2026-12-21

> **Leia primeiro `docs/OBJETIVO.md`** — o norte (Chun-Li macia), os tetos, as fases e o roteiro da fase 2. Este arquivo é o estado do trabalho; aquele é para onde ele vai.
**Para retomar, basta dizer:** *"Lê `docs/CONTINUAR-AQUI.md` e continua a reforma."*

Este arquivo existe para que nenhuma sessão comece do zero. Ele carrega o estado,
as decisões já tomadas e as regras que não podem ser reinventadas.

---

## 0. App novo (`novo/`, branch `feat/app-novo`) — estado em 2026-12-21

O trabalho atual é o **app refeito do zero** em `novo/`. Nada dele está publicado: o `main` continua com o app antigo (a seção 1 abaixo é o histórico do app antigo).
Há também um arquivo de passagem **privado** fora do repositório (na Área de Trabalho dela), com as decisões pessoais; este aqui só tem o que pode ser público.

- **Spec:** `docs/superpowers/specs/2026-12-16-app-novo-design.md` · **Contrato entre entregas:** `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` (vinculante; muda primeiro quando um plano precisa mudar algo).
- **Entregas:** E1 fundação ✅ · E2 Início/níveis/comemorações/cronômetro ✅ · E3 treino ✅ (+ correção pelo objetivo: sem puxada vertical, remadas de escápula, extensão lombar, adutora, abdutora 3×/semana, guardas do objetivo em `metas.ts`/`evitar.ts`) · **Perfil** ✅ (motor separado do conteúdo dela; spec `2026-12-17-perfil-separado-design.md`, plano `2026-12-17-app-novo-entrega-perfil.md`) · **E4** progresso/medir ✅ (dia de medir trava o app, fotos, backup cifrado em .txt, /ajustes) · **E5** lista/compras ✅ (`bc72edc..05fe39a`: busca, camadas por área, fase e dia, receitas, produtos, mural com imagens no aparelho, compras da semana derivadas do cardápio com a verba de cuidado e estilo; cardápio ainda provisório) · **E6** conteúdo de todas as fases ✅ (`19b3581..58bf5fd`: conteúdo novo pelo objetivo em todas as áreas, guias com tela, lembretes na web e no APK, rampa do sono, medidor de tom, catálogo real validado, polimento com capturas fora do repo; revisão dela aplicada em `019ffa3..bfc40ac`: sessão completa com aquecimento e alongamento em pé, peito leve na Fundação, Dança só da Construção, D3 semanal no domingo, preparo do domingo dentro da regra dos 3 dias, passo de calibrar o peso pronto, pausa+água num aviso e nada às 06:00 no fim de semana, academias `academia-1`/`academia-2` com banco v6) · Privacidade: cidade/idade/renda tiradas dos arquivos em `a944fb8` (histórico não reescrito, decisão dela) · **E7 troca — próxima** (publicar só por squash).
- **Correção pelo objetivo (2026-12-21, `21b5f71..HEAD`, publicada por squash no `main`):** começou pela pele do corpo, que tinha ficado de fora (protetor e hidratante de corpo, pele uniforme no corpo todo). O registro do objetivo foi conferido de novo com ela e corrigido (`docs/OBJETIVO.md`; norte de corpo: "Laura"). Cinco lotes: (1) voz já na Fundação, flexibilidade mínima agora e metas da Construção em diante, lado esquerdo primeiro, pele do corpo, pelos no misto até o laser, caspa; (2) verbas: cuidado R$ 200 no N1 da Pele e R$ 250 do N2, estilo com verba própria de R$ 200; estilo com dourado como padrão e o teste da janela só confirmando, discrição em casa, perfume de dia (só ao sair) e da noite; Finanças com reserva de emergência → morar junto → itens grandes; "Não quero" e fila nas compras; (3) subir de nível com aviso e aceite, um por vez, e pergunta se quer voltar quando o critério deixa de valer (banco v7); (4) lanche no carro, trilha Arte e jogos, planejamento familiar, café de fim de semana, teto de 30 min da noite; (5) listas de troca. Rodada final: primeira compra de cuidado em fila mês a mês dentro da verba (`perfil/conteudo/compra-cuidado.ts`), card da Lista com a mesma fila, "Não quero" sem esconder a reposição, títulos neutros, dança no quarto com fone, pole dance como horizonte, tornozelo na mobilidade, "Hoje só o essencial", canal neutro. Ajustes dela depois da rodada final: o aparador sai da fila e entra na 1ª semana (compra única; o 1º mês passa da verba uma vez só, de propósito); o canal mostra rosto e voz (sai o avatar; fundo neutro, nada de localização); o mês de 5 segundas-feiras com reposição dobrada fica como está. Relatórios em `.superpowers/sdd/correcao-objetivo-2026-12-21/`. As decisões dela estão no arquivo privado da Área de Trabalho (não copiar pro repo).
- **Organização:** tudo dela em `novo/src/perfil/` (lido só por `@perfil`; marca lida no build por `perfil/marca.ts`); o motor não cita nada dela (teste de fronteira em `novo/tests/perfil/fronteira.test.ts`); perfil de exemplo inventado em `novo/tests/exemplo/` prova que o motor é copiável; pasta pública do motor em `novo/publico-motor/`.
- **Verificação (2026-12-18, `58bf5fd`):** `npm run test:novo` 2231 + 2 pulados (com a guarda de dado pessoal ligada) · com `PUBLICAR=1`, 2221 + 14 pulados · `npm test` 1965/1965 · `npm run build` e `npm run build:novo` ok (precache de 18 entradas, 1039 KiB; os dois `tsc` dentro) · `build.test` com `EXIGIR_BUILD` 6/6.
- **Processo:** cada entrega com `superpowers:subagent-driven-development` (pre-flight do plano, revisor por tarefa, revisão final, verificação completa, revisão das decisões atualizando contrato e planos seguintes). Conteúdo sempre a partir do `docs/OBJETIVO.md`.
- **Regras:** push só perguntando a ela; repositório público (nada pessoal); números-alvo só em `novo/src/perfil/objetivo/metas.ts`; rosa nunca; nunca sugerir comer menos; `git add` com caminhos explícitos.

---

## 1. Onde estamos

**Reforma Chun-Li macia (2026-09-23).** Ela recomeçou do zero (desde maio só caminhava de vez
em quando) e o objetivo ficou preciso — ver `docs/OBJETIVO.md`.
Spec: `docs/superpowers/specs/2026-09-23-chun-li-macia-design.md`.

| Entrega | Conteúdo | Estado |
|---|---|---|
| 1 | treino da fase 1 reescrito, 9 exercícios, cardápio 2.200, creatina, caminhada fds | ✅ no ar (`1a40bc6`) |
| 2 | partida automática pela 1ª medição, fases (com fase 3), horizontes com tetos/BBL/implante, marcos pelas fases, advisor pela cintura 84 | ✅ no ar (`f90f351`), 985 testes |
| Auditoria | achados de 2026-09-23 (seção 9) | ✅ tudo menos a fase 2 — plano `docs/superpowers/plans/2026-09-23-auditoria.md` |
| APK Android | Capacitor, lembretes agendados no Android (tocam com o app fechado), atualização automática do conteúdo, backup completo pra migração | ✅ na main (`c0b44a4`, 2026-10-01), release `apk-v1`; **falta ela migrar no celular** (`docs/APK.md`) e confirmar câmera e lembrete com o app fechado no Poco |
| A · Treinador | modo das caminhadas (gasto, projeção, comer fora, Hoje), card Seu ritmo (a cintura decide, nunca cortar comida), revisão de domingo | spec `docs/superpowers/specs/2026-10-01-treinador-design.md` · plano `docs/superpowers/plans/2026-10-01-treinador.md` |
| B · Apresentação no Hoje | item Postura 20:15 (andar → 8 → gingado depois de 14 práticas), dica de sentar em cada micro-pausa, sentar/andar reescritos e 8 com o quadril novos (MOVEMENT_VERSION 13) | spec `docs/superpowers/specs/2026-10-02-apresentacao-no-hoje-design.md` · plano `docs/superpowers/plans/2026-10-02-apresentacao-no-hoje.md` |
| C · Hora da Smartfit | búlgaro (no lugar do goblet na variação), lado fraco primeiro, "não tem mais peso aqui" + táticas no teto, aviso da Smartfit quando hip thrust/leg press/abdutora/búlgaro estão no teto | spec `docs/superpowers/specs/2026-10-02-hora-da-smartfit-design.md` · plano `docs/superpowers/plans/2026-10-02-hora-da-smartfit.md` |
| D · Nativo | botões Feito/Bebi 200 ml/Deitei nos lembretes (com dedupe ao reabrir), lembrete e aviso de backup a cada 15 dias; NATIVE_VERSION continua 1 | spec `docs/superpowers/specs/2026-10-02-nativo-design.md` · plano `docs/superpowers/plans/2026-10-02-nativo.md` |
| E · Navegação + dívidas | 4 abas (Hoje · Progresso · Guia · Vitalidade) sem mudar rota, aba acesa por abaDaRota; zona 2 pelo modo; TREINOS_POR_SEMANA no objetivo; lista antiga de presença removida | spec `docs/superpowers/specs/2026-10-02-navegacao-e-dividas-design.md` · plano `docs/superpowers/plans/2026-10-02-navegacao-e-dividas.md` |
| F · Smartfit | catálogo da Smart Fit (EXERCISE_SEED_VERSION 17); todos os ciclos reescritos com `substitutoId` por item e regra " cada" nos unilaterais (TEMPLATE_SEED_VERSION 18); migração única que recomeça na Entrada (`SMARTFIT_MIGRATION`, roda de novo ao restaurar backup antigo); teto do prédio e card "Hora da Smartfit" removidos (lado fraco ficou, em `src/lib/lado-fraco.ts`); "Ocupado" / "Não tem aqui" / "Voltar pro …" na sessão + lista de desfazer em Configurações (setting `aparelhosAusentes`); rotina de dia útil nova (lanche 15:30, caminhada 16:00, treino 17:00, cães 18:45, jantar 20:00, skincare 20:30, postura 20:45; variante esteira; LEMBRETES_MIGRACAO 2); formato estruturado de execução (`ExecucaoBlocos`) em todos os exercícios, substitutos, alongamentos e assoalho (MOVEMENT_VERSION 14) | spec `docs/superpowers/specs/2026-11-09-smartfit-troca-design.md` · plano `docs/superpowers/plans/2026-11-09-smartfit-troca.md` · ✅ no ar (2026-11-09) |
| G · Visual e progressão | paleta A clara (texto 2 `#7d5f5d`), card que balança, caixinha com +1, barra que enche; ícone/splash/barra de status claros (`NATIVE_VERSION` 2: **ela reinstala o APK uma vez**); sequência de dias úteis; placas de vitória, queda e desbloqueio; níveis no Hoje e nos lembretes; Conquistas no Progresso; Seu tempo e Diário fora do Hoje | spec `docs/superpowers/specs/2026-11-09-visual-e-progressao-design.md` · plano `docs/superpowers/plans/2026-11-09-visual-e-progressao.md` · ✅ no ar (`af8505d`, 2026-11-10); APK compilou no CI |
| H · Produtos pro clima | kit de custo-benefício pro clima (pesquisa web 2026-11-09/10): kit caro antigo sai (`PRODUCT_SEED_VERSION` 2, só o que ela não mexeu nem comprou), Bepantol/Kelo-Cote fora das costas, adapaleno ter/sex nas costas, protetor de novo às 15h30, aparador no lugar da lâmina (`ROUTINE_SEED_VERSION` 4); seção de clima quente no guia de cabelo (gel forte por último, antirresíduo mensal, boné, teste da água antes de filtro). Meta de água já era 3000 ml. Hipótese de acantose levantada uma vez com ela — decisão dela | ✅ no ar (`b9f28d8`, 2026-11-10) |
| I · Cardápio pelo objetivo | 2.200 mantidas (decisão dela); proteína 211 → ~193 (objetivo pede 150-160), lanche pré-treino ~510 kcal com melancia, café com menos carboidrato; 2 opções por refeição (jantar 3) com `dias` — o Hoje e a receita abrem na opção do dia (`variantDoDia`), a lista de compras conta a semana montada; patinho seg/qua/sex (dias de perna), sardinha DE LATA ter/qui (sempre enlatada, decisão dela), acerola no almoço; atum e omelete viraram troca livre (atum ≤2-3x/sem); roteiro de domingo reescrito (79 min); `MEAL_PLAN_VERSION` 17 | ✅ no ar (2026-11-10) |
| J · Rotina em linha do tempo | spec `docs/superpowers/specs/2026-11-19-rotina-linha-do-tempo-design.md`, plano `docs/superpowers/plans/2026-11-19-rotina-linha-do-tempo.md`. O Hoje vira uma linha do tempo única; a noite tem os blocos dela (jantar 20:15, com ela 21:15, leitura 22:15) e o bloco do app de 20:45 com teto de 30 min (sexta e sábado das 18h em diante são só dela); a fase de cada trilha só sobe quando ela aceita (`fasesAceitas`, `ofertasRecusadas`, "agora não" espera 7 dias); a Entrada avança pela carga; migração `ROTINA_LINHA_MIGRACAO` grava a fase atual de cada trilha e abre o alongamento da noite; aba "Guia" virou "Consulta" (rota `/guia`, sem "Refeições de hoje"); Movimento em Básico / Intermediário / Avançado | ✅ no ar (`00b9485`, 2026-11-23) |
| K · Estilo em degraus | spec `docs/superpowers/specs/2026-11-23-estilo-em-degraus-design.md`. Aba Estilo com a compra do mês (verba de R$ 100; "comprei" ou "pulei" fecha o mês), itens em degraus 1 a 3 com oferta Aceitar / Agora não pra subir de degrau, paleta dela, "Íntimo" virou "Só seu", e a linha "Estilo do mês" em "Esta semana" no Hoje (só quando há sugestão aberta; sem nome do item, sem caixinha, sem notificação) | ✅ no ar (`67312ed`, 2026-11-24) |
| L · Glúteo esquerdo | ela joga o peso pra direita e o glúteo esquerdo é menor: série extra do lado fraco nos isolados de glúteo (coice, abdução) e "empurrar igual" no hip thrust e leg press (`src/lib/lado-fraco.ts`); rever com foto de costas ~2027-01-19 | ✅ no ar (`a749ba7`, 2026-11-24) |
| M · Incongruências | auditoria de 2026-11-24: títulos "Trilha"/"Guia" e voltar das telas antigas de Estilo; foco da tarde na ordem lanche → treino → cães; voz "5 min no Hoje, 15 quando der"; lembrete das 22h sem "deitar às 22h30"; sutiã "pra depois" nas peças e fora dos looks (STYLE_SEED_VERSION 6); marco do busto sem bralette (marcos v11); rosa fora da maquiagem, do guia discreto e das unhas (MAKEUP_SEED_VERSION 2, antes era flag). Ficou: whey no plano de superávit (fase 2), sexta no modo esteira (decisão dela), postura 21:00 × 21:05, micro-pausa das 07:00 sem lembrete no APK, docs de horário em `OBJETIVO.md` | ver git log |
| N · Treino de 5 dias e listas de troca | spec `docs/superpowers/specs/2026-12-10-treino-5-dias-e-listas-de-troca-design.md` · plano `docs/superpowers/plans/2026-12-10-treino-5-dias-e-listas-de-troca.md`. **Treino:** seg Inferior A, ter Superior A, qua Inferior B, qui Superior B, sex Inferior C; aquecimento específico (esteira 4 min + 5 min), 2 séries de preparação (não contam), alongamento 7 min; cardio pós-treino 10 min seg/qua/sex e 20 min ter/qui no carro e na pausa (a pé e esteira já são o cardio); miolo ≤ 60 min (C1); faixas quadríceps 14–18 e peito 10–14 (C3); "Hoje só o essencial" conta na sequência; fase 2 com a mesma moldura. **Modo carro** (padrão; migração "caminhada" → "carro"): lanche 16:00, treino 16:30, cães 18:15, −194 kcal/dia vs. a pé (C4 (b); usa o valor bruto da caminhada do app, 370 kcal; a estimativa líquida da spec era ~−100 a −200). **Comida:** receitas em porções, listas de troca em gramas ("Trocar" no card; página "Listas de troca" na Consulta), sem PTS/whey/iogurte (o whey do plano de superávit da fase 2 ficou: perguntar a ela), proteína 150–160 (dia-padrão 161–165), café 5 opções + fim de semana caprichado, lanche no carro, jantar rápido, frango ~2,9 kg/semana. **Estilo:** verba R$ 200/mês (`ORCAMENTO_MES`; nenhuma tela mostra a verba). `EXERCISE_SEED_VERSION` 20 · `TEMPLATE_SEED_VERSION` 19 · `MEAL_PLAN_VERSION` 19 | **na branch `feat/treino-5-dias-listas-de-troca`, NÃO publicado** — perguntar a ela antes do push |

A reforma das seis frentes (agosto) está completa e no ar; o histórico dela está no git log.

**Conversas ainda abertas:** *TH de janela definida* (ela quer conversar depois). A de
*peito sem hormônio* foi reaberta por ela em 2026-09-23 e virou objetivo (peitoral de cima,
postura; mama só com implante ou TRH).

---

## 2. O essencial sobre a usuária (para não ter que reexplicar)

Pessoa em transição de gênero.
Noiva. Ambiente de moradia não receptivo.

**A mudança que reorganizou tudo:** a terapia hormonal **não tem data**. Não é
"adiada até resolver a fertilidade" — é indeterminada. O app inteiro tinha sido
escrito assumindo que ela estava chegando, e a frente 1 arrancou isso.

**O modelo honesto que substituiu a espera — duas trilhas:**

- **Corpo vestida** tem teto sem hormônio. Redistribuição de gordura, mama, pele
  fina, menos pelo, gordura facial: **impossível**, não difícil.
- **Corpo na cama** é favorecido pela configuração atual. Força, ganho muscular
  rápido, libido, ereção, firmeza, controle, volume seminal — tudo depende da
  testosterona que ela tem. Hormonizar custaria esses.

Não é espera: é conflito real entre dois objetivos dela.

**Medidas de partida (13/05/2026):** 96 kg · cintura 99 · quadril 114 · ombros 120,5
· busto 106,5 · coxa 82,5. Cintura÷quadril **0,87**; ombro÷quadril **1,06** (já é
faixa feminina — **o ombro nunca foi o gargalo, a cintura é**).

**Alvos** (fonte única em `src/lib/objetivo.ts`, nunca escrever à mão):
fase 1 → 80-82 kg, cintura 84 · fase 2 → 85-88 kg, quadril 114 de músculo.
**Na fase 2 a balança sobe de propósito.**

**Rotina real (desde 2026-11-09/19):** acorda 6h · trabalho 7h-16h · lanche 15:30 · sai a pé
16:00 · treino na Smartfit ~17h-18h · cães 18:45 · jantar 20:15 com a noiva na chamada ·
bloco do app 20:45 (teto 30 min) · noite livre 21:15 · leitura 22:15 · dormir 22:30. Sexta e
sábado das 18h em diante são só dela. Os dois pontos de falha alimentar são 16h e o jantar —
ambos déficit agudo depois de esforço, não fraqueza.

---

## 3. Decisões dela — já tomadas, não perguntar de novo

| Data | Decisão |
|---|---|
| 08-10 | Falar **sem amenizar**. Acolhimento vem de precisão, não de adoçante. |
| 08-10 | Quadril-alvo da fase 2 é **114 cravado**, não faixa. |
| 08-11 | Protocolo de pornografia: **streak**, não orçamento semanal. |
| 08-11 | Pornografia **e** masturbação automática quebram o streak. |
| 08-11 | Streak **visível no Hoje** (contra minha recomendação). Mitigação: o rótulo é "Vitalidade" e nunca descreve o que conta. |
| 08-11 | Explicitude do conteúdo íntimo: **técnico e direto**. Nomeia corpo, ângulo, pressão, ritmo. Sem narrar cena. |
| 08-11 | ~~Academia fica em **~60 min**. Nada é somado ao treino.~~ **Superada em 2026-12-10** (C1): o teto de 60 min vale só pro miolo de força; o total anunciado é o pacote. |
| 08-11 | Domingo de **~1h30** na cozinha carrega a semana; dia útil é montar e esquentar. |
| 08-11 | Estilo: **três modos como eixo** da navegação. |
| 08-11 | Público é **andrógino com calibragem de segurança**, **não masculino**. |
| 08-12 | %BF pela régua **androide** (25,7%), não ginoide (41,6%). |
| 08-12 | Padrão de levantar entra também na **adaptação**; **entrada fica de fora**. |
| 08-12 | Cardápio mostra **grama de cada alimento** em toda tela, e a lista de compras fecha a **semana inteira** — nada de "multiplique conforme a semana". |
| 08-12 | Estilo abre pelos **três modos** (público/casa/íntimo); paleta, peças e wishlist ficam depois, porque atravessam os três. |
| 08-12 | Íntimo tem duas prateleiras: **de ver** e **de usar**. Renda nunca é peça de usar. |
| 08-13 | **Vitalidade ganha aba própria** na barra de baixo (6 abas), reunindo sequências a dois + streak + lingerie. Rótulo "Vitalidade" — nunca descreve o que tem dentro, porque a barra fica visível pra quem olhar o celular dela. |
| 09-23 | Objetivo: **Chun-Li macia com glúteo destacado** (ver `OBJETIVO.md`). 2.200 kcal; treino 5 × ≤60 min redistribuído; fase 1 no prédio, fase 2 na Smartfit; BBL depois dos 30 marca o fim da fase discreta. |
| 08-13 | Ela **gosta da tela Hoje** ("tudo que tenho que fazer no dia") e acha as outras abas confusas. Ao acrescentar tela, perguntar antes se cabe no Hoje. |
| 10-01 | Abaixo do ritmo o app **nunca sugere cortar comida** — só adesão e prazo. Acima: comer mais, em gramas. |
| 10-01 | Caminhada muda por **modo** em Configurações (caminhada / esteira / pausada), não por escolha diária. |
| 10-02 | "Rápido demais / coma mais" só vale a partir de **3 semanas** da partida — antes disso a queda é água e glicogênio, e o card explica isso. |
| 10-02 | Apresentação **separada por momento**: sentar nas micro-pausas do trabalho; andar, 8 e gingado num item "Postura" às 20:15. Gingado só depois de 14 práticas. |
| 10-02 | Andar: pé **perto da linha, sem cruzar** — a "perna maior" dela é pelve desnivelada (teste de 10-01). |
| 10-02 | Cardio: esteira ~6% a 5 km/h por 1 h **depois do treino**, no lugar da caminhada (modo `esteira`). Jantar passa pra ~20h30. |
| 10-02 | Estrutura do treino mantida; entram búlgaro, lado fraco primeiro e táticas no teto. Teto do prédio é aprendido no uso. |
| 10-19 | ~~**BBL aos 29**, não depois dos 30: se a fase 2 fechar até o fim de 2028 + ~6 meses de peso estável → mar–set/2029. Fase 2 nunca é encurtada pra caber a data; se atrasar, o BBL atrasa junto.~~ **Superada em 2026-12-21:** o BBL entra depois que a TH começar (`docs/OBJETIVO.md`). |
| 10-02 | Troca pra Smartfit **só na fase 2** (cintura ≤ 84), mesmo com o teto do prédio batido antes — até lá, táticas no teto. |
| 10-02 | Widget **fora** (tela inicial exposta em casa não receptiva + código nativo sem teste). Ela instala o APK só no fim das cinco entregas. |
| 10-02 | Navegação em **4 abas**: Hoje · Progresso · Guia · Vitalidade. Nenhuma rota mudou; a aba acesa vem de `abaDaRota`. |
| 11-09 | **Smartfit já na fase 1** (substitui a de 10-02). Sai 16h do trabalho a pé, treina ~17h–18h, cães quando chega em casa. Entregue na branch `feat/smartfit-troca` (falta publicar): **recomeço na Entrada** (migração única, sem herdar carga do prédio); **força 60 min na Smartfit e cardio fora** (caminhada de ida/volta e esteira só como variante); **"não tem aqui" por exercício** (troca pelo substituto, desfazível em Configurações). `tetoPredio`, card "Hora da Smartfit" e `no-low-pulley.test.ts` saíram. |
| 11-09 | **Visual claro + progressão por desbloqueio.** Paleta A (ela achava escuro); sequência de dias úteis sem exceção, começando na chegada da versão; vitória ao salvar o treino, queda uma vez por quebra (só com `anterior ≥ 1`); o Hoje abre por níveis (5/10/15/20/25) e o desbloqueado nunca tranca de novo; "Seu tempo" e "Diário" saíram do Hoje. Critério dela: "o importante é que tenha essa progressão e que meu objetivo chegue logo" — por isso o núcleo nunca tranca. Vibração desligada; sem modo escuro. |
| 11-09 | **Máquina primeiro, peso livre como plano B**; búlgaro, goblet, carregamento e farmer ficam livres; **vacuum em casa todo dia** (alongamento da manhã), fora da academia. Régua: `tests/data/maquina-primeiro.test.ts`. |
| 12-10 | **C1:** o teto de 60 min vale só pro **miolo de força**; o número anunciado é o total (aquecimento + preparação + força + cardio + alongamento). Substitui a decisão de 08-11. |
| 12-10 | **Treino de 5 dias** seg–sex (Inferior A, Superior A, Inferior B, Superior B, Inferior C), com aquecimento específico, 2 séries de preparação que não contam e alongamento de 7 min; "Hoje só o essencial" (aquecimento + 2 exercícios) conta na sequência. Fim de semana segue caminhada + dança. |
| 12-10 | **C2, ajustada por C4:** cardio pós-treino de 10 min seg/qua/sex e 20 min ter/qui, só no modo carro. Substitui o "15–20 min em todo treino de déficit" de 11-04. |
| 12-10 | **C3:** faixas de quadríceps 14–18 e peito 10–14 (semana-alvo 17 e 13); a fase 2 foi rebalanceada junto. |
| 12-10 | **C4 (b):** de carro, −194 kcal/dia vs. a pé (valor bruto da caminhada do app, 370 kcal; a estimativa líquida da spec era ~−100 a −200); ela escolheu 10 min de esteira no fim do inferior ("quero chegar em menos tempo") em vez de só aceitar o prazo mais longo. O app não sugere cortar comida. |
| 12-10 | **Modo carro é o padrão** (lanche no carro 16:00, treino 16:30, cães 18:15); "a pé" volta a ser o modo da caminhada. Quinta fica como está (~1h30 com o cardio). |
| 12-10 | **Comida em listas de troca em gramas:** sem PTS, sem whey, sem iogurte; proteína **150–160 g** (tolerância 165; mais não rende); 2.200 kcal mantidas. Café com 5 opções seg–sex e café caprichado no fim de semana usando ~120–150 da verba de 250. |
| 12-10 | **Estilo:** verba de **R$ 200 por mês** (antes R$ 100). |

---

## 4. Regras que atravessam todo o projeto

- Texto e comentário em **pt-BR com acentuação correta**. Nunca ASCII no lugar de acento.
- **Nenhum texto trata a terapia hormonal como etapa futura agendada.** Há varredura
  sobre todo o `src/` (`tests/data/sem-trh-agendada.test.ts`).
- Quando algo é inalcançável sem hormônio, a palavra é **"impossível"**, não "difícil".
- **Nada engrossa ombro nem trapézio.** Restrição mais antiga do programa.
- **Miolo de força ≤ 60 min pelo estimador** (`estimarMioloMin`, `src/lib/session-duration.ts`). Desde 2026-12-10 o teto é só do miolo; aquecimento, preparação, cardio e alongamento ficam fora da régua.
- Módulos em `src/lib/` declarados puros: **sem `db`, sem `new Date()`**.
- Comentário de código explica o **porquê**, não o quê.
- Faixas de resultado sempre **duplas** (provável × execução excelente).
- **Nenhuma sequência propõe strap-on** — a noiva recusou; repropor é não escutar.
- `npm run test` verde e `npm run build` limpo são condição de commit.
- **APK (desde 2026-09-24):** mudança NATIVA (plugin novo, permissão nova) sobe
  `NATIVE_VERSION` em `src/lib/versao-nativa.ts` — senão o pacote novo chega num APK que
  não tem o plugin. Todo o resto chega sozinho pelo pacote que o `deploy.yml` publica.
- **Lembrete novo** entra em `src/lib/lembretes/planejar.ts`, com teste; o texto aparece na
  tela de bloqueio e passa pelo filtro de discrição.
- **Tabela nova no `db`** entra no backup (`backup-io.ts`) ou em `TABELAS_SO_SEED` — o teste
  `backup-cobre-tudo` falha se ficar de fora.
- **A chave de assinatura do APK** mora em `Documentos\treino-chave-apk` no PC dela e nos
  secrets do GitHub. Nunca no repositório.

---

## 5. As duas lições que custaram caro — repetir a vigilância

### 5.1 Conteúdo que existe e não chega até ela

Apareceu **sete vezes** nesta reforma, em formas diferentes:

1. Seed alterado sem bump de versão → fica só no código
2. Sequência fora da `PELVIC_ORDEM` → nunca é servida pela rotina diária
3. Id duplicado na rotação → engole outra sequência
4. Exercício no catálogo e em nenhum template (`agachamento-goblet`)
5. Categoria `"cardio"` sem entrada no filtro da biblioteca → exercício invisível
6. Cinco seeds parados por falta de bump — incluindo `seedStyle`, que não tinha versão
7. Trocas aplicadas só em ciclos distantes → objetivo não alcançaria ela por 2,5 meses
8. Rodízio indexado por dia da semana (0-6) numa lista que passou de 7 itens →
   os índices 7+ nunca eram alcançados (`presenceSuggestionForDay`, frente 4)
9. **Conteúdo alcançável só por caminho que ela não percorre.** Relatado por ela
   em 2026-08-13: foi procurar o que serve pra uma noite com a noiva e não achou.
   As sequências estavam na 8ª e última seção de Treino → Movimento, o streak só
   pelo atalho do Hoje (a Vitalidade nem estava nas abas da Trilha), e a lingerie
   em Beleza → Estilo → Íntimo. **Três abas de baixo diferentes.** O seed estava
   certo, o bump estava feito, e mesmo assim o conteúdo não chegava.

10. **Promessa sem agenda que a cumpra.** Três relatos dela em 2026-08-17/18,
    todos achados usando o app de verdade: o vacuum dizia "faça quase todo dia"
    e aparecia num dia por ciclo de treino; o assoalho caía às 10h no
    expediente, sendo que metade da progressão é deitada no chão — e o app
    **já sabia**, tinha "Deitada, precisa de chão" escrito por sequência; e as
    micro-pausas mostravam "0 de 6" sem dizer quando parar nem que havia
    conteúdo atrás do toque. Somado a isso, o padrão de expediente era 9h-18h
    genérico enquanto o dela é 7h-16h.

**A pergunta, agora com três metades:** *isso chega no aparelho dela* (versão de
seed), *existe caminho até isso* (aba, filtro, rodízio, ordem na página) **e a
agenda permite fazer** (horário, lugar, frequência)? As três falham em silêncio e
produzem o mesmo resultado: conteúdo que existe e não serve.

**Teste que guarda a terceira:** `tests/lib/promessa-tem-caminho.test.ts`. Se um
exercício promete frequência diária, ele precisa existir fora do treino — a
sessão de academia não cresce.

**Sempre pergunte: isso chega no aparelho dela?** As **cinco** versões de seed
são agora exportadas e travadas por pino em
`tests/lib/seeds-chegam-no-aparelho.test.ts`: `EXERCISE_SEED_VERSION` e
`TEMPLATE_SEED_VERSION` (`seed.ts`), `MEAL_PLAN_VERSION` (`path-seed.ts`),
`STYLE_SEED_VERSION` (`style-seed.ts`) e `MOVEMENT_VERSION` (`movement-seed.ts`).
Nenhuma sobrou privada.

E a pergunta tem uma segunda metade, aprendida na frente 4: **existe caminho até
o conteúdo?** Bump de versão põe o dado no aparelho; rodízio, filtro e ordem
decidem se ela algum dia o vê.

### 5.2 Rede que mira a palavra em vez da afirmação

Aconteceu **seis vezes**, sempre igual: um teste proibindo uma palavra também
proíbe **negá-la** — e quase apagou exatamente o texto que existia para proteger.
As duas últimas foram em redes escritas nesta reforma, ou seja: conhecer a
armadilha não basta, é preciso conferir o formato de cada rede nova.

| A rede proibia | Quase apagou |
|---|---|
| `passar despercebid` | *"discrição não é fracasso"* (página de Apoio) |
| `TRH\|hormon` | a explicação honesta do custo de hormonizar |
| `espacate` | *"espacate não é necessário pra nada disso"* |
| `acima da cabeça` | *"acima da cabeça engrossaria ombro"* |
| `renda` em peça de usar | *"tecido liso, **sem renda** no corpo da peça"* |
| `masculin` | *"cintura baixa empurra silhueta pra estilo masculino"* |

**Padrão correto:** proibir a **afirmação** (promessa, prescrição) e, separadamente,
**exigir** que onde a palavra aparecer ela esteja negando. Mais trabalhoso, e é o
único que não mente.

### 5.3 Outras armadilhas já pagas

- Teste de tela que lê o DOM **antes do `useLiveQuery` liquidar** observa sempre o
  primeiro estado e passa verde com a implementação quebrada. Sempre aguardar um
  texto que muda com o estado.
- Regra de negócio escrita em dois lugares **diverge em silêncio**. Já extraídos:
  `contarPraticasPelvicas`, `contarPraticasDaProgressao`, `contarPraticasFlex`,
  `resolverAlvoSono`, `rotuloDaSequencia`, `DEFAULTS` de settings.
- **Sempre provar por mutação** que uma rede morde: quebre de propósito, confirme
  que o teste falha, reverta.

---

## 6. O processo que funcionou

Para cada frente, nesta ordem:

1. **Spec** — já existe para as frentes 4, 5 e 6. Não refazer.
2. **Plano** — `superpowers:writing-plans`, salvo em `docs/superpowers/plans/`.
3. **Execução** — `superpowers:subagent-driven-development`: um subagente por task,
   revisor independente depois de cada uma, ledger em `.superpowers/sdd/<plano>/`.
4. **Revisão final da branch inteira** no modelo mais capaz.
5. **Uma leva de correção**, depois re-revisão com escopo fechado.
6. **Merge** com verificação no resultado do merge, depois **push** (que dispara o deploy).

**Instrução que salvou o trabalho quatro vezes:** dizer ao implementador que, se um
teste do plano falhar contra o conteúdo do plano, ele deve **parar e reportar** em
vez de "consertar" o teste. Nas quatro vezes o plano estava errado, não o código.

---

## 7. O que falta, com o essencial de cada uma


---

## 8. Onde está cada coisa

| O quê | Onde |
|---|---|
| Números-alvo (fonte única) | `src/lib/objetivo.ts` |
| Specs das seis frentes | `docs/superpowers/specs/2026-08-1*-*.md` |
| Planos executados | `docs/superpowers/plans/` |
| Progressões (assoalho, flexibilidade) | `src/lib/pelvic-progression.ts`, `src/lib/flex-progression.ts` |
| Streak de vitalidade | `src/lib/vitalidade.ts` |
| Versões de seed (exportadas e travadas) | `src/lib/seed.ts`, `src/lib/movement-seed.ts`, `src/lib/style-seed.ts` |
| Rotina do dia | `src/lib/today-routine.ts` |
| Troca de aparelho (Ocupado / Não tem aqui, `UNILATERAIS`, `aplicarAusentes`) | `src/lib/troca-aparelho.ts` |
| Formato estruturado de execução (tipos, `problemasDaExecucao`) · sequências de alongamento e assoalho | `src/lib/execucao.ts` (+ `ExecucaoBlocos`) · `src/data/execucao-sequencias.ts` |
| Lado fraco primeiro | `src/lib/lado-fraco.ts` |
| Cardápio (fonte única) | `src/data/meal-plan-seed.ts` · versão em `src/lib/path-seed.ts` |
| Roteiro de domingo · porção de cada pote | `src/data/marmita-domingo-seed.ts`, `src/lib/marmita-porcoes.ts` |
| Três modos de estilo · migração | `src/lib/db.ts` (`StyleMode`), `src/lib/style-seed.ts` (`migrarModos`) |
| Guia de tamanho e compra | `src/data/tamanhos-seed.ts` (números interpolados de `objetivo.ts`) |
| Contraste AA e paleta (`PALETA`) | `src/lib/contraste.ts` |
| Sequência de dias úteis, `estadoSequencia`, queda | `src/lib/sequencia.ts` |
| "Faltam N treinos pra {próximo ciclo}" | `src/lib/proxima-parte.ts` |
| Textos das placas (vitória, queda, desbloqueio, conquista) | `src/lib/placas-texto.ts` |
| Tabela de níveis, `filtrarRotina`, `idsTrancados`, `proximoDesbloqueio` | `src/lib/desbloqueios.ts` |
| Marcos de cintura das Conquistas | `src/lib/conquistas.ts` |
| Fila de placas e `verificarAoAbrir` | `src/hooks/usePlacas.tsx` · `src/components/placas/*` |
| Tela de Conquistas (dentro do Progresso) | `src/pages/Conquistas.tsx` |
| Helper de teste que abre todos os níveis | `tests/helpers/desbloquear.ts` (`desbloquearTudo`) |
| Settings novos | `sequenciaDesde`, `quedaVistaEm`, `desbloqueios`, `conquistasVistas` em `src/lib/settings-helpers.ts` |
| Fotos dela | `imagens/eu`, `imagens/objetivo` — **gitignored, nunca versionar** |

---

## 9. Dívidas registradas

**Auditoria de 2026-09-23 (confirmada no código), em ordem de impacto:**
1. ✅ (2026-09-23, `888b3ae`) Guia de medida mandava cintura na "parte mais estreita" — tem que ser no umbigo (Navy e
   partida dependem disso). Ombro ambíguo (largura × circunferência). `Measurements.tsx:19-21`.
2. ✅ `progression.ts`: peitoral, postura e costas em HOLD_LIGHT — supino e remadas nunca sobem
   carga, contra o objetivo. Carga sobe sem comparar com o alvo de reps; incremento de 1 kg
   não existe em halter/placa; séries não marcadas são salvas; sessão salva não se edita.
3. ✅ Progresso invisível: peso não tem gráfico; `WhrChart` mira 0,68; medida/sessão sem
   editar/apagar; formulário de medida duplica no segundo toque.
4. ✅ parcial (2026-09-23, `288e0e9`: Hoje, notificação, manifest, título do Movimento). Falta: "virilha, perianal" na home de Beleza; a aba "Íntimo" do Estilo é decisão dela (três modos) — não mexer sem perguntar. Era: exposição nos atalhos do Hoje ("Fertilidade & TRH", "disforia", "firmeza"), alongamento
   "(+ intimidade)", notificação das 21h com "intimidade", manifest "App pessoal de
   transição", rótulos em Beleza/Estilo/Movimento.
5. ✅ Tudo termina fora do Hoje: sequência concluída não marca o item; refeições com duas
   fontes de verdade (`MealsToday` × `routineChecks`), `MealsToday` sem grama.
6. ✅ (entrega 2) Advisor de ciclo exigia WHR 0,73 (alvo final) pra liberar a fase 2, em vez de cintura 84.
7. ✅ Backup não inclui `settings`, `routineChecks`, peças, looks, produtos, depilação.
8. ✅ Progressão do rebolado (`rebolado-progression.ts`) não é servida por tela nenhuma.
9. ✅ Lembretes de skincare desalinhados da rotina (22h cai no silêncio); meta de água 2 L.
10. ✅ Cabelo ainda fala em crescer/pixie em marcos, Beleza e produtos.

**Menores (revisão final da entrega 1):** query da creatina varre `routineChecks` inteira;
aviso de água substitui o subtítulo de dose; migração v8 dos marcos reancora datas;
comentários com LANCHE ~500 / JANTAR ~700.

**Smartfit (2026-11-09) — menores adiados:**

- Alguns exercícios seguem com equipment espaldar/bola-suíça/multiestação.
- ✅ (2026-11-10) `hip-thrust-maquina` descrito recostada (EXERCISE_SEED_VERSION 18). "Costela fechada" segue sem tradução em proTips/descrições antigas (a note do `e3-seg` já foi traduzida).
- O vídeo de `flexora-em-pe` pode mostrar a versão de máquina.
- Cast `as ItemTemplate` em `troca-aparelho.ts`; teste de `podeMarcarAusente` com 3 casos num `it`;  `ocupados` guarda valor nunca lido; `textoDeAquecimento` lê o template cru.
- ✅ (2026-11-10) No modo esteira, os lembretes do alongamento da noite e do skincare do PWA seguem o Hoje (`horarioNoiteEsteira` em `today-routine.ts`), salvo horário ajustado à mão em Configurações.
- O bloco de um substituto trocado vem do equipamento (`blocoDoEquipamento`): só `maquina-*`/`leg-press` contam como área de aparelhos; substituto de polia/multiestação cai em "Na área livre".
- "Ocupado"/"Não tem aqui"/"Voltar" somem assim que há uma série ✓ ou o exercício é salvo (o remount da troca perderia o que ela marcou); pra trocar depois disso, ela precisa desmarcar a série.
- A regra da oração em `problemasDaExecucao` aceita parêntese não relacionado ("(10 reps)"); o teste de dor aceita "sem doer" e exclui por nome.
- Termos do assoalho ("pinto", "entre o saco e o ânus"): ela viu e decidiu manter (2026-11-10).
- ✅ (2026-11-10) Os 11 aparelhos da Smartfit têm vídeo (conferidos pelo oEmbed); o link que ela colar vence.

**Visual e progressão (2026-11-09) — menores adiados:**

- Rulings: texto 2 escurecido pra AA; card do treino em degradê vermelho 2 → 3 (texto branco precisa de 4,5); "{Dia} não teve treino" quando falta um único dia útil que não foi ontem; "Pronta pra {nome}" com faltam 0; queda também checada ao voltar do fundo (só registrada se ela treinou depois da quebra); Conquistas pula marco cujo título cai no regex de discrição (ex.: "Busto sem hormônio" segue só na trilha); horário e minutos da placa vêm do item efetivo do dia (modo, ajustes de horário, fase do alongamento), a tabela é só fallback.
- Visual: humores 2-4 do MoodPicker em vermelhos vizinhos; CTA primário `bg-wine-light` com pouco peso; check do SessionRecorder com 40 px de largura; `sem-largura-fixa` sem controle positivo; ícones legados `ic_launcher*.png` (API 24-25) ainda escuros; `statusBarColor` ignorado com edge-to-edge no targetSdk 36 (inofensivo).
- Movimento: toque na caixinha também balança o card; duplo clique antes do `animationend` pode deixar o +1 preso; `.marca-pop` sem uso; `scaleX` achata a ponta arredondada da barra em fração baixa; item concluído por fora (skincare pelo modal) não pulsa.
- Sequência/placas: faltam testes de borda (desde em fim de semana, hoje < desde, lista fora de ordem, várias quebras), de ESC e de queda com reduced-motion; `proximaParte` com id desconhecido e `SEQUENCIA_MIGRATION` sem comentário; Placa trava o body mas quem rola é o `<main>`; a queda ao voltar do fundo pode aparecer sobre um treino em andamento.
- Níveis: `VOZ_1_MIN` fixo (ler do seed de voz); minutos estimados de skincare 2/3 sem comentário; faltam testes do modo esteira e de vitamina D no núcleo; texto do vacuum duplicado; guarda anti-flicker do Hoje não espera `desbloqueios` carregar; "Antes de dormir" sem teste; `aberto()` duplicado no Today; teste `hoje-niveis` sem dia fixo; praticar `manha-curta-vacuum` não marca o item do Hoje nem conta pro lembrete das 6h; copy do lembrete do APK ("5 min") e do PWA ("rotina de rosto") não bate com o nível 1.
- Final: suíte oscila sob carga (timeout em `Today.test` OFERTA_VITALIDADE; reexecutada, 228 arquivos / 1479 testes verdes); ícone do launcher e splash com T dourado (~2:1 no creme) — trocar por vetor vermelho `#c81d3a`; "às 21h" via `formatHora` na placa; "faltam 0 · abre quando voltar pro app" → "Pronta pra abrir"; `aplicarDesbloqueios` fora de transação rw (corrida de placa dupla); `placasDeDesbloqueio` com fallback estático por leitura; "5 treinos" fixo em Conquistas → `DESBLOQUEIOS[0].patamar`; conferir 320/768 px em navegador real.

**Anteriores:**

- PathTabs (Trilha) mistura telas de Progresso e de Guia — reorganizar as telas internas é a próxima arrumação.
- O lembrete das 21h do PWA só conta practiceLogs de postura (não o check do Hoje); o APK não usa esse agendador.
- Montagem de alvo de sono e fase pélvica ainda copiada entre `Today.tsx` e
  `Vitalidade.tsx` — a regra foi extraída, a montagem não.
- `session-order.test.ts` usa fixtures locais, então não pega regressão nos templates reais.
- Adaptação ficou sem remada por 4-8 semanas (decisão consciente: remada constrói
  largura de dorsal, que o programa evita; `face-pull-polia` cobre a postura).
- `cross-over-cabo` virou órfão do catálogo.
- Números-alvo que, depois da entrega A, moram fora de `objetivo.ts`: "+40 g de arroz / +1 ovo / 200 kcal"
  (texto do "rápido demais"); `SEMANA_CHEIA` 0,85; e os 60 min dos cães em
  `metaCaminhadaMin`. Mudar um deles exige procurar os outros.
