# Treino de 5 dias com aquecimento e alongamento + comida em listas de troca

**Data:** 2026-12-10 · **Estado:** rascunho pra ela revisar · **Branch prevista:** `feat/treino-5-dias-listas-de-troca`

Origem: conversa de 2026-12-10 (virada "TH aos 30" + pasta Minha Vida). Ela aprovou a
estrutura do treino e a ideia da comida; este documento transforma isso em regra que o app
consegue cumprir e diz **onde bate de frente com decisões antigas**. Nada aqui é publicado
sem ela.

Fora deste documento (frentes separadas, com ela): TH aos 30 e BBL durante a TH em
`OBJETIVO.md` §6 e no teste `sem-trh-agendada.test.ts`; congelar sêmen antes dos 30;
cabelo da Lucia (`hair-guide-seed.ts` ainda fala de wolf cut); cães, desenho e live na rotina;
peças da Shein no Estilo.

---

## 1. O que ela aprovou (palavras da conversa)

- **Treinar 5 dias**, segunda a sexta: seg **Inferior A** · ter **Superior A + cardio 20** ·
  qua **Inferior B** · qui **Superior B + cardio 20** · sex **Inferior C**.
- **Aquecimento específico de 8–10 min**, **2 séries de preparação** antes do primeiro
  exercício pesado, **alongamento do que treinou de 6–8 min** no fim.
- Duração real: **inferior ~1h10**, **superior ~1h25** (com o cardio).
- Chega **de carro ~16h30** na maioria dos dias; a pé só quando fica sem carro — aí a
  caminhada de ida substitui a esteira.
- Volume semanal: glúteo máximo ~22 · glúteo médio ~15 · quadríceps ~17 · adutor ~6 ·
  posterior 6–8 · peito de cima ~13 · costas ~10 · bíceps 6 · tríceps 6.
- **"Dia ruim" = aquecimento + 2 exercícios, e conta** como dia de treino.
- Fim de semana: caminhada + dança.
- Comida vira **reeducação**: listas de troca equivalentes **em gramas**; café com 5 opções;
  prato monte-o-seu; jantar rápido; lanche no carro; café de fim de semana caprichado
  (~550–600 kcal, pago com a verba de 250). **2.200 kcal e 150–160 g de proteína mantidos.**

## 2. Onde isso bate em decisões antigas (precisa do "sim" dela)

| # | Regra de hoje | O que muda | Por quê / custo |
|---|---|---|---|
| C1 | Sessão **≤ 60 min pelo estimador** (decisão 08-11, teste `fase1-chun-li`) | O **miolo de força continua ≤ 60**; o número anunciado passa a ser o total (aquecimento + preparação + força + cardio + alongamento), ~70 e ~85 min | Ela pediu o pacote completo. O teto que protege o objetivo é o de força (fadiga e qualidade), não o do relógio |
| C2 | **Cardio 15–20 min depois de todo treino** de déficit (11-04, `all-templates.ts`) | Cardio **só ter e qui, 20 min** | Inferior com 1h10 já é longo; o cardio vai pros dias de superior |
| C3 | Faixas semanais: quadríceps **12–16**, peito **9–12** (`tests/data/faixas.ts`, OBJETIVO §8.3) | Quadríceps **17**, peito **13** | "Mais coxa e bunda" e "peito maior". A fase 2 tem que ser rebalanceada, porque a hipertrofia nunca fica abaixo da variação |
| C4 | Gasto de 2.700–2.900 contava **~5 km a pé** todo dia útil | Indo de carro, somem ~4 km de caminhada | Ver §2.1: o ritmo cai, sem amenizar |

### 2.1 O custo de ir de carro, em número

A pé ela andava ~3,9 km até a academia e mais 1–1,8 km de volta. A 97 kg isso queima
**~200–270 kcal líquidas por dia útil**. Indo de carro:

- Nos dias de superior, os 20 min de cardio devolvem ~120–150. A perda líquida fica em ~100.
- Nos dias de inferior a perda é inteira, ~200–270.
- **Total: ~900–1.100 kcal a menos de gasto por semana, ≈ 0,12–0,15 kg/semana mais lento.**
  O ritmo previsto da fase 1 passa de 0,45–0,64 para **~0,32–0,50 kg/semana**. O card
  "Seu ritmo" já recalcula o prazo pela cintura dela.

