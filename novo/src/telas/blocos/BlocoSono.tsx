import { useEffect, useId } from "react";
import { garantirInicioRampa, useRampaDoSono } from "../../dados/sono";
import { situacaoDaRampa } from "../../rotina/sono";
import { PERFIL } from "@perfil";

/**
 * A rampa do sono dentro do item aberto: a hora de hoje (PC desliga e leitura começa · deitar) e a semana da rampa.
 * `hoje` é a data da noite (o item aberto passa `hojeDaNoite` pros itens de antes de dormir). Na primeira abertura,
 * grava o início da rampa (`garantirInicioRampa`). Nenhuma hora aparece antes de o banco responder. A conta é a
 * `situacaoDaRampa`, a mesma do planejador.
 */
export function BlocoSono({ hoje }: { hoje: string }) {
  const idTitulo = useId();
  const rampa = PERFIL.metas.sonoRampa;
  const banco = useRampaDoSono();
  const semInicio = banco !== undefined && banco.inicio === null;

  useEffect(() => {
    // Falha não derruba a tela: a rampa segue na semana 0 e a próxima abertura tenta de novo.
    if (semInicio) void garantirInicioRampa(hoje).catch((e: unknown) => console.error("Início da rampa do sono:", e));
  }, [semInicio, hoje]);

  if (!rampa || !PERFIL.sono || !banco) return null;

  const s = situacaoDaRampa(rampa, banco.inicio, hoje, banco.noites);
  const rotuloSemana = s.noAlvo
    ? `Semana ${s.semana + 1} da rampa: na hora final.`
    : `Semana ${s.semana + 1} da rampa: ${s.nestaSemana} de ${rampa.diasPraAvancar} noites pra adiantar ${rampa.passoMin} min.`;

  return (
    <section aria-labelledby={idTitulo} className="rounded-2xl bg-card px-3 py-2.5 text-sm leading-relaxed">
      <h2 id={idTitulo} className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${PERFIL.marca.classes.rotulo}`}>
        Hora de deitar
      </h2>
      <p className="font-semibold tabular-nums">{`Hoje: PC ${s.pc} · deitar ${s.deitar}`}</p>
      <p className="text-texto-secundario">{rotuloSemana}</p>
    </section>
  );
}
