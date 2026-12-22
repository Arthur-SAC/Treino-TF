import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { quantidadeEmDoses } from "../../catalogo/quantidade";
import type { Id, Lugar } from "../../catalogo/tipos";
import {
  desmarcarComprado, gastoCuidadoNoMes, marcarComprado, marcarPulado, primeirasCompras, ultimasCompras, useCompradosDaSemana, usePuladosDaSemana,
  valorComprado,
} from "../../dados/compras";
import { useNiveisAceitos } from "../../dados/niveis";
import { useAncoraFimDeSemana } from "../../dados/fim-de-semana";
import { useOtimista } from "../../dados/otimista";
import { areaDoProduto } from "../../lista/areas";
import { agruparPorAtributo, comprasDaSemana, daVerbaSeparada, porcoesDaOrigem, resumoCompras, seguramFila, type ItemCompra, type Verba } from "../../lista/compras";
import { mesDaSemana, rotuloDaSemana, semanaDasCompras } from "../../lista/semana";
import { varianteFimDeSemana } from "../../rotina/fim-de-semana";
import { useDia } from "../../rotina/useDia";
import { useHoje } from "../../rotina/useHoje";
import { Check } from "../../ui/Check";
import { RESERVA_TOAST, useDesfazer } from "../../ui/Desfazer";
import { CARD, PRESSIONA } from "../../ui/estilos";
import { Icone } from "../../ui/icones";
import { usaMovimentoReduzido } from "../../ui/movimento";
import { SeletorFimDeSemana } from "../../ui/SeletorFimDeSemana";
import { COR_ATRIBUTO } from "../../ui/tema";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Voltar } from "./Voltar";

// Compras (/lista/compras?lugar=…): derivada do cardápio e dos produtos da fase (lista/compras.ts), nunca digitada.
// Só o check marca; tocar na linha abre a conta (de onde vêm as gramas). Todo comprado tem "Desfazer".

const LUGARES: { id: Lugar; nome: string }[] = [
  { id: "mercado", nome: "Mercado" },
  { id: "farmacia", nome: "Farmácia" },
  { id: "online", nome: "Online" },
];
const ehLugar = (v: string | null): v is Lugar => LUGARES.some((l) => l.id === v);

// Rodapé fixo logo acima da barra de abas (4rem), no degrau 45 da escada (o da barra de descanso, que nunca
// aparece na Lista): abaixo da curta (55), da folha (60) e do toast (65), que o cobre pelos 5 s dele.
// O fim da lista reserva a altura do rodapé (até 6rem, com o texto da verba quebrando em duas linhas; 8rem com a
// linha da verba separada) mais a folga do toast (`RESERVA_TOAST`, pb-14 = 3,5rem): o último check nunca fica sob
// nenhum dos dois.
export const RESERVA_RODAPE_COMPRAS = "pb-[calc(3.5rem+6rem)]";
export const RESERVA_RODAPE_COMPRAS_DUAS_VERBAS = "pb-[calc(3.5rem+8rem)]";
const RESERVA_RODAPE = PERFIL.metas.verbaSeparada ? RESERVA_RODAPE_COMPRAS_DUAS_VERBAS : RESERVA_RODAPE_COMPRAS;
const POSICAO_RODAPE = "bottom-[calc(env(safe-area-inset-bottom)+4rem)]";

const PRODUTO = new Map(CATALOGO.produtos.map((p) => [p.id, p]));
const RECEITA = new Map(CATALOGO.receitas.map((r) => [r.id, r]));
const ATRIBUTO = new Map(CATALOGO.atributos.map((a) => [a.id, a]));
/**
 * Cuidado = produto do catálogo fora do atributo de comida e fora da verba separada (se houver). Produto que saiu do
 * catálogo não conta em verba nenhuma.
 */
const ehCuidado = (produto: Id) => {
  const p = PRODUTO.get(produto);
  return p !== undefined && p.atributo !== PERFIL.atributoComida && !daVerbaSeparada(p.atributo);
};
const ehDaSeparada = (produto: Id) => {
  const p = PRODUTO.get(produto);
  return p !== undefined && daVerbaSeparada(p.atributo);
};

// Espaço inquebrável entre número e unidade: "R$ 201" e "680 g" nunca se partem no fim da linha.
const NB = "\u00a0";
const reais = (v: number) => `R$${NB}${Math.round(v).toLocaleString("pt-BR")}`;
/** Valor de referência da linha: arredondado a reais, nunca "R$ 0" pra o que custa algo. */
const referencia = (v: number) => (v > 0 && v < 0.5 ? `~R$${NB}1` : `~${reais(v)}`);
const gramas = (g: number) => `${g.toLocaleString("pt-BR")}${NB}g`;

