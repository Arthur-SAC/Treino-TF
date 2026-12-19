import { useId } from "react";
import { Link } from "react-router-dom";
import { CATALOGO } from "../../catalogo";
import { useConfigLembretes } from "../../dados/lembretes";
import { intervaloDoTipo } from "../../nativo/planejar";
import type { Id } from "../../catalogo/tipos";
import { posicaoDaVez } from "../../rotina/posicao";
import { rotaDoGuia } from "../../rotina/rota-guia";
import { PRESSIONA } from "../../ui/estilos";
import { PERFIL } from "@perfil";

/**
 * A posição da vez dentro do item aberto: "Agora" e "Depois", cada uma pelo título da instrução e com o caminho
 * pro guia dela. `agora` é "HH:MM" (quem monta relê a hora). O intervalo é o configurado na pausa, pela mesma
 * conta do planejador (G8), pra o "Agora:" da notificação bater com a tela. Enquanto a configuração carrega, nada
 * (sem padrão que pisca); sem lembretes no perfil, o intervalo das posições.
 */
export function BlocoPosicao({ hoje, agora }: { hoje: string; agora: string }) {
  const idTitulo = useId();
  const cfg = useConfigLembretes();
  const p = PERFIL.posicoes;
  if (!p || p.ordem.length === 0) return null;
  if (PERFIL.lembretes && cfg === undefined) return null;
  const intervaloMin = PERFIL.lembretes && cfg ? intervaloDoTipo(cfg, "pausa", PERFIL.lembretes) : p.intervaloMin;
  const vez = posicaoDaVez({ ...p, intervaloMin }, hoje, agora);
  const linhas: [string, Id][] = [
    ["Agora", vez.agora],
    ["Depois", vez.depois],
  ];

  return (
    <section aria-labelledby={idTitulo} className="rounded-2xl bg-card px-3 py-2.5 text-sm leading-relaxed">
      <h2 id={idTitulo} className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${PERFIL.marca.classes.rotulo}`}>
        Na pausa
      </h2>
      <ul className="divide-y divide-divisoria">
        {linhas.map(([rotulo, id]) => (
          // O rótulo fica fora do link: o nome do link é só o título (o mesmo h1 do guia).
          <li key={rotulo} className="flex items-center gap-3">
            <span className="w-14 shrink-0 text-texto-secundario">{rotulo}</span>
            <Link to={rotaDoGuia(id)} className={`${PRESSIONA} flex min-w-0 flex-1 items-center gap-3 py-1.5`}>
              <span className="min-w-0 flex-1 break-words font-semibold leading-snug">{CATALOGO.instrucoes[id]?.titulo}</span>
              <span aria-hidden="true" className="text-texto-secundario">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
