import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PERFIL } from "@perfil";
import type { Vista } from "../catalogo/tipos";
import { fotosPorData, VISTAS } from "../dados/fotos";
import { diaMes } from "../rotina/data";
import { PRESSIONA, SOMBRA_CARD } from "../ui/estilos";
import { FotoBlob } from "../ui/FotoBlob";
import { Toque } from "../ui/Toque";

const ROTULO: Readonly<Record<Vista, string>> = { frente: "Frente", lado: "Lado", tras: "Costas" };
const FOTO = "aspect-[3/4] w-full overflow-hidden rounded-xl bg-creme";

/** As fotos de um dia ao lado das da série anterior, uma vista por vez. */
export function ProgressoFotos() {
  const { data } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const grupos = useLiveQuery(() => fotosPorData(), []);
  const [vista, setVista] = useState<Vista>("frente");
  const abas = useRef<Partial<Record<Vista, HTMLButtonElement | null>>>({});

  // Com histórico, volta de onde veio. Aberto direto, vai pro Progresso sem empilhar.
  const voltar = () => (key !== "default" ? navigate(-1) : navigate("/progresso", { replace: true }));
  const botaoVoltar = (
    <Toque onPress={voltar} className={`-ml-1 rounded-lg px-1 text-sm font-semibold ${PERFIL.marca.classes.rotulo}`}>
      ‹ Voltar
    </Toque>
  );

  if (!grupos) return <section className="space-y-3 pt-2">{botaoVoltar}</section>;
  const i = grupos.findIndex((g) => g.data === data);
  if (i < 0) {
    return (
      <section className="space-y-3 pt-2">
        {botaoVoltar}
        <p className="text-texto-secundario">Sem fotos nesse dia.</p>
      </section>
    );
  }

  const esta = grupos[i];
  // A lista vem da mais nova pra mais antiga: a anterior é a primeira, depois desta, que tem a vista.
  const anterior = grupos.slice(i + 1).find((g) => g.vistas[vista]);
  const fotoEsta = esta.vistas[vista];
  const fotoAnterior = anterior?.vistas[vista];

  function irPara(v: Vista) {
    setVista(v);
    abas.current[v]?.focus();
  }
  function tecla(e: React.KeyboardEvent, atual: number) {
    const n = VISTAS.length;
    const destino: Record<string, number> = { ArrowRight: (atual + 1) % n, ArrowLeft: (atual - 1 + n) % n, Home: 0, End: n - 1 };
    if (!(e.key in destino)) return;
    e.preventDefault();
    irPara(VISTAS[destino[e.key]]);
  }

  return (
    <section className="space-y-3 pt-2">
      {botaoVoltar}
      <h1 className="font-titulo text-3xl leading-tight">{`Fotos de ${diaMes(esta.data)}`}</h1>
      <div role="tablist" aria-label="Vista" className="flex gap-1">
        {VISTAS.map((v, n) => (
          <button
            key={v}
            ref={(el) => {
              abas.current[v] = el;
            }}
            type="button"
            role="tab"
            id={`aba-${v}`}
            aria-selected={v === vista}
            aria-controls="painel-fotos"
            tabIndex={v === vista ? 0 : -1}
            onClick={() => setVista(v)}
            onKeyDown={(e) => tecla(e, n)}
            className={`${PRESSIONA} flex-1 rounded-xl px-2 text-sm font-bold ${v === vista ? `bg-card ${SOMBRA_CARD}` : "text-texto-secundario"}`}
          >
            {ROTULO[v]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="painel-fotos" aria-labelledby={`aba-${vista}`} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {anterior && fotoAnterior && (
            <figure className="min-w-0 space-y-1">
              <figcaption className="text-center text-xs font-bold tabular-nums">{diaMes(anterior.data)}</figcaption>
              <div className={FOTO}>
                <FotoBlob blob={fotoAnterior.blob} chave={fotoAnterior.id} alt={`${ROTULO[vista]}, ${diaMes(anterior.data)}`} className="h-full w-full object-cover" />
              </div>
            </figure>
          )}
          {fotoEsta && (
            <figure className={`min-w-0 space-y-1 ${fotoAnterior ? "" : "col-start-2"}`}>
              <figcaption className="text-center text-xs font-bold tabular-nums">{diaMes(esta.data)}</figcaption>
              <div className={FOTO}>
                <FotoBlob blob={fotoEsta.blob} chave={fotoEsta.id} alt={`${ROTULO[vista]}, ${diaMes(esta.data)}`} className="h-full w-full object-cover" />
              </div>
            </figure>
          )}
        </div>
        {!fotoEsta && <p className="text-texto-secundario">{`Sem foto de ${ROTULO[vista].toLowerCase()} nesse dia.`}</p>}
        {fotoEsta && !anterior && <p className="text-texto-secundario">Primeira série. A comparação aparece na próxima.</p>}
      </div>
    </section>
  );
}
