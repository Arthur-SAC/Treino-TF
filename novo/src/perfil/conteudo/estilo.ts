import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina, Produto } from "@/catalogo/tipos";
import { VERBA_ESTILO_MES } from "../objetivo/metas";

// Fatia de cores e estilo (E6, Task 10; correção do objetivo, 2026-12-21): o teste da janela, a paleta quente, o
// termômetro do que passa em casa, os degraus, o tamanho pela medida do quadril, a peça da semana no sábado, os dois
// perfumes e a ordem de compra que cabe na verba própria do estilo.
//
// - Fonte: objetivo-2026-12 §4 (Estilo: três palavras, termômetro, lingerie, discrição física, perfume) e §6 (cores);
//   conferência de 2026-12-21, respostas 3 (dourado + teste), 4 (dois perfumes) e 22 (verba própria de 200);
//   pesquisa-cabelo-pele-cores §3 (contraste médio-alto; paleta de interseção); estilo em degraus de 2026-11 (vermelho
//   sim, rosa nunca, tamanho pela medida do quadril); busca de 2026-12-18 (tecido que respira no calor). Preços dos
//   perfumes: busca de 2026-12-21 (fontes no relatório do lote 2).
// - Paleta quente é o padrão (pelas fotos dela: quente/oliva, contraste médio-alto). O teste da janela só CONFIRMA:
//   não trava peça nenhuma. Se der frio, troca o metal (dourado → prata) e o creme pelo branco; o resto fica.
// - Discrição: a casa NÃO é o lugar seguro. Em casa, andrógina; na rua e com amigos, um pouco mais de folga. Nada que a
//   família leia como feminino fica à vista, no varal ou no pacote.
// - Rótulo visível neutro: "Roupa de casa", "Peça extra", "Perfume da noite". Na peça extra e no perfume da noite, o que
//   é íntimo fica só no praVoces (fora da busca); o resto do texto fala em "ocasião especial".
// - Rosa, lavanda e pastel só aparecem como o que evitar (errosComuns). Vermelho é a cor de destaque.

export const ITENS_ESTILO: ItemRotina[] = [
  {
    id: "estilo-semana", nome: "Peça da semana", resumo: "Olhar a lista e escolher 1 peça", periodo: "depois-trabalho", dias: [6],
    instrucao: "estilo-semana", atributo: "estilo",
  },
];

const VERBA = `R$ ${VERBA_ESTILO_MES}`;

// ─── Produtos ───────────────────────────────────────────────────────────────
// Preço de referência: roupas de 2026-12-18 (kit de 5 de algodão cintura alta ~R$ 58–69 em vitrine; peças em promoção
// de loja de departamento e brechó, estimativa); perfumes de 2026-12-21 (vitrine de farmácia e marketplace); argola e
// peça extra, estimativa de vitrine online. Nenhuma peça espera nível (o teste da janela não trava nada): a ordem
// de compra (abaixo) é que reparte a verba mês a mês.

const peca = (id: string, nome: string, precoRef: number, unidade: string, extra: Partial<Produto> = {}): Produto => ({
  id, nome, lugar: "online", precoRef, unidade, atributo: "estilo", instrucao: `p-${id}`, ...extra,
});

const PECAS: Produto[] = [
  peca("roupa-casa", "Roupa de casa", 60, "kit 5", { duraDias: 365 }),
  peca("perfume-dia", "Perfume de dia", 70, "frasco 200 ml", { duraDias: 120 }),
  peca("argola", "Argola dourada", 25, "par"),
  peca("perfume-noite", "Perfume da noite", 190, "frasco 100 ml"),
  peca("calca", "Calça", 90, "unidade"),
  peca("peca-roupa", "Peça de roupa", 45, "unidade"),
  peca("peca-extra", "Peça extra", 45, "unidade"),
  peca("short-casa", "Short de casa", 45, "unidade"),
];

