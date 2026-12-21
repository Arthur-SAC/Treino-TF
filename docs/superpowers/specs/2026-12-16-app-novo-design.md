# App novo (refeito do zero) — design

**Data:** 2026-12-16 · **Status:** aprovado por ela em 2026-12-16

**Conteúdo do objetivo:** `C:\Users\ASCalderon\Desktop\objetivo-2026-12.md`.
- Fica fora do repositório porque o repositório é **público**.
- Fases, atributos, níveis, metas, rotina do dia, compras e referências moram lá.
- Este documento define o **app**; aquele define **o que o app ensina e cobra**.
- A pesquisa que embasa o conteúdo está no scratchpad da sessão: `pesquisa-treino-dieta.md`, `pesquisa-th-saude.md`, `pesquisa-cabelo-pele-cores.md`.

## 1. Intenção

Ela é dev, mulher trans, e está na Fundação: perder a barriga, construir glúteo e coxa e criar o hábito, rumo à TH aos ~29. Ela acha o app atual bagunçado. Os motivos:
- conteúdo repetido e contraditório, com o velho convivendo com o novo;
- botões que só funcionam tocando de um jeito específico;
- abrir ou fazer um exercício marcava o item como feito sem ela querer;
- explicações escritas pra quem já sabe (ela fez o teste do joelho na parede errado);
- vídeos mostrando uma variação diferente da descrita.

O app novo precisa ser **fácil como Instagram/YouTube**, ter **o treino do jeito do Hevy**, **murais como o Pinterest** e **sensação de jogo**: responsivo, com micro-animações e feedback a cada toque. Ele deve guiar o dia dela em quatro períodos e fazer cada atributo subir de nível.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
1. Três abas: **Início, Lista, Progresso**.
2. **Uma fonte por informação.** Cada meta, exercício, produto, receita, medida e horário existe uma vez só. Toda tela lê dali. Mudar em um lugar muda em todos.
3. **Instrução de iniciante, otimizada pro resultado**, com a mesma estrutura em tudo (§5.3).
4. **Nada marca sozinho.** Toda conclusão é um gesto explícito e todo "feito" pode ser desfeito.
5. **Dia de medir trava o app**, com a válvula "adiar 1 vez". Toda medida mostra como medir.
6. **Polimento forte:** áreas de toque grandes, resposta imediata, animações curtas, celular primeiro e qualquer largura funcionando.

**Não-objetivos**
- Migrar dados. Ela não tem histórico a preservar; a única medição que vale é a de 16/12/2026, e ela entra como partida.
- Sincronizar com nuvem, ter login ou ter multiusuário. Os dados ficam só no aparelho.
- Funcionar em desktop além de "não quebrar".

**Anti-objetivos** (se acontecer, falhou mesmo funcionando)
- Duas telas dizendo coisas diferentes sobre o mesmo assunto.
- Um texto de instrução e um vídeo que discordam.
- Um item marcado como feito sem toque explícito no controle de marcar.
- Um rótulo visível que revele a transição ou a intimidade. Quem olhar o celular dela não pode deduzir nada.
- Código ou tela do app antigo sobrevivendo escondido depois da troca.

## 3. Restrições

- **Repositório e publicação:** mesmo repositório (`Arthur-SAC/Treino-TF`, público) e mesmo endereço (GitHub Pages, base `/Treino-TF/`).
- **APK:** o APK Capacitor com `@capgo/capacitor-updater` continua recebendo o web build.
- **Stack mantida:** React 18 + TypeScript + Vite + Tailwind + Dexie + Vitest + vite-plugin-pwa + Capacitor. O pipeline de deploy e o APK já funcionam, e trocar de stack não compra nada pra ela.
- **Animação:** pode entrar uma biblioteca (minha escolha: `motion`, ex-framer-motion), respeitando `prefers-reduced-motion`.
- **Publicar é perguntar:** `git push origin main` publica no celular dela. Sempre perguntar antes.
- **Nada pessoal no repositório:** fotos, PDFs e o doc do objetivo ficam fora. As fotos dela ficam só no IndexedDB do aparelho.
- **Seed versionada:** conteúdo semeado precisa de versão, e mudar o conteúdo sobe a versão. Lição antiga: sem isso a mudança não chega no celular.
- **Comida:** nunca sugerir cortar comida. A grama aparece em toda tela de comida e a semana vem fechada (memórias `comida_gramas_e_compras`, `melhorias_cinco_entregas_2026_10`).
- **Idioma:** pt-BR com acentuação correta. Copy franca, sem adoçar (`feedback_sem_amenizar`).

