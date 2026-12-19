import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { ITENS_COMIDA } from "./comida";

// Fatia do RPG (E6, Task 17).
//
// - Itens: a preparação no tempo parado do expediente (seg–qui; sexta sai às 13h) e a mesa do sábado A. Os dois são
//   opcionais: tempo parado nem sempre existe, e mesa cancelada não é falha dela; nenhum critério conta os dois
//   (rpg-n2 é declarado). A mesa abre o guia das mesas.
// - O que comer na mesa já é da comida (Task 6: Lanche da mesa, Amendoim porcionado e o Jantar do sábado A): o guia
//   aponta pros itens pelo nome, sem repetir grama nem receita.
// - Guias: as mesas (as duas, a do prédio e a da casa de um amigo) e o sistema próprio a duas (N2), sem o nome da
//   noiva. Sem mexer no A/B: a âncora SEMANA_A_PADRAO fica onde está (P23).
// - Fontes: objetivo-2026-12 §4 (RPG: as duas mesas, preparação no tempo parado, sistemas próprios com a noiva no N2)
//   e §5 (fim de semana A, semana sim, semana não, a partir das 15h); a vida dela (escrever histórias e RPG é sonho
//   fora do trabalho; pouco tempo de qualidade com a noiva). Links no relatório.

const SEG_A_QUI = [1, 2, 3, 4];
const nome = (id: string) => ITENS_COMIDA.find((i) => i.id === id)?.nome ?? id;
const LANCHE_MESA = nome("lanche-mesa");
const AMENDOIM = nome("amendoim");
const JANTAR = nome("jantar-fds");

export const ITENS_RPG: ItemRotina[] = [
  {
    id: "rpg-preparo", nome: "Preparar a mesa", resumo: "no tempo parado, se houver", periodo: "no-trabalho", dias: SEG_A_QUI,
    instrucao: "rpg-preparo", atributo: "rpg", opcional: true,
  },
  {
    id: "mesa-rpg", nome: "Mesa de RPG", resumo: "a partir das 15h", periodo: "depois-trabalho", dias: [6], variante: "A",
    instrucao: "rpg-mesas", atributo: "rpg", opcional: true,
  },
];

