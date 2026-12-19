import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { PRODUTOS_PELOS } from "./pelos";

// Fatia das finanças (E6, Task 19).
//
// - PRIVACIDADE (G19, repo público): aqui mora o MÉTODO, nunca os números dela. Nenhuma renda, parcela, empréstimo,
//   dívida ou valor dela entra no fonte, no texto ou no teste; os valores ficam no doc privado dela, fora do repo.
// - Item: anotar os gastos antes de dormir, todo dia, 2 min (o financas-n2 conta o item; 24 de 28 deixa a sexta da
//   noite livre e mais três noites de folga).
// - Guias: "Plano das contas" (N3: tudo numa lista, o de juros mais alto primeiro; o título nunca diz dívida) e
//   "Reserva" (N4: laser, congelamento e consultas antes da data de começar, em meses diferentes, e depois a
//   cirurgia; recebe o que passa da verba de cuidado e estilo, como o
//   aparador da Task 9: decisão dela, a Reserva paga o que passa).
// - Franco e sem culpa; comida nunca entra em corte (o ajuste é a ordem de pagar e a negociação).
// - Fontes: objetivo-2026-12 §4 (N1 anotar, N2 plano da dívida, N3 reserva pros itens grandes); Banco Central,
//   Relatório de Cidadania Financeira 2025 (rotativo e parcelado do cartão entre os créditos mais caros; superendivida-
//   mento crescente); Lei 14.181/2021 (Superendividamento: repactuação no Procon preservando o mínimo existencial);
//   Gal & McShane, J. Marketing Research 2012 (quitar contas inteiras, uma de cada vez, ajuda a seguir: base do "mais
//   fácil"); poupança automática e "pague-se primeiro" (Madrian & Shea 2001; Thaler & Benartzi 2004). Links no relatório.

const TODO = [0, 1, 2, 3, 4, 5, 6];
const APARADOR = (PRODUTOS_PELOS.find((p) => p.id === "aparador")?.nome ?? "aparador").toLowerCase();
const COMIDA_FORA = "Comida não entra em corte: proteína e prato cheio são parte do resultado do corpo.";

export const ITENS_FINANCAS: ItemRotina[] = [
  { id: "gastos", nome: "Anotar gastos", resumo: "2 min", periodo: "antes-dormir", dias: TODO, instrucao: "gastos", atributo: "financas" },
];

