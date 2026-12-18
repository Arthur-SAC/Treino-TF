import { useCallback, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { prenderTab } from "./foco";
import { RESERVA_TOAST_FOLHA } from "./Desfazer";
import { usaMovimentoReduzido } from "./movimento";

let seq = 0;

// Os history.back() que as folhas mesmas pediram e cujo popstate ainda não chegou (no navegador ele
// é assíncrono). Esse popstate não é o voltar dela: nenhuma folha fecha por ele. E uma folha que abre
// enquanto há volta pendente só empilha a entrada dela depois que a volta chega; senão a volta
// atrasada tiraria a entrada nova e fecharia a folha que acabou de abrir.
const voltasPendentes: number[] = []; // ids das voltas pedidas, da mais antiga pra mais nova
let seqVolta = 0;
let eventoDaVolta: Event | null = null;
const aposAsVoltas = new Set<() => void>();
let ouvindoEm: Window | null = null;

// Uma volta cujo popstate não chegou nesse prazo é dada como perdida: sem isso, uma volta perdida
// travaria toda folha aberta depois (sem entrada no histórico, o voltar sairia da tela).
const VOLTA_PERDIDA_MS = 1500;

function tirarVolta(id: number) {
  const i = voltasPendentes.indexOf(id);
  if (i < 0) return;
  voltasPendentes.splice(i, 1);
  if (voltasPendentes.length > 0) return;
  const fila = [...aposAsVoltas];
  aposAsVoltas.clear();
  for (const f of fila) f();
}

function garantirOuvinte() {
  if (ouvindoEm === window) return;
  ouvindoEm = window;
  // Registrado antes do ouvinte de qualquer folha: roda primeiro no mesmo popstate.
  window.addEventListener("popstate", (e) => {
    if (voltasPendentes.length === 0) return;
    eventoDaVolta = e;
    tirarVolta(voltasPendentes[0]);
  });
}

/** Tira a entrada da folha do histórico, marcando que o popstate que vem é nosso. */
function voltarSozinha() {
  garantirOuvinte();
  const id = ++seqVolta;
  voltasPendentes.push(id);
  setTimeout(() => tirarVolta(id), VOLTA_PERDIDA_MS);
  window.history.back();
}

/** Roda `f` quando não houver volta nossa pendente (na hora, se não houver). Devolve o cancelamento. */
function quandoAsVoltasChegarem(f: () => void): () => void {
  if (voltasPendentes.length === 0) {
    f();
    return () => {};
  }
  aposAsVoltas.add(f);
  return () => aposAsVoltas.delete(f);
}

/**
 * O voltar do Android/navegador fecha o que está aberto, sem sair da tela.
 * Ao abrir, empilha uma entrada (preservando o estado do roteador, ex.: `idx`); o `popstate`
 * fecha uma vez só. Devolve `fechar()` pra fechar por dentro (✕, fundo, Escape): ele retira a
 * própria entrada com `history.back()` se ela ainda é o topo, pra não sobrar voltar morto.
 * A marca fica num ref: o efeito duplo do StrictMode não empilha duas vezes.
 * `fechar()` vale desde o primeiro render (um toque antes do efeito rodar ainda fecha, e aí o
 * efeito não empilha mais nada).
 * Fechar e reabrir no mesmo instante: o popstate atrasado do `history.back()` não fecha a
 * reaberta (ver `voltasPendentes`).
 * Desmontar com ela aberta também retira a entrada (sem chamar `onFechar`).
 */
export function useFechaNoVoltar(aberta: boolean, onFechar: () => void): () => void {
  const marca = useRef<string | null>(null);
  const fechou = useRef(false);
  const aoFechar = useRef(onFechar);
  aoFechar.current = onFechar;
  useEffect(() => {
    garantirOuvinte();
    if (!aberta) {
      // Fechada por fora (a prop virou false): retira a entrada que ainda é dela.
      if (marca.current !== null && window.history.state?.folha === marca.current) voltarSozinha();
      marca.current = null;
      fechou.current = false; // pronta pra abrir de novo
      return;
    }
    if (fechou.current) return; // fechou antes do efeito rodar: não empilha
    const cancelar = quandoAsVoltasChegarem(() => {
      if (fechou.current || marca.current !== null) return;
      marca.current = `folha-${++seq}`;
      window.history.pushState({ ...(window.history.state ?? {}), folha: marca.current }, "");
    });
    const aoVoltar = (e: Event) => {
      if (e === eventoDaVolta) return; // a volta que uma folha pediu, não o voltar dela
      const minha = marca.current;
      if (fechou.current || minha === null || window.history.state?.folha === minha) return;
      fechou.current = true;
      marca.current = null;
      aoFechar.current();
    };
    window.addEventListener("popstate", aoVoltar);
    return () => {
      cancelar();
      window.removeEventListener("popstate", aoVoltar);
    };
  }, [aberta]);

  // Desmontada aberta (a linha dela sumiu, ex.: o "Desfazer"): leva a própria entrada junto, sem chamar
  // `onFechar` (quem desmontou já sabe). Se outra tela já está no topo, a entrada não é mais dela e fica.
  useEffect(
    () => () => {
      const m = marca.current;
      marca.current = null;
      if (m !== null && window.history.state?.folha === m) voltarSozinha();
    },
    [],
  );

  return useCallback(() => {
    if (fechou.current) return; // já fechou (toque duplo, voltar + ✕)
    fechou.current = true;
    const m = marca.current;
    marca.current = null;
    if (m !== null && window.history.state?.folha === m) voltarSozinha();
    aoFechar.current();
  }, []);
}

// Camadas modais por cima das folhas (a comemoração grande). Enquanto houver uma, o Escape é
// dela: a folha embaixo não fecha junto. (O voltar já é só dela: a entrada do topo do histórico.)
let camadasPorCima = 0;

/** Marca, enquanto montado, que há uma camada modal por cima das folhas. */
export function useCamadaPorCima() {
  useLayoutEffect(() => {
    camadasPorCima++;
    return () => {
      camadasPorCima--;
    };
  }, []);
}

/** Enquanto ativo, a página atrás não rola. */
export function useTravaRolagem(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, [ativo]);
}

