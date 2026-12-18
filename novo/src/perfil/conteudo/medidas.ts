import type { IdMedida, Medida } from "@/catalogo/tipos";
import { UNIDADE_MEDIDA } from "../vocabulario";
import { desenhoBalanca, desenhoFrente, desenhoPerfil } from "./desenhos-medidas";

const medida = (id: IdMedida, nome: string, instrucao: string, figura: string): Medida => ({ id, nome, unidade: UNIDADE_MEDIDA[id], instrucao, figura });

/** As 12 medidas na ordem de medir: balança primeiro, depois a fita de cima pra baixo e os dois lados. */
export const MEDIDAS_CATALOGO: Medida[] = [
  medida("peso", "Peso", "i-medir-peso", desenhoBalanca()),
  medida("pescoco", "Pescoço", "i-medir-pescoco", desenhoFrente({ y: 35.5, parte: "tronco" })),
  medida("ombro", "Ombro", "i-medir-ombro", desenhoFrente({ y: 49, parte: "tronco" })),
  medida("busto", "Busto", "i-medir-busto", desenhoFrente({ y: 56.5, parte: "tronco" })),
  medida("sobBusto", "Sob-busto", "i-medir-sob-busto", desenhoFrente({ y: 64.5, parte: "tronco" })),
  medida(
    "cinturaFina", "Cintura fina", "i-medir-cintura-fina",
    desenhoFrente({ y: 78.5, parte: "tronco", pontos: [{ y: 70, nome: "última costela" }, { y: 87, nome: "osso do quadril" }] }),
  ),
  medida("cinturaUmbigo", "Cintura no umbigo", "i-medir-cintura-umbigo", desenhoFrente({ y: 86, parte: "tronco" })),
  medida("quadril", "Quadril", "i-medir-quadril", desenhoPerfil(97)),
  medida("coxaE", "Coxa esquerda", "i-medir-coxa-e", desenhoFrente({ y: 114, parte: "coxa", lado: "E" })),
  medida("coxaD", "Coxa direita", "i-medir-coxa-d", desenhoFrente({ y: 114, parte: "coxa", lado: "D" })),
  medida("bracoE", "Braço esquerdo", "i-medir-braco-e", desenhoFrente({ y: 61, parte: "braco", lado: "E" })),
  medida("bracoD", "Braço direito", "i-medir-braco-d", desenhoFrente({ y: 61, parte: "braco", lado: "D" })),
];

/** Faixa em que um valor digitado é plausível. Não é meta: serve pra pegar erro de digitação. */
export const FAIXAS_MEDIDA = {
  peso: [35, 250], pescoco: [25, 60], ombro: [80, 170], busto: [70, 160], sobBusto: [60, 140],
  cinturaFina: [50, 160], cinturaUmbigo: [50, 170], quadril: [70, 170],
  coxaE: [35, 90], coxaD: [35, 90], bracoE: [18, 55], bracoD: [18, 55],
} as const satisfies Record<IdMedida, readonly [number, number]>;
