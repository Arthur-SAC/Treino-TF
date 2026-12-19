import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { salvarConfigLembrete, useConfigLembretes } from "../../dados/lembretes";
import {
  ativarLembretes, estadoPermissao, pedirAlarmeExato, prepararCanal, testarLembrete, type EstadoPermissao,
} from "../../nativo/capacitor";
import { carregarEstado } from "../../nativo/estado";
import { horaDeHojeDaRampa, intervaloDoTipo } from "../../nativo/planejar";
import { isNativo } from "../../nativo/plataforma";
import { TIPOS_DE_HORA_FIXA, TIPOS_SEM_ITEM, type ConfigLembrete, type ConfigLembretes, type TipoLembrete } from "../../nativo/tipos";
import { reagendarLembretes } from "../../nativo/useLembretes";
import { pedirPermissaoWeb, permissaoWeb } from "../../nativo/web";
import { agoraMs, HHMM, hojeDaNoite, NOME_DIA_SEMANA } from "../../rotina/data";
import { useHoje } from "../../rotina/useHoje";
import { useDesfazer } from "../../ui/Desfazer";
import { EtiquetaQuanto } from "../../ui/EtiquetaQuanto";
import { LINK, PRESSIONA } from "../../ui/estilos";
import { Folha } from "../../ui/Folha";
import { InstrucaoCompleta } from "../../ui/InstrucaoCompleta";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";
import { Secao } from "./Secao";

// Os lembretes em /ajustes (E6, Task 24). A configuração mora na tabela `lembretes` (Task 23) e se mescla sobre o
// padrão do perfil, que vem sem horas: a hora que a tela mostra quando ela não ajustou é a do perfil
// (`PERFIL.lembretes.padrao`, e a do dia em `horaPorDia`); "Voltar ao padrão" grava `hora: ""`.
//
// - Nada aparece antes de a configuração, a rampa e a permissão responderem (nada de padrão que pisca).
// - Salvar acontece ao mudar e confirma no toast, com "Desfazer". Quem reagenda é o `useLembretes` do layout, que vê a
//   tabela mudar; a permissão nova não muda a tabela (o geral já pode estar ligado), então reagenda aqui.
// - PC e leitura seguem a rampa do sono: sem campo de hora, só a hora de hoje (a mesma conta do planejador).
// - Tipo que abre item mas ainda não tem item no perfil (água e lanche, até o cardápio) aparece desligado e travado.

const ORDEM: readonly TipoLembrete[] = ["manha", "pausa", "treino", "medir", "pc", "ler", "beber", "lanchar"];
const ROTULO: Record<TipoLembrete, string> = {
  manha: "Manhã", pausa: "Pausas", treino: "Treino", medir: "Medidas", pc: "PC", ler: "Leitura", beber: "Água", lanchar: "Lanche antes do treino",
};
/** Os que tocam a cada intervalo, na janela do expediente. */
const DE_INTERVALO: readonly TipoLembrete[] = ["pausa", "beber"];
const INTERVALO = { min: 30, max: 120 } as const;
const NOTA_SEM_ITEM = "Chega com o cardápio.";
const LINK_GUIA = "Fazer só o Treino tocar com o celular quieto";
const NOTA_WEB = "No navegador, os lembretes só tocam com o app aberto.";
const CANAL_PADRAO =
  "Neste celular o app não conseguiu criar o canal próprio, então os lembretes estão no canal padrão do Android. Nas exceções do Não perturbe, libere o app Treino inteiro, não só um canal.";

type Permissao = EstadoPermissao | "negada-web" | "indisponivel";