// Folhas abertas agora (contando as empilhadas). Enquanto houver uma, o body leva `folha-aberta`:
// o toast do Desfazer desce pro pé da tela com `body.folha-aberta &` (sem depender de `:has`).
let folhasAbertas = 0;

/** Pra camada modal que não é `<Folha>` (a tela cheia do mural): o toast desce pro pé da tela enquanto ela vale. */
export function useMarcaFolhaAberta(aberta: boolean) {
  useLayoutEffect(() => {
    if (!aberta) return;
    if (folhasAbertas++ === 0) document.body.classList.add("folha-aberta");
    return () => {
      if (--folhasAbertas === 0) document.body.classList.remove("folha-aberta");
    };
  }, [aberta]);
}

interface Props {
  aberta: boolean;
  titulo: string;
  onFechar: () => void;
  children?: ReactNode;
}

// Painel de baixo pra cima, dono único (E3, E4 e E5 reusam). Rola por dentro; fecha no fundo,
// no ✕, no Escape e no voltar; prende o Tab dentro; devolve o foco a quem abriu.
// Atenção: fechar por dentro tira a entrada da folha com `history.back()`, e o popstate chega
// depois (assíncrono no navegador). Não chame `navigate()` dentro do `onFechar`: o back atrasado
// desfaz a navegação. Pra ir a outra tela a partir da folha, navegue no lugar de fechar (a
// entrada da folha fica no histórico e o voltar da tela nova cai na tela de origem, já fechada).
export function Folha({ aberta, titulo, onFechar, children }: Props) {
  const fechar = useFechaNoVoltar(aberta, onFechar);
  const idTitulo = useId();
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);
  const reduzido = usaMovimentoReduzido();
  useTravaRolagem(aberta);
  useMarcaFolhaAberta(aberta);

  useEffect(() => {
    if (!aberta) return;
    quemAbriu.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    tituloRef.current?.focus();
    // Com uma camada por cima (a grande), Escape e Tab são dela.
    const tecla = (e: KeyboardEvent) => {
      if (camadasPorCima > 0) return;
      if (e.key === "Escape") fechar();
      else prenderTab(e, painel.current);
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      const volta = quemAbriu.current;
      quemAbriu.current = null;
      if (volta?.isConnected) volta.focus();
    };
  }, [aberta, fechar]);

  const duracao = reduzido ? 0 : 0.25;

  return (
    <AnimatePresence>
      {aberta && (
        <div key="folha" className="fixed inset-0 z-[60] flex items-end justify-center">
          <motion.div
            data-testid="folha-fundo"
            aria-hidden="true"
            onClick={fechar}
            className="absolute inset-0 bg-texto/40"
            initial={reduzido ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduzido ? undefined : { opacity: 0 }}
            transition={{ duration: duracao }}
          />
          <motion.div
            ref={painel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            className={`relative max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-creme px-4 ${RESERVA_TOAST_FOLHA} pt-2 shadow-2xl`}
            initial={reduzido ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduzido ? undefined : { y: "100%" }}
            transition={{ duration: duracao, ease: [0.32, 0.72, 0, 1] }}
          >
            <div aria-hidden="true" className="mx-auto mb-1 h-1 w-10 rounded-full bg-trilho" />
            <div className="sticky top-0 z-10 -mx-4 flex items-center gap-2 bg-creme px-4">
              <h2 ref={tituloRef} id={idTitulo} tabIndex={-1} className="min-w-0 flex-1 font-titulo text-xl leading-tight outline-none">
                {titulo}
              </h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={fechar}
                className="-mr-2 inline-flex min-h-toque min-w-toque touch-manipulation select-none items-center justify-center rounded-full text-xl text-texto-secundario [-webkit-tap-highlight-color:transparent]"
              >
                ✕
              </button>
            </div>
            <div className="pt-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
