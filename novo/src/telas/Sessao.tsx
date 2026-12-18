import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../catalogo";
import { NOME_ACADEMIA } from "../dados/academia";
import { diaMes, NOME_DIA_SEMANA } from "../rotina/data";
import { BarraDescanso, RESERVA_DESCANSO } from "../treino/BarraDescanso";
import { BlocoExercicio } from "../treino/BlocoExercicio";
import { ResumoSessao } from "../treino/ResumoSessao";
import { useSessao } from "../treino/useSessao";
import { Folha } from "../ui/Folha";
import { Toque } from "../ui/Toque";

const ACADEMIAS = PERFIL.academias.ids;
const VOLTAR = `-ml-1 rounded-lg px-1 text-sm font-semibold ${PERFIL.marca.classes.rotulo}`;
const BOTAO_GRANDE =
  "min-h-toque w-full touch-manipulation select-none rounded-2xl px-4 py-3 text-base font-bold [-webkit-tap-highlight-color:transparent] disabled:opacity-60";

// Sessão do treino (estilo Hevy): uma linha por série, "última vez" ao lado, descanso automático,
// troca de variante a qualquer momento e o resumo no fim. Só "Terminar treino" marca o item da rotina.
export function Sessao() {
  const { treinoId = "" } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const s = useSessao(treinoId);
  const [menu, setMenu] = useState<"opcoes" | "confirmar-descarte" | null>(null);

  const voltar = () => (key !== "default" ? navigate(-1) : navigate("/", { replace: true }));
  const irProInicio = () => navigate("/", { replace: true });

  if (!s.treino) {
    return (
      <div className="space-y-3 pt-2">
        <Toque onPress={irProInicio} className={VOLTAR}>
          ‹ Início
        </Toque>
        <p className="text-texto-secundario">Treino não encontrado</p>
      </div>
    );
  }

  const { treino, item } = s;
  const instrucao = item ? CATALOGO.instrucoes[item.instrucao] : undefined;

  async function descartarTudo() {
    await s.descartar();
    // Navega no lugar de fechar a folha (regra da <Folha>).
    navigate("/", { replace: true });
  }

  return (
    <article className={`space-y-3 ${RESERVA_DESCANSO}`}>
      <div className="flex items-center justify-between">
        <Toque onPress={voltar} className={VOLTAR}>
          ‹ Início
        </Toque>
        {!s.resumo && (
          <Toque onPress={() => setMenu("opcoes")} aria-label="Mais opções" className="-mr-2 rounded-full px-2 text-center text-xl font-bold text-texto-secundario">
            ⋯
          </Toque>
        )}
      </div>
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl leading-tight">
          {NOME_DIA_SEMANA[treino.diaSemana]} · {treino.nome}
        </h1>
        <p className="text-sm text-texto-secundario">{treino.exercicios.length} exercícios</p>
        {instrucao && <p className="text-sm leading-snug">{instrucao.praQueServe}</p>}
      </header>

      {s.resumo ? (
        <ResumoSessao resumo={s.resumo} onVoltar={irProInicio} />
      ) : (
        <>
          <div role="group" aria-label="Academia" className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1">
            {ACADEMIAS.map((a) => {
              const ativa = s.academia === a;
              return (
                <Toque
                  key={a}
                  aria-pressed={ativa}
                  onPress={() => void s.trocarAcademia(a)}
                  className={`rounded-lg text-center text-sm font-semibold ${ativa ? "bg-acao text-card" : "text-texto-secundario"}`}
                >
                  {NOME_ACADEMIA[a]}
                </Toque>
              );
            })}
          </div>

          {s.rascunhoDeOutroDia ? (
            <div role="region" aria-label="Rascunho" className="space-y-2 rounded-2xl bg-card p-4">
              <p className="font-semibold">Treino começado em {diaMes(s.rascunhoDeOutroDia)}</p>
              <button type="button" onClick={s.continuar} className={`${BOTAO_GRANDE} bg-acao text-card`}>
                Continuar
              </button>
              <button type="button" onClick={() => void s.descartarEComecar()} className={`${BOTAO_GRANDE} bg-creme text-texto`}>
                Descartar e começar de novo
              </button>
            </div>
          ) : (
            s.blocos &&
            s.academia && (
              <>
                {s.blocos.map((b) => (
                  <BlocoExercicio
                    key={b.prescricao.exercicio}
                    bloco={b}
                    academia={s.academia!}
                    erro={s.erro}
                    onTrocar={(e) => void s.trocarVariante(b.prescricao.exercicio, e)}
                    onEditar={(ordem, campo, texto) => s.editar(b.prescricao.exercicio, ordem, campo, texto)}
                    onSoltar={(ordem, campo) => s.soltarCampo(b.prescricao.exercicio, ordem, campo)}
                    onMarcar={(ordem, feito) =>
                      void (feito ? s.marcarSerie(b.prescricao.exercicio, ordem) : s.desmarcarSerie(b.prescricao.exercicio, ordem))
                    }
                  />
                ))}
                <button
                  type="button"
                  disabled={s.concluindo}
                  onClick={() => void s.terminar()}
                  className={`${BOTAO_GRANDE} bg-acao text-card shadow-lg`}
                >
                  Terminar treino
                </button>
              </>
            )
          )}
        </>
      )}

      <BarraDescanso
        descanso={s.resumo ? null : s.descanso}
        onPausar={s.pausarDescanso}
        onRetomar={s.retomarDescanso}
        onPular={s.fecharDescanso}
        // Acabou: a barra fica com "Descanso acabou" e "Fechar"; fecha no Fechar ou no próximo check.
        onAcabou={() => {}}
      />

      <Folha aberta={s.faltam !== null} titulo="Terminar o treino?" onFechar={s.cancelarTerminar}>
        <p className="pb-3">{s.faltam === 1 ? "Falta 1 série" : `Faltam ${s.faltam} séries`}. Terminar assim mesmo?</p>
        <div className="space-y-2">
          <button type="button" disabled={s.concluindo} onClick={() => void s.terminar(true)} className={`${BOTAO_GRANDE} bg-acao text-card`}>
            Terminar assim mesmo
          </button>
          <button type="button" onClick={s.cancelarTerminar} className={`${BOTAO_GRANDE} bg-card text-texto`}>
            Voltar ao treino
          </button>
        </div>
      </Folha>

      <Folha aberta={menu !== null} titulo={menu === "confirmar-descarte" ? "Descartar o treino?" : "Opções"} onFechar={() => setMenu(null)}>
        {menu === "confirmar-descarte" ? (
          <div className="space-y-2">
            <p className="pb-1">Apagar as séries deste treino? Não volta, e nada fica marcado.</p>
            <button type="button" onClick={() => void descartarTudo()} className={`${BOTAO_GRANDE} bg-acao text-card`}>
              Descartar
            </button>
            <button type="button" onClick={() => setMenu(null)} className={`${BOTAO_GRANDE} bg-card text-texto`}>
              Cancelar
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setMenu("confirmar-descarte")} className={`${BOTAO_GRANDE} bg-card text-acao`}>
            Descartar treino
          </button>
        )}
      </Folha>
      {s.festa}
    </article>
  );
}