/**
 * A ordem de compra que cabe na verba do estilo, mês a mês (decisão dela, 2026-12-21: estilo com verba própria).
 * Primeiro o que ela usa todo dia, depois o perfume da noite sozinho (é o mais caro), depois as peças da rua. Só peças
 * novas: a reposição (perfume de dia ~4 meses depois da compra, roupa de casa ~12) corre pelo `duraDias` e, se cair
 * junto de uma peça nova e não couber, empurra a peça nova pro mês seguinte (o texto da Peça da semana diz isso; o
 * teste não promete que cabe). O teste fixa: cada mês cabe na verba e toda peça aparece uma vez.
 * Vira `depoisDe` (fila de compra): a peça nova de um mês só aparece na Compras quando as peças novas do mês anterior
 * já foram compradas, ou puladas com "Não quero", num mês que passou (vale a primeira compra de cada uma).
 */
export const ORDEM_COMPRA_ESTILO: readonly (readonly Id[])[] = [
  ["roupa-casa", "perfume-dia", "argola"],
  ["perfume-noite"],
  ["calca", "peca-roupa", "peca-extra"],
  ["short-casa"],
];

export const PRODUTOS_ESTILO: Produto[] = PECAS.map((p) => {
  const mes = ORDEM_COMPRA_ESTILO.findIndex((ids) => ids.includes(p.id));
  return mes > 0 ? { ...p, depoisDe: [...ORDEM_COMPRA_ESTILO[mes - 1]] } : p;
});