**O app nunca sugere cortar comida** (decisão de 10-01). As saídas honestas são duas, e a
escolha é dela:

- **(a)** Aceitar o prazo mais longo. O app mostra a data nova.
- **(b)** 10 min de esteira inclinada no fim do inferior. Recupera ~70 por dia e o inferior
  fica em ~1h20.

Nos dias sem carro nada muda: a caminhada volta e substitui a esteira.

## 3. O treino

### 3.1 Estrutura de toda sessão

1. **Aquecimento específico (8–10 min).**
   - Inferior: 4 min de esteira ou bike leve + 4–5 min de quadril. São 90/90, ponte com
     elástico, abdução em pé com elástico e agachamento livre lento até onde for confortável.
   - Superior: 4 min de esteira + escápula e coluna torácica: gato-camelo, rotação externa com
     elástico leve e deslizamento na parede sem carga. **Nada de carga acima da cabeça.**
2. **Preparação (2 séries, ~3 min).** No primeiro exercício pesado do dia: 12 reps com ~50%
   da carga e 6 reps com ~70%. **Não conta** como série da semana.
3. **Miolo de força (≤ 60 min pelo estimador).**
4. **Cardio**: esteira inclinada, ~6% a 5 km/h. São **20 min na ter e qui** e **10 min na
   seg, qua e sex** (resposta C4 (b)). No dia a pé, a caminhada já é o cardio e este bloco
   some.
5. **Alongamento do que treinou (6–8 min)**, 30–45 s por posição.
   - Inferior: flexor do quadril (meio-ajoelhada), glúteo (figura 4), quadríceps, posterior e
     adutor. **O lado puxado da pelve recebe a série extra**, pelo achado de 2026-10-01.
   - Superior: peito na porta, dorsal no banco, tríceps, antebraço e torácica.