/**
 * O que já foi marcado nesta semana e saiu da derivação (ex.: trocou o fim de semana) continua à vista pra desmarcar.
 * Sem quantidade nem valor: quem diz que a linha está fora é o conjunto `fora` (passado à `Linha`), nunca um rótulo vazio.
 */
function itemForaDaLista(produto: Id): ItemCompra | null {
  const p = PRODUTO.get(produto);
  if (!p) return null;
  return {
    produto, lugar: p.lugar, atributo: p.atributo, tipo: ehCuidado(produto) ? "cuidado" : "alimento",
    comprar: { quantidade: 0, rotulo: "" }, valor: 0, origens: [],
  };
}

/** Quem segura a fila de compra de alguém (`Produto.depoisDe`): só esses têm o "Não quero". */
const SEGURAM_FILA = seguramFila(CATALOGO);

interface PropsLinha {
  item: ItemCompra; fora: boolean; comprado: boolean; onMarcar: (feito: boolean) => void;
  /** Pulado nesta semana ("Não quero"): a linha diz "pulado" no lugar da quantidade. */
  pulado: boolean;
  /** Mostra o "Não quero" (produto que segura a fila e ainda não foi marcado). */
  onPular?: () => void;
  /** A tela do produto (alternativas e o que conferir), na camada de produtos da área dele. */
  rotaProduto?: string;
}