## 4. Abordagens consideradas

| | Caminho | Prós | Contras |
|---|---|---|---|
| A | Reformar o app atual em entregas | Rápido pra ter algo; preserva histórico | **Mantém a bagunça e os bugs**: as telas velhas penduradas nas novas. Ela rejeitou. |
| B | **App novo do zero, mesmo repositório e mesmo endereço** | Coerência total; uma fonte por informação desde o início; código antigo apagado na troca | Mais trabalho até a troca. O risco de perder histórico não existe, porque ela não tem histórico. |
| C | Só trocar as abas por 3 apontando pras telas atuais | Muito rápido | Não entrega atributos, níveis, períodos nem instrução nova. É arrumação. |

**Escolhido: B.** Ela pediu explicitamente que a bagunça não sobreviva. Como não há histórico, o único custo é o tempo.

## 5. O que ela decidiu (como decidiu)

### 5.1 Visual

- **Base:** "A com um pouco do C", aprovado em mockup.
  - **Do A (estilo Hevy):** estrutura limpa e vermelho `#B3122A` como única cor de ação.
  - **Do C (estilo Pinterest):** fundo creme `#F6F0E8`, cards brancos com sombra suave, título de tela com serifa (Georgia ou equivalente) e corpo sem serifa.
- **Cor por atributo/objetivo,** da paleta dela, usada só como borda ou acento:
  - vinho-tijolo `#9C2B1E`
  - verde-floresta `#1F4D3A`
  - petróleo `#0F4C5C`
  - berinjela `#3F1D4E`
  - cobre `#8B4A2B`
  - oliva `#556B2F`
  - marinho `#14213D`
- **Rosa nunca.**
- **Bloco "pra render mais":** borda verde-floresta. Conclusão de série no treino: verde-floresta.
- **Os mockups aprovados** ficam em `.superpowers/brainstorm/928-1797431530/content/`: `visual-ac-v2.html` e `lista-progresso.html`. São a referência visual da implementação.

### 5.2 Telas

**Início**
- Topo: fase (nome, semana), meta em uma linha e barra de progresso da fase.
- Atributos ativos da fase, como chips com nível ("Cintura · Nv 1").
- Um card por período: **antes do trabalho, no trabalho, depois do trabalho, antes de dormir**.
  - Cada card tem uma lista de itens com check, nome, resumo de uma linha e seta.
  - Todos os itens feitos fecham o período, com uma comemoração curta.
- Os itens vêm da fase e do dia da semana: sexta à noite é livre; o fim de semana tem as variantes A e B.

**Item aberto**
- Tela própria com a estrutura da §5.3.
- Botão fixo **"Marcar como feito"**, que é o único jeito de marcar fora do check da lista.
- Feito mostra "Desfazer".

**Lista**
- Busca global: exercício, produto, receita, medida, tudo.
- Card **Compras** em destaque no topo.
- Grade de cards por objetivo: Treino, Comida, Pele, Cabelo, Estilo, Movimento, Hábitos. A grade cresce conforme o doc do objetivo.
- Cada card abre em camadas. Exemplo: Treino → Fundação → Rotina → Quinta.
- Estilo/cabelo/referências em **mural** (Pinterest).

**Treino (sessão, do jeito do Hevy)**
- Cada exercício mostra as séries em linhas: número, "última vez" (peso × reps), kg editável, reps editável e check.
- **Só o check da série marca a série.** Ele dispara o descanso automático (contador com pausa).
- "ⓘ como fazer" abre a instrução completa, com o ajuste do aparelho.
- A sessão acaba com um resumo.

**Compras**
- Abas Mercado / Farmácia / Online.
- Itens agrupados por objetivo, com preço de referência, quantidade e check de comprado.
- Mostra o total que falta e quanto disso entra nos R$ 200/mês de cuidado/estilo.
- **A lista é derivada:** sai do que a fase e a semana pedem (cardápio da semana com gramas, rotina de pele, cabelo e pelos), nunca de uma lista digitada à parte.