**Dia ruim:** o aquecimento + os 2 primeiros exercícios do miolo, salvo como treino, contam
na sequência de dias úteis. O app mostra isso como escolha no início da sessão ("Hoje só o
essencial"), nunca como derrota.

### 3.2 A semana (topo da fase 1, a atual "variação")

Lado fraco primeiro e série extra do lado fraco no coice e na abdução continuam
(`lado-fraco.ts`). **Máquina primeiro, livre como plano B** continua. Todo item mantém
`substitutoId`.

**Seg · Inferior A · Glúteo + coxa da frente** (miolo ~41 min · total ~62–65)

| Exercício | Séries × reps | Grupo |
|---|---|---|
| Hip thrust na máquina *(preparação aqui)* | 4 × 8–12 | glúteo máx |
| Leg press, pés no meio | 4 × 10–12 | quadríceps |
| Búlgaro | 3 × 10–12 cada | quadríceps |
| Abdutora | 4 × 15–20 | glúteo médio |
| Coice na polia | 3 × 12 cada | glúteo máx |

**Ter · Superior A · Peito de cima + costas + braço** (miolo ~41 · + cardio 20 · total ~82)

| Exercício | Séries × reps | Grupo |
|---|---|---|
| Supino inclinado na máquina *(preparação)* | 4 × 8–12 | peito |
| Remada baixa, pegada neutra | 3 × 10–12 | costas |
| Crucifixo na polia de baixo pra cima | 3 × 12–15 | peito |
| Face pull | 2 × 15–20 | costas |
| Rosca na polia | 3 × 10–12 | bíceps |
| Tríceps na corda | 3 × 10–12 | tríceps |
| Pallof | 2 × 10 cada | core (não conta) |

**Qua · Inferior B · Glúteo médio + coxa** (miolo ~44 · total ~65)

| Exercício | Séries × reps | Grupo |
|---|---|---|
| Hip thrust leve (ativação) | 2 × 15 | glúteo máx |
| Abdutora *(preparação)* | 4 × 15–20 | glúteo médio |
| Extensora | 4 × 12–15 | quadríceps |
| Goblet | 3 × 10–12 | quadríceps |
| Adutora | 3 × 15 | adutor |
| Flexora sentada | 3 × 10–12 | posterior |
| Abdução na polia | 3 × 15 cada | glúteo médio |

**Qui · Superior B · Força de levantar** (miolo ~48 · + cardio 20 · total ~89)

| Exercício | Séries × reps | Grupo |
|---|---|---|
| Supino inclinado com halteres *(preparação)* | 3 × 8–12 | peito |
| Voador (peck deck) | 3 × 12–15 | peito |
| Remada unilateral na polia | 3 × 10–12 cada | costas |
| Face pull | 2 × 15–20 | costas |
| Rosca martelo | 3 × 10–12 | bíceps |
| Tríceps na corda | 3 × 10–12 | tríceps |
| Carregamento frontal | 3 × 20 m | (pegada) |
| Farmer walk | 3 × 30 m | (pegada) |

Quinta passa um pouco da conta: dá pra tirar 1 série de cada carregamento (~4 min) se ela
quiser ficar em ~1h25 cravado.

**Sex · Inferior C · Glúteo máximo + posterior** (miolo ~53 · total ~72)

| Exercício | Séries × reps | Grupo |
|---|---|---|
| Hip thrust na máquina *(preparação)* | 4 × 8–12 | glúteo máx |
| Flexora sentada | 3 × 10–12 | posterior |
| Abdutora | 4 × 15–20 | glúteo médio |
| Pull-through na polia | 3 × 12–15 | glúteo máx |
| Extensão a 45° com viés de glúteo | 3 × 12–15 | glúteo máx |
| Coice na polia | 3 × 12 cada | glúteo máx |
| Extensora | 3 × 12–15 | quadríceps |
| Adutora | 3 × 15 | adutor |

**Soma da semana** (cada exercício conta pro grupo primário, como em `volume-muscular.ts`):

| Grupo | Séries | Pedido |
|---|---|---|
| Glúteo máximo | 7 + 2 + 13 = **22** | ~22 |
| Glúteo médio | 4 + 7 + 4 = **15** | ~15 (abdutora 3x/semana mantida) |
| Quadríceps | 7 + 7 + 3 = **17** | ~17 |
| Adutor | 3 + 3 = **6** | ~6 |
| Posterior | 3 + 3 = **6** (flexora, zero stiff) | 6–8 |
| Peito (só de cima/meio) | 7 + 6 = **13** | ~13 |
| Costas (sem puxada aberta) | 5 + 5 = **10** | ~10 |
| Bíceps / tríceps | **6 / 6** | 6 + 6 |
| Ombro | **0** | nada que engrosse |

### 3.3 Os outros ciclos

- **Entrada:** não muda, porque já passou.
- **Adaptação** (onde ela deve estar agora): mesma semana, mesmos dias e exercícios, com
  **1 série a menos** em todo exercício de 4 séries e **sem** o último acessório de cada dia.
  Fica abaixo da variação em todo grupo, como o teste já exige. Aquecimento, preparação e
  alongamento entram iguais: o hábito vem antes do volume.
- **Fase 2** (hipertrofia, refinamento, manutenção): ganham a mesma moldura (aquecimento,
  preparação, alongamento) e são rebalanceados pras faixas novas. Isso é tarefa do plano,
  não decisão nova.
- **Ids dos templates continuam os mesmos.** O histórico dela aponta pra eles.

### 3.4 Rotina de dia útil (dia de carro)

| Hora | O quê |
|---|---|
| 16:00 | Sai do trabalho e come o **lanche no carro**, parada, antes de dirigir (~10 min) |
| ~16:30 | Smartfit: aquecimento → preparação → força |
| ~17:40 / ~17:55 | Sai (inferior / superior) |
| ~18:15 | Cães |
| 20:15 | Jantar (como hoje) |

Dia a pé: a rotina de hoje (sai 16:00 a pé, treino 17:00). O modo vem de Configurações
(carro / a pé / esteira), como o modo de caminhada já faz, e não de escolha diária. Lembretes
novos passam por `planejar.ts` e pelo filtro de discrição.

## 4. A comida em listas de troca

### 4.1 A ideia

Hoje o cardápio tem 2–3 opções fechadas por refeição. A reeducação inverte isso: cada
refeição vira uma **receita em porções** ("2 de proteína + 1½ de carboidrato + feijão +
legume + 1 de gordura"), e cada porção tem uma **lista de troca** de alimentos equivalentes,
**cada um com a grama certa**. Ela monta o prato com o que tem em casa e o app garante que
qualquer montagem cabe nas 2.200 e no piso de proteína.

**Sem PTS e sem whey (decisão dela, 2026-12-10).** Ela não quer PTS; o whey não é necessário,
porque o piso de proteína fecha com comida normal (frango, ovo, sardinha, acém, atum). Continuam
valendo: grama em toda tela, sem iogurte, sardinha
sempre de lata, atum no máximo 2–3x/semana, ela não bebe, verba de 250 kcal/dia pra comer
fora (sex, sáb e um domingo a cada 15 dias), e nunca "multiplique".

### 4.2 As listas (porção = equivalente; gramas finais saem dos valores que o app já usa, conferidos no plano)

**Proteína: 1 porção ≈ 20 g de proteína**

| Alimento | Porção |
|---|---|
| Peito de frango grelhado ou desfiado | 70 g |
| Acém moído refogado | 75 g |
| Ovo | 3 unidades |
| Sardinha de lata, escorrida | 1 lata (~85 g) |
| Atum em água, escorrido (≤ 2–3x/semana) | 80 g |

**Carboidrato: 1 porção ≈ 30 g de carboidrato (~130–150 kcal)**

| Alimento | Porção |
|---|---|
| Arroz cozido | 110 g |
| Cuscuz de milho cozido | 120 g |
| Macaxeira cozida | 100 g |
| Batata-doce cozida | 150 g |
| Pão francês | 1 unidade (50 g) |
| Goma de tapioca | 40 g |
| Macarrão cozido | 100 g |
| Aveia em flocos | 40 g |

**Gordura: 1 porção ≈ 5 g** · óleo ou azeite 1 colher de chá (5 ml) · manteiga 5 g ·
amendoim 8 g · castanha-do-pará 1 unidade.

**Fruta: 1 porção ≈ 60 kcal** · banana pequena 70 g · goiaba 120 g · mamão 170 g ·
melancia 250 g · manga 100 g · laranja 1 média · acerola 15 unidades.

**Fixos:** feijão (carioca ou macassar), 1 concha de 100 g cozido no almoço · folhas à
vontade · legume de 100 g (cenoura, chuchu, abobrinha, beterraba, quiabo, maxixe).

### 4.3 As refeições

| Refeição | Receita em porções | Alvo | Proteína mín. |
|---|---|---|---|
| **Café** (5 opções prontas) | 1½ proteína + 1½ carbo + 1 gordura + café | ~450 | 30 g |
| **Almoço: monte o seu** | 2 proteína + 1½ carbo + feijão + legume/folhas + 1 gordura | ~630 | 45 g |
| **Lanche no carro** | 1½ proteína magra + 2 carbo + 1 fruta · **gordura ≤ 5 g** (pré-treino) | ~500 | 30 g |
| **Jantar rápido** (≤ 10 min, marmita de domingo) | 2 proteína + 1½ carbo + legume + 1 gordura | ~620 | 45 g |
| **Café de fim de semana** | café + ~120–150 da verba do dia | ~550–600 | 30 g |

**Café, 5 opções:**
1. Cuscuz com 3 ovos mexidos e frango desfiado.
2. Pão francês com 3 ovos cozidos, frango e fruta.
3. Tapioca recheada com frango e 1 ovo.
4. Mingau de aveia na água com 3 ovos cozidos ao lado e banana.
5. Macaxeira com ovos e frango.

**Lanche no carro** (frio, em pote com gelo reutilizável, por causa do calor de Aracaju
dentro do carro):
1. Sanduíche de 2 pães franceses com frango desfiado e tomate, mais banana.
2. Cuscuz úmido com frango desfiado e tomate, no pote, mais banana. Nada de cuscuz seco: hidratado e com o frango misturado.
3. Tapioca dupla com frango, mais fruta.

**Jantar rápido:**
1. Arroz e frango da marmita com legume congelado.
2. Cuscuz com ovos e frango.
3. Macarrão com sardinha e tomate.
4. Tapioca dupla com frango e ovo.
5. Caldo de domingo com frango e macaxeira.

**Fim de semana caprichado:** cuscuz com 3 ovos, queijo coalho 30 g, manteiga, mamão e
café com leite. Ou tapioca com coalho e ovos, mais fruta.

Dia somado: ~2.200 kcal. Com qualquer montagem a proteína fica entre ~160 e 175 g, nunca
abaixo de 150. Se ela quiser cravar 150–160 pra baratear, sai meia porção de proteína do
café e entra meia de carbo.

### 4.4 Como o app garante isso (réguas)

- Toda montagem possível de cada refeição fica a **±10% do alvo** e **≥ piso de proteína**.
  Hoje a regra vale por opção (`variantes-proximas-do-alvo`, `PROTEINA_PISO_POR_REFEICAO`);
  passa a valer por **combinação de itens da lista**.
- Gordura do dia **≥ 20%** em qualquer montagem (`GORDURA_PISO_PCT`). O lanche continua com
  teto de 5 g.
- **Lista de compras da semana fechada:** sai da semana-padrão (as opções com `dias`), em
  gramas, como hoje. No dia, a troca mostra primeiro o que **ela já comprou**. Montar a semana
  à mão no domingo fica pra depois, se ela sentir falta.
- `MEAL_PLAN_VERSION` sobe.

### 4.5 Como aparece no Hoje

Cada refeição mostra a opção do dia já montada, em gramas (como hoje). Um toque em **"Trocar"**
abre a lista daquela porção com as gramas equivalentes. Nada de tela nova: é o card da
refeição que já existe. A aba Consulta ganha a página "Listas de troca" pra quem quiser ver
tudo.

## 5. O que entra no código (resumo pro plano)

- `cycles-seed.ts` e `workout-plan-seed.ts`: a semana nova (ids mantidos). Blocos novos:
  `preparacao` e `alongamento`. Estimador: miolo ≤ 60 e total anunciado.
  `TEMPLATE_SEED_VERSION` e, se mudar exercício, `EXERCISE_SEED_VERSION` sobem.
- `all-templates.ts`: cardio pós-treino de 20 min nos superiores e 10 min nos inferiores.
- `tests/data/faixas.ts` e `OBJETIVO.md` §8.3: faixas novas. Fase 2 rebalanceada.
  `fase1-chun-li` e `fase2-smartfit` atualizados.
- Sequência: "dia ruim" (aquecimento + 2 exercícios salvos) conta.
- Rotina: modo carro / a pé / esteira, horários do §3.4, lembretes.
- Comida: seed das listas, receitas em porções, as réguas do §4.4, a lista de compras a
  partir da semana montada, "Trocar" no card da refeição.
- `OBJETIVO.md` e `CONTINUAR-AQUI.md` atualizados com as decisões C1–C4.

## 6. Respostas dela (2026-12-10)

1. **C1:** aprovado. O teto de 60 min vale pra força; o total anunciado é o pacote.
2. **C2:** cardio de academia só ter e qui. **Sábado e domingo continuam com caminhada +
   dança** (o acelerador de 5 km no fim de semana segue valendo).
3. **C3:** aprovado (quadríceps 17, peito 13; a fase 2 é rebalanceada junto).
4. **C4: (b)**, 10 min de esteira inclinada no fim do inferior ("quero chegar em menos
   tempo"). Inferior ~1h15–1h20. Cardio pós-treino: 10 min seg/qua/sex, 20 min ter/qui. No
   dia a pé, a caminhada substitui os dois.
5. **Proteína: 150–160 g.** Ela perguntou se 160–175 acelera. Resposta: não de forma que se
   veja. Acima de ~1,6–2,2 g por kg de massa magra (~71 kg → ~115–155 g) não há ganho extra
   de músculo nem de perda de gordura, e sai mais caro. As receitas do §4.3 são recalibradas
   no plano pra o dia ficar em 150–160 g com qualquer montagem (pisos por refeição 30/45/30/45,
   tetos que somem ~160). O que sobra vira carboidrato, nas mesmas 2.200.
6. **Quinta:** fica como está (~1h30 com o cardio).