export const INSTRUCOES_FINANCAS: Record<Id, Instrucao> = {
  gastos: {
    praQueServe:
      "Ver pra onde o dinheiro vai, sem julgamento. É a base do Plano das contas: sem saber o que sai, não dá pra decidir o que pagar primeiro.",
    quanto: "2 min antes de dormir, todo dia. Sexta é noite livre: se não der, anote a sexta junto com o sábado.",
    passos: [
      "Abra o extrato do banco no celular: o Pix e o cartão do dia já estão lá.",
      "Anote cada gasto com o valor e uma categoria: comida, casa, transporte, cuidado e estilo, contas, lazer ou outros.",
      "Anote também o que pagou em dinheiro vivo, de cabeça.",
      "Feche. Hoje não se decide nada: só se anota.",
    ],
    praRenderMais:
      "No domingo, some cada categoria da semana: é a soma que mostra onde mexer, não o gasto de um dia. Anotar com a própria mão faz reparar no gasto mais do que só olhar o extrato, mas os estudos sobre isso são poucos.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "No fim do mês, a soma do que você anotou fica perto do que saiu no extrato.",
    errosComuns: [
      "Deixar acumular vários dias → vira tarefa grande e a memória falha.",
      "Usar a anotação pra se culpar → o número é informação, não nota sobre você.",
      `Tirar da comida pra conta fechar → ${COMIDA_FORA}`,
    ],
    adaptar: {
      maisFacil: "Noite pesada: anote só o total do dia.",
      maisDificil: "No domingo, compare cada categoria com a da semana anterior.",
    },
  },

  "plano-contas": {
    titulo: "Plano das contas",
    praQueServe:
      "Pôr todas as contas e parcelas numa lista só e decidir a ordem de pagar pelos juros. Pra quem ganha pouco, juro alto é o que mais tira dinheiro do mês: o rotativo do cartão e o cheque especial cobram mais que qualquer outra conta.",
    quanto: "Montar uma vez, numa noite calma ou no domingo. Revisar uma vez por mês, no dia em que o dinheiro entra.",
    passos: [
      "Liste tudo o que está no seu nome: cartão, parcelas, empréstimos, contas atrasadas e cheque especial.",
      "Pra cada um, anote quanto falta, a parcela, o dia de vencer e os juros ao mês.",
      "Não sabe os juros? Procure o CET, o custo total, no app do banco ou no contrato.",
      "Ponha em ordem, com o de juros mais alto no topo.",
      "Pague em dia as parcelas de todos, pra não somar multa e juros de atraso.",
      "O que sobrar no mês vai inteiro pro primeiro da lista.",
      "Quitou o primeiro: a parcela dele passa a ir pro próximo.",
      "Rotativo ou cheque especial no topo: peça ao banco pra trocar por parcelamento com juros menores.",
    ],
    praRenderMais:
      "Se as parcelas já comem o básico da casa (comida, moradia, luz, transporte), a Lei do Superendividamento (14.181/2021) permite renegociar as dívidas de consumo juntas (cartão, empréstimo, contas), num plano que preserva o mínimo pra viver: peça no Procon. Mutirões de renegociação do Procon, dos bancos e da Serasa costumam dar desconto em dívida antiga.",
    comoSaberSeEstaCerto: "Você sabe de cabeça qual é a próxima conta a quitar e quanto falta pra ela.",
    errosComuns: [
      "Pagar só o mínimo do cartão → o resto vai pro rotativo, o crédito mais caro.",
      "Pegar empréstimo novo pra pagar outro sem comparar → só troque se o CET for menor e a parcela couber.",
      "Pôr na sua lista conta que é de outra pessoa da casa → entra o que está no seu nome ou o que você combinou de pagar.",
      `Tirar da comida pra pagar parcela → ${COMIDA_FORA} O ajuste é a ordem de pagar e a negociação.`,
    ],
    adaptar: {
      maisFacil:
        "Se a lista inteira pesa, comece pela menor conta: quitar uma inteira cedo dá fôlego pra seguir. Num estudo com pessoas endividadas, quitar contas inteiras, uma de cada vez, ajudou a chegar até o fim. Depois volte à ordem dos juros.",
      maisDificil: "Com a lista pronta, ligue pro banco do primeiro da lista e peça proposta de quitação à vista com desconto.",
    },
  },

  "reserva-grande": {
    titulo: "Reserva",
    praQueServe:
      "Juntar, separado do dia a dia, o dinheiro das coisas grandes do objetivo: o laser, o congelamento e as consultas e, mais pra frente, a cirurgia. A Reserva também paga o que passa da verba de cuidado e estilo, pra nada sair da comida nem das contas.",
    quanto:
      "Uma transferência fixa por mês, no dia em que o dinheiro entra, mesmo pequena. O valor é seu e mora no seu Plano das contas, fora do app.",
    passos: [
      "Abra uma conta ou caixinha separada, com rendimento diário e saque na hora, com o nome Reserva.",
      "Escolha um valor fixo por mês que caiba depois das contas e da comida.",
      "Programe a transferência pro dia em que o dinheiro entra, antes de gastar.",
      "Primeiro, junte um colchão pra imprevisto: é ele que evita voltar pro cartão quando algo quebra.",
      "Com o colchão pronto, o resto vai pras coisas grandes pela data: o congelamento e o laser antes da data de começar, em meses diferentes; a cirurgia depois.",
      `Quando a Compras mostrar "Passa R$", como no ${APARADOR}, pague a diferença com a Reserva.`,
      "Tirou da Reserva: anote no gasto do dia e mantenha a transferência do mês seguinte.",
    ],
    praRenderMais:
      "Dinheiro que sai antes de você ver faz menos falta: a transferência automática no dia do pagamento é o que mais funciona pra guardar (o \"pague-se primeiro\"). Hoje, uma caixinha que rende 100% do CDI faz o dinheiro crescer mais que na poupança, com o mesmo saque na hora.",
    comoSaberSeEstaCerto: "A Reserva cresce todo mês sem você lembrar, e a compra que passa da verba não vira parcela no cartão.",
    errosComuns: [
      "Guardar na conta do dia a dia → some sem você perceber.",
      "Encher a Reserva com o rotativo aberto → primeiro o colchão e a conta cara; depois as coisas grandes.",
      "Parcelar no cartão o que passa da verba → espere a Reserva ter o valor.",
      "Usar a Reserva pra gasto comum do mês → ela é só pra imprevisto e coisa grande.",
    ],
    adaptar: {
      maisFacil: "Mês apertado: transfira qualquer valor, até simbólico, pra manter o hábito.",
      maisDificil: "Separe uma caixinha por objetivo, com o nome de cada um e quanto falta.",
    },
  },
};

export const FINANCAS = { itens: ITENS_FINANCAS, instrucoes: INSTRUCOES_FINANCAS } satisfies Fatia;
