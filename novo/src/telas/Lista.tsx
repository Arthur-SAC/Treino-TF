import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useSearchParams } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../catalogo";
import { primeirasCompras, ultimasCompras, useCompradosDaSemana } from "../dados/compras";
import { useNiveisAceitos } from "../dados/niveis";
import { useAncoraFimDeSemana } from "../dados/fim-de-semana";
import { buscar, type TipoResultado } from "../lista/busca";
import { comprasDaSemana, resumoCompras } from "../lista/compras";
import { semanaDasCompras } from "../lista/semana";
import { useDia } from "../rotina/useDia";
import { useHoje } from "../rotina/useHoje";
import { CARD, PRESSIONA, SOMBRA_CARD } from "../ui/estilos";
import { COR_ATRIBUTO } from "../ui/tema";
import { usaMovimentoReduzido } from "../ui/movimento";
import { Toque } from "../ui/Toque";
import { estadoDeOrigem } from "./lista/Voltar";

const ROTULO_TIPO: Record<TipoResultado, string> = {
  exercicio: "Exercício",
  item: "Rotina",
  treino: "Treino",
  produto: "Produto",
  receita: "Receita",
  medida: "Medida",
  guia: "Guia",
  troca: "Trocas",
};

const itens = (n: number) => (n === 1 ? "1 item" : `${n} itens`);

/** Quantos itens da semana faltam comprar; `undefined` enquanto a fase, a âncora, as compras ou os níveis carregam. */
function useFaltaComprar(hoje: string, fase: string | undefined): number | undefined {
  const semana = semanaDasCompras(hoje);
  const ancora = useAncoraFimDeSemana();
  const comprados = useCompradosDaSemana(semana);
  const ultima = useLiveQuery(() => ultimasCompras(), []);
  // A fila de compra conta a primeira compra de cada produto, como na Compras: a reposição não trava a fila de novo.
  const primeira = useLiveQuery(() => primeirasCompras(), []);
  const niveis = useNiveisAceitos(hoje); // a mesma conta da Compras: produto acima do nível não falta
  return useMemo(() => {
    if (fase === undefined || ancora === undefined || comprados === undefined || ultima === undefined || primeira === undefined || niveis === undefined) return undefined;
    return resumoCompras(comprasDaSemana(CATALOGO, fase, semana, { ancora, ultimaCompra: ultima, primeiraCompra: primeira, niveis }), comprados, 0).itensFaltando;
  }, [fase, semana, ancora, comprados, ultima, primeira, niveis]);
}

// A grade entra em escalonamento curto só na primeira vez que aparece no uso do app: voltar pra Lista (ou limpar a
// busca) mostra a grade parada, no lugar. Com movimento reduzido, nunca.
let gradeJaEntrou = false;
/** Pro teste: a próxima grade montada volta a entrar como na primeira vez. */
export function reiniciarEntradaDaGrade() {
  gradeJaEntrou = false;
}

const DURACAO_CARD = 0.12;
const PASSO_CARD = 0.03;
/** 30 ms por card, e o último começa a tempo de a entrada toda caber em 240 ms. */
const atrasoDoCard = (i: number) => Math.min(i * PASSO_CARD, 0.24 - DURACAO_CARD);

function Entra({ i, animar, como, className, children }: { i: number; animar: boolean; como: "li" | "div"; className: string; children: ReactNode }) {
  if (!animar) return como === "li" ? <li className={className}>{children}</li> : <div className={className}>{children}</div>;
  const M = como === "li" ? motion.li : motion.div;
  return (
    <M
      data-testid="card-grade"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURACAO_CARD, delay: atrasoDoCard(i), ease: "easeOut" }}
      className={className}
    >
      {children}
    </M>
  );
}

