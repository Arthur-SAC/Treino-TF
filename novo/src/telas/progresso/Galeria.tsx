import { useId, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { PERFIL } from "@perfil";
import { fotosPorData, VISTAS } from "../../dados/fotos";
import { diaMes } from "../../rotina/data";
import { CARD, LINK } from "../../ui/estilos";
import { FotoBlob } from "../../ui/FotoBlob";
import { Toque } from "../../ui/Toque";
import { CartoesFotos } from "../medir/CartoesFotos";

/** Fotos por data, mais nova primeiro. Desfocadas: a foto nítida só aparece na comparação, com um toque. */
export function Galeria() {
  const grupos = useLiveQuery(() => fotosPorData(), []);
  // Aberto até "Pronto": gravar a primeira foto não fecha o bloco antes de lado e costas.
  const [aberto, setAberto] = useState(false);
  const idTitulo = useId();
  if (!grupos) return null;

  const partida = PERFIL.partida.data;
  const dela = grupos.find((g) => g.data === partida);
  const faltam = VISTAS.length - (dela ? VISTAS.filter((v) => dela.vistas[v]).length : 0);

  return (
    <section aria-labelledby={idTitulo} className="space-y-2">
      <h2 id={idTitulo} className="pt-1 text-sm font-bold">
        Fotos
      </h2>
      {(faltam > 0 || aberto) && (
        <div className={`${CARD} space-y-2 p-3`}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {faltam === VISTAS.length || faltam === 0 ? `Fotos de ${diaMes(partida)}` : `Fotos de ${diaMes(partida)}: faltam ${faltam}`}
            </p>
            {!aberto && (
              <Toque onPress={() => setAberto(true)} className={`rounded-lg px-2 text-center text-sm font-bold ${PERFIL.marca.classes.rotulo}`}>
                {faltam === VISTAS.length ? "Adicionar" : "Completar"}
              </Toque>
            )}
          </div>
          {aberto && (
            <>
              <CartoesFotos fotos={dela?.vistas ?? {}} data={partida} desfocar rotulo={`Fotos de ${diaMes(partida)}`} />
              <Toque onPress={() => setAberto(false)} className="w-full rounded-xl bg-creme text-center text-sm font-bold">
                Pronto
              </Toque>
            </>
          )}
        </div>
      )}
      {grupos.length > 0 && (
        <ul className="grid grid-cols-2 gap-2">
          {grupos.map(({ data, vistas }) => {
            const n = VISTAS.filter((v) => vistas[v]).length;
            const capa = VISTAS.map((v) => vistas[v]).find((f) => f !== undefined);
            return (
              <li key={data}>
                <Link to={`/progresso/fotos/${data}`} className={`${CARD} flex flex-col gap-1.5 p-2 ${LINK} !items-stretch`}>
                  <span className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-creme">
                    {capa && <FotoBlob blob={capa.blob} chave={capa.id} alt="" className="h-full w-full scale-110 object-cover blur-md" />}
                  </span>
                  <span className="text-center text-xs font-bold tabular-nums">{`${diaMes(data)} · ${n} ${n === 1 ? "foto" : "fotos"}`}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
