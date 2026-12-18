import { MARCA } from "../marca";

// Desenhos de "onde medir": silhueta neutra de traço e a fita por cima. Tudo em unidades do viewBox,
// sem width/height, pra escalar no celular. O contorno é dado por pontos [x, y]; a mesma lista diz
// até onde a fita vai, então a marca sempre termina na borda do corpo.

type Ponto = readonly [x: number, y: number];
type Lado = "E" | "D";

const TRACO = MARCA.cores.textoSecundario;
const FITA = MARCA.cores.acao;
const CERTO = MARCA.cores.concluido;
const CORPO = MARCA.cores.card;
const CHAO = MARCA.cores.trilho;

const n = (x: number) => String(Math.round(x * 10) / 10);

// ─── peças ──────────────────────────────────────────────────────────────────

const svg = (largura: number, altura: number, miolo: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" fill="none" stroke="${TRACO}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${miolo}</svg>`;

/** Recorte da figura: no celular o desenho tem pouca altura, e o corpo inteiro deixaria a fita miúda. */
const ALTURA_RECORTE = 122;
const recorte = (largura: number, topo: number, miolo: string) =>
  svg(largura, ALTURA_RECORTE, `<g transform="translate(0 ${-topo})" stroke-width="1.3">${miolo}</g>`);
const TOPO_TRONCO = 4; // da cabeça ao meio da coxa
const TOPO_COXA = 46; // da axila ao joelho

/** Curva suave que passa por todos os pontos (Catmull-Rom em Bézier), continuando de onde o caminho está. */
function curva(pontos: readonly Ponto[]): string {
  return pontos
    .slice(1)
    .map((fim, i) => {
      const inicio = pontos[i];
      const antes = pontos[i - 1] ?? inicio;
      const depois = pontos[i + 2] ?? fim;
      const c1 = [inicio[0] + (fim[0] - antes[0]) / 6, inicio[1] + (fim[1] - antes[1]) / 6];
      const c2 = [fim[0] - (depois[0] - inicio[0]) / 6, fim[1] - (depois[1] - inicio[1]) / 6];
      return `C${[...c1, ...c2, ...fim].map(n).join(" ")}`;
    })
    .join("");
}

/** Trechos suaves emendados em canto; fecha o contorno e pinta o corpo. */
const contorno = (trechos: readonly (readonly Ponto[])[]) =>
  `<path d="M${trechos[0][0].map(n).join(" ")}${trechos.map(curva).join("")}Z" fill="${CORPO}"/>`;

/** O x do contorno na altura y (reta entre os dois pontos vizinhos). */
function xNaAltura(pontos: readonly Ponto[], y: number): number {
  for (let i = 1; i < pontos.length; i++) {
    const [[x0, y0], [x1, y1]] = [pontos[i - 1], pontos[i]];
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && y0 !== y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  throw new Error(`Desenho: altura ${y} fora do contorno`);
}

/** A fita, com uma folga de cada lado pra aparecer por fora do traço do corpo. */
const fita = (x1: number, x2: number, y1: number, y2 = y1) =>
  `<line data-marca="" x1="${n(x1 - 1.5)}" x2="${n(x2 + 1.5)}" y1="${n(y1)}" y2="${n(y2)}" stroke="${FITA}" stroke-width="3"/>`;

const texto = (x: number, y: number, conteudo: string, cor: string = TRACO, tamanho = 9, ancora: "middle" | "start" = "middle") =>
  `<text x="${n(x)}" y="${n(y)}" fill="${cor}" stroke="none" font-size="${tamanho}" font-weight="600" text-anchor="${ancora}">${conteudo}</text>`;

// ─── de frente ──────────────────────────────────────────────────────────────

// Metade à direita de quem olha (o lado esquerdo dela); a outra é o espelho em x = 50.
const BRACO_FORA: Ponto[] = [[54.4, 29], [54.6, 36], [59, 39.5], [66, 41.5], [71, 45.5], [73, 52], [74.5, 64], [76.5, 76], [79.5, 88], [81.5, 99], [83.5, 105], [83, 113], [80.5, 114.5]];
const BRACO_DENTRO: Ponto[] = [[80.5, 114.5], [78.5, 110], [77.5, 100], [73.5, 88], [70.5, 77], [68, 66], [66, 55]];
const TRONCO: Ponto[] = [[66, 55], [65.2, 63], [64, 71], [63.2, 79], [64.4, 87], [66.6, 97], [67, 108], [65.8, 124], [63.4, 141], [63.8, 155], [61, 172], [59.6, 183], [62.5, 189], [61, 191.5], [54.5, 191.5]];
const PERNA_DENTRO: Ponto[] = [[54.5, 191.5], [54.4, 183], [54, 170], [53.2, 156], [54, 142], [52.8, 124], [51.6, 111], [50, 104]];

const espelhar = (pontos: readonly Ponto[]): Ponto[] => pontos.map(([x, y]) => [100 - x, y] as const).reverse();
const METADE = [BRACO_FORA, BRACO_DENTRO, TRONCO, PERNA_DENTRO];

const CORPO_DE_FRENTE =
  contorno([...METADE, ...METADE.map(espelhar).reverse()]) +
  `<ellipse cx="50" cy="20.5" rx="8.6" ry="11.5" fill="${CORPO}"/>` +
  `<path d="M42 59.5Q46 62 49 59.5M51 59.5Q54 62 58 59.5" stroke-width="1"/>`; // onde o peito termina
// Por cima da fita: na cintura do umbigo, é ele que mostra a altura certa.
const UMBIGO = `<circle cx="50" cy="86" r="1.7" fill="${CORPO}" stroke-width="1"/>`;

/**
 * Corpo de frente com a fita na altura `y`: em volta do tronco, ou só no braço ou na coxa do lado dela.
 * Com `pontos` (as referências de osso que ela acha com os dedos), o desenho aproxima o tronco e escreve o nome de cada um.
 */
export function desenhoFrente(marca: {
  y: number; parte: "tronco" | "coxa" | "braco"; lado?: Lado; pontos?: readonly { y: number; nome: string }[];
}): string {
  const { y, parte, lado, pontos } = marca;
  const naAltura = (lista: readonly Ponto[]) => xNaAltura(lista, y);
  let [x1, x2] = [0, 0];
  if (parte === "tronco") {
    // Acima da axila a volta passa por fora dos braços; abaixo, só no tronco.
    x2 = naAltura(y < TRONCO[0][1] ? BRACO_FORA : TRONCO);
    x1 = 100 - x2;
  } else {
    const [dentro, fora] = parte === "coxa" ? [PERNA_DENTRO, TRONCO] : [BRACO_DENTRO, BRACO_FORA];
    [x1, x2] = [naAltura(dentro), naAltura(fora)];
    if (lado === "D") [x1, x2] = [100 - x2, 100 - x1];
  }
  if (pontos) {
    const referencias = pontos.map((p) => {
      const x = xNaAltura(TRONCO, p.y);
      return (
        `<path d="M${n(100 - x)} ${n(p.y)}h7M${n(x)} ${n(p.y)}h-7" stroke-width="2.4"/>` +
        `<path d="M${n(x)} ${n(p.y)}H88" stroke-width="0.8" stroke-dasharray="1.5 2"/>` +
        texto(90, p.y + 2, p.nome, TRACO, 5.6, "start")
      );
    });
    // O que passa do viewBox (cabeça e pernas) fica cortado: só o tronco interessa.
    return svg(200, 150, `<g transform="translate(-22 -52) scale(1.6)" stroke-width="1.2">${CORPO_DE_FRENTE}${referencias.join("")}${fita(x1, x2, y)}${UMBIGO}</g>`);
  }
  // A figura está de frente: o lado esquerdo dela aparece à direita. As letras tiram a dúvida.
  const letra = (l: Lado) => texto(l === "E" ? 92 : 8, y + 4, l, l === lado ? FITA : TRACO, l === lado ? 14 : 10);
  return recorte(100, parte === "coxa" ? TOPO_COXA : TOPO_TRONCO, CORPO_DE_FRENTE + fita(x1, x2, y) + UMBIGO + (lado ? letra("D") + letra("E") : ""));
}

// ─── de lado ────────────────────────────────────────────────────────────────

// Virada pra esquerda de quem olha: é o lado esquerdo dela.
const FRENTE_DO_CORPO: Ponto[] = [[45.5, 30], [45.5, 37], [41.5, 45], [39, 56], [40, 66], [40.5, 78], [40.5, 87], [42, 98], [41.5, 112], [42, 126], [44, 142], [44.5, 158], [46.5, 176], [45.5, 184], [37, 189], [36.5, 191.5]];
const SOLA: Ponto[] = [[36.5, 191.5], [56, 191.5]];
const COSTAS_DO_CORPO: Ponto[] = [[56, 191.5], [56.5, 186], [54, 178], [57, 164], [58.5, 154], [55.5, 142], [58, 126], [59.5, 112], [61.5, 105], [64, 97], [61.5, 88], [57.5, 79], [59.5, 66], [61, 54], [58.5, 43], [54.5, 36], [55, 28]];
const CABECA_DE_LADO =
  `<path d="M55 31C59 28 60 23 59.5 19C58.8 12 54 8.8 49 9C43 9.2 40 13.5 40.2 18L38.2 23.2L40.2 24.2L40 28.5C40.2 31 42 32 45.5 31.5" fill="${CORPO}"/>`;

const CORPO_DE_LADO = contorno([FRENTE_DO_CORPO, SOLA, COSTAS_DO_CORPO]) + CABECA_DE_LADO;
const BRACO_SOLTO = `<path d="M47 49C46 60 46.5 70 47.5 78C47 88 46 96 45.5 103C45.5 108 48.5 109 49.8 105C51.5 96 53 88 53.5 78C54.5 68 55 58 54 49" fill="${CORPO}"/>`;
/** Braço dobrado na frente do peito, pra não passar por baixo da fita. */
const BRACO_DOBRADO = `<path d="M47 48C46.5 56 47 62 48 66L34 59.5C31 58.5 29.5 62 32 63.8L49 74.5C53 76.5 55 73 54.8 69C55 62 55 55 54 48" fill="${CORPO}"/>`;

/** Corpo de lado com a fita reta na altura `y`. */
export function desenhoPerfil(y: number): string {
  return recorte(100, TOPO_TRONCO, CORPO_DE_LADO + BRACO_DOBRADO + fita(xNaAltura(FRENTE_DO_CORPO, y), xNaAltura(COSTAS_DO_CORPO, y), y));
}

// ─── balança, fotos e regras da fita ────────────────────────────────────────

/** Balança vista de cima, no piso duro e fora do tapete, com os dois pés no centro. */
export function desenhoBalanca(): string {
  const pe = `<path d="M0 -21C6 -21 8.5 -15 7.5 -7C6.8 -1 6.5 4 6.8 10C7 17 4 21 0 21C-4.5 21 -6.5 17 -6 11C-5.5 4 -7.5 0 -8 -7C-8.5 -15 -6 -21 0 -21Z" fill="${CORPO}"/>`;
  const piso = `<path d="M6 46H194M6 92H194M6 138H194M52 8V152M106 8V152" stroke="${CHAO}" stroke-width="1.4"/>`;
  const balanca =
    `<rect x="22" y="36" width="88" height="92" rx="12" fill="${CORPO}"/>` +
    `<rect x="50" y="42" width="32" height="13" rx="3"/><path d="M58 48.5H74" stroke-width="2.4"/>` +
    `<g transform="translate(51 91) rotate(-5)">${pe}</g><g transform="translate(81 91) rotate(5) scale(-1 1)">${pe}</g>`;
  const tapete = `<rect x="140" y="92" width="50" height="50" rx="3" fill="${CHAO}"/><path d="M140 98h-5M140 107h-5M140 117h-5M140 127h-5M140 136h-5M147 99H183V135H147Z"/>`;
  const seta = `<path data-marca="" d="M150 40C148 56 136 66 121 70M128 63L120 70.3L130 73.5" stroke="${FITA}" stroke-width="2.6"/>`;
  return svg(200, 160, piso + balanca + tapete + seta + texto(152, 22, "piso duro,", FITA) + texto(152, 33, "fora do tapete", FITA) + texto(165, 120, "tapete"));
}

/** Celular apoiado na altura do umbigo, ela a 2–3 m, de frente pra ele, e as duas marcas no chão. */
export function desenhoFotos(): string {
  const chao = 130;
  const escala = 0.6;
  const umbigo = chao - (191.5 - 86) * escala;
  const pessoa = `<g transform="translate(125 ${n(chao - 191.5 * escala)}) scale(${escala})" stroke-width="2.4">${CORPO_DE_LADO}${BRACO_SOLTO}</g>`;
  const estante = `<path d="M18 ${chao}V${n(umbigo + 9)}H42V${chao}M18 ${n(umbigo + 29)}H42" fill="${CORPO}"/>`;
  const celular = `<rect x="25.5" y="${n(umbigo - 14)}" width="8" height="23" rx="2" fill="${CORPO}" stroke-width="2"/><path d="M35 ${n(umbigo)}h1" stroke-width="3.4"/>`;
  const mira = `<path d="M41 ${n(umbigo)}H145" stroke-dasharray="3 4"/>`;
  const marcaNoChao = (x: number) => `<path data-marca="" d="M${x - 10} ${chao + 3}H${x + 10}" stroke="${FITA}" stroke-width="4"/>` + texto(x, chao + 18, "marca", FITA);
  const distancia = `<path d="M50 ${chao + 15}H72M112 ${chao + 15}H134M54 ${chao + 11}L50 ${chao + 15}L54 ${chao + 19}M130 ${chao + 11}L134 ${chao + 15}L130 ${chao + 19}"/>`;
  return svg(
    200, 160,
    `<path d="M6 ${chao}H194" stroke="${CHAO}" stroke-width="2"/>` + mira + estante + celular + pessoa + marcaNoChao(30) + marcaNoChao(154) + distancia +
      texto(90, umbigo - 6, "altura do umbigo") + texto(92, chao + 18, "2 a 3 m"),
  );
}

/** Duas figuras de lado: a fita reta (certo) e a fita torta, mais alta atrás (errado). */
export function desenhoFita(): string {
  const y = 79;
  const [frente, costas] = [xNaAltura(FRENTE_DO_CORPO, y), xNaAltura(COSTAS_DO_CORPO, y)];
  const corpo = CORPO_DE_LADO + BRACO_DOBRADO;
  const reta = `<path d="M28 ${y}H72" stroke-dasharray="2 4" stroke-width="1.2"/>`;
  const certo = `<path d="M11 111L16 116L26 104" stroke="${CERTO}" stroke-width="3"/>` + texto(18, 98, "certo", CERTO, 11);
  const errado = `<path d="M13 105L23 115M23 105L13 115" stroke-width="3"/>` + texto(18, 98, "errado", TRACO, 11) + texto(80, 62, "mais alta", TRACO, 8) + texto(80, 71, "atrás", TRACO, 8);
  return recorte(
    200, TOPO_TRONCO,
    `<g>${corpo}${reta}${fita(frente, costas, y)}${certo}</g><g transform="translate(100 0)">${corpo}${reta}${fita(frente, costas, y + 5, y - 6)}${errado}</g>`,
  );
}
