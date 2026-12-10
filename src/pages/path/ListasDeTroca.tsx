import { Voltar } from "../../components/Voltar";
import { LISTAS_DE_TROCA, REFERENCIA_DO_GRUPO, medidaDaLinha, type GrupoTroca } from "../../lib/listas-de-troca";

const GRUPOS: { id: GrupoTroca; titulo: string }[] = [
  { id: "proteina-magra", titulo: "Proteína magra" },
  { id: "proteina-gorda", titulo: "Proteína gorda" },
  { id: "carbo", titulo: "Carboidrato" },
  { id: "gordura", titulo: "Gordura" },
  { id: "fruta", titulo: "Fruta" },
];

const dica = (g: GrupoTroca) => {
  const r = REFERENCIA_DO_GRUPO[g];
  return `Troca entre si. Uma porção dá cerca de ${r.kcal} kcal${r.proteinG >= 10 ? ` e ${r.proteinG} g de proteína` : ""}.`;
};

/** As listas de troca por inteiro, para consulta: cada item com a grama de UMA
 *  porção e a medida de casa. No cardápio, o "Trocar" de cada linha mostra a
 *  mesma lista já na quantidade da refeição. */
export function ListasDeTroca() {
  return (
    <div className="p-4 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <Voltar para="/guia" rotulo="Consulta" />
        <h1 className="font-serif text-2xl text-nude flex-1">Listas de troca</h1>
      </div>
      <p className="text-muted text-sm">
        Troque um alimento por outro do mesmo grupo e o dia continua fechando. As gramas são de uma porção, depois de pronto.
      </p>
      {GRUPOS.map((g) => (
        <section key={g.id} className="card">
          <h2 className="text-nude-warm font-medium">{g.titulo}</h2>
          <p className="text-muted text-xs mb-2">{dica(g.id)}</p>
          <ul className="space-y-2">
            {LISTAS_DE_TROCA.filter((i) => i.grupo === g.id).map((i) => (
              <li key={i.id} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-nude-warm">{i.nome}</span>
                  <span className="text-nude tabular-nums whitespace-nowrap">
                    {i.gramas} {i.ingrediente.unit === "ml" ? "ml" : "g"}
                  </span>
                </div>
                <p className="text-muted text-xs">{medidaDaLinha(i, 1)}{i.maxPorSemana ? ` · até ${i.maxPorSemana}x por semana` : ""}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
