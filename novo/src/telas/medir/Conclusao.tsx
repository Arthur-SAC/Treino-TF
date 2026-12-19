import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link, useNavigate } from "react-router-dom";
import { PERFIL, type IdMedida } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { fotosDesde } from "../../dados/fotos";
import { historicoPorMedida } from "../../dados/medicoes";
import { pesagemPulada } from "../../medir/situacao";
import { reagendarLembretes } from "../../nativo/useLembretes";
import { formatar, formatarDelta, variacaoPorExtenso } from "../../medir/valor";
import { Toque } from "../../ui/Toque";
import { CorrigirMedida } from "./CorrigirMedida";
import { BOTAO_ACAO, TituloDaEtapa } from "./Etapa";

/** O que foi medido nesta rodada, com a última medição anterior a ela. */
async function lerResultado(ciclo: string, inicio: string) {
  const historicos = await historicoPorMedida();
  const linhas = CATALOGO.medidas.flatMap(({ id, nome, unidade }) => {
    const desde = id === PERFIL.medidas.pesoCorporal ? ciclo : inicio;
    const agora = historicos[id].filter((m) => m.data >= desde).at(-1);
    if (!agora) return [];
    const antes = historicos[id].filter((m) => m.data < desde).at(-1);
    const variacao = antes && formatarDelta(agora.valor - antes.valor, unidade);
    return [{ id, nome, data: agora.data, valor: agora.valor, texto: formatar(agora.valor, unidade), variacao }];
  });
  const semPeso = !linhas.some((l) => l.id === PERFIL.medidas.pesoCorporal) && (await pesagemPulada(ciclo));
  return { linhas, semPeso, temFotos: (await fotosDesde(inicio)).length > 0 };
}

/** Fim da medição. Variação é só número: sem cor de bom ou ruim, sem elogio. */
export function Conclusao({ ciclo, inicio }: { ciclo: string; inicio: string }) {
  const navigate = useNavigate();
  const r = useLiveQuery(() => lerResultado(ciclo, inicio), [ciclo, inicio]);
  const [corrigindo, setCorrigindo] = useState<IdMedida | null>(null);
  // G46: /medir fica fora do layout (sem o useLembretes); concluída a medição, o lembrete de medir sai do dia.
  useEffect(() => {
    void reagendarLembretes().catch((e: unknown) => console.error("Lembretes: não deu pra reagendar depois de medir.", e));
  }, []);
  return (
    <article className="space-y-3">
      <TituloDaEtapa>Medição concluída</TituloDaEtapa>
      {r?.semPeso && <p className="rounded-2xl bg-card px-4 py-3">Pesagem pulada nesta semana.</p>}
      {r && r.linhas.length > 0 && (
        <ul aria-label="Medidas" className="divide-y divide-divisoria rounded-2xl bg-card pl-4 pr-2">
          {r.linhas.map((l) => (
            <li key={l.id} className="flex items-center gap-2 py-1">
              <span className="min-w-0 flex-1">{l.nome}</span>
              <span className="sr-only">{`Valor: ${l.texto}.${l.variacao ? ` Variação: ${variacaoPorExtenso(l.variacao)}.` : ""}`}</span>
              <span aria-hidden="true" className="flex shrink-0 flex-col items-end leading-tight tabular-nums">
                <span className="font-semibold">{l.texto}</span>
                {l.variacao && <span className="text-sm text-texto-secundario">{l.variacao}</span>}
              </span>
              <Toque
                onPress={() => setCorrigindo(l.id)}
                aria-label={`Corrigir ${l.nome}`}
                className="shrink-0 rounded-lg px-2 text-center text-sm font-semibold underline underline-offset-4"
              >
                Corrigir
              </Toque>
              <CorrigirMedida medida={l.id} data={l.data} valor={l.valor} aberta={corrigindo === l.id} onFechar={() => setCorrigindo(null)} />
            </li>
          ))}
        </ul>
      )}
      {r?.temFotos && (
        <Link to="/ajustes" className="flex min-h-toque items-center rounded-2xl bg-card px-4 py-3 underline underline-offset-4">
          As fotos ficam neste celular. Faça um backup.
        </Link>
      )}
      <Toque onPress={() => navigate("/", { replace: true })} className={BOTAO_ACAO}>
        Ir pro app
      </Toque>
    </article>
  );
}
