import { useMemo } from "react";
import { CATALOGO } from "../catalogo";
import type { Fase, ItemRotina, Periodo } from "../catalogo/tipos";
import { useEstadoOuCarregando } from "../dados/estado";
import { useAncoraFimDeSemana } from "../dados/fim-de-semana";
import { PERFIL } from "@perfil";
import { dataDeISO, semanaISO } from "./data";
import { itensDoDia } from "./do-dia";
import { ehFimDeSemana, varianteFimDeSemana, type Variante } from "./fim-de-semana";

export interface Dia {
  fase: Fase; // id que sumiu do catálogo (renomeado) cai na primeira fase
  numero: number; // posição da fase + 1
  faseDesde: string;
  fimDeSemana: boolean;
  variante: Variante | undefined; // só no fim de semana
  doDia: Record<Periodo, ItemRotina[]>;
}

/**
 * O que o dia mostra (fase, variante do fim de semana, itens por período), ou `undefined`
 * enquanto o banco não respondeu: nada de nome de fase ou variante que vira outra coisa.
 */
export function useDia(hoje: string): Dia | undefined {
  const faseId = useEstadoOuCarregando<string>("faseAtual", PERFIL.faseInicial);
  const faseDesde = useEstadoOuCarregando<string>("faseDesde", PERFIL.partida.data);
  const ancora = useAncoraFimDeSemana();
  const fimDeSemana = ehFimDeSemana(hoje);
  const variante = fimDeSemana && ancora ? varianteFimDeSemana(semanaISO(hoje), ancora) : undefined;
  const carregou = faseId !== undefined && faseDesde !== undefined && (!fimDeSemana || ancora !== undefined);

  return useMemo(() => {
    if (!carregou) return undefined;
    const fase = CATALOGO.fases.find((f) => f.id === faseId) ?? CATALOGO.fases[0];
    return {
      fase,
      numero: CATALOGO.fases.indexOf(fase) + 1,
      faseDesde: faseDesde as string,
      fimDeSemana,
      variante,
      doDia: itensDoDia(CATALOGO, fase.id, dataDeISO(hoje), variante),
    };
  }, [carregou, faseId, faseDesde, fimDeSemana, variante, hoje]);
}
