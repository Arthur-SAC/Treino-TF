import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { PERFIL, type IdMedida } from "@perfil";
import { CATALOGO } from "../catalogo";
import { medidaDoCatalogo } from "../catalogo/consultas";
import { useEstadoOuCarregando } from "../dados/estado";
import { historicoPorMedida, type Medicao } from "../dados/medicoes";
import { temFaixa } from "../medir/grafico";
import { kpis, metaDePeso, numeroDaMedicao, pesoSemanal, type Kpi } from "../medir/resumo";
import { formatar, formatarDelta, formatarDeltaRazao, formatarNumero, variacaoPorExtenso } from "../medir/valor";
import { backupVencido, diasSemBackup } from "../medir/backup-lembrete";
import { diaMes } from "../rotina/data";
import { useHoje } from "../rotina/useHoje";
import { CARD, LINK } from "../ui/estilos";
import { GraficoPeso } from "../ui/GraficoPeso";
import { usaMovimentoReduzido } from "../ui/movimento";
import { Galeria } from "./progresso/Galeria";

type Historico = Record<IdMedida, Medicao[]>;

/** Sem backup recente, perder o celular é perder medidas e fotos: o lembrete fica no topo até ela fazer. */
function LembreteBackup() {
  const hoje = useHoje();
  const ultimo = useEstadoOuCarregando<string | null>("ultimoBackupEm", null);
  if (ultimo === undefined || !backupVencido(ultimo, hoje)) return null;
  const n = diasSemBackup(ultimo, hoje);
  return (
    <div className={`${CARD} flex items-center justify-between gap-3 py-1 pl-4 pr-2`}>
      <p className="min-w-0 py-2 text-sm font-semibold">
        {n === null ? "Você ainda não fez backup." : n < 0 ? "A data do seu último backup não confere. Faça um agora." : `Seu último backup foi há ${n} dias.`}
      </p>
      <Link to="/ajustes#backup" className={`${LINK} shrink-0 text-acao`}>
        Fazer agora
      </Link>
    </div>
  );
}

const razaoComVirgula = (v: number) => v.toFixed(2).replace(".", ",");

/** Os números do topo. A variação é texto secundário: subir ou descer não ganha cor. */
function CardKpi({ rotulo, kpi, unidade }: { rotulo: string; kpi: Kpi | null; unidade?: "kg" | "cm" }) {
  const valor = kpi === null ? "—" : unidade ? formatarNumero(kpi.atual) : razaoComVirgula(kpi.atual);
  const delta = kpi?.delta == null ? null : unidade ? formatarDelta(kpi.delta, unidade) : formatarDeltaRazao(kpi.delta);
  return (
    <div role="group" aria-label={rotulo} className={`${CARD} min-w-0 p-2.5`}>
      <p className="truncate text-xs text-texto-secundario">{rotulo}</p>
      {/* Numa linha só: em 320 px a fonte desce um degrau em vez de quebrar a unidade pra baixo. */}
      <p className="whitespace-nowrap text-lg font-extrabold leading-tight tabular-nums min-[360px]:text-xl">
        <span>{valor}</span>
        {unidade && kpi !== null && <span className="text-xs font-semibold text-texto-secundario"> {unidade}</span>}
      </p>
      {/* Com ou sem variação, a linha ocupa a mesma altura: o card não muda de tamanho ao carregar. */}
      <p aria-hidden="true" data-testid="delta" className="min-h-4 text-xs font-semibold tabular-nums text-texto-secundario">
        {delta ?? "\u00a0"}
      </p>
      {delta && <span className="sr-only">{`Variação: ${variacaoPorExtenso(delta)}.`}</span>}
    </div>
  );
}

/** "100 → 101", "100 / 110 → 101 / 110"; só o atual enquanto nada mudou desde a partida. */
function linhaDoResumo(h: Historico, medidas: readonly IdMedida[]): string {
  const atuais = medidas.map((id) => h[id].at(-1)?.valor);
  if (atuais.some((v) => v === undefined)) return "—";
  const agora = atuais.map((v) => formatarNumero(v!)).join(" / ");
  const mudou = medidas.some((id) => h[id].some((m) => m.data !== PERFIL.partida.data));
  if (!mudou) return agora;
  return `${medidas.map((id) => formatarNumero(PERFIL.partida.medidas[id])).join(" / ")} → ${agora}`;
}

