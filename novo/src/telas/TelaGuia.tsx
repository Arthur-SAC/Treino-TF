import { useNavigate, useParams } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../catalogo";
import { guiasDosAtributos } from "../catalogo/consultas";
import type { Id, Instrucao } from "../catalogo/tipos";
import { EtiquetaQuanto } from "../ui/EtiquetaQuanto";
import { InstrucaoCompleta } from "../ui/InstrucaoCompleta";
import { BotaoVoltar, useVoltarDaTela } from "../ui/VoltarDaTela";

// Guia aberto (/guia/:id, E6 Task 5b): o título como h1, o "quanto" como etiqueta e a instrução completa.
// Só lê: guia não marca nada. Abre guia de atributo e posição (PERFIL.posicoes); outra instrução não tem tela aqui.

/** A instrução e o título de um id que abre como guia; `undefined` se ele não é guia nem posição. */
function guiaDoId(id: Id | undefined): { titulo: string; instrucao: Instrucao } | undefined {
  if (id === undefined) return undefined;
  const guia = guiasDosAtributos(CATALOGO).find((g) => g.id === id);
  if (guia) return guia;
  const instrucao = PERFIL.posicoes?.ordem.includes(id) ? CATALOGO.instrucoes[id] : undefined;
  const titulo = instrucao?.titulo?.trim();
  return instrucao && titulo ? { titulo, instrucao } : undefined;
}

export function TelaGuia() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { comHistorico, voltar } = useVoltarDaTela();
  const guia = guiaDoId(id);

  if (!guia) {
    return (
      <section className="space-y-3 pt-2">
        <BotaoVoltar onPress={() => navigate("/", { replace: true })}>‹ Início</BotaoVoltar>
        <h1 className="break-words font-titulo text-3xl leading-tight">Não achei isso.</h1>
      </section>
    );
  }

  return (
    <article className="space-y-2">
      <BotaoVoltar onPress={voltar}>{comHistorico ? "‹ Voltar" : "‹ Início"}</BotaoVoltar>
      <h1 className="break-words font-titulo text-3xl leading-tight">{guia.titulo}</h1>
      <ul className="flex flex-wrap gap-1.5" aria-label="Resumo">
        <EtiquetaQuanto texto={guia.instrucao.quanto} />
      </ul>
      <InstrucaoCompleta instrucao={guia.instrucao} />
    </article>
  );
}