function Grade({ falta }: { falta: number | undefined }) {
  const [animar] = useState(() => !gradeJaEntrou && !usaMovimentoReduzido());
  useEffect(() => {
    gradeJaEntrou = true;
  }, []);
  return (
    <div className="grid grid-cols-2 gap-2">
      <Entra i={0} animar={animar} como="div" className="col-span-2 flex">
        <Link
          to="/lista/compras"
          state={estadoDeOrigem("/lista")}
          className={`${PRESSIONA} ${CARD} flex w-full items-center gap-3 border-t-4 border-t-acao px-3 py-2.5`}
        >
          <span className="min-w-0">
            <span className="block font-bold">Compras</span>
            <span className="block text-xs text-texto-secundario">mercado · farmácia · online</span>
          </span>
          <span className="ml-auto shrink-0 text-sm font-bold tabular-nums text-acao">{falta === undefined ? "\u00a0" : itens(falta)}</span>
        </Link>
      </Entra>
      <ul aria-label="Áreas" className="col-span-2 grid grid-cols-2 gap-2">
        {CATALOGO.areas.map((a, i) => (
          <Entra key={a.id} i={i + 1} animar={animar} como="li" className="flex min-w-0">
            <Link
              to={`/lista/${a.id}`}
              state={estadoDeOrigem("/lista")}
              // A cor da área só no topo do card (como no mockup); borda lateral nunca. O resumo fica colado no nome
              // (justify-start): quando o vizinho quebra em 2 linhas e a linha da grade estica, o card só cresce embaixo.
              style={{ borderTopColor: COR_ATRIBUTO[a.cor] }}
              className={`${PRESSIONA} ${CARD} flex min-h-[4.5rem] w-full min-w-0 flex-col justify-start gap-1 border-t-4 p-2.5`}
            >
              <span data-nome className="break-words font-bold leading-tight">
                {a.nome}
              </span>
              <span className="break-words text-xs leading-snug text-texto-secundario">{a.resumo}</span>
            </Link>
          </Entra>
        ))}
      </ul>
    </div>
  );
}

function Resultados({ consulta, fase }: { consulta: string; fase: string }) {
  const resultados = useMemo(() => buscar(CATALOGO, consulta, fase), [consulta, fase]);
  if (resultados.length === 0) return <p className="px-1 pt-2 text-texto-secundario">{`Nada com “${consulta.trim()}”.`}</p>;
  return (
    <ul aria-label="Resultados" className={`${CARD} divide-y divide-divisoria px-3`}>
      {resultados.map((r) => (
        <li key={`${r.tipo}:${r.id}`}>
          {/* Só o rótulo e o tipo: o trecho que casou nunca aparece. */}
          <Link to={r.rota} className={`${PRESSIONA} flex items-center justify-between gap-3 py-2`}>
            <span className="min-w-0 break-words font-semibold leading-snug">{r.titulo}</span>
            <span className="shrink-0 text-xs text-texto-secundario">{ROTULO_TIPO[r.tipo]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Lista() {
  const hoje = useHoje();
  const dia = useDia(hoje);
  const fase = dia?.fase.id;
  const falta = useFaltaComprar(hoje, fase);
  const campo = useRef<HTMLInputElement>(null);

  // A consulta mora no ?q=: voltar de um resultado devolve a busca como estava. Digitar troca a entrada, não empilha.
  const [params, setParams] = useSearchParams();
  const consulta = params.get("q") ?? "";
  const buscando = consulta.trim() !== "";
  const trocar = (valor: string) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (valor === "") n.delete("q");
        else n.set("q", valor);
        return n;
      },
      { replace: true },
    );

  return (
    <section className="space-y-3 pt-2">
      <header>
        <p className={`min-h-4 text-xs font-bold uppercase tracking-widest ${PERFIL.marca.classes.rotulo}`}>
          {dia ? `Fase ${dia.numero} · ${dia.fase.nome}` : " "}
        </p>
        <h1 className="font-titulo text-3xl leading-tight">Lista</h1>
      </header>

      {/* A busca fica à vista ao rolar. z-[40], o degrau da barra de abas (uma no topo, outra no pé; nunca se
          cruzam): o card pressionado (scale cria contexto de empilhamento) não pinta por cima dela. A faixa creme de
          0,5rem acima do campo é o respiro quando ela gruda no topo. */}
      <div className="sticky top-0 z-[40] -mx-4 bg-creme px-4 pb-1 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <div className="relative">
          <input
            ref={campo}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            aria-label="Buscar"
            placeholder="Buscar exercício, receita…"
            autoComplete="off"
            value={consulta}
            onChange={(e) => trocar(e.target.value)}
            className={`min-h-toque w-full rounded-xl bg-card px-3 ${consulta !== "" ? "pr-12" : "pr-3"} text-base ${SOMBRA_CARD} outline-none placeholder:text-texto-secundario focus-visible:ring-2 focus-visible:ring-acao [&::-webkit-search-cancel-button]:appearance-none`}
          />
          {consulta !== "" && (
            <Toque
              onPress={() => {
                trocar("");
                campo.current?.focus();
              }}
              aria-label="Limpar a busca"
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-texto-secundario"
            >
              <span aria-hidden="true">✕</span>
            </Toque>
          )}
        </div>
      </div>

      {buscando ? fase !== undefined && <Resultados consulta={consulta} fase={fase} /> : <Grade falta={falta} />}
    </section>
  );
}
