import { motion } from "motion/react";
import { Link, useLocation, useNavigationType, useParams } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import { useNiveisAceitos } from "../dados/niveis";
import { useAncoraFimDeSemana } from "../dados/fim-de-semana";
import { areaDaSecao } from "../lista/areas";
import { acimaQueExiste, camada, type Entrada } from "../lista/camadas";
import { semanaISO } from "../rotina/data";
import { ANCORA_PADRAO } from "../rotina/fim-de-semana";
import { useHoje } from "../rotina/useHoje";
import { CARD, PRESSIONA } from "../ui/estilos";
import { usaMovimentoReduzido } from "../ui/movimento";
import { COR_ATRIBUTO } from "../ui/tema";
import { CardapioDoDia } from "./lista/CardapioDoDia";
import { Mural } from "./lista/Mural";
import { Produto } from "./lista/Produto";
import { Receita } from "./lista/Receita";
import { TreinoDoDia } from "./lista/TreinoDoDia";
import { ListaDeTroca } from "./lista/Trocas";
import { estadoDeOrigem, Voltar } from "./lista/Voltar";

// As camadas da Lista (/lista/*): o caminho escolhe a camada, e o "‹" sobe um nível (telas/lista/Voltar.tsx).
// Abrir uma camada nunca marca nada.

function Entradas({ titulo, entradas, aqui, vazio }: { titulo: string; entradas: Entrada[]; aqui: string; vazio: string }) {
  if (entradas.length === 0) return <p className="text-texto-secundario">{vazio}</p>;
  return (
    <ul aria-label={titulo} className={`${CARD} divide-y divide-divisoria px-3`}>
      {entradas.map((e, i) => (
        // A rota repete na rotina (vários itens abrem /medir ou o mesmo treino).
        <li key={`${e.rota}-${i}`}>
          <Link to={e.rota} state={estadoDeOrigem(aqui)} className={`${PRESSIONA} flex items-center gap-3 py-2`}>
            {/* A cor vai no ícone; borda lateral nunca. */}
            <span
              data-cor
              aria-hidden="true"
              className="size-4 shrink-0 rounded-full"
              style={e.cor ? { backgroundColor: COR_ATRIBUTO[e.cor] } : undefined}
            />
            <span className="min-w-0 flex-1 break-words">
              <span className="block font-semibold leading-snug">{e.rotulo}</span>
              {e.resumo ? (
                <span className="block text-sm text-texto-secundario">{e.resumo}</span>
              ) : (
                e.reservaResumo && (
                  <span data-reserva-resumo aria-hidden="true" className="block text-sm">
                    {"\u00a0"}
                  </span>
                )
              )}
            </span>
            <span aria-hidden="true" className="text-texto-secundario">
              ›
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A troca de camada: desliza 16 px com fade. Descer entra pela direita; subir, pela esquerda. */
export const DURACAO_CAMADA = 0.2;
const DESLIZE_PX = 16;

/**
 * Pra que lado a camada nova entra. A casca remonta a tela a cada caminho, então quem diz o lado é a navegação:
 * descer (entrada, card, resultado da busca: PUSH) e abrir o app direto (a entrada inicial) entram pela direita;
 * subir (o "‹", que volta pelo histórico ou troca a entrada, e o voltar do Android) entra pela esquerda.
 */
function useSentido(): 1 | -1 {
  const tipo = useNavigationType();
  const { key } = useLocation();
  return tipo === "PUSH" || key === "default" ? 1 : -1;
}

/** A lista de produtos de uma área com algum produto de nível mínimo: só ela depende do nível atual. */
function listaComNivel(caminho: string[]): boolean {
  if (caminho[2] !== "produtos" || caminho.length !== 3) return false;
  const area = CATALOGO.areas.find((a) => a.id === caminho[0]);
  return !!area && CATALOGO.produtos.some((p) => p.nivelMin !== undefined && area.atributos.includes(p.atributo));
}

export function TelaCamada() {
  const hoje = useHoje();
  const ancora = useAncoraFimDeSemana();
  const caminho = (useParams()["*"] ?? "").split("/").filter(Boolean);
  const semana = semanaISO(hoje);
  const sentido = useSentido();
  const reduzido = usaMovimentoReduzido();

  // Só o cardápio depende da âncora do fim de semana. Fora dele, a camada sai no 1º quadro (o ScrollRestoration
  // da casca restaura a rolagem nesse quadro); no cardápio, voltar e título saem já, e o conteúdo espera a âncora
  // (o sábado nunca mostra a variante errada). A lista de produtos não espera o nível dos atributos: sai no 1º quadro,
  // com a linha do "A partir do nível N" reservada no produto de nível mínimo até o nível chegar.
  const niveis = useNiveisAceitos(hoje, listaComNivel(caminho));
  const esperando = ancora === undefined && caminho[2] === "cardapio";
  const k = camada(CATALOGO, caminho, semana, ancora ?? ANCORA_PADRAO, niveis);
  if (!k) {
    if (esperando) return <section className="pt-2" />; // o caminho errado só é afirmado com a âncora em mãos
    const acima = acimaQueExiste(CATALOGO, caminho, semana, ANCORA_PADRAO);
    return (
      <section className="space-y-3 pt-2">
        <Voltar para={acima.rota} rotulo={acima.titulo} />
        <h1 className="break-words font-titulo text-3xl leading-tight">Não achei isso.</h1>
      </section>
    );
  }

  const aqui = `/lista/${caminho.join("/")}`;
  const areaReceitas = areaDaSecao(CATALOGO, "receitas");
  const rotaReceita = areaReceitas ? (id: string) => `/lista/${areaReceitas.id}/${caminho[1]}/receitas/${id}` : undefined;

  return (
    // A chave é o caminho: cada camada entra de novo. Com movimento reduzido, nasce pronta (nada de transform).
    <motion.section
      key={aqui}
      data-testid="camada"
      initial={reduzido ? false : { opacity: 0, x: DESLIZE_PX * sentido }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduzido ? 0 : DURACAO_CAMADA, ease: "easeOut" }}
      className="space-y-3 pt-2"
    >
      <Voltar para={k.voltar} rotulo={k.voltarRotulo} />
      <h1 className="break-words font-titulo text-3xl leading-tight">{k.titulo}</h1>
      {!esperando && k.tipo === "lista" && (
        <Entradas titulo={k.titulo} entradas={k.entradas} aqui={aqui} vazio={caminho.length === 1 ? "Nada aqui ainda." : "Nada aqui nesta fase ainda."} />
      )}
      {!esperando && k.tipo === "treino-dia" && <TreinoDoDia treino={k.treino} />}
      {!esperando && k.tipo === "cardapio-dia" && <CardapioDoDia refeicoes={k.refeicoes} variante={k.variante} rotaReceita={rotaReceita} />}
      {!esperando && k.tipo === "receita" && <Receita receita={k.receita} />}
      {!esperando && k.tipo === "produto" && <Produto produto={k.produto} usadoEm={k.usadoEm} rotaReceita={rotaReceita} />}
      {!esperando && k.tipo === "mural" && <Mural mural={k.mural} />}
      {!esperando && k.tipo === "trocas" && <ListaDeTroca grupo={k.grupo} />}
    </motion.section>
  );
}