export const INSTRUCOES_RPG: Record<Id, Instrucao> = {
  "rpg-preparo": {
    praQueServe:
      "Usar o tempo parado do expediente pra adiantar a mesa, e o sábado ser só diversão, sem preparar tudo na véspera. Escrever histórias é um dos seus sonhos fora do trabalho: este é o espaço dele.",
    quanto: "Um pedaço pequeno, de segunda a quinta, só quando o trabalho der um tempo parado. Fica fora da conta do dia: dia sem tempo parado não é dia perdido.",
    passos: [
      "Abra o caderno ou o arquivo da campanha, sempre o mesmo.",
      "Leia a última anotação pra lembrar onde parou.",
      "Escolha uma coisa só: uma cena, um personagem, um mapa, um nome ou uma regra.",
      "Escreva até o tempo parado acabar ou a coisa ficar pronta.",
      "Deixe uma linha dizendo qual é o próximo pedaço.",
    ],
    praRenderMais:
      "Prepare situações, não roteiros: um lugar, quem está lá, o que essa pessoa quer e o que acontece se ninguém fizer nada. A mesa decide o resto, e nada se perde quando o grupo vai pra outro lado.",
    comoSaberSeEstaCerto: "Na sexta, você abre o caderno e já tem o que precisa: o sábado não vira dia de preparo.",
    errosComuns: [
      "Preparar a sessão inteira de uma vez → um pedaço por dia.",
      "Anotar em lugares diferentes → um caderno ou um arquivo só.",
      "Preparar quando o trabalho está pedindo → só no tempo parado de verdade.",
    ],
    adaptar: {
      maisFacil: "Só anote uma ideia numa linha.",
      maisDificil: "Feche uma cena inteira: o lugar, quem está lá, o que cada um quer e o que acontece se ninguém agir.",
    },
  },

  "rpg-mesas": {
    titulo: "As mesas do fim de semana A",
    praQueServe:
      "A mesa é descanso com gente de quem você gosta, e é ela que ajuda a semana a ter sentido. Este guia junta o que fazer pra mesa caber no plano sem pedir comida na hora.",
    quanto:
      "No fim de semana A, semana sim, semana não, no sábado a partir das 15h. São duas mesas: uma no prédio e outra na casa de um amigo. Fica fora da conta do dia: mesa cancelada não é falha sua.",
    passos: [
      "Na sexta, confira qual das duas mesas é a do sábado.",
      `Nas duas, o ${LANCHE_MESA} vai na bolsa térmica com o gelo; o item dele diz o que levar.`,
      `O ${AMENDOIM} já vai pesado no pote; o pacote fica em casa.`,
      `Mesa no prédio: o ${JANTAR} do sábado vai na marmita quente, pra comer na pausa.`,
      "Mesa na casa do amigo: jante em casa quando voltar, com o prato do dia.",
      "Leve a garrafa de água cheia; no calor da tarde ela acaba antes da mesa.",
      "Combine com o grupo a hora da pausa e coma nela, não no meio da cena.",
      "No fim, anote em duas linhas o que ficou pra próxima sessão.",
    ],
    praRenderMais:
      "Comer na pausa combinada segura a fome da noite e tira a vontade de pedir comida no fim da mesa. Se o grupo pedir, você já tem a sua parte: diga que já trouxe e fique na conversa.",
    comoSaberSeEstaCerto: "Você volta pra casa contente, sem ter pedido nada, e o jantar cabe no dia.",
    errosComuns: [
      "Esquecer de comer durante a mesa → chega na noite com fome demais.",
      "Deixar o wrap fora da bolsa térmica → no calor da tarde ele estraga.",
      "Pedir comida com o grupo no fim → o lanche e o jantar já são a sua parte.",
    ],
    adaptar: {
      maisFacil: "Mesa cancelada ou sem energia: o sábado A segue com a comida dele, e não há nada a compensar.",
      maisDificil: "Conduza uma sessão curta, de uma cena, com o que você preparou no tempo parado.",
    },
  },

  "rpg-sistemas": {
    titulo: "Sistema próprio",
    praQueServe:
      "Criar um sistema de RPG seu, junto com a sua noiva, e levar pra mesa: é o nível 2 do RPG. Escrever regras e histórias treina o mesmo músculo do game design, que é um dos caminhos que você quer pra fora do dev.",
    quanto: "Uma sessão de criação a duas a cada semana ou a cada 15 dias, quando as duas tiverem energia. Pode ser numa chamada.",
    passos: [
      "Decidam juntas o tema e o que os personagens fazem no jogo.",
      "Escolham a jogada básica: o que se rola, contra o quê e o que conta como sucesso.",
      "Escrevam a ficha de personagem em meia página.",
      "Testem a regra numa cena curta, só vocês duas.",
      "Anotem o que travou e mudem uma regra por vez.",
      "Levem o sistema pra uma das mesas, numa sessão única.",
    ],
    praRenderMais:
      "Partir de um sistema que já existe e trocar só uma parte é mais rápido que criar tudo: os de licença aberta, como o Fate, deixam adaptar à vontade. Teste cedo e curto: uma cena jogada ensina mais que dez páginas escritas.",
    comoSaberSeEstaCerto: "Alguém de fora da criação joga uma cena e entende as regras sem vocês explicarem tudo.",
    errosComuns: [
      "Escrever o livro inteiro antes de testar → teste a jogada básica primeiro.",
      "Criar regra pra cada situação → uma jogada básica cobre quase tudo.",
      "Esperar uma tarde livre inteira pra criar → uma chamada curta já anda.",
    ],
    adaptar: {
      maisFacil: "Façam um jogo de uma página só.",
      maisDificil: "Escrevam uma aventura curta pronta pro sistema e levem pro grupo da mesa.",
    },
    praVoces:
      "Criar juntas é tempo de qualidade no meio da semana, mesmo quando vocês não se veem: uma chamada de criação conta como encontro. Cada uma fica dona de uma parte (regras ou mundo), e as duas jogam o teste.",
  },
};

export const RPG = { itens: ITENS_RPG, instrucoes: INSTRUCOES_RPG } satisfies Fatia;
