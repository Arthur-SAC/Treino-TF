import { useEffect, useId, useState } from "react";
import { PERFIL } from "@perfil";
import { Toque } from "../ui/Toque";
import { classificarTom, detectPitchHz, mediaTomHz, type ClasseTom } from "./pitch";

// Adaptado de src/components/PitchMeter.tsx do app antigo (copiado, nunca importado).

/** Tamanho do quadro lido do analisador (amostras). */
const QUADRO = 2048;
/** Quantos quadros entram na média da leitura (~130 ms a 60 quadros/s): o número não pula a cada quadro. */
const JANELA = 8;

const ROTULO: Record<ClasseTom, string> = { grave: "grave", alvo: "no alvo", agudo: "agudo" };

/** Erro de quando o navegador não tem `navigator.mediaDevices` (página fora de https, navegador antigo). */
const SEM_API = "SemMicrofoneNoNavegador";
const semApi = () => Object.assign(new Error("Sem acesso ao microfone neste navegador"), { name: SEM_API });

function mensagemDeErro(e: unknown): string {
  const nome = typeof e === "object" && e !== null && "name" in e ? String((e as { name: unknown }).name) : "";
  switch (nome) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "Sem acesso ao microfone. Libere nas permissões do navegador.";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "Nenhum microfone encontrado.";
    case "NotReadableError":
    case "TrackStartError":
      return "O microfone está em uso por outro app. Feche o outro e tente de novo.";
    case SEM_API:
      return "Este navegador não dá acesso ao microfone.";
    default:
      return "Não deu pra ligar o microfone. Tente de novo.";
  }
}

type CtorAudio = typeof AudioContext;

/**
 * O medidor de tom do item de voz: lê o microfone, mostra o tom em Hz e diz em texto se está grave, no alvo ou agudo
 * pra `faixaHz` (o item aberto passa `PERFIL.metas.vozHz`).
 *
 * Microfone nunca fica ligado à toa: só o toque em "Ligar microfone" pede a permissão; parar, desmontar (sair do
 * item ou trocar de rota), ir pro fundo, a faixa encerrada pelo sistema e qualquer falha param todas as faixas,
 * cancelam o quadro pendente e fecham o `AudioContext`. A permissão que chega depois de sair é parada na hora.
 */
export function MedidorDeTom({ faixaHz }: { faixaHz: readonly [number, number] }) {
  const idTitulo = useId();
  const [ligado, setLigado] = useState(false);
  const [hz, setHz] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!ligado) return;
    let ativo = true;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let quadro: number | null = null;
    const leituras: (number | null)[] = [];

    const aoEncerrar = () => {
      if (ativo) setLigado(false); // a limpeza deste efeito solta o resto
    };
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "hidden") aoEncerrar();
    };

    // Idempotente: pode rodar na falha e de novo na limpeza.
    const soltar = () => {
      if (quadro !== null) cancelAnimationFrame(quadro);
      quadro = null;
      for (const t of stream?.getTracks() ?? []) {
        t.removeEventListener("ended", aoEncerrar);
        t.stop();
      }
      stream = null;
      const c = ctx;
      ctx = null;
      if (c) void Promise.resolve(c.close()).catch(() => undefined);
    };

    const falhar = (e: unknown) => {
      soltar();
      if (!ativo) return;
      setErro(mensagemDeErro(e));
      setLigado(false);
    };

    document.addEventListener("visibilitychange", aoMudarVisibilidade);

    void (async () => {
      try {
        const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
        if (!md || typeof md.getUserMedia !== "function") throw semApi();
        const s = await md.getUserMedia({ audio: true });
        if (!ativo) {
          for (const t of s.getTracks()) t.stop();
          return;
        }
        stream = s;
        for (const t of s.getTracks()) t.addEventListener("ended", aoEncerrar);

        const Ctx: CtorAudio | undefined =
          window.AudioContext ?? (window as unknown as { webkitAudioContext?: CtorAudio }).webkitAudioContext;
        if (!Ctx) throw semApi();
        const c = new Ctx();
        ctx = c;
        const analisador = c.createAnalyser();
        analisador.fftSize = QUADRO;
        c.createMediaStreamSource(s).connect(analisador);
        const dados = new Float32Array(QUADRO);

        const passo = () => {
          quadro = null;
          if (!ativo || ctx !== c) return;
          analisador.getFloatTimeDomainData(dados);
          leituras.push(detectPitchHz(dados, c.sampleRate));
          if (leituras.length > JANELA) leituras.shift();
          setHz(mediaTomHz(leituras));
          quadro = requestAnimationFrame(passo);
        };
        quadro = requestAnimationFrame(passo);
      } catch (e) {
        falhar(e);
      }
    })();

    return () => {
      ativo = false;
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      soltar();
      setHz(null);
    };
  }, [ligado]);

  const classe = hz !== null ? classificarTom(hz, faixaHz) : null;

  function alternar() {
    if (!ligado) setErro(null);
    setLigado((v) => !v);
  }

  return (
    <section aria-labelledby={idTitulo} className="rounded-2xl bg-card px-3 py-2.5 text-sm leading-relaxed">
      <h2 id={idTitulo} className={`mb-0.5 text-xs font-bold uppercase tracking-wider ${PERFIL.marca.classes.rotulo}`}>
        Medidor de tom
      </h2>
      <p className="text-texto-secundario">{`Faixa: ${faixaHz[0]} a ${faixaHz[1]} Hz`}</p>
      <div className="my-2 flex min-h-10 items-baseline justify-between gap-3">
        {/* Largura fixa (Task 26): o número muda dez vezes por segundo e não pode empurrar o rótulo do lado. */}
        <span className="inline-block min-w-[6.5ch] text-3xl font-bold tabular-nums text-texto">{hz !== null ? `${hz} Hz` : "— Hz"}</span>
        {classe && (
          <span className={`text-base font-bold ${classe === "alvo" ? "text-concluido" : "text-texto-secundario"}`}>
            {ROTULO[classe]}
          </span>
        )}
      </div>
      {erro && (
        <p role="alert" className="mb-2 font-semibold text-texto">
          {erro}
        </p>
      )}
      <Toque
        onPress={alternar}
        className={`w-full rounded-xl px-4 text-center font-bold ${ligado ? "border border-divisoria bg-creme text-texto" : "bg-acao text-card"}`}
      >
        {ligado ? "Parar microfone" : "Ligar microfone"}
      </Toque>
    </section>
  );
}
