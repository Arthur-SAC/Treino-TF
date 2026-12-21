import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { RESERVA_EMERGENCIA_MESES } from "../objetivo/metas";
import { PRODUTOS_PELOS } from "./pelos";

// Fatia das finanças (E6, Task 19).
//
// - PRIVACIDADE (G19, repo público): aqui mora o MÉTODO, nunca os números dela. Nenhuma renda, parcela, empréstimo,
//   dívida ou valor dela entra no fonte, no texto ou no teste; os valores ficam no doc privado dela, fora do repo.
// - Item: anotar os gastos antes de dormir, todo dia, 2 min (o financas-n2 conta o item; 24 de 28 deixa a sexta da
//   noite livre e mais três noites de folga).
// - Guias, na ordem dos níveis (decisão dela, 2026-12-21): "Plano das contas" (N3: tudo numa lista, o de juros mais
//   alto primeiro; o título nunca diz dívida), "Reserva de emergência" (N4: RESERVA_EMERGENCIA_MESES meses do custo
//   essencial, ANTES de laser e cirurgias; o custo é dela e o guia ensina a calcular), "Plano de morar junto" (N5: o
//   método, sem bairro nem valor) e "Reserva dos itens grandes" (N6: laser, consultas, o congelamento se ela decidir e
//   as cirurgias). Nenhuma reserva paga o que passa das verbas de cuidado e de estilo: o que passa espera o mês
//   seguinte (ou parcela sem juros), e a emergência só sai pra emergência.
// - Franco e sem culpa; comida nunca entra em corte (o ajuste é a ordem de pagar e a negociação).
// - Fontes: objetivo-2026-12 §4 (N1 anotar, N2 plano da dívida, N3 reserva de emergência, N4 morar junto, N5 itens
//   grandes); reserva de 3 a 6 meses do custo essencial e aluguel até ~30% da renda
//   (referências comuns de educação financeira, não estudo); Banco Central,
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
      "Anote cada gasto com o valor e uma categoria: comida, casa, transporte, cuidado, estilo, contas, lazer ou outros.",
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

  "reserva-emergencia": {
    titulo: "Reserva de emergência",
    praQueServe:
      "Ter dinheiro guardado pra um imprevisto grande sem voltar pro cartão nem pedir emprestado: perder a renda, um conserto do carro, um problema de saúde, qualquer imprevisto grande. Ela vem antes do laser e das cirurgias: sem ela, o primeiro imprevisto desmonta o resto do plano.",
    quanto:
      `O tamanho: ${RESERVA_EMERGENCIA_MESES} meses do seu custo essencial. Uma transferência fixa por mês, no dia em que o dinheiro entra, até completar. O valor é seu e mora no seu Plano das contas, fora do app.`,
    passos: [
      "Calcule o custo essencial de um mês: some só o que não dá pra cortar. Use as somas dos gastos anotados.",
      "Entra: comida (o mercado da Compras e o que você come fora) e transporte (combustível, ônibus, manutenção do carro).",
      "Entra também: as contas no seu nome ou que você combinou pagar (celular, internet, a sua parte da casa, remédio).",
      "Não entra: estilo, lazer, as verbas de cuidado e as parcelas que vão acabar.",
      `Multiplique esse total por ${RESERVA_EMERGENCIA_MESES}: é o tamanho da reserva. Anote no Plano das contas, fora do app.`,
      "Abra uma conta ou caixinha separada, com rendimento diário e saque na hora, com o nome Emergência.",
      "Programe a transferência fixa pro dia em que o dinheiro entra, antes de gastar.",
      "Quando ela completar, a mesma transferência passa a ir pro plano de morar junto.",
    ],
    praRenderMais:
      "Dinheiro que sai antes de você ver faz menos falta: a transferência automática no dia do pagamento é o que mais funciona pra guardar (o \"pague-se primeiro\"). Hoje, uma caixinha que rende 100% do CDI faz o dinheiro crescer mais que na poupança, com o mesmo saque na hora. Refaça a conta do custo uma vez por ano ou quando algo grande mudar.",
    comoSaberSeEstaCerto: `A caixinha Emergência tem ${RESERVA_EMERGENCIA_MESES} vezes o seu custo essencial, e você não mexeu nela sem um imprevisto de verdade.`,
    errosComuns: [
      "Usar a emergência pra compra que passou da verba (aparador, roupa, perfume) → o que passa espera o mês seguinte ou parcela sem juros.",
      "Guardar na conta do dia a dia → some sem você perceber.",
      "Encher a emergência com o rotativo aberto → primeiro tire o rotativo e o cheque especial do Plano das contas.",
      "Tirou por um imprevisto e parou → volte a transferência no mês seguinte até completar de novo.",
    ],
    adaptar: {
      maisFacil: "Comece com a meta de 1 mês do custo essencial: chegar nela já tira você do cartão no primeiro imprevisto.",
      maisDificil: "Com a emergência cheia, deixe uma parte rendendo em título do Tesouro Selic, que também tem saque rápido.",
    },
  },

  "morar-junto": {
    titulo: "Plano de morar junto",
    praQueServe:
      "Transformar o morar junto numa conta que fecha: quanto custa por mês, quanto custa pra entrar, como vocês dividem e quando dá pra começar a procurar. Vem depois da reserva de emergência, que continua guardada.",
    quanto:
      "Montar numa conversa com ela, num domingo calmo. Revisar a cada 3 meses, junto com o Plano das contas.",
    passos: [
      "Custo de cada mês: aluguel, condomínio, IPTU, luz, água, gás, internet e o mercado das duas.",
      "Custo de entrar: caução ou seguro-fiança, mudança, os primeiros móveis e eletros, e as taxas do contrato.",
      "Combinem a divisão: meio a meio ou proporcional ao que cada uma ganha. Escrevam o combinado.",
      "Referência comum: o aluguel com condomínio fica até perto de 30% do que vocês duas ganham juntas.",
      "Filtros da busca: aceita cachorro, perto do trabalho e da academia, e dá pra fazer o dia sem carro.",
      "Abra uma caixinha Casa e mande pra ela a transferência que ia pra emergência, até juntar o custo de entrar.",
      "Comece a procurar quando: as contas de juros altos estiverem quitadas, a emergência estiver cheia e a caixinha Casa cobrir o custo de entrar.",
    ],
    praRenderMais:
      "Antes de assinar, vivam um mês de teste no papel: separem todo mês o valor do aluguel e das contas como se já morassem juntas. Se esse mês fecha sem aperto, a conta está certa; o que foi separado vai pra caixinha Casa.",
    comoSaberSeEstaCerto: "Vocês duas sabem o custo de cada mês, o custo de entrar, a divisão e o que falta pra começar a procurar.",
    errosComuns: [
      "Olhar só o aluguel → condomínio, IPTU e contas costumam somar boa parte do aluguel.",
      "Gastar a reserva de emergência na mudança → ela continua guardada depois da mudança.",
      "Fechar contrato com as contas caras ainda abertas → a parcela e o aluguel juntos apertam o mês.",
      "Esquecer a caução e os móveis → é o custo que pega de surpresa.",
    ],
    adaptar: {
      maisFacil: "Comecem só pelo custo de cada mês, numa lista simples, sem buscar imóvel ainda.",
      maisDificil: "Visitem dois ou três lugares que passam nos filtros, só pra calibrar o preço real.",
    },
    praVoces: "É o plano de vocês duas: decidam juntas a divisão e os filtros, e a caixinha Casa cresce com as duas.",
  },

  "reserva-grande": {
    titulo: "Reserva dos itens grandes",
    praQueServe:
      "Juntar, separado do dia a dia e da emergência, o dinheiro das coisas grandes do objetivo: o laser, as consultas, o congelamento (se você decidir mantê-lo) e, mais pra frente, as cirurgias do seu plano. Começa depois da reserva de emergência e do plano de morar junto.",
    quanto:
      "Uma transferência fixa por mês, no dia em que o dinheiro entra, mesmo pequena. O valor é seu e mora no seu Plano das contas, fora do app.",
    passos: [
      "Abra uma caixinha separada da Emergência e da Casa, com rendimento diário, com o nome Reserva.",
      "Escolha um valor fixo por mês que caiba depois das contas, da comida, da emergência e da caixinha Casa.",
      "Programe a transferência pro dia em que o dinheiro entra, antes de gastar.",
      "Ordem pela data: o laser e as consultas antes da data de começar, em meses diferentes; o congelamento, se decidir, também antes; as cirurgias depois.",
      `Compra que passou da verba, como o ${APARADOR}: espere o mês seguinte ou parcele sem juros. A Reserva não paga verba.`,
      "Tirou da Reserva pra um item grande: anote no gasto do dia e mantenha a transferência do mês seguinte.",
    ],
    praRenderMais:
      "Dinheiro que sai antes de você ver faz menos falta: a transferência automática no dia do pagamento é o que mais funciona pra guardar (o \"pague-se primeiro\"). Pacote de laser pago de uma vez costuma sair mais barato por sessão: juntar antes e pagar à vista rende desconto.",
    comoSaberSeEstaCerto: "A Reserva cresce todo mês sem você lembrar, e cada item grande é pago à vista, sem parcela no cartão.",
    errosComuns: [
      "Começar a Reserva antes da emergência → o primeiro imprevisto leva tudo.",
      "Guardar na conta do dia a dia → some sem você perceber.",
      "Parcelar no cartão um item grande → espere a Reserva ter o valor.",
      "Usar a Reserva pra gasto comum do mês ou pra compra que passou da verba → ela é só pros itens grandes.",
    ],
    adaptar: {
      maisFacil: "Mês apertado: transfira qualquer valor, até simbólico, pra manter o hábito.",
      maisDificil: "Separe uma caixinha por item, com o nome de cada um e quanto falta.",
    },
  },
};

export const FINANCAS = { itens: ITENS_FINANCAS, instrucoes: INSTRUCOES_FINANCAS } satisfies Fatia;