const nomeDia = (d: number) => NOME_DIA_SEMANA[d].toLowerCase();
/** "Na sexta", "No sábado". */
const naDia = (d: number) => `${d === 0 || d === 6 ? "No" : "Na"} ${nomeDia(d)}`;
const UTEIS = [1, 2, 3, 4, 5];
const listaDias = (dias: readonly number[]) => {
  const nomes = [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(nomeDia);
  return nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
};
const mesmos = (a: readonly number[], b: readonly number[]) => a.length === b.length && b.every((d) => a.includes(d));
/** "de segunda a sexta", "no sábado e no domingo" ou "em segunda, quarta e sexta". */
const quando = (dias: readonly number[]) =>
  mesmos(dias, UTEIS) ? "de segunda a sexta" : mesmos(dias, [0, 6]) ? "no sábado e no domingo" : `em ${listaDias(dias)}`;
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A água com `beberNaPausa`: nos dias da pausa vai no aviso dela; nos outros, toca sozinha. */
function notaDaAguaNaPausa(diasDaPausa: readonly number[]): string {
  const sem = [0, 1, 2, 3, 4, 5, 6].filter((d) => !diasDaPausa.includes(d));
  if (sem.length === 0) return "Vai junto no aviso da pausa, no intervalo da pausa.";
  return `${maiuscula(quando(diasDaPausa))}, vai junto no aviso da pausa, no intervalo da pausa; ${quando(sem)}, toca sozinha.`;
}
/** `diasPorTipo` na tela: "Só de segunda a sexta." ou "Só segunda, quarta e sexta." */
const notaDosDias = (dias: readonly number[]) =>
  mesmos(dias, UTEIS) ? "Só de segunda a sexta." : `Só ${listaDias(dias)}.`;

/** A linha da tabela a partir do que a configuração mesclada tem pro tipo (hora só quando ajustada). */
function linhaDe(t: TipoLembrete, c: ConfigLembretes["porTipo"][TipoLembrete]): ConfigLembrete {
  return { id: t, ligado: c.ligado, ...(c.hora ? { hora: c.hora } : {}), ...(c.intervaloMin !== undefined ? { intervaloMin: c.intervaloMin } : {}) };
}

/** A permissão de agora: no APK, a do plugin; no navegador, a do `Notification`. */
async function lerPermissao(): Promise<Permissao> {
  if (isNativo()) return estadoPermissao();
  const p = permissaoWeb();
  return p === "granted" ? "ok" : p === "denied" ? "negada-web" : p === "indisponivel" ? "indisponivel" : "sem-notificacao";
}

function usePermissao(): [Permissao | undefined, (p: Permissao) => void] {
  const [permissao, setPermissao] = useState<Permissao | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    const ler = () => {
      void lerPermissao().then((p) => vivo && setPermissao(p), () => vivo && setPermissao("sem-notificacao"));
    };
    ler();
    // Ela pode dar a permissão nas configurações do aparelho e voltar: relê ao voltar pro app.
    const aoVoltar = () => document.visibilityState === "visible" && ler();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);
  return [permissao, setPermissao];
}

/** Chave liga/desliga (a mesma forma da de "Sons do app"). */
function Chave({ rotulo, ligado, disabled, onMudar }: { rotulo: string; ligado: boolean; disabled?: boolean; onMudar: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      disabled={disabled}
      onClick={onMudar}
      className={`${PRESSIONA} flex w-full items-center justify-between gap-3 text-left font-semibold disabled:opacity-60`}
    >
      <span>{rotulo}</span>
      <span
        aria-hidden="true"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none ${ligado ? "bg-acao" : "bg-trilho"}`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-card shadow transition-[left] duration-200 motion-reduce:transition-none ${ligado ? "left-6" : "left-1"}`}
        />
      </span>
    </button>
  );
}

const CAMPO = "min-h-toque rounded-xl bg-creme px-3 font-semibold tabular-nums";
const NOTA = "text-xs text-texto-secundario";