export function Progresso() {
  const h = useLiveQuery(() => historicoPorMedida(), []);
  const faseId = useEstadoOuCarregando<string>("faseAtual", PERFIL.faseInicial);
  const reduzido = usaMovimentoReduzido();

  const corporal = PERFIL.medidas.pesoCorporal;
  const medidaCorporal = medidaDoCatalogo(CATALOGO, corporal);
  const { destaque, razao, resumo } = PERFIL.progresso;
  const k = h ? kpis(h) : undefined;
  const medicao = h ? numeroDaMedicao(h) : undefined;
  const fase = faseId === undefined ? undefined : CATALOGO.fases.find((f) => f.id === faseId);
  const meta = fase ? metaDePeso(fase) : null;
  const comFaixa = temFaixa(meta, PERFIL.partida.medidas[corporal]);
  const legenda = [
    `${medidaCorporal.nome.toLowerCase()} semanal`,
    ...(meta !== null ? [`tracejado = meta da fase, ${formatar(meta, medidaCorporal.unidade)}`] : []),
    ...(comFaixa ? ["faixa = ritmo esperado"] : []),
  ].join(" · ");

  return (
    <section className="space-y-3 pt-2">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p data-testid="kicker" className={`min-h-4 text-xs font-bold uppercase tracking-widest ${PERFIL.marca.classes.rotulo}`}>
            {medicao ? `Medição ${medicao.n} · ${diaMes(medicao.data)}` : "\u00a0"}
          </p>
          <h1 className="font-titulo text-3xl leading-tight">Progresso</h1>
        </div>
        <Link to="/ajustes" className={`${LINK} -mr-1 ${PERFIL.marca.classes.rotulo}`}>
          Ajustes
        </Link>
      </header>

      <LembreteBackup />

      {k ? (
        <motion.div
          className="grid grid-cols-3 gap-2"
          initial={reduzido ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <CardKpi rotulo={medidaCorporal.nome} kpi={k.corporal} unidade={medidaCorporal.unidade} />
          <CardKpi rotulo={destaque.rotulo} kpi={k.destaque} unidade={medidaDoCatalogo(CATALOGO, destaque.medida).unidade} />
          <CardKpi rotulo={razao.rotulo} kpi={k.razao} />
        </motion.div>
      ) : (
        // Os mesmos 3 cards, invisíveis: a reserva tem a altura exata dos de verdade.
        <div aria-hidden="true" data-testid="kpis" className="invisible grid grid-cols-3 gap-2">
          <CardKpi rotulo={medidaCorporal.nome} kpi={null} unidade={medidaCorporal.unidade} />
          <CardKpi rotulo={destaque.rotulo} kpi={null} unidade={medidaDoCatalogo(CATALOGO, destaque.medida).unidade} />
          <CardKpi rotulo={razao.rotulo} kpi={null} />
        </div>
      )}

      <div className={`${CARD} p-3`}>
        {h && faseId !== undefined ? (
          <>
            <GraficoPeso
              nome={medidaCorporal.nome}
              unidade={medidaCorporal.unidade}
              pesos={pesoSemanal(h[corporal])}
              partida={{ data: PERFIL.partida.data, valor: PERFIL.partida.medidas[corporal] }}
              meta={meta}
              perdaKgSemana={PERFIL.metas.perdaKgSemana}
            />
            <p className="mt-1 min-h-4 text-xs text-texto-secundario">{legenda}</p>
          </>
        ) : (
          <div aria-hidden="true">
            <div className="aspect-[8/3] w-full" />
            <p data-testid="legenda-grafico" className="mt-1 min-h-4 text-xs">
              {"\u00a0"}
            </p>
          </div>
        )}
      </div>

      <section aria-label="Medidas" className={`${CARD} px-3 py-1`}>
        {h &&
          resumo.map((r) => (
            <p key={r.rotulo} className="flex items-baseline justify-between gap-3 border-b border-divisoria py-2 text-sm">
              <span>{r.rotulo}</span>
              <b className="tabular-nums">{linhaDoResumo(h, r.medidas)}</b>
            </p>
          ))}
        <Link to="/progresso/medidas" className={`${LINK} w-full text-texto-secundario`}>
          ver todas as medidas ›
        </Link>
      </section>
      <Galeria />
    </section>
  );
}