**Progresso**
- Medidas atuais no topo: peso, cintura, cintura ÷ quadril, cada uma com a mudança.
- Gráfico de peso semanal contra a meta da fase.
- Lista de medidas com "ver todas".
- Galeria de fotos por data. Tocar numa foto compara lado a lado com a anterior.

**Dia de medir (trava)**
- Ao abrir no dia de medir, uma tela cheia cobre o app até concluir: peso → 3 fotos → fita.
- **Cada medida mostra como medir:** passo a passo e desenho.
- "Adiar pra amanhã" pode ser usado **1 vez por ciclo de medição**.
- **Cadência** (proposta aprovada no doc do objetivo): peso toda semana, em jejum e no mesmo dia; fita e fotos a cada 4 semanas.

### 5.3 Estrutura de toda instrução

Vale pra exercício, alongamento, teste, medida e rotina de pele ou cabelo. Campos, nessa ordem:

1. **Pra que serve** (uma linha).
2. **Quanto:** tempo, séries, repetições, descanso. Aparece como **etiqueta no topo** da tela, logo abaixo do nome (decisão dela em 2026-12-16), com tempo e quantidade juntos, ex. "5 a 8 min · 2×10 cada lado". Não é uma seção no meio do texto.
3. **Ajuste do aparelho**, quando houver aparelho.
4. **Passo a passo** numerado, um movimento por passo. **Passo com espera tem cronômetro** (decisão dela em 2026-12-16): aquecimento, segurar alongamento, pausa entre alongamentos, esperar um produto secar ou agir antes do próximo. O botão `▶ 2:00` fica no próprio passo; conta pelo horário de fim (funciona com a tela apagada), vibra e toca o som de fim de descanso uma vez, e nunca marca nada como feito.
5. **Pra render mais:** o detalhe que acelera o resultado (pausa de 1 s, descida em 2–3 s, amplitude, quão perto da falha). Traz uma marca de evidência fraca quando for o caso.
6. **Como saber se está certo:** onde sentir, o que ver.
7. **Erros comuns.**
8. **Como adaptar:** mais fácil e mais difícil.
9. **Vídeo** (opcional).
   - Só entra se mostrar **exatamente** a variação escrita.
   - O registro guarda quem conferiu e quando.
   - Sem vídeo conferido, não há vídeo.
   - Desenhos simples (SVG) são bem-vindos onde ajudam, como no joelho na parede.

### 5.4 Regras de interação

- Área de toque ≥ 44 px. A linha inteira de um item abre o item; **só o círculo de check marca**.
- Toda marcação mostra um toast "Desfazer" (~5 s) e também pode ser desmarcada direto.
- **Feedback imediato** em todo toque:
  - pressionar afunda;
  - check "estala" e vibra levemente (`navigator.vibrate`, quando disponível);
  - barra de nível enche animada;
  - período concluído ganha comemoração curta;
  - subir de nível ganha destaque.
- Animações ≤ ~300 ms, nunca bloqueando o uso. Com `prefers-reduced-motion`, o app troca por mudanças instantâneas.
- Gestos familiares: deslizar horizontal em carrosséis e pull-to-refresh desnecessário. Nada de gesto escondido como único caminho.

### 5.5 Fonte única (arquitetura do conteúdo)

- **Um catálogo de conteúdo** com entidades identificadas por id: Fase, Atributo (com níveis e critérios), Item de rotina, Exercício, Instrução, Produto, Receita, Medida, Vídeo.
- Telas **referenciam ids**. Nenhuma tela tem texto de conteúdo próprio.
- **Números-alvo** (metas de fase, critérios de nível, piso de cintura, proteína, ritmo de perda) num único módulo de objetivo, seguindo a regra vigente do `CLAUDE.md`.
- **Derivados são calculados, nunca copiados:** lista de compras, itens do dia, totais.
- **Testes garantem a integridade do catálogo:** todo id referenciado existe, toda instrução tem os campos obrigatórios e todo vídeo tem a conferência.

### 5.6 Dados

- Banco Dexie novo e limpo.
- A medição de 16/12/2026 entra como partida (valores no doc do objetivo).
- Fotos: só no aparelho.
- Backup e restauração local continuam existindo. Os dados ficam só no celular, e um aparelho perdido não pode levar tudo junto.

## 6. Ordem das entregas