function Linha({ item, fora, comprado, onMarcar, pulado, onPular, rotaProduto }: PropsLinha) {
  const [aberta, setAberta] = useState(false);
  const produto = PRODUTO.get(item.produto);
  const nome = produto?.nome ?? item.produto;
  // O que comprar (marca e tamanho de referência) fica à vista: a lista é usada na loja (2026-12-22).
  const compra = produto?.compra;
  const abre = item.origens.length > 0 || rotaProduto !== undefined;
  const texto = (
    <span className="min-w-0 flex-1">
      {/* Comprado: o nome risca e esmaece, o preço também; a linha fica onde está (nada pula sob o dedo). */}
      <span
        className={`block break-words font-semibold leading-snug transition-colors duration-150 motion-reduce:transition-none ${
          comprado ? "text-texto-secundario line-through" : ""
        }`}
      >
        {nome}
      </span>
      {compra && (
        <span className={`block break-words text-sm leading-snug ${comprado ? "text-texto-secundario" : "text-texto"}`}>{compra}</span>
      )}
      <span
        className={`block break-words text-sm text-texto-secundario transition-opacity duration-150 motion-reduce:transition-none ${comprado ? "opacity-60" : ""}`}
      >
        {pulado ? (
          "pulado: não entra na verba"
        ) : fora ? (
          "fora da lista desta semana"
        ) : (
          <>
            {/* Cada pedaço inteiro (nowrap): a linha só quebra nos " · ". */}
            <span className="whitespace-nowrap font-semibold text-texto">{item.comprar.rotulo}</span>
            {item.conta && (
              <>
                {" · "}
                <span className="whitespace-nowrap">{item.conta}</span>
              </>
            )}
            {" · "}
            <span className="whitespace-nowrap">{referencia(item.valor)}</span>
          </>
        )}
      </span>
    </span>
  );
  return (
    <li className="py-1">
      <div className="flex items-center gap-2">
        <Check feito={comprado} onChange={onMarcar} rotulo={nome} />
        {abre ? (
          <button
            type="button"
            aria-expanded={aberta}
            onClick={() => setAberta((a) => !a)}
            className={`${PRESSIONA} flex min-w-0 flex-1 items-center gap-2 text-left`}
          >
            {texto}
            <span aria-hidden="true" className="text-texto-secundario">
              {aberta ? "▴" : "▾"}
            </span>
          </button>
        ) : (
          <div className="flex min-h-toque min-w-0 flex-1 items-center">{texto}</div>
        )}
        {onPular && (
          <button
            type="button"
            aria-label={`Não quero: ${nome}`}
            onClick={onPular}
            className={`${PRESSIONA} min-h-toque shrink-0 px-2 text-sm font-semibold text-texto-secundario underline`}
          >
            Não quero
          </button>
        )}
      </div>
      {aberta && (
        <div className="mb-1 ml-[3.25rem] space-y-1">
          {item.origens.length > 0 && (
            <ul aria-label={`De onde vem: ${nome}`} className="space-y-0.5 text-sm text-texto-secundario">
              {item.origens.map((o) => (
                <li key={o.receita}>
                  {RECEITA.get(o.receita)?.nome ?? o.receita} · {porcoesDaOrigem(o)} · {quantidadeEmDoses(produto, o.gramas) ?? gramas(o.gramas)}
                </li>
              ))}
            </ul>
          )}
          {rotaProduto && (
            <Link to={rotaProduto} className={`${PRESSIONA} inline-flex min-h-toque items-center text-sm font-semibold underline`}>
              {produto?.instrucao ? "Alternativas e o que conferir ›" : "Sobre o produto ›"}
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

/** A tela do produto na camada de produtos da área do atributo dele (a mesma rota da busca). */
function rotaDoProduto(id: Id, fase: Id | undefined): string | undefined {
  const p = PRODUTO.get(id);
  const area = p && fase !== undefined ? areaDoProduto(CATALOGO, p.atributo) : undefined;
  return area ? `/lista/${area.id}/${fase}/produtos/${id}` : undefined;
}

const idAba = (painel: string, l: Lugar) => `${painel}-aba-${l}`;

/** A pílula vermelha da aba escolhida desliza até a nova (layoutId); com movimento reduzido, troca na hora. */
export const DURACAO_PILULA = 0.2;

/**
 * As abas de lugar (padrão de abas: o painel é o conteúdo da aba escolhida). Só a escolhida entra no Tab; as
 * setas, Home e End trocam de aba e levam o foco junto (ativação automática, como na comparação de fotos).
 * As três dividem a largura (cabem em 320 px); o fundo é um card só, e a pílula pinta por baixo do texto pela
 * ordem no DOM (sem z-).
 */
function Abas({ lugar, faltando, irPara, painel }: { lugar: Lugar; faltando: (l: Lugar) => number; irPara: (l: Lugar) => void; painel: string }) {
  const botoes = useRef(new Map<Lugar, HTMLButtonElement>());
  const reduzido = usaMovimentoReduzido();
  function tecla(e: KeyboardEvent, atual: number) {
    const n = LUGARES.length;
    const destino: Record<string, number> = { ArrowRight: (atual + 1) % n, ArrowLeft: (atual - 1 + n) % n, Home: 0, End: n - 1 };
    if (!(e.key in destino)) return;
    e.preventDefault();
    const l = LUGARES[destino[e.key]].id;
    irPara(l);
    botoes.current.get(l)?.focus();
  }
  return (
    <div role="tablist" aria-label="Onde comprar" className={`${CARD} grid grid-cols-3 gap-1 p-1`}>
      {LUGARES.map((l, i) => (
        <button
          key={l.id}
          ref={(el) => {
            if (el) botoes.current.set(l.id, el);
            else botoes.current.delete(l.id);
          }}
          type="button"
          role="tab"
          id={idAba(painel, l.id)}
          aria-selected={lugar === l.id}
          aria-controls={painel}
          tabIndex={lugar === l.id ? 0 : -1}
          onClick={() => irPara(l.id)}
          onKeyDown={(e) => tecla(e, i)}
          className={`${PRESSIONA} relative min-w-0 rounded-xl px-1 text-center text-sm font-bold leading-tight ${lugar === l.id ? "text-card" : "text-texto"}`}
        >
          {lugar === l.id &&
            (reduzido ? (
              <span data-testid="pilula" aria-hidden="true" className="absolute inset-0 rounded-xl bg-acao" />
            ) : (
              <motion.span
                data-testid="pilula"
                aria-hidden="true"
                layoutId="pilula-compras"
                transition={{ duration: DURACAO_PILULA, ease: "easeOut" }}
                className="absolute inset-0 rounded-xl bg-acao"
              />
            ))}
          <span className="relative">
            {l.nome} <span className="tabular-nums">{faltando(l.id)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function Compras() {
  const hoje = useHoje();
  const semana = semanaDasCompras(hoje);
  const dia = useDia(hoje);
  const fase = dia?.fase.id;
  const ancora = useAncoraFimDeSemana();
  const banco = useCompradosDaSemana(semana);
  const ultima = useLiveQuery(() => ultimasCompras(), []);
  // A fila de compra conta a primeira compra (ou pulo) de cada produto: a reposição não trava a fila de novo.
  const primeira = useLiveQuery(() => primeirasCompras(), []);
  const pulados = usePuladosDaSemana(semana);
  // O nível atual de cada atributo: produto acima do nível não entra (e entra sozinho quando ela sobe).
  const niveis = useNiveisAceitos(hoje);
  const mes = mesDaSemana(semana);
  const gasto = useLiveQuery(() => gastoCuidadoNoMes(mes, ehCuidado), [mes]);
  // A verba separada usa a mesma soma, com o filtro dela (0 quando o perfil não tem).
  const gastoSeparada = useLiveQuery(() => (PERFIL.metas.verbaSeparada ? gastoCuidadoNoMes(mes, ehDaSeparada) : Promise.resolve(0)), [mes]);
  const { avisar } = useDesfazer();

  // O valor de quem saiu da lista e foi desmarcado, lido antes de apagar: o "Desfazer" regrava igual.
  const antigos = useRef(new Map<Id, Promise<number | undefined>>());

  const derivados = useMemo(
    () =>
      fase === undefined || ancora === undefined || ultima === undefined || primeira === undefined || niveis === undefined
        ? undefined
        : comprasDaSemana(CATALOGO, fase, semana, { ancora, ultimaCompra: ultima, primeiraCompra: primeira, niveis }),
    [fase, ancora, ultima, primeira, semana, niveis],
  );
  // O valor gravado é o da linha no momento do check.
  const valorDe = useMemo(() => new Map((derivados ?? []).map((i) => [i.produto, i.valor])), [derivados]);
  const { marcadas, alternar } = useOtimista(semana, banco, async (p, feito, s) => {
    if (!feito) return desmarcarComprado(p, s);
    const valor = valorDe.get(p) ?? (await antigos.current.get(p)) ?? 0;
    return marcarComprado(p, s, valor);
  });

  // Linhas só com os comprados já lidos: enquanto carregam, nenhum check aparece (nem marcado, nem desmarcado).
  const lista = useMemo(() => {
    if (!derivados || !marcadas) return undefined;
    const presentes = new Set(derivados.map((i) => i.produto));
    const fora = [...marcadas].filter((p) => !presentes.has(p)).map(itemForaDaLista).filter((i) => i !== null);
    return { itens: [...derivados, ...fora], fora: new Set(fora.map((i) => i.produto)) as ReadonlySet<Id> };
  }, [derivados, marcadas]);
  const itens = lista?.itens;

  // A aba mora no ?lugar=. Sem ele, abre na primeira com item faltando e fixa no endereço (com replace): marcar o
  // último item da aba não pula pra outra.
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const pedido = params.get("lugar");
  const faltando = (l: Lugar) => (itens ?? []).filter((i) => i.lugar === l && !marcadas?.has(i.produto)).length;
  const lugar: Lugar | undefined = ehLugar(pedido) ? pedido : itens ? (LUGARES.find((l) => faltando(l.id) > 0)?.id ?? "mercado") : undefined;
  const irPara = (l: Lugar) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.set("lugar", l);
        return n;
      },
      { replace: true, state }, // o estado de origem fica: o "‹ Lista" continua voltando pelo histórico
    );
  useEffect(() => {
    if (lugar !== undefined && pedido !== lugar) irPara(lugar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugar, pedido]);

  function aoMarcar(item: ItemCompra, feito: boolean) {
    const nome = PRODUTO.get(item.produto)?.nome ?? item.produto;
    const falhou = () => avisar(AVISO_FALHA_AO_SALVAR);
    if (!feito && lista?.fora.has(item.produto)) {
      // Fora da lista, desmarcar tira a linha da tela: o "Desfazer" a traz de volta com o valor que estava gravado.
      // A leitura sai antes do apagar (a mesma ordem no banco), então pega o valor de antes.
      antigos.current.set(item.produto, valorComprado(item.produto, semana).catch(() => undefined));
      alternar(item.produto, false, falhou);
      avisar(`${nome}: desmarcado`, () => alternar(item.produto, true, falhou));
      return;
    }
    alternar(item.produto, feito, falhou);
    if (feito) avisar(`${nome}: comprado`, () => alternar(item.produto, false, falhou));
  }

  /** "Não quero": grava o pulo (conta pra fila, sai da verba); o "Desfazer" e o check apagam o registro. */
  function aoPular(item: ItemCompra) {
    const nome = PRODUTO.get(item.produto)?.nome ?? item.produto;
    const falhou = () => avisar(AVISO_FALHA_AO_SALVAR);
    marcarPulado(item.produto, semana).then(
      () => avisar(`${nome}: pulado`, () => void desmarcarComprado(item.produto, semana).catch(falhou)),
      falhou,
    );
  }

  const idPainel = useId();
  const resumo = itens && marcadas && gasto !== undefined && gastoSeparada !== undefined ? resumoCompras(itens, marcadas, gasto, { gastoSeparadaNoMes: gastoSeparada, niveis }) : undefined;
  const grupos = itens && fase !== undefined && lugar ? agruparPorAtributo(CATALOGO, fase, itens, lugar) : undefined;
  const variante = ancora ? varianteFimDeSemana(semana, ancora) : undefined;

  return (
    <section className={`space-y-3 pt-2 ${resumo ? RESERVA_RODAPE : RESERVA_TOAST}`}>
      <Voltar para="/lista" rotulo="Lista" />
      <header>
        <h1 className="font-titulo text-3xl leading-tight">Compras</h1>
        <p className="text-sm text-texto-secundario">{rotuloDaSemana(semana)}</p>
      </header>

      {variante && <SeletorFimDeSemana semana={semana} variante={variante} />}

      {itens && lugar && <Abas lugar={lugar} faltando={faltando} irPara={irPara} painel={idPainel} />}

      {lugar && (
        <div role="tabpanel" id={idPainel} aria-labelledby={idAba(idPainel, lugar)} className="space-y-3">
          {grupos && grupos.length === 0 && <p className="px-1 pt-2 text-texto-secundario">Nada pra comprar aqui nesta semana.</p>}
          {grupos &&
            grupos.map((g) => {
              const a = ATRIBUTO.get(g.atributo);
              const cor = a ? COR_ATRIBUTO[a.cor] : undefined;
              return (
                <section key={g.atributo} aria-label={a?.nome ?? g.atributo} className={`${CARD} px-3 py-2`}>
                  {/* A cor do atributo no ícone e no nome; borda lateral nunca. */}
                  <h2 data-atributo className="flex items-center gap-1.5 text-sm font-bold" style={{ color: cor }}>
                    <Icone id={`atributo:${g.atributo}`} className="size-4" />
                    {a?.nome ?? g.atributo}
                  </h2>
                  <ul className="divide-y divide-divisoria">
                    {g.itens.map((i) => (
                      <Linha
                        key={i.produto}
                        item={i}
                        fora={lista?.fora.has(i.produto) ?? false}
                        comprado={marcadas?.has(i.produto) ?? false}
                        onMarcar={(f) => aoMarcar(i, f)}
                        pulado={pulados?.has(i.produto) ?? false}
                        onPular={SEGURAM_FILA.has(i.produto) && !(marcadas?.has(i.produto) ?? true) ? () => aoPular(i) : undefined}
                        rotaProduto={rotaDoProduto(i.produto, fase)}
                      />
                    ))}
                  </ul>
                </section>
              );
            })}
        </div>
      )}

      {resumo && lugar && (
        <div
          role="region"
          aria-label="Totais"
          className={`fixed inset-x-0 ${POSICAO_RODAPE} z-[45] mx-auto max-w-md border-t border-divisoria bg-creme px-4 py-2 text-sm`}
        >
          {/* Rótulos curtos e o valor inteiro (nowrap): em 320 px os dois cabem numa linha só. */}
          <div className="flex flex-wrap justify-between gap-x-3">
            <p>
              Falta aqui <strong className="whitespace-nowrap tabular-nums">{reais(resumo.faltaPorLugar[lugar])}</strong>
            </p>
            <p>
              Na semana <strong className="whitespace-nowrap tabular-nums">{reais(resumo.faltaTotal)}</strong>
            </p>
          </div>
          {/* Só cuidado conta na verba; comida nunca entra nesta linha. A verba separada tem a linha dela. */}
          <LinhaVerba rotulo={PERFIL.textos.verba} verba={resumo.verba} />
          {resumo.verbaSeparada && <LinhaVerba rotulo={PERFIL.textos.verbaSeparada ?? ""} verba={resumo.verbaSeparada} />}
        </div>
      )}
    </section>
  );
}

function LinhaVerba({ rotulo, verba }: { rotulo: string; verba: Verba }) {
  return (
    <p data-verba className="text-xs leading-snug text-texto-secundario">
      {`${rotulo}: ${reais(verba.faltaCuidado)} faltam · ${reais(verba.livre)} livres de ${reais(verba.limite)} no mês. `}
      {verba.passa > 0 ? `Passa ${reais(verba.passa)} da verba.` : "Cabe na verba do mês."}
    </p>
  );
}