export function SecaoLembretes() {
  const p = PERFIL.lembretes;
  const cfg = useConfigLembretes();
  const noite = useHoje(hojeDaNoite);
  // O mesmo retrato que o planejador recebe (marcações, rampa, fase): a hora de PC e leitura sai da mesma regra.
  const estado = useLiveQuery(() => carregarEstado(new Date(agoraMs())), [noite]);
  const [permissao, setPermissao] = usePermissao();
  const { avisar } = useDesfazer();
  const nativo = isNativo();
  const idGuia = PERFIL.instrucoesDeTela?.naoPerturbe;
  const guia = idGuia === undefined ? undefined : CATALOGO.instrucoes[idGuia];
  const [guiaAberto, setGuiaAberto] = useState(false);
  const [canalProprio, setCanalProprio] = useState(true);

  if (!p) return null;
  const carregado = cfg !== undefined && estado !== undefined && permissao !== undefined;

  /** Grava, confirma no toast e oferece desfazer (que grava a linha de antes). */
  function mudar(nova: ConfigLembrete, antes: ConfigLembrete, texto: string) {
    salvarConfigLembrete(nova).then(
      () => avisar(texto, () => void salvarConfigLembrete(antes).catch(() => avisar(AVISO_FALHA_AO_SALVAR))),
      () => avisar(AVISO_FALHA_AO_SALVAR),
    );
  }

  if (!carregado) {
    return (
      <Secao titulo="Lembretes">
        {/* O lugar da seção já existe: quem chega por #backup não vê o backup descer muito. */}
        <div aria-hidden="true" className="min-h-[12rem]" />
      </Secao>
    );
  }

  // Com rampa no perfil, PC e leitura não têm campo de hora: a hora de hoje (ou `null`, não toca hoje) é a do planejador.
  const daRampa = PERFIL.metas.sonoRampa ? horaDeHojeDaRampa(new Date(agoraMs()), cfg, estado, CATALOGO) : undefined;
  const horaDaRampa = (t: TipoLembrete): string | null | undefined => (daRampa && (t === "pc" || t === "ler") ? daRampa[t] : undefined);

  async function permitir() {
    try {
      if (nativo) {
        setPermissao(await ativarLembretes());
      } else {
        const r = await pedirPermissaoWeb();
        if (r === "granted") await salvarConfigLembrete({ id: "geral", ligado: true });
        setPermissao(await lerPermissao());
      }
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
      return;
    }
    void reagendarLembretes().catch((e: unknown) => console.error("Lembretes: não deu pra reagendar.", e));
  }

  async function permitirExato() {
    try {
      setPermissao(await pedirAlarmeExato());
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
      return;
    }
    void reagendarLembretes().catch((e: unknown) => console.error("Lembretes: não deu pra reagendar.", e));
  }

  async function abrirGuia() {
    // O canal nasce antes de ela procurar por ele nas configurações; se falhar, o guia diz onde os lembretes estão.
    setCanalProprio(await prepararCanal());
    setGuiaAberto(true);
  }

  function testar() {
    testarLembrete().then(
      () => avisar("O teste toca em 10 s."),
      () => avisar("Não deu pra agendar o teste. Tenta de novo."),
    );
  }

  return (
    <Secao titulo="Lembretes">
      <Chave
        rotulo="Todos os lembretes"
        ligado={cfg.geral}
        onMudar={() =>
          mudar({ id: "geral", ligado: !cfg.geral }, { id: "geral", ligado: cfg.geral }, cfg.geral ? "Lembretes desligados." : "Lembretes ligados.")
        }
      />

      {permissao === "sem-notificacao" && (
        <Toque onPress={() => void permitir()} className="w-full rounded-xl bg-acao px-4 text-center font-bold text-card">
          Permitir notificações
        </Toque>
      )}
      {permissao === "sem-alarme-exato" && (
        <div className="space-y-1">
          <Toque onPress={() => void permitirExato()} className="w-full rounded-xl bg-acao px-4 text-center font-bold text-card">
            Permitir horário exato
          </Toque>
          <p className={NOTA}>Sem isso o Android atrasa ou junta os lembretes.</p>
        </div>
      )}
      {permissao === "negada-web" && <p className={NOTA}>O navegador bloqueou as notificações deste app. Libere nas configurações do site.</p>}
      {permissao === "indisponivel" && <p className={NOTA}>Este navegador não mostra notificações.</p>}

      {cfg.geral && (
        <ul className="space-y-3 border-t border-trilho pt-3">
          {ORDEM.map((t) => (
            <LinhaTipo key={t} tipo={t} cfg={cfg} horaDaRampa={horaDaRampa(t)} mudar={mudar} />
          ))}
        </ul>
      )}

      {nativo ? (
        <div className="space-y-1 border-t border-trilho pt-2">
          {guia && (
            <button type="button" onClick={() => void abrirGuia()} className={`${LINK} w-full text-left ${PERFIL.marca.classes.rotulo}`}>
              {LINK_GUIA}
            </button>
          )}
          {/* Sem a permissão de notificação, o teste não agenda nada: o botão só aparece depois de permitir. */}
          {permissao !== "sem-notificacao" && (
            <Toque onPress={testar} className="w-full rounded-xl bg-creme px-4 text-center text-sm font-bold">
              Testar em 10 s
            </Toque>
          )}
        </div>
      ) : (
        <p className={NOTA}>{NOTA_WEB}</p>
      )}

      {guia && (
        <Folha aberta={guiaAberto} titulo={LINK_GUIA} onFechar={() => setGuiaAberto(false)}>
          <div className="space-y-2">
            {!canalProprio && <p className="rounded-2xl bg-card px-3 py-2.5 text-sm font-semibold">{CANAL_PADRAO}</p>}
            <ul className="flex flex-wrap gap-1.5" aria-label="Resumo">
              <EtiquetaQuanto texto={guia.quanto} />
            </ul>
            <InstrucaoCompleta instrucao={guia} />
          </div>
        </Folha>
      )}
    </Secao>
  );
}

