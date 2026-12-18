import type { Fase } from "../../catalogo/tipos";
import { linhaMeta, progressoFase, type ContextoAvaliacao } from "../../rotina/niveis";
import { BarraProgresso } from "../../ui/BarraProgresso";
import { Toque } from "../../ui/Toque";
import { PERFIL } from "@perfil";

interface Props {
  fase: Fase | undefined; // enquanto o banco não responde: só o espaço reservado
  numero: number; // posição da fase + 1
  semana: number;
  ctx: ContextoAvaliacao | undefined; // enquanto carrega: só fase e semana
  onAbrirFase: () => void;
}

// Fase, meta e barra. O bloco inteiro abre a folha da fase: o botão cobre o bloco por cima
// (o título continua título pro leitor de tela) e escurece de leve no toque.
export function Topo({ fase, numero, semana, ctx, onAbrirFase }: Props) {
  if (!fase) {
    // Mesmas linhas e alturas do topo pronto, vazias: nada pula quando a fase chega.
    return (
      <header aria-hidden="true" className="-mx-2 px-2 py-1">
        <p className="text-xs">{"\u00a0"}</p>
        <p className="font-titulo text-3xl leading-tight">{"\u00a0"}</p>
        <div className="min-h-[2.25rem]" />
      </header>
    );
  }
  const meta = ctx ? linhaMeta(fase, ctx) : "";
  const temCriterio = fase.criteriosSaida.length > 0;
  return (
    <header className="relative -mx-2 rounded-2xl px-2 py-1">
      <p className={`text-xs font-bold uppercase tracking-widest ${PERFIL.marca.classes.rotulo}`}>
        Fase {numero} · semana {semana}
      </p>
      <h1 className="font-titulo text-3xl leading-tight">{fase.nome}</h1>
      {/* Reserva a altura da meta e da barra pra nada pular quando o contexto chega. */}
      <div className="min-h-[2.25rem]">
        {/* Quebra em 2 linhas se precisar; nunca corta. */}
        {meta && <p className="mb-1.5 break-words text-sm text-texto-secundario">{meta}</p>}
        {ctx && temCriterio && <BarraProgresso valor={progressoFase(fase, ctx)} rotulo="Progresso da fase" />}
      </div>
      <Toque
        onPress={onAbrirFase}
        aria-label={`Abrir a fase ${fase.nome}`}
        className="absolute inset-0 z-10 rounded-2xl transition-colors duration-150 active:bg-texto/5"
      />
    </header>
  );
}
