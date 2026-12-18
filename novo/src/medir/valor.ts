// Leitura e conferência do número digitado ao medir. Puro: faixa por PERFIL.medir.faixas, nome por catálogo.
import { PERFIL, type IdMedida } from "@perfil";
import { CATALOGO } from "../catalogo";
import { medidaDoCatalogo } from "../catalogo/consultas";
import { formatarKg } from "../treino/numeros";

type Unidade = "kg" | "cm";

/** Diferença a partir da qual o valor pede confirmação (acima do limite, não nele). */
export const LIMITE_SALTO: Readonly<Record<Unidade, number>> = { kg: 3, cm: 5 };

export type Validacao = { ok: true } | { ok: false; motivo: "fora-da-faixa" | "salto"; mensagem: string };

const NUMERO = /^\d+(?:[.,]\d+)?$/;

const arredondar = (n: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
};

/** Digitado com vírgula ou ponto, arredondado a 1 casa. Vazio, negativo, zero ou texto inválido → null. */
export function lerNumero(texto: string): number | null {
  const t = texto.trim();
  if (!NUMERO.test(t)) return null;
  const n = arredondar(Number(t.replace(",", ".")), 1);
  return n > 0 ? n : null;
}

/** "72,5", "64": pt-BR, sem unidade. */
export function formatarNumero(valor: number): string {
  return formatarKg(arredondar(valor, 1));
}

/** "72,5 kg", "64 cm". */
export function formatar(valor: number, unidade: Unidade): string {
  return `${formatarNumero(valor)} ${unidade}`;
}

/** "▼ 0,7 kg", "▲ 1 cm", "= 0 cm". */
export function formatarDelta(delta: number, unidade: Unidade): string {
  const d = arredondar(delta, 1);
  if (d === 0) return `= 0 ${unidade}`;
  return `${d < 0 ? "▼" : "▲"} ${formatarKg(Math.abs(d))} ${unidade}`;
}

/** Delta de razão, 2 casas: "▼ 0,02", "= 0,00". */
export function formatarDeltaRazao(delta: number): string {
  const d = arredondar(delta, 2);
  if (d === 0) return "= 0,00";
  return `${d < 0 ? "▼" : "▲"} ${Math.abs(d).toFixed(2).replace(".", ",")}`;
}

/** "▼ 0,4 kg" dito por extenso: o leitor de tela lê a seta como desenho. */
export function variacaoPorExtenso(delta: string): string {
  if (delta.startsWith("=")) return "nenhuma";
  return `${delta.slice(2)} a ${delta.startsWith("▼") ? "menos" : "mais"}`;
}

/** Faixa antes do salto. `anterior` é a última medição, se houver. */
export function validarValor(id: IdMedida, valor: number, anterior?: number): Validacao {
  const medida = medidaDoCatalogo(CATALOGO, id);
  const [min, max] = PERFIL.medir.faixas[id];
  if (valor < min || valor > max) {
    return {
      ok: false,
      motivo: "fora-da-faixa",
      mensagem: `${formatar(valor, medida.unidade)} está fora do esperado pra ${medida.nome.toLowerCase()} (${formatarNumero(min)}–${formatar(max, medida.unidade)}). Confere?`,
    };
  }
  if (anterior !== undefined) {
    const diferenca = arredondar(Math.abs(valor - anterior), 2);
    if (diferenca > LIMITE_SALTO[medida.unidade]) {
      return {
        ok: false,
        motivo: "salto",
        mensagem: `Da última vez foi ${formatar(anterior, medida.unidade)}. ${formatar(valor, medida.unidade)} é uma diferença de ${formatar(diferenca, medida.unidade)}. Confere?`,
      };
    }
  }
  return { ok: true };
}
