import { useLiveQuery } from "dexie-react-hooks";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import { NOME_ACADEMIA, useAcademia } from "../dados/academia";
import { ultimaVez } from "../dados/sessoes";
import { formatarUltima } from "../treino/numeros";
import { EtiquetaQuanto } from "../ui/EtiquetaQuanto";
import { InstrucaoCompleta } from "../ui/InstrucaoCompleta";
import { Toque } from "../ui/Toque";
import { PERFIL } from "@perfil";

// "Como fazer" de um exercício: nome, quanto, instrução completa, nota da academia atual e a última vez. Sem a seção
// "pra vocês": a tela abre na academia (E6, Task 13, rodada 1).
export function Exercicio() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const academia = useAcademia();
  // Resultado carimbado com o id: ao trocar de exercício não mostra a última vez do anterior.
  const ultima = useLiveQuery(async () => (id ? { id, v: await ultimaVez(id) } : undefined), [id]);

  const voltar = () => (key !== "default" ? navigate(-1) : navigate("/", { replace: true }));

  const exercicio = CATALOGO.exercicios.find((e) => e.id === id);
  const instrucao = exercicio ? CATALOGO.instrucoes[exercicio.instrucao] : undefined;

  if (!exercicio || !instrucao) {
    return (
      <div className="space-y-3 pt-2">
        <Toque onPress={() => navigate("/", { replace: true })} className={`-ml-1 rounded-lg px-1 text-sm font-semibold ${PERFIL.marca.classes.rotulo}`}>
          ‹ Início
        </Toque>
        <p className="text-texto-secundario">Exercício não encontrado</p>
      </div>
    );
  }

  const notaTexto = academia ? exercicio.notaAcademia?.[academia] : undefined;
  const nota = academia && notaTexto ? { academia: NOME_ACADEMIA[academia], texto: notaTexto } : undefined;
  const carregou = ultima !== undefined && ultima.id === id;
  const linhas = carregou ? ultima.v : null;

  return (
    <article className="space-y-2">
      <Toque onPress={voltar} className={`-ml-1 rounded-lg px-1 text-sm font-semibold ${PERFIL.marca.classes.rotulo}`}>
        ‹ voltar
      </Toque>
      <h1 className="font-titulo text-3xl leading-tight">{exercicio.nome}</h1>
      <ul className="flex flex-wrap gap-1.5" aria-label="Resumo">
        <EtiquetaQuanto texto={instrucao.quanto} />
      </ul>
      {carregou && (
        <p className="text-sm text-texto-secundario">
          Última vez: {linhas ? linhas.map(formatarUltima).join(" · ") : formatarUltima(null)}
        </p>
      )}
      <InstrucaoCompleta instrucao={instrucao} nota={nota} semPraVoces />
    </article>
  );
}