/**
 * Campo que grava ao sair (Task 26). Enquanto ela edita, o que aparece é o rascunho dela: o valor salvo que muda por
 * fora (a consulta reativa, ou o efeito de montagem que chega atrasado sob carga) nunca atropela o que ela digita.
 * Fora da edição, o campo mostra o salvo. Sair do campo grava uma vez; a tela que sai com mudança pendente também grava
 * (o seletor de hora do celular pode devolver o valor sem tirar o foco). `gravar` pode devolver o texto corrigido
 * (o intervalo fora da faixa), que fica no campo até o salvo chegar.
 */
function useRascunho(salvo: string, gravar: (texto: string) => string | void) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  const focado = useRef(false);
  const pendente = useRef<string | null>(null);
  const gravarRef = useRef(gravar);
  gravarRef.current = gravar;

  // O corrigido fica até o salvo chegar; quando chega (ou muda por fora) e ela não está no campo, vale o salvo.
  useEffect(() => {
    if (!focado.current) setRascunho(null);
  }, [salvo]);
  useEffect(
    () => () => {
      if (pendente.current !== null) gravarRef.current(pendente.current);
    },
    [],
  );

  return {
    value: rascunho ?? salvo,
    onFocus: () => {
      focado.current = true;
    },
    onChange: (e: { target: { value: string } }) => {
      pendente.current = e.target.value;
      setRascunho(e.target.value);
    },
    onBlur: () => {
      focado.current = false;
      const texto = pendente.current;
      pendente.current = null;
      if (texto === null) {
        setRascunho(null);
        return;
      }
      const corrigido = gravarRef.current(texto);
      setRascunho(typeof corrigido === "string" ? corrigido : texto);
    },
  };
}

interface PropsLinha {
  tipo: TipoLembrete;
  cfg: ConfigLembretes;
  /**
   * PC e leitura com rampa no perfil (sem campo de hora): a hora em que tocam hoje, ou `null` se hoje não tocam.
   * `undefined` nos outros tipos.
   */
  horaDaRampa: string | null | undefined;
  mudar: (nova: ConfigLembrete, antes: ConfigLembrete, texto: string) => void;
}

