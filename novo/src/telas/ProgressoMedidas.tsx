import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../catalogo";
import { historicoPorMedida, type Medicao } from "../dados/medicoes";
import { formatar, formatarDelta, variacaoPorExtenso } from "../medir/valor";
import { diaMes } from "../rotina/data";
import { CARD, LINK } from "../ui/estilos";
import { Toque } from "../ui/Toque";
import { CorrigirMedida } from "./medir/CorrigirMedida";

/** Todas as medidas, na ordem do catálogo: a última de cada, a data e quanto mudou desde a partida. */
export function ProgressoMedidas() {
  const h = useLiveQuery(() => historicoPorMedida(), []);
  // A medição aberta fica guardada enquanto a folha desce.
  const [alvo, setAlvo] = useState<Medicao | null>(null);
  const [aberta, setAberta] = useState(false);
  const partida = PERFIL.partida.data;

  return (
    <section className="space-y-3 pt-2">
      <Link to="/progresso" className={`${LINK} -ml-1 ${PERFIL.marca.classes.rotulo}`}>
        ‹ Progresso
      </Link>
      <h1 className="font-titulo text-3xl leading-tight">Medidas</h1>
      {h && (
        <ul aria-label="Medidas" className={`${CARD} divide-y divide-divisoria pl-4 pr-2`}>
          {CATALOGO.medidas.map(({ id, nome, unidade }) => {
            const ultima = h[id].at(-1);
            const daPartida = ultima?.data === partida;
            const delta = ultima && !daPartida ? formatarDelta(ultima.valor - PERFIL.partida.medidas[id], unidade) : null;
            return (
              <li key={id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">{nome}</h2>
                  {ultima && <p className="text-sm text-texto-secundario">{daPartida ? `${diaMes(partida)} · partida` : diaMes(ultima.data)}</p>}
                  {delta && (
                    <>
                      <p aria-hidden="true" className="text-sm tabular-nums text-texto-secundario">{`desde ${diaMes(partida)}: ${delta}`}</p>
                      <span className="sr-only">{`Desde ${diaMes(partida)}: ${variacaoPorExtenso(delta)}.`}</span>
                    </>
                  )}
                </div>
                <p className="shrink-0 text-lg font-bold tabular-nums">{ultima ? formatar(ultima.valor, unidade) : "—"}</p>
                {ultima && !daPartida && (
                  <Toque
                    onPress={() => {
                      setAlvo(ultima);
                      setAberta(true);
                    }}
                    aria-label={`Corrigir ${nome}`}
                    className="shrink-0 rounded-lg px-2 text-center text-sm font-semibold underline underline-offset-4"
                  >
                    Corrigir
                  </Toque>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {alvo && <CorrigirMedida medida={alvo.medida} data={alvo.data} valor={alvo.valor} aberta={aberta} onFechar={() => setAberta(false)} />}
    </section>
  );
}
