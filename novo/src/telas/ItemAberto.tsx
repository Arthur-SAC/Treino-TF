import { useNavigate, useParams } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import { useMarcacoesOtimistas } from "../dados/marcacoes";
import { hojeDaNoite } from "../rotina/data";
import { gestoFechaPeriodo } from "../rotina/do-dia";
import { rotuloPeriodo } from "../rotina/fim-de-semana";
import { useHoje } from "../rotina/useHoje";
import { Check } from "../ui/Check";
import { useDesfazer } from "../ui/Desfazer";
import { EtiquetaQuanto } from "../ui/EtiquetaQuanto";
import { Icone } from "../ui/icones";
import { InstrucaoCompleta } from "../ui/InstrucaoCompleta";
import { BlocoDoAlvo } from "./blocos/BlocoDoAlvo";
import { COR_ATRIBUTO } from "../ui/tema";
import { AVISO_FALHA_AO_SALVAR } from "../ui/texto";
import { Toque } from "../ui/Toque";
import { BotaoVoltar, useVoltarDaTela } from "../ui/VoltarDaTela";
import { rotaDoItem } from "../rotina/rota-item";
import { useDia } from "../rotina/useDia";
import { useFestaPeriodo } from "../rotina/useFestaPeriodo";
import { PERFIL } from "@perfil";

// Item aberto: nome, etiquetas (quanto + atributo) e a instrução completa.
export function ItemAberto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const item = CATALOGO.itens.find((i) => i.id === id);
  const instrucao = item ? CATALOGO.instrucoes[item.instrucao] : undefined;
  // G9: item de antes de dormir aberto entre 00:00 e 04:00 ainda é da noite anterior (marca, dia e bloco); o resto
  // segue o calendário.
  const calendario = useHoje();
  const noite = useHoje(hojeDaNoite);
  const hoje = item?.periodo === PERFIL.periodos.noiteLivre ? noite : calendario;
  const { marcadas, alternar } = useMarcacoesOtimistas(hoje);
  const dia = useDia(hoje);
  const { comemorar, tirar, festa } = useFestaPeriodo();
  const { avisar } = useDesfazer();

  const { voltar } = useVoltarDaTela();

  if (!item || !instrucao) {
    return (
      <div className="space-y-3 pt-2">
        <BotaoVoltar onPress={voltar}>‹ Início</BotaoVoltar>
        <p className="text-texto-secundario">Esse item não existe mais.</p>
      </div>
    );
  }

  const atributo = CATALOGO.atributos.find((a) => a.id === item.atributo);
  const doItem = item;
  // G4: só treino e medir se resolvem em outra tela. Os alvos de bloco (refeição, sono, posição, tom) abrem aqui,
  // com o bloco dentro da instrução, e continuam marcáveis e desfazíveis pelo check.
  const navega = item.alvo?.tipo === "treino" || item.alvo?.tipo === "medir";

  // Sem toast aqui: o próprio botão vira "Desfazer". Fechar o período por aqui também comemora.
  function aoMarcar(feito: boolean) {
    if (!marcadas || !dia) return;
    const falhou = () => {
      tirar(doItem.id);
      avisar(AVISO_FALHA_AO_SALVAR);
    };
    if (!feito) {
      tirar(doItem.id);
      alternar(doItem.id, false, falhou);
      return;
    }
    const fechou = gestoFechaPeriodo(dia.doDia[doItem.periodo], marcadas, doItem.id);
    alternar(doItem.id, true, falhou);
    if (fechou) comemorar(doItem.id, `${rotuloPeriodo(doItem.periodo, hoje)} fechado`);
  }

  return (
    <article className="space-y-2">
      <BotaoVoltar onPress={voltar}>‹ {rotuloPeriodo(item.periodo, hoje)}</BotaoVoltar>
      <h1 className="font-titulo text-3xl leading-tight">{item.nome}</h1>
      <ul className="flex flex-wrap gap-1.5" aria-label="Resumo">
        <EtiquetaQuanto texto={instrucao.quanto} />
        {atributo && (
          <li data-testid="chip-atributo" className="flex items-center gap-1 rounded-full bg-card py-1 pl-1.5 pr-2.5 text-xs font-semibold">
            <span aria-hidden="true" style={{ color: COR_ATRIBUTO[atributo.cor] }}>
              <Icone id={`atributo:${atributo.id}`} className="h-4 w-4 [&>svg]:h-4 [&>svg]:w-4" />
            </span>
            {atributo.nome}
          </li>
        )}
      </ul>

      <InstrucaoCompleta instrucao={instrucao} bloco={item.alvo && !navega ? <BlocoDoAlvo item={item} hoje={hoje} /> : undefined} />

      {/* Fica preso logo acima da barra de abas enquanto a tela rola. */}
      {/* Enquanto o banco responde (marcações e o dia, que decide se o toque fecha o período e comemora),
          o botão não aparece: nada de "Marcar" que vira "Desfazer" sozinho, nem marcar sem a festa. */}
      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] min-h-[calc(44px+0.5rem)] pt-2">
        {navega ? (
          // Treino e medir se resolvem na tela pra onde levam: aqui o botão só abre, não marca.
          <Toque onPress={() => navigate(rotaDoItem(item))} className="min-h-toque w-full rounded-2xl bg-acao px-4 text-base font-bold text-card">
            {item.alvo?.tipo === "medir" ? "Ir medir" : "Abrir o treino"}
          </Toque>
        ) : (
          marcadas &&
          dia && (
            <Check
              aparencia="botao"
              feito={marcadas.has(item.id)}
              rotulo={item.nome}
              textos={{ marcar: "Marcar como feito", desmarcar: "Desfazer" }}
              onChange={aoMarcar}
            />
          )
        )}
      </div>
      {festa}
    </article>
  );
}
