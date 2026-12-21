import { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { PERFIL } from "@perfil";
import { Link, useNavigate } from "react-router-dom";
import { CATALOGO } from "../catalogo";
import type { Atributo, Fase, Id, ItemRotina, Periodo } from "../catalogo/tipos";
import { useContextoAvaliacao } from "../dados/contexto";
import { gravarEstado, lerEstado } from "../dados/estado";
import { useMarcacoesOtimistas, type MarcacoesOtimistas } from "../dados/marcacoes";
import { useSituacaoDoDia } from "../medir/useSituacaoDoDia";
import { diasEntre, hojeDaNoite, semanaISO } from "../rotina/data";
import { gestoFechaPeriodo, PERIODOS } from "../rotina/do-dia";
import { noiteLivre, rotuloPeriodo } from "../rotina/fim-de-semana";
import { faseSeguinte } from "../rotina/niveis";
import { useConquistas } from "../rotina/useConquistas";
import { useHoje } from "../rotina/useHoje";
import { useNivelAceito } from "../rotina/useNivelAceito";
import { Comemoracao } from "../ui/Comemoracao";
import { RESERVA_TOAST, useDesfazer } from "../ui/Desfazer";
import { LINK } from "../ui/estilos";
import { Folha } from "../ui/Folha";
import { SeletorFimDeSemana } from "../ui/SeletorFimDeSemana";
import { COR_ATRIBUTO } from "../ui/tema";
import { AVISO_FALHA_AO_SALVAR } from "../ui/texto";
import { AvisoNivel } from "./inicio/AvisoNivel";
import { CardPeriodo } from "./inicio/CardPeriodo";
import { Chips } from "./inicio/Chips";
import { FolhaAtributo } from "./inicio/FolhaAtributo";
import { FolhaFase } from "./inicio/FolhaFase";
import { Topo } from "./inicio/Topo";
import { rotaDoItem } from "../rotina/rota-item";
import { useDia, type Dia } from "../rotina/useDia";
import { useFestaPeriodo } from "../rotina/useFestaPeriodo";

/** Medição adiada: o app está solto, mas a pendência fica à vista, com o caminho curto pra medir hoje. */
function LinhaAdiada() {
  const situacao = useSituacaoDoDia();
  if (situacao?.status !== "livre" || situacao.adiadoAte === undefined) return null;
  return (
    <p className="-mb-1 flex items-center justify-between gap-2 text-sm text-texto-secundario">
      <span>Medição adiada pra amanhã</span>
      <Link to="/medir" className={`${LINK} shrink-0 ${PERFIL.marca.classes.rotulo}`}>
        Medir hoje
      </Link>
    </p>
  );
}

/** O último valor não nulo: a folha fechando continua mostrando o que tinha enquanto sai. */
function useUltimo<T>(valor: T | null): T | null {
  const ultimo = useRef(valor);
  if (valor !== null) ultimo.current = valor;
  return ultimo.current;
}

export function Inicio() {
  const navigate = useNavigate();
  const { avisar } = useDesfazer();
  const hoje = useHoje(); // o "hoje" desta tela; só o período de antes de dormir pode ler a noite (abaixo)

  const dia = useDia(hoje);
  const ctx = useContextoAvaliacao(hoje);
  const doCalendario = useMarcacoesOtimistas(hoje);
  const { marcadas } = doCalendario;
  // G9: entre 00:00 e 04:00 o período de antes de dormir ainda é o da noite anterior (itens, marcas, rótulo e noite
  // livre); o resto do dia segue o calendário. Fora dessa janela, `noite === hoje` e tudo vem de `hoje`.
  const noite = useHoje(hojeDaNoite);
  const diaDaNoite = useDia(noite);
  const daNoite = useMarcacoesOtimistas(noite);
  const fonte = (p: Periodo): { data: string; dia: Dia | undefined; m: MarcacoesOtimistas } =>
    p === PERFIL.periodos.noiteLivre && noite !== hoje ? { data: noite, dia: diaDaNoite, m: daNoite } : { data: hoje, dia, m: doCalendario };
  const { comemorar, tirar, festa } = useFestaPeriodo();

  const semana = dia ? Math.max(1, Math.floor(diasEntre(dia.faseDesde, hoje) / 7) + 1) : 1;
  const atributos = useMemo(
    () => (dia ? dia.fase.atributos.map((id) => CATALOGO.atributos.find((a) => a.id === id)).filter((a) => a !== undefined) : []),
    [dia],
  );

  // Folhas: só uma aberta por vez; fecham sempre por `aberta=false` (nunca desmontando abertas).
  const [atributoAberto, setAtributoAberto] = useState<Atributo | null>(null);
  const [faseAberta, setFaseAberta] = useState(false);
  const atributoDaFolha = useUltimo(atributoAberto);
  // A folha da fase congela a fase de quando abriu: saindo depois do avanço, não troca de título nem de conteúdo.
  const faseDaFolha = useUltimo(
    faseAberta && dia
      ? { fase: dia.fase, seguinte: faseSeguinte(CATALOGO, dia.fase.id), anterior: CATALOGO.fases[dia.numero - 2] ?? null }
      : null,
  );
  const algumaFolha = atributoAberto !== null || faseAberta;

  // Comemorações: uma por vez — grande > fase > nível. A de nível espera a outra fechar e espera
  // a folha fechar: ela (z-[55]) fica abaixo da folha (z-[60]), e o chip que pulsa fica atrás do fundo.
  // Camadas: curta 55 < folha 60 = média 60 < toast do Desfazer 65 < grande 70.
  const conquistas = useConquistas(CATALOGO, dia?.fase.id, ctx);
  // Subir de nível pede aceite (decisão dela, 2026-12-21): o aviso fica no Início; a comemoração nasce do "Aceitar".
  const niveis = useNivelAceito(atributos, ctx, hoje);
  const { subiu, visto: vistoNivel, oferta } = niveis;
  const travaDeNivel = useRef(Number.NEGATIVE_INFINITY); // o último toque em Aceitar / Agora não (aviso e folha)
  const conquista = conquistas.mostrar;
  const nivel = !conquista && !algumaFolha ? subiu : null;
  const nivelNaTela = useRef(nivel);
  nivelNaTela.current = nivel;
  // Só a que está na tela dá o nível por visto: uma que saiu pra dar lugar à grande volta depois.
  const aoFimNivel = (n: typeof nivel) => {
    if (nivelNaTela.current === n) vistoNivel();
  };

  // Os dois devolvem se mudou: o botão que tocou solta quando não mudou nada ou falhou ao salvar.
  function mudarNivel(a: Atributo, nivel: number, tipo: "subir" | "voltar"): Promise<boolean> {
    return (tipo === "subir" ? niveis.aceitar(a, nivel) : niveis.voltar(a, nivel)).then(
      (desfazer) => {
        if (!desfazer) return false; // toque duplo ou já mudou: nada mudou
        const texto = tipo === "subir" ? `${a.nome}: Nv ${nivel} aceito` : `${a.nome}: de volta ao Nv ${nivel}`;
        avisar(texto, () => void desfazer().catch(() => avisar(AVISO_FALHA_AO_SALVAR)));
        return true;
      },
      () => {
        avisar(AVISO_FALHA_AO_SALVAR);
        return false;
      },
    );
  }

  function silenciarNivel(a: Atributo, tipo: "subir" | "voltar"): Promise<boolean> {
    return niveis.silenciar(a, tipo).then(
      (desfazer) => {
        const dias = PERFIL.metas.nivelAgoraNaoDias;
        const texto = tipo === "subir" ? `${a.nome}: o aviso volta em ${dias} dias` : `${a.nome}: fica no nível de agora; a pergunta volta em ${dias} dias`;
        avisar(texto, () => void desfazer().catch(() => avisar(AVISO_FALHA_AO_SALVAR)));
        return true;
      },
      () => {
        avisar(AVISO_FALHA_AO_SALVAR);
        return false;
      },
    );
  }

  function abrirAtributo(id: Id) {
    const a = atributos.find((x) => x.id === id);
    if (a) setAtributoAberto(a);
  }

  const gravarFase = (fase: Id, desde: string) => Promise.all([gravarEstado("faseDesde", desde), gravarEstado("faseAtual", fase)]);

  function avancar(proxima: Fase) {
    if (!dia) return;
    const antes = { fase: dia.fase, desde: dia.faseDesde };
    setFaseAberta(false);
    // Guarda quando entrou na fase que está deixando: o "Voltar" devolve a semana certa.
    Promise.all([gravarEstado(`faseDesde:${antes.fase.id}`, antes.desde), gravarFase(proxima.id, hoje)]).then(
      () => {
        avisar(`Avançou pra ${proxima.nome}`, () => {
          conquistas.desfazerFase(antes.fase); // a média sai junto e volta a valer pro avanço de verdade
          void gravarFase(antes.fase.id, antes.desde).catch(() => avisar(AVISO_FALHA_AO_SALVAR));
        });
        // A média nasce do gesto de confirmar (nunca de olhar o banco), e só se o avanço gravou.
        conquistas.comemorarFase(antes.fase, proxima);
      },
      () => avisar(AVISO_FALHA_AO_SALVAR),
    );
  }

  function voltar(anterior: Fase) {
    if (!dia) return;
    const antes = { fase: dia.fase, desde: dia.faseDesde };
    setFaseAberta(false);
    // Sem comemoração. A semana volta a contar de quando ela entrou na anterior (ou de hoje, se não há registro).
    lerEstado<string | null>(`faseDesde:${anterior.id}`, null)
      .then((desde) => gravarFase(anterior.id, desde ?? hoje))
      .then(
        () =>
          avisar(`Voltou pra ${anterior.nome}`, () => {
            void gravarFase(antes.fase.id, antes.desde).catch(() => avisar(AVISO_FALHA_AO_SALVAR));
          }),
        () => avisar(AVISO_FALHA_AO_SALVAR),
      );
  }

  function aoMarcar(item: ItemRotina, feito: boolean) {
    // O desfazer vale pro dia do toque (o da noite, no período de antes de dormir), mesmo que vire meia-noite.
    const { data, dia, m } = fonte(item.periodo);
    const { marcadas, alternar } = m;
    if (!dia || !marcadas) return;
    const falhou = () => {
      tirar(item.id);
      avisar(AVISO_FALHA_AO_SALVAR);
    };
    if (!feito) {
      tirar(item.id);
      alternar(item.id, false, falhou);
      return;
    }
    // A comemoração nasce deste toque, nunca de olhar o banco: abrir o app com o período fechado não comemora.
    const fechou = gestoFechaPeriodo(dia.doDia[item.periodo], marcadas, item.id);
    alternar(item.id, true, falhou);
    avisar(`${item.nome}: feito`, () => {
      tirar(item.id);
      alternar(item.id, false, falhou);
    });
    if (fechou) comemorar(item.id, `${rotuloPeriodo(item.periodo, data)} fechado`);
  }

  return (
    // Reserva do toast a mais que a casca: rolando até o fim, o último check fica acima do "Desfazer".
    <div className={`space-y-3 ${RESERVA_TOAST}`}>
      <LinhaAdiada />
      <Topo fase={dia?.fase} numero={dia?.numero ?? 1} semana={semana} ctx={ctx} onAbrirFase={() => setFaseAberta(true)} />
      <Chips atributos={atributos} niveis={niveis.niveis} onAbrirAtributo={abrirAtributo} pulsar={nivel?.atributo.id} />
      {oferta && (
        <AvisoNivel
          key={`${oferta.atributo.id}-${oferta.nivel}-${oferta.tipo}`}
          oferta={oferta}
          onMudar={() => mudarNivel(oferta.atributo, oferta.nivel, oferta.tipo)}
          onSilenciar={() => silenciarNivel(oferta.atributo, oferta.tipo)}
          trava={travaDeNivel}
        />
      )}

      {dia?.variante && <SeletorFimDeSemana semana={semanaISO(hoje)} variante={dia.variante} />}

      {/* Cards só quando o que decide o que aparece já chegou: nada de check, fase ou A → B piscando. */}
      {dia &&
        marcadas &&
        PERIODOS.map((p) => {
          const f = fonte(p);
          if (!f.dia || !f.m.marcadas) return null;
          const itens = f.dia.doDia[p];
          const livre = noiteLivre(f.data) && p === PERFIL.periodos.noiteLivre;
          if (itens.length === 0 && !livre) return null;
          return (
            <CardPeriodo
              key={p}
              periodo={p}
              rotulo={rotuloPeriodo(p, f.data)}
              itens={itens}
              marcadas={f.m.marcadas}
              noiteLivre={livre}
              onMarcar={aoMarcar}
              onAbrir={(item) => navigate(rotaDoItem(item))}
            />
          );
        })}

      {festa}

      <Folha aberta={atributoAberto !== null} titulo={atributoDaFolha?.nome ?? ""} onFechar={() => setAtributoAberto(null)}>
        {atributoDaFolha && (
          <FolhaAtributo
            atributo={atributoDaFolha}
            ctx={ctx}
            hoje={hoje}
            aceito={niveis.niveis?.[atributoDaFolha.id]}
            onAceitar={(n) => mudarNivel(atributoDaFolha, n, "subir")}
            trava={travaDeNivel}
          />
        )}
      </Folha>
      <Folha aberta={faseAberta && dia !== undefined} titulo={faseDaFolha?.fase.nome ?? ""} onFechar={() => setFaseAberta(false)}>
        {faseDaFolha && (
          <FolhaFase
            fase={faseDaFolha.fase}
            seguinte={faseDaFolha.seguinte}
            anterior={faseDaFolha.anterior}
            ctx={ctx}
            hoje={hoje}
            onAvancar={avancar}
            onVoltar={voltar}
          />
        )}
      </Folha>

      {/* Depois das folhas: a média tem o mesmo z-[60] da folha e, vindo depois, fica por cima da que está saindo. */}
      <AnimatePresence>
        {conquista ? (
          <Comemoracao
            key={`conquista-${conquista.tipo}-${conquista.texto}`}
            tipo={conquista.tipo}
            texto={conquista.texto}
            subtexto={conquista.subtexto}
            onFim={() => conquistas.visto(conquista)}
          />
        ) : nivel ? (
          <Comemoracao
            key={`nivel-${nivel.atributo.id}-${nivel.nivel}`}
            tipo="nivel"
            texto={`${nivel.atributo.nome} subiu pro Nv ${nivel.nivel}`}
            cor={COR_ATRIBUTO[nivel.atributo.cor]}
            onFim={() => aoFimNivel(nivel)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
