import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PERFIL } from "@perfil";
import { Toque } from "./Toque";

// O "‹ voltar" das telas que abrem de vários lugares (item aberto e guia; Task 26: era o mesmo código nas duas).
// Com histórico, volta de onde veio (e a rolagem volta junto). Aberto direto, vai pro Início sem empilhar.

export function useVoltarDaTela(): { comHistorico: boolean; voltar: () => void } {
  const navigate = useNavigate();
  const { key } = useLocation();
  const comHistorico = key !== "default";
  return { comHistorico, voltar: () => (comHistorico ? navigate(-1) : navigate("/", { replace: true })) };
}

export function BotaoVoltar({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <Toque onPress={onPress} className={`-ml-1 rounded-lg px-1 text-sm font-semibold ${PERFIL.marca.classes.rotulo}`}>
      {children}
    </Toque>
  );
}