function LinhaTipo({ tipo: t, cfg, horaDaRampa, mudar }: PropsLinha) {
  const p = PERFIL.lembretes!;
  const atual = cfg.porTipo[t];
  const rotulo = ROTULO[t];
  const semItem = !TIPOS_SEM_ITEM.includes(t) && p.itens[t] === undefined;
  const antes = linhaDe(t, atual);

  if (semItem) {
    return (
      <li className="space-y-1">
        <Chave rotulo={rotulo} ligado={false} disabled onMudar={() => {}} />
        <p className={NOTA}>{NOTA_SEM_ITEM}</p>
      </li>
    );
  }

  const ligado = atual.ligado;
  const deHora = horaDaRampa === undefined && (TIPOS_DE_HORA_FIXA.includes(t) || t === "pc" || t === "ler");
  const padrao = p.padrao.porTipo[t]?.hora;
  const doDia = Object.entries(p.horaPorDia?.[t] ?? {}).filter(([, h]) => h !== undefined) as [string, string][];
  const diasDoTipo = p.diasPorTipo?.[t];
  // Água junto da pausa (`beberNaPausa`): nos dias do item da pausa ela vai no aviso da pausa; nos outros, sozinha.
  const idPausa = p.itens.pausa;
  const diasDaPausa = idPausa === undefined ? undefined : CATALOGO.itens.find((i) => i.id === idPausa)?.dias;
  const notaAgua = t === "beber" && p.beberNaPausa && cfg.porTipo.pausa.ligado && diasDaPausa?.length ? notaDaAguaNaPausa(diasDaPausa) : undefined;

  function gravarHora(h: string) {
    if (h === "") {
      mudar({ ...antes, hora: "" }, antes, `${rotulo} no horário padrão.`);
      return;
    }
    // Igual ao que já está ajustado não grava de novo; igual ao padrão grava (o ajuste vence a hora do dia).
    if (!HHMM.test(h) || h === atual.hora) return;
    mudar({ ...antes, hora: h }, antes, `${rotulo} às ${h}.`);
  }
  const hora = useRascunho(atual.hora ?? padrao ?? "", gravarHora);

  return (
    <li className="space-y-1">
      <Chave
        rotulo={rotulo}
        ligado={ligado}
        onMudar={() => mudar({ ...antes, ligado: !ligado }, antes, ligado ? `${rotulo}: desligado.` : `${rotulo}: ligado.`)}
      />
      {ligado && deHora && (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="time"
              aria-label={`Hora: ${rotulo}`}
              {...hora}
              className={CAMPO}
            />
            {atual.hora && padrao && (
              <Toque onPress={() => gravarHora("")} className="rounded-xl bg-creme px-3 text-center text-sm font-bold">
                {`Voltar ao padrão (${padrao})`}
              </Toque>
            )}
          </div>
          {atual.hora ? (
            doDia.length > 0 && <p className={NOTA}>Ajustada à mão: vale todo dia.</p>
          ) : (
            doDia.map(([d, h]) => (
              <p key={d} className={NOTA}>{`${naDia(Number(d))}: ${h}.`}</p>
            ))
          )}
        </div>
      )}
      {ligado && diasDoTipo && <p className={NOTA}>{notaDosDias(diasDoTipo)}</p>}
      {ligado && notaAgua && <p className={NOTA}>{notaAgua}</p>}
      {ligado && horaDaRampa !== undefined && (
        <p className="text-sm tabular-nums">{`${horaDaRampa === null ? "Hoje não toca" : `Hoje às ${horaDaRampa}`} · segue a rampa do sono`}</p>
      )}
      {ligado && DE_INTERVALO.includes(t) && <CampoIntervalo tipo={t} cfg={cfg} antes={antes} rotulo={rotulo} mudar={mudar} />}
    </li>
  );
}

function CampoIntervalo({ tipo: t, cfg, antes, rotulo, mudar }: { tipo: TipoLembrete; cfg: ConfigLembretes; antes: ConfigLembrete; rotulo: string; mudar: PropsLinha["mudar"] }) {
  const p = PERFIL.lembretes!;
  const valor = intervaloDoTipo(cfg, t, p);
  const campo = useRascunho(String(valor), sair);
  // Só os dias em que o item do tipo existe (Task 26): o sábado e o domingo da janela são da água, não da pausa.
  const idItem = p.itens[t];
  const diasDoItem = idItem === undefined ? undefined : CATALOGO.itens.find((i) => i.id === idItem)?.dias;
  const fimDoDia = (Object.entries(p.pausa.fimPorDia ?? {}) as [string, string | undefined][]).filter(
    ([d, h]) => h !== undefined && (!diasDoItem || diasDoItem.includes(Number(d))),
  ) as [string, string][];

  function sair(texto: string): string {
    const n = Number(texto.replace(",", "."));
    const novo = Number.isFinite(n) && texto.trim() !== "" ? Math.min(INTERVALO.max, Math.max(INTERVALO.min, Math.round(n))) : valor;
    if (novo !== valor) mudar({ ...antes, intervaloMin: novo }, antes, `${rotulo} a cada ${novo} min.`);
    return String(novo);
  }

  return (
    <div className="space-y-1">
      <label className="flex items-center gap-2 text-sm">
        <span>A cada</span>
        <input
          type="number"
          inputMode="numeric"
          min={INTERVALO.min}
          max={INTERVALO.max}
          aria-label={t === "pausa" ? "Intervalo das pausas, em minutos" : `Intervalo: ${rotulo}, em minutos`}
          {...campo}
          className={`${CAMPO} w-20`}
        />
        <span>min</span>
      </label>
      <p className={NOTA}>
        {`Das ${p.pausa.inicio} às ${p.pausa.fim}`}
        {fimDoDia.map(([d, h]) => `; ${nomeDia(Number(d))} até ${h}`).join("")}.
      </p>
    </div>
  );
}