const produto = (id: Id) => PRODUTOS_ESTILO.find((p) => p.id === id)!;
const somaDoMes = (ids: readonly Id[]) => ids.reduce((t, id) => t + produto(id).precoRef, 0);
const listaNomes = (nomes: string[]) => (nomes.length < 2 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`);
const PASSOS_ORDEM = ORDEM_COMPRA_ESTILO.map(
  (ids, i) => `${i + 1}º mês: ${listaNomes(ids.map((id) => produto(id).nome))} (perto de R$ ${somaDoMes(ids)}).`,
);

// O teste da janela: mesmo preparo, mesma luz, selfies lado a lado.
const PREPARO = [
  "Prenda o cabelo, lave o rosto e fique sem maquiagem.",
  "Fique de frente pra janela, de dia, sem sol batendo direto no rosto, com a luz do cômodo apagada.",
];

export const INSTRUCOES_ESTILO: Record<Id, Instrucao> = {
  "estilo-semana": {
    titulo: "Peça da semana",
    praQueServe:
      "Um passo pequeno por semana pro guarda-roupa que você quer, sem passar da verba: no sábado você olha, escolhe e decide se compra neste mês.",
    quanto: `Todo sábado, uns 10 min. A verba do estilo é de ${VERBA} por mês; pular não cobra nada.`,
    passos: [
      "Se ainda não fez o teste da janela, faça neste sábado: é rápido e grátis. Ele só confirma a paleta, não trava compra nenhuma.",
      "Abra a Compras e veja quanto está livre na linha do Estilo.",
      "A Compras mostra só as peças da vez, na ordem abaixo. Marque o que comprou: as do mês seguinte aparecem quando o mês virar.",
      "Peça que você não quer: toque em Não quero na Compras. Ela sai da verba e a fila anda; desfaz pelo check.",
      ...PASSOS_ORDEM,
      "Reposição: o perfume de dia volta pra Compras uns 4 meses depois da compra, e a roupa de casa uns 12 meses depois.",
      "Se a reposição cair no mesmo mês de uma peça nova e as duas não couberem, a reposição vem primeiro e empurra a peça nova pro mês seguinte.",
    ],
    praRenderMais:
      "Brechó, bazar e promoção de loja de departamento esticam a verba: o que sobrar no mês adianta a peça seguinte. Leia o tecido na etiqueta antes de olhar a cor: no calor, é ele que decide se você vai usar.",
    comoSaberSeEstaCerto: "No fim do mês a linha do Estilo fechou e você tem uma peça a mais que usa de verdade.",
    errosComuns: [
      "Comprar a peça de outro mês porque estava barata.",
      "Pedir entrega em casa: o pacote vem com a marca da loja (veja o termômetro).",
      "Escolher o tamanho pela letra, e não pela medida.",
    ],
    adaptar: {
      maisFacil: "Sábado cheio: só olhe a lista, sem decidir.",
      maisDificil: "Antes da próxima compra, monte um visual inteiro de um estilo com o que você já tem.",
    },
  },

  // ─── Guias: teste, paleta, termômetro, degraus e medidas ──────────────────
  "teste-janela": {
    titulo: "Teste da janela: confirmar a paleta",
    praQueServe:
      "Confirmar o que as suas fotos já mostraram: fundo de pele quente, que pede dourado e creme perto do rosto. É uma conferência rápida: a paleta já vale e o teste não trava compra nenhuma.",
    quanto: "Uma vez, de dia, uns 5 min. Grátis: uma peça branca e uma creme, papel alumínio e algo dourado (bijuteria ou papel de bombom).",
    passos: [
      ...PREPARO,
      "Segure a peça branca embaixo do queixo e tire uma selfie sem filtro. Troque pela creme e tire outra.",
      "Faça o mesmo com o alumínio (prata) e com o dourado.",
      "Ponha as fotos lado a lado e veja qual de cada par deixou o rosto mais vivo.",
      "Creme e dourado acenderam: confirmado, siga a paleta e marque o nível 2 de Estilo.",
      "Branco e prata acenderam: troque o dourado pela prata e o creme pelo branco. O resto da paleta continua igual.",
    ],
    praRenderMais:
      "Mostre as fotos pra alguém de confiança sem dizer qual é qual: o olho de fora erra menos. Na dúvida, repita em outro dia, na mesma janela.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "O tom certo acende a pele: rosto mais uniforme, olheira e marcas mais leves.",
    errosComuns: [
      "Fazer na luz amarela de lâmpada: puxa tudo pro quente e engana o teste.",
      "Usar filtro ou o modo beleza da câmera.",
      "Decidir pela peça que você acha mais bonita, e não pelo rosto.",
    ],
    adaptar: {
      maisFacil: "Sem peça creme: um pano de prato ou uma fronha cor de creme serve.",
      maisDificil: "Repita com um batom ou papel laranja-tijolo contra um vinho-cereja: se o tijolo favorece, é quente.",
    },
  },
  paleta: {
    titulo: "Sua paleta: as cores que valorizam",
    praQueServe:
      "Pelas suas fotos, o fundo da sua pele é quente, puxando pro oliva, com contraste médio-alto de cabelo e olho escuros: cor quente e intensa perto do rosto valoriza, cor clara e apagada some com você. A paleta decide o que entra na compra.",
    quanto:
      "Vale pra tudo que fica perto do rosto: camiseta, camisa, casaco, faixa de cabelo, batom e acessório. Da cintura pra baixo dá pra variar mais.",
    passos: [
      "A base: preto-café, no lugar do preto puro, e chocolate.",
      "Vinho e vermelho verdadeiro: o vermelho é a sua cor de destaque.",
      "Verde-floresta e verde-garrafa.",
      "Azul-petróleo, marinho e berinjela.",
      "Os quentes, que são os seus: tijolo, ferrugem, terracota, mostarda escura e oliva.",
      "Perto do rosto, creme no lugar do branco.",
      "Metal dourado: brinco, argola, relógio e armação de óculos.",
      "Se o teste da janela der frio, troque o dourado pela prata e o creme pelo branco. Só isso muda.",
    ],
    praRenderMais:
      "Uma peça vermelha por visual e o resto nas escuras: destaca sem chamar atenção demais. Combinações que funcionam: petróleo com vinho, chocolate com verde-floresta, terracota com marinho, oliva com creme.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Com a cor certa, as pessoas comentam que você está com cara boa, e não que a roupa é bonita.",
    errosComuns: [
      "Evitar perto do rosto: rosa, de qualquer tom, nunca.",
      "Evitar lavanda e pastel: apagam o contraste do seu rosto.",
      "Evitar tons lavados e acinzentados, como bege-acinzentado e verde-água claro.",
      "Evitar preto puro e branco puro colados no rosto: troque por preto-café e creme.",
    ],
    adaptar: {
      maisFacil: "Na dúvida, fique nas cores da base (preto-café, chocolate, vinho, verde-floresta, marinho): funcionam em qualquer pele.",
      maisDificil: "No brechó, abra o mural de Cores no celular e compare a peça com os pinos.",
    },
  },
  "estilo-termometro": {
    titulo: "Termômetro: o que passa e onde",
    praQueServe:
      "Saber, antes de comprar e antes de vestir, o que passa em cada lugar. Em casa é onde menos passa: lá você fica andrógina, sem nada que a família leia como feminino. Na rua e com amigos há um pouco mais de folga.",
    quanto: "Leia uma vez e volte aqui antes de cada compra nova.",
    passos: [
      "Em casa: andrógina. Camiseta reta, short ou calça de corte neutro, cores escuras da paleta. Roupa de baixo fica por baixo.",
      "Em casa passam: jardineira e bandana.",
      "Com amigos: a argola dourada. Ponha quando sair e tire antes de chegar em casa.",
      "Na rua: calça de cintura alta e camiseta reta na paleta. O caimento marca a cintura sem chamar atenção.",
      "Pacote: peça a entrega no trabalho ou na casa de alguém de confiança. O pacote vem com a marca da loja.",
      "Roupa de baixo e peça extra: lave à mão e seque no seu quarto, nunca no varal da casa.",
      "Guarde a peça extra, a argola e o perfume da noite numa necessaire fechada, no seu canto.",
      "Perfume: em casa, nenhum. O de dia você passa só na hora de sair.",
    ],
    praRenderMais:
      "Uma peça nova por vez em casa: o que entra devagar não chama atenção. Se uma peça gerar pergunta, ela volta pra rua ou pra necessaire e você testa outra mais neutra.",
    comoSaberSeEstaCerto: "Ninguém em casa comentou sua roupa, e o que é só seu fica na necessaire.",
    errosComuns: [
      "Achar que em casa dá pra ser mais livre: é o contrário.",
      "Passar perfume em casa: o cheiro fica no quarto.",
      "Esquecer a argola na orelha ao chegar em casa.",
      "Deixar pacote com a marca da loja chegar em casa.",
      "Secar roupa de baixo no varal da casa.",
    ],
    adaptar: {
      maisFacil: "Na dúvida sobre uma peça, ela é de rua.",
      maisDificil: "Monte um visual de rua que vire visual de casa só tirando a argola e trocando a camiseta.",
    },
  },
  "estilo-degraus": {
    titulo: "Estilo em degraus",
    praQueServe:
      "Montar o guarda-roupa aos poucos, do que você mais usa ao que mais aparece, sem passar da verba e no ritmo que é seguro pra você: andrógina em casa, um pouco mais de folga na rua e com amigos. As três palavras do seu estilo: aconchegante, forte e sensual. Forte na rua, entregue na intimidade.",
    quanto: `O estilo tem verba própria: ${VERBA} por mês pra roupa, acessório e perfume, separada da verba de cuidado (pele, cabelo e pelos). A ordem de compra está na Peça da semana; pular não cobra nada.`,
    passos: [
      "Degrau 1: o teste da janela, grátis, e a paleta quente. O dourado já vale.",
      "Degrau 2, em casa: roupa de baixo de algodão por baixo e um short de corte neutro, pela medida do quadril. Nada que a família leia como feminino.",
      "Degrau 2, na rua: calça de cintura alta e camiseta reta na paleta, e o perfume de dia.",
      "Degrau 2, com amigos: a argola dourada.",
      "Degrau 3: um visual completo de cada estilo, misturando o que você já tem.",
      "Cozy (aconchegante): malha macia e larga, short de moletom fino, chocolate e vinho.",
      "Artista: camisa aberta de linho ou viscose, calça pantalona, terracota e oliva.",
      "Geek: camiseta de jogo ou de RPG numa cor da paleta, com a calça de cintura alta.",
      "Forte e sensual: vermelho como peça de destaque, uma por visual, e o perfume certo pra cada hora.",
    ],
    praRenderMais:
      "No calor, tecido que respira vale mais que a peça da moda: algodão, linho e viscose, com caimento solto. Poliéster segura suor e esquenta. Cor escura esquenta mais no sol direto, por isso o tecido leve. Corte reto no tamanho certo feminiza mais que peça cheia de detalhe.",
    comoSaberSeEstaCerto: "Você usa toda peça que comprou pelo menos uma vez por semana, e a verba fecha o mês.",
    errosComuns: [
      "Rosa nunca, nem como detalhe.",
      "Comprar pra quando emagrecer: compre pro corpo de agora.",
      "Poliéster e tecido grosso no calor: suor e espinha nas costas.",
      "Usar em casa peça que a família lê como feminina.",
    ],
    adaptar: {
      maisFacil: "Mês apertado: pule o estilo. Nada se perde, a lista continua lá.",
      maisDificil: "Com folga na verba, troque um conjunto barato por uma peça melhor, e não por duas.",
    },
  },
  "estilo-medidas": {
    titulo: "Tamanho certo: pela medida, não pela letra",
    praQueServe:
      "Peça apertada na coxa achata o glúteo e marca a barriga; peça folgada perde o caimento. A letra muda de loja pra loja; a medida do quadril não.",
    quanto: "Antes de toda compra de roupa de baixo, short e calça. A medida mais nova está no Progresso.",
    passos: [
      "Abra o Progresso e anote a medida do quadril mais recente.",
      "No site ou na loja, abra a tabela de medidas da marca.",
      "Procure a linha que contém a sua medida do quadril e ignore o nome do tamanho.",
      "Roupa de baixo e short vão pela medida do quadril: hoje costuma dar XG; confira na tabela a cada compra.",
      "Calça também vai pelo quadril; se a cintura sobrar, um cinto ou a costureira resolvem.",
      "Camiseta e camisa vão pelo ombro: a costura na ponta do ombro, sem cair no braço.",
      "Entre dois tamanhos, leve o maior em tecido sem elástico e o menor em malha.",
    ],
    praRenderMais:
      "O tamanho muda na Fundação: a cintura desce e o quadril fica. Compre poucas peças por vez e confira a tabela de novo a cada medição.",
    comoSaberSeEstaCerto: "A peça não marca a coxa, não enrola na cintura e você não precisa puxar ela pra baixo ao andar.",
    errosComuns: [
      "Comprar pela letra de antes: a peça G que ficou ruim era o tamanho, não o seu corpo.",
      "Comprar pela cintura: aperta a coxa e achata o glúteo.",
      "Usar a tabela de uma marca pra comprar de outra.",
    ],
    adaptar: {
      maisFacil: "Sem tabela no site: meça deitada uma peça sua que veste bem e compare com as medidas do anúncio.",
      maisDificil: "Se a última medição tiver mais de 4 semanas, meça o quadril de novo antes de comprar.",
    },
  },

  // ─── Instruções de produto ────────────────────────────────────────────────
  "p-roupa-casa": {
    titulo: "Roupa de casa: o que pedir",
    praQueServe:
      "Calcinha de algodão de cintura alta: confortável, discreta, sem marcar por baixo da roupa. Fica por baixo: ninguém em casa vê.",
    quanto: "Um kit de 5 por perto de R$ 60. Algodão dura uns 12 meses de uso; aí repõe.",
    passos: [
      "Procure 'calcinha algodão cintura alta kit' em loja online ou de departamento.",
      "Escolha pela medida do quadril, não pela letra: hoje costuma dar XG; confira na tabela a cada compra.",
      "Prefira cós largo e lateral larga: não corta a coxa nem marca a barriga.",
      "Cores: preto, vinho, chocolate ou verde-garrafa.",
      "Peça a entrega no trabalho ou com alguém de confiança.",
      "Lave à mão e seque no seu quarto, na sombra, nunca no varal da casa.",
    ],
    praRenderMais: "Algodão no corpo e no forro: no calor, é o que segura suor e assadura. O kit sai bem mais barato por peça que a avulsa.",
    comoSaberSeEstaCerto: "Não aperta a coxa, não enrola na cintura e não marca na calça.",
    errosComuns: [
      "Comprar pela letra: a G que ficou ruim era o tamanho, não o corpo.",
      "Renda e poliéster no dia a dia do calor: assam.",
      "Sutiã agora: por baixo da camiseta ele fica nítido. Fica pra depois.",
    ],
    adaptar: {
      maisFacil: "Compre 2 ou 3 avulsas pra testar a tabela da marca antes do kit.",
      maisDificil: "A peça que achata a frente fica pro degrau 3, junto com a roupa justa.",
    },
  },
  "p-perfume-dia": {
    titulo: "Perfume de dia: o que pedir",
    praQueServe:
      "Um cheiro leve, doce e floral, que não enjoa no calor: o perfume de sair, pro trabalho e pra rua. Em casa, sem perfume.",
    quanto:
      "Um frasco de 200 ml por perto de R$ 70 (anúncios vistos em 2026-12: de R$ 55 a 97). Com 4 a 6 borrifadas por dia de saída, dura uns 4 meses.",
    passos: [
      "A escolha custo-benefício: body splash Natura Tododia Algodão, 200 ml (floral suave com fundo adocicado).",
      "Outra opção no mesmo preço: body splash O Boticário Cuide-se Bem Beijinho (floral frutal, mais doce).",
      "Compre na promoção do site da marca ou de farmácia: o preço cai bastante.",
      "Passe só na hora de sair pro trabalho ou pra rua, já vestida: 2 borrifadas no pescoço e 1 em cada pulso.",
      "Na hora do almoço, se quiser, repasse 1 ou 2: body splash dura poucas horas.",
      "Em casa, não passe: dia sem sair é dia sem perfume.",
    ],
    praRenderMais:
      "Perfume dura mais na pele hidratada: o hidratante de corpo do banho ajuda. Borrife na pele, não na roupa: o tecido mancha e o cheiro azeda com o suor.",
    comoSaberSeEstaCerto: "Você sente o cheiro de leve quando mexe o cabelo, ninguém comenta que está forte e em casa ninguém sente nada.",
    errosComuns: [
      "Passar em casa e sair depois: o cheiro fica no quarto e no corredor.",
      "Esfregar um pulso no outro: quebra as notas de saída.",
      "Borrifar demais: no calor o cheiro abre e enjoa.",
    ],
    adaptar: {
      maisFacil: "Dia corrido: 1 borrifada no pescoço, já na porta.",
      maisDificil: "Deixe o frasco na bolsa (longe do sol e do carro quente) e passe ao chegar no trabalho: nada de cheiro em casa.",
    },
  },
  "p-argola": {
    titulo: "Argola dourada: o que pedir",
    praQueServe: "O acessório dourado que acende o seu tom de pele. É peça de rua e de amigos, nunca de casa.",
    quanto: "Um par por perto de R$ 25. Aço inoxidável dourado dura anos.",
    passos: [
      "Procure 'argola aço inoxidável dourada' em loja online.",
      "Tamanho médio, de 2 a 3 cm: aparece sem pesar.",
      "Aço inoxidável ou banho de ouro sobre aço: não escurece com suor e calor, e dá menos alergia que bijuteria comum.",
      "Peça a entrega no trabalho ou com alguém de confiança.",
      "Use com os amigos e tire antes de chegar em casa; guarde na necessaire.",
    ],
    praRenderMais: "Com o cabelo preso no rabo alto, a argola aparece mais e alonga o pescoço.",
    comoSaberSeEstaCerto: "Na selfie na luz da janela, o dourado acende o rosto como no teste.",
    errosComuns: [
      "Bijuteria de metal comum: escurece e coça no calor.",
      "Esquecer na orelha ao chegar em casa.",
    ],
    adaptar: {
      maisFacil: "Sem furo na orelha: argola de pressão, sem furo, no mesmo material.",
      maisDificil: "Com a argola, um anel fino dourado completa o visual de rua.",
    },
  },
  "p-perfume-noite": {
    titulo: "Perfume da noite: o que pedir",
    praQueServe:
      "Um perfume mais marcante, doce e quente, pra ocasião especial. Não é de todo dia: é o perfume dos momentos que você escolhe.",
    quanto:
      "Um frasco de 100 ml por perto de R$ 190 (anúncios vistos em 2026-12: de R$ 190 a 250). Só compre por até R$ 200: acima disso, espere a promoção. Com 1 a 2 borrifadas por ocasião, dura anos.",
    passos: [
      "A escolha custo-benefício: Lattafa Khamrah, eau de parfum, 100 ml. Doce e quente (tâmara, canela, baunilha e pralinê), vendido como unissex.",
      "Compre em farmácia grande ou loja oficial: perfume árabe tem muita cópia em marketplace.",
      "Peça a entrega no trabalho ou com alguém de confiança.",
      "Na ocasião: 1 borrifada no pescoço e 1 no colo. É forte: mais que isso enjoa.",
      "Guarde na necessaire fechada, longe do sol.",
    ],
    praRenderMais: "Passe uns 15 min antes: as notas de saída, mais fortes, assentam e fica o fundo doce.",
    comoSaberSeEstaCerto: "Quem está perto sente o cheiro; do outro lado do cômodo, não.",
    errosComuns: [
      "Usar em casa ou no trabalho: é perfume de ocasião especial.",
      "Comprar o mais barato de vendedor desconhecido: pode ser cópia.",
      "Borrifar 4 ou 5 vezes como um body splash.",
    ],
    adaptar: {
      maisFacil: "Sem verba no mês: espere, o perfume de dia segura até lá.",
      maisDificil: "Uma borrifada de longe na peça extra: o cheiro fica no tecido.",
    },
    praVoces:
      "É o perfume dos encontros com ela: passe antes de encontrar ela, e só aí. O cheiro vira um sinal entre vocês duas: ela sente e já sabe que a noite é dela.",
  },
  "p-calca": {
    titulo: "Calça de cintura alta: o que pedir",
    praQueServe:
      "A cintura alta marca onde você é mais fina e o caimento solto valoriza o quadril, sem chamar atenção na rua.",
    quanto: "Uma, por perto de R$ 90. Brechó, bazar e promoção derrubam o preço.",
    passos: [
      "Procure calça reta ou pantalona de viscose, linho ou algodão leve, de cintura alta.",
      "Escolha pela medida do quadril na tabela.",
      "Confira no provador: o cós fica acima do umbigo e da barriga, sem apertar.",
      "Cor: preto-café, marinho, chocolate, verde-floresta ou terracota.",
    ],
    praRenderMais: "Barra até o chão alonga a perna; camiseta pra dentro do cós marca a cintura.",
    comoSaberSeEstaCerto: "Sentada, o cós não aperta a barriga; em pé, a calça cai reta do quadril.",
    errosComuns: ["Jeans grosso e justo no calor.", "Cintura baixa: corta a barriga no pior lugar."],
    adaptar: {
      maisFacil: "Linho misturado com viscose amassa menos e custa menos que o linho puro.",
      maisDificil: "Pantalona com camisa aberta de linho é o visual artista.",
    },
  },
  "p-peca-roupa": {
    titulo: "Peça de roupa: camiseta na paleta",
    praQueServe: "Camiseta de corte reto numa cor da paleta: perto do rosto é onde a cor mais trabalha por você.",
    quanto: "Uma por vez, por perto de R$ 45.",
    passos: [
      "Procure camiseta de algodão ou malha leve, corte reto, gola redonda ou V.",
      "Escolha uma cor da paleta: vinho, vermelho, terracota, azul-petróleo, verde-garrafa, oliva ou berinjela.",
      "Tamanho pelo ombro: a costura fica na ponta do ombro, sem cair no braço.",
      "Nada grande demais: sobra de tecido apaga a cintura.",
    ],
    praRenderMais:
      "Corte reto no tamanho certo feminiza mais que peça cheia de detalhe, e passa despercebido, até em casa. Camiseta de jogo ou de RPG numa cor da paleta conta como geek.",
    comoSaberSeEstaCerto: "Na selfie na luz da janela, a cor acende o rosto como no teste.",
    errosComuns: ["Cor fora da paleta porque estava barata.", "Poliéster no calor: segura suor."],
    adaptar: {
      maisFacil: "Uma camiseta lisa que você já tem, numa cor da paleta, serve de base.",
      maisDificil: "Com uma camisa de linho aberta por cima, vira o visual artista.",
    },
  },
  "p-peca-extra": {
    titulo: "Peça extra: o que pedir",
    praQueServe: "Uma peça pra ocasião especial, pela medida do quadril. Fica guardada e só sai quando você escolhe.",
    quanto: "Uma por vez, por perto de R$ 45.",
    passos: [
      "Procure a peça descrita no fim desta tela, com forro de algodão.",
      "Escolha pela medida do quadril na tabela, como a roupa de casa.",
      "Cor: vinho, vermelho ou preto.",
      "Peça a entrega no trabalho ou com alguém de confiança.",
      "Lave à mão, seque no seu quarto e guarde na necessaire fechada.",
    ],
    praRenderMais: "Forro de algodão deixa usar horas sem assar. Vermelho é a sua cor de destaque também aqui.",
    comoSaberSeEstaCerto: "Veste sem apertar a coxa e você se sente bonita de olhar no espelho.",
    errosComuns: [
      "Peça sem forro: assa e irrita no calor.",
      "Deixar à vista em casa ou na casa dela: o lugar dela é a necessaire.",
    ],
    adaptar: {
      maisFacil: "Uma roupa de casa vinho ou preta faz o papel até a compra.",
      maisDificil: "Com folga na verba, uma segunda peça no mesmo estilo, guardada do mesmo jeito.",
    },
    praVoces:
      "A peça é uma lingerie pra ela: calcinha de renda de cintura alta ou fio, com forro de algodão. O sutiã fica pra depois, como no dia a dia. Deixe ela ver você vestindo, ou tirando: a provocação começa antes de chegar na cama. Com folga na verba, uma camisola curta de cetim vinho.",
  },
  "p-short-casa": {
    titulo: "Short de casa: o que pedir",
    praQueServe:
      "Short de tecido mole, de corte neutro, que cai no corpo em vez de ficar duro: confortável em casa sem a família ler como peça feminina.",
    quanto: "Um, por perto de R$ 45. Brechó e bazar costumam sair pela metade.",
    passos: [
      "Procure short de viscose ou de malha de algodão, com elástico largo na cintura e corte reto, sem babado nem estampa.",
      "Escolha pela medida do quadril na tabela.",
      "Comprimento no meio da coxa: não sobe ao sentar.",
      "Cor neutra e escura: preto-café, chocolate, marinho ou verde-floresta.",
    ],
    praRenderMais: "Viscose é fresca e cai bem, mas encolhe: lave na água fria e seque na sombra.",
    comoSaberSeEstaCerto: "Não marca a coxa, não sobe ao andar e ninguém em casa comenta.",
    errosComuns: ["Moletom grosso no calor.", "Short de praia de poliéster: esquenta e segura suor.", "Cor ou corte que a família lê como feminino."],
    adaptar: {
      maisFacil: "Um short de algodão que você já tem faz o papel até a compra.",
      maisDificil: "Com uma camiseta reta da paleta, vira o visual cozy de casa.",
    },
  },
};

export const ESTILO = {
  itens: ITENS_ESTILO,
  instrucoes: INSTRUCOES_ESTILO,
  produtos: PRODUTOS_ESTILO,
} satisfies Fatia;
