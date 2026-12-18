import { SOM_PADRAO, definirPreferenciaSom, usarArmazenamentoSom } from "../ui/som";
import { db } from "./banco";
import { lerEstado } from "./estado";

const CHAVE_ANTIGA = "trein-novo:som";

function apagarAntiga(): void {
  try {
    localStorage.removeItem(CHAVE_ANTIGA);
  } catch {
    // fica; a próxima abertura tenta de novo
  }
}

/** Lê a chave antiga. Malformada não tem o que migrar: é apagada na hora. */
function lerAntiga(): { ligado: boolean; volume: number } | null {
  let t: string | null;
  try {
    t = localStorage.getItem(CHAVE_ANTIGA);
  } catch {
    return null;
  }
  if (t === null) return null;
  try {
    const p = JSON.parse(t) as { ligado?: unknown; volume?: unknown };
    if (typeof p?.ligado === "boolean" && typeof p.volume === "number" && Number.isFinite(p.volume)) {
      return { ligado: p.ligado, volume: Math.min(1, Math.max(0, p.volume)) };
    }
  } catch {
    // cai no apagar
  }
  apagarAntiga();
  return null;
}

const gravarPreferencia = (ligado: boolean, volume: number) =>
  db.estado.bulkPut([
    { chave: "som:ligado", valor: ligado },
    { chave: "som:volume", valor: volume },
  ]);

/** Leva a preferência de som do localStorage pro banco e a aplica. Nunca rejeita. */
export async function iniciarSom(): Promise<void> {
  try {
    const antiga = lerAntiga();
    if (antiga) {
      await gravarPreferencia(antiga.ligado, antiga.volume);
      apagarAntiga(); // só depois de gravar
    }
    usarArmazenamentoSom({
      ler: () => null,
      // Uma gravação só: ligado e volume nunca ficam pela metade no banco.
      gravar: (p) => void gravarPreferencia(p.ligado, p.volume).catch(() => {}),
    });
    definirPreferenciaSom({
      ligado: await lerEstado("som:ligado", SOM_PADRAO.ligado),
      volume: await lerEstado("som:volume", SOM_PADRAO.volume),
    });
  } catch {
    // banco indisponível: fica o que estiver na memória
  }
}

/**
 * `iniciarSom` com teto: um IndexedDB que nunca responde não deixa a tela em branco. Passado o
 * teto, resolve e o app abre com o som padrão (se o banco responder depois, a preferência entra).
 */
export function iniciarSomNoMaximo(ms: number): Promise<void> {
  let teto: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    iniciarSom(),
    new Promise<void>((r) => {
      teto = setTimeout(r, ms);
    }),
  ]).finally(() => clearTimeout(teto));
}