O app novo é construído **ao lado** do antigo, sem que ela perca o app que usa agora:

1. Fundação técnica: catálogo e fonte única, tema, componentes de toque e animação, navegação de 3 abas.
2. Início + item aberto + atributos e níveis.
3. Treino estilo Hevy.
4. Progresso + dia de medir com instruções de medida.
5. Lista + busca + compras derivadas.
6. Conteúdo completo revisado pela pesquisa: treino da Fundação, cardápio e receitas (8 pratos + sobremesas), pele, cabelo, pelos, cores, hábitos, preparação TH.
7. **A troca:** o novo assume o endereço e **o código antigo é apagado**.

Cada entrega é mostrada a ela antes de seguir.

## 6.1 Decisões da revisão (2026-12-16)

**Dela**
- **O que sobrevive do app antigo:**
  - Ficam **lembretes/notificações** (o lado nativo Capacitor continua) e o **medidor de tom da voz**, este dentro do atributo Voz.
  - Saem na troca: Conquistas, modo carro, verba de comer fora como tela própria, Estilo em degraus como tela própria, aviso de APK novo.
  - O conteúdo de estilo é refeito dentro do atributo Estilo. Comer fora vira regra de comida (sexta livre) e não tela.
- **Discrição:** um **nome neutro fixo** por atributo, item e produto que exponha. O conteúdo real só aparece com a tela aberta. **Os 3 modos (público/casa/íntimo) saem.** O teste de discrição atual (`EXPOE`) passa a valer pra todo rótulo visível em lista, chip, card e aba.
- **Repositório público:** o conteúdo vai no bundle como hoje. Ela aceitou. Exceção: o doc do objetivo e as fotos continuam fora.

**Minhas (pode corrigir)**
- **Backup local fica:** é a única proteção dos dados que só existem no aparelho. Não é tela, é um item em Progresso.
- **Níveis:**
  - Critério mensurável (medida, carga, contagem de treinos ou de dias) é calculado pelo app.
  - Critério não mensurável é declarado por ela com um toque e confirmação.
  - Cada critério diz qual dos dois é.
- **Pré-TH não é fase sobreposta:** é a trilha do atributo Preparação TH, ativo desde a Fundação.
- **Barra da fase:** mostra o progresso médio dos critérios de saída da fase.
- **Conteúdo:**
  - Os seeds atuais servem de matéria-prima e são revisados pela pesquisa. O que falta (treino completo da Fundação, kcal, gramas, 8 receitas + sobremesas, preços) eu escrevo.
  - Ela aprova o conteúdo a cada entrega.
  - Até a entrega 6, as telas podem usar o conteúdo provisório já existente.
  - Valem **TH aos ~29** e **proteína 150–165 g**, porque são as decisões mais recentes.
- **Academia:** um treino só, com exercícios que toda Smartfit tem. O "ajuste do aparelho" ganha uma nota por academia quando diferir. A lista de aparelhos da segunda unidade não bloqueia.
- **Prévia:** um build do app novo num subcaminho do Pages (ex. `/Treino-TF/novo/`), com service worker próprio, aberto no navegador do celular. Na troca, o build novo assume `/Treino-TF/` e o APK. O IndexedDB antigo pode ser apagado, porque ela não tem histórico.
- **Postura** (aprovado por ela, com variações de posição sentada alternadas a cada pausa, ensinando o sentar feminino):
  - "Como sentar" ganha instrução completa no atributo Trabalho sentada: pés apoiados, quadril no fundo do assento, encosto, apoio de braço, monitor e alternar o cruzar de pernas.
  - A postura em pé e a caminhada ficam no atributo Gingado.
- **Limpeza:**
  - Na troca, saem o código antigo e os docs que contradizem o objetivo novo.
  - A lista de docs a apagar é mostrada a ela antes.
  - Arquivos não versionados dela não são tocados.

## 7. O que fica com quem constrói

Fica a critério de quem constrói, desde que respeite este documento:
- Estrutura de pastas.
- Formato do catálogo (TS tipado ou JSON validado).
- Estratégia de roteamento.
- Biblioteca de gráfico ou SVG próprio.
- Implementação das animações.
- Como o app novo convive com o antigo até a troca.

Restrição sobre a convivência: ela continua com o app atual funcionando no celular até a troca, e consegue ver o app novo antes da troca.
