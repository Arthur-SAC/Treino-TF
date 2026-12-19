import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import type { Academia, Id } from "../catalogo/tipos";
import { NOME_ACADEMIA } from "../dados/academia";
import { CARD } from "../ui/estilos";
import { EtiquetaQuanto } from "../ui/EtiquetaQuanto";
import { Folha } from "../ui/Folha";
import { InstrucaoCompleta } from "../ui/InstrucaoCompleta";
import { Toque } from "../ui/Toque";
import { GRADE_LINHA, LinhaSerie } from "./LinhaSerie";
import { prescricaoEmTexto, type Bloco } from "./linhas";
import type { Campo, ErroLinha } from "./useSessao";
import { PERFIL } from "@perfil";

const LINK = "rounded-lg px-1 text-sm font-semibold";

interface Props {
  bloco: Bloco;
  academia: Academia;
  erro: ErroLinha | null;
  onTrocar(exercicio: Id): void;
  onEditar(ordem: number, campo: Campo, texto: string): void;
  onSoltar(ordem: number, campo: Campo): void;
  onMarcar(ordem: number, feito: boolean): void;
}

// Um exercício da sessão: nome, prescrição, trocar (sempre), "ⓘ como fazer" e as linhas das séries.
export function BlocoExercicio({ bloco, academia, erro, onTrocar, onEditar, onSoltar, onMarcar }: Props) {
  const [folha, setFolha] = useState<"como" | "trocar" | null>(null);
  const navigate = useNavigate();
  const idTitulo = useId();
  const { prescricao, exercicio, opcoes, linhas } = bloco;
  const outras = opcoes.filter((e) => e.id !== exercicio.id);
  const instrucao = CATALOGO.instrucoes[exercicio.instrucao];
  const notaTexto = exercicio.notaAcademia?.[academia];
  const nota = notaTexto ? { academia: NOME_ACADEMIA[academia], texto: notaTexto } : undefined;

  return (
    <section
      data-testid={`bloco-${prescricao.exercicio}`}
      aria-labelledby={idTitulo}
      className={`${CARD} px-3 pb-2 pt-3`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} className="break-words text-base font-bold leading-snug">
            {exercicio.nome}
          </h2>
          <p className="text-xs text-texto-secundario">{prescricaoEmTexto(prescricao)}</p>
        </div>
        <Toque onPress={() => setFolha("como")} className={`${LINK} -mr-1 shrink-0 text-concluido`}>
          ⓘ como fazer
        </Toque>
      </div>
      {/* Trocar aparece sempre, inclusive com séries feitas e com o descanso correndo. */}
      {outras.length === 1 ? (
        <Toque onPress={() => onTrocar(outras[0].id)} className={`${LINK} -ml-1 ${PERFIL.marca.classes.rotulo}`}>
          Trocar: {outras[0].nome}
        </Toque>
      ) : outras.length > 1 ? (
        <Toque onPress={() => setFolha("trocar")} className={`${LINK} -ml-1 ${PERFIL.marca.classes.rotulo}`}>
          Trocar exercício
        </Toque>
      ) : null}

      {/* Cabeçalho curto, sem caixa alta: cabe na coluna a 320 px e quebra em vez de invadir o "kg". */}
      <div className={`${GRADE_LINHA} px-1 pt-1 text-[11px] font-semibold leading-tight text-texto-secundario`} aria-hidden="true">
        <div className="text-center">#</div>
        <div className="min-w-0 break-words">última vez</div>
        <div className="text-center">kg</div>
        <div className="text-center">reps</div>
        <div className="text-center">✓</div>
      </div>
      <div className="space-y-1">
        {linhas.map((l) => (
          <LinhaSerie
            key={l.ordem}
            linha={l}
            exercicioDoBloco={exercicio.id}
            erro={erro && erro.prescricao === prescricao.exercicio && erro.ordem === l.ordem ? erro : null}
            onEditar={(campo, texto) => onEditar(l.ordem, campo, texto)}
            onSoltar={(campo) => onSoltar(l.ordem, campo)}
            onMarcar={(feito) => onMarcar(l.ordem, feito)}
          />
        ))}
      </div>

      <Folha aberta={folha === "como"} titulo={exercicio.nome} onFechar={() => setFolha(null)}>
        <ul className="flex flex-wrap gap-1.5 pb-2" aria-label="Resumo">
          <EtiquetaQuanto texto={prescricaoEmTexto(prescricao)} />
        </ul>
        {instrucao && <InstrucaoCompleta instrucao={instrucao} nota={nota} semPraVoces />}
        {/* Navega no lugar de fechar (regra da <Folha>): o voltar da tela nova cai aqui, já fechada. */}
        <Toque onPress={() => navigate(`/exercicio/${exercicio.id}`)} className={`${LINK} mt-2 ${PERFIL.marca.classes.rotulo}`}>
          Abrir a tela do exercício ›
        </Toque>
      </Folha>

      <Folha aberta={folha === "trocar"} titulo="Trocar exercício" onFechar={() => setFolha(null)}>
        <ul className="space-y-2">
          {outras.map((e) => (
            <li key={e.id}>
              <Toque
                onPress={() => {
                  setFolha(null);
                  onTrocar(e.id);
                }}
                className="w-full rounded-xl bg-card px-4 py-2 text-base font-semibold"
              >
                {e.nome}
              </Toque>
            </li>
          ))}
        </ul>
      </Folha>
    </section>
  );
}
