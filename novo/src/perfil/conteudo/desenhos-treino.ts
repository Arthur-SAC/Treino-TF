import { MARCA } from "../marca";

// Desenhos de instrução do treino (E6, Task 26: `Instrucao.figura`). Mesmo traço dos desenhos de medir: unidades do
// viewBox, sem width/height, pra escalar no celular; só as cores da marca (rosa nunca).

const TRACO = MARCA.cores.textoSecundario;
const FITA = MARCA.cores.acao;
const CERTO = MARCA.cores.concluido;
const CORPO = MARCA.cores.card;
const CHAO = MARCA.cores.trilho;

type Ponto = readonly [x: number, y: number];

/** Membro com contorno: o traço largo escuro e, por cima, o miolo claro (o mesmo corpo branco dos desenhos de medir). */
const membro = (...pontos: Ponto[]) => {
  const d = `M${pontos.map(([x, y]) => `${x} ${y}`).join("L")}`;
  return `<path d="${d}" stroke="${TRACO}" stroke-width="9"/><path d="${d}" stroke="${CORPO}" stroke-width="6"/>`;
};

/** Texto com halo branco: continua legível quando passa por cima de um traço. */
const texto = (x: number, y: number, conteudo: string, cor: string, ancora: "start" | "middle" | "end" = "middle") =>
  `<text x="${x}" y="${y}" fill="${cor}" stroke="${CORPO}" stroke-width="3" paint-order="stroke" font-size="8" font-weight="700" text-anchor="${ancora}">${conteudo}</text>`;

/**
 * Teste do joelho na parede, de lado (o erro que ela cometeu foi neste teste): o pé da frente em cima da fita, o
 * calcanhar colado no chão, o joelho encostado na parede e a medida da ponta do dedão até a parede, nunca do
 * calcanhar. As partes têm `data-parte` pra o teste do perfil conferir a geometria.
 */
export function desenhoJoelhoNaParede(): string {
  // Escala de ~0,85 unidade por centímetro: canela 34, coxa 38, tronco 45, pé 21. O dedão fica perto da referência de
  // JOELHO_PAREDE_REF_CM (metas) e a canela inclina uns 40° pra frente, o comum de um tornozelo que passa no teste.
  const parede = 172;
  const chao = 136;
  const dedao: Ponto = [163.5, chao - 2];
  const calcanhar: Ponto = [142.5, chao - 3];
  const tornozelo: Ponto = [148, 129];
  const joelho: Ponto = [170, 103];
  const quadril: Ponto = [148, 72];
  const ombro: Ponto = [160, 28];
  const mao: Ponto = [parede - 4, 46];
  const joelhoAtras: Ponto = [126, 101];
  const tornozeloAtras: Ponto = [104, 128];

  const piso = `<path d="M8 ${chao}H${parede}" stroke="${CHAO}" stroke-width="2"/>`;
  const muro =
    `<line data-parte="parede" x1="${parede}" y1="4" x2="${parede}" y2="${chao}" stroke="${TRACO}" stroke-width="2.4"/>` +
    Array.from({ length: 13 }, (_, i) => `<path d="M${parede} ${12 + i * 10}l8 -8" stroke="${CHAO}" stroke-width="1.4"/>`).join("");
  // A fita no chão, saindo da parede, com uma marca a cada 10 unidades.
  const fita =
    `<path d="M${parede} ${chao + 2}H64" stroke="${FITA}" stroke-width="3"/>` +
    Array.from({ length: 11 }, (_, i) => `<path d="M${parede - i * 10} ${chao + 0.5}v3" stroke="${CORPO}" stroke-width="1"/>`).join("");

  // Pé de trás: o calcanhar pode sair do chão (só o da frente conta).
  const peDeTras = `<path d="M100 131L${tornozeloAtras[0]} ${tornozeloAtras[1]}L122 ${chao - 1}Z" fill="${CORPO}" stroke="${TRACO}" stroke-width="2"/>`;
  const peDaFrente = `<path d="M${calcanhar[0]} ${calcanhar[1]}L${tornozelo[0]} ${tornozelo[1]}L${dedao[0]} ${dedao[1]}Z" fill="${CORPO}" stroke="${TRACO}" stroke-width="2"/>`;
  const corpo =
    membro(quadril, joelhoAtras, tornozeloAtras) +
    peDeTras +
    membro(quadril, ombro) +
    membro(ombro, mao) +
    `<circle cx="${ombro[0] - 1}" cy="${ombro[1] - 13}" r="8.5" fill="${CORPO}" stroke="${TRACO}" stroke-width="2"/>` +
    membro(tornozelo, joelho, quadril) +
    peDaFrente;

  // O que decide a medida, em verde.
  const marcaJoelho = `<circle data-parte="joelho" cx="${joelho[0]}" cy="${joelho[1]}" r="6" stroke="${CERTO}" stroke-width="2.4"/>`;
  const marcaCalcanhar = `<circle data-parte="calcanhar" cx="${calcanhar[0]}" cy="${chao - 1}" r="3.4" fill="${CERTO}" stroke="none"/>`;
  const marcaDedao = `<circle data-parte="dedao" cx="${dedao[0]}" cy="${chao - 1}" r="2.4" fill="${CERTO}" stroke="none"/>`;
  const medida =
    `<line data-parte="medida" x1="${dedao[0]}" y1="${chao + 9}" x2="${parede}" y2="${chao + 9}" stroke="${CERTO}" stroke-width="1.8"/>` +
    `<path d="M${dedao[0]} ${chao + 5}v8M${parede} ${chao + 5}v8" stroke="${CERTO}" stroke-width="1.8"/>`;

  const legendas =
    `<g transform="rotate(90 ${parede + 9} 40)">${texto(parede + 9, 40, "parede", TRACO)}</g>` +
    texto(joelho[0] - 10, joelho[1] + 3, "joelho encosta", CERTO, "end") +
    texto(calcanhar[0] - 4, chao + 12, "calcanhar no chão", CERTO, "end") +
    texto(parede + 18, chao + 21, "dedão até a parede", CERTO, "end");

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 162" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    piso + muro + fita + corpo + marcaJoelho + marcaCalcanhar + marcaDedao + medida + legendas +
    `</svg>`
  );
}
