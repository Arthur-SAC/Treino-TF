import { useEffect, useRef } from "react";
import { useNavigate, type NavigateFunction } from "react-router-dom";
import { liveQuery } from "dexie";
import { App as AppNativo } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { CATALOGO } from "../catalogo";
import { db } from "../dados/banco";
import { lerConfigLembretes } from "../dados/lembretes";
import { agoraMs, dataLocal, somarDias } from "../rotina/data";
import { agendarNativo } from "./capacitor";
import { carregarEstado } from "./estado";
import { planejar } from "./planejar";
import { isNativo } from "./plataforma";
import { dispararWeb, JANELA_WEB_MS, janelaDoTick, permissaoWeb, registroDoSW } from "./web";

// Os lembretes ligados ao app (E6, Task 23; port de src/lib/lembretes/useLembretes.ts). Mora no layout (App.tsx).
//
// - No APK: reagenda ao abrir, ao voltar pro app (`appStateChange`) e quando muda o que o planejador lê (marcações,
//   sessões, medições, fotos, `estado` — medir, adiar, pular a pesagem, trocar o dia de medir — e a configuração), com
//   debounce de 2 s: marcar três coisas seguidas agenda uma vez. O toque na notificação abre a rota do lembrete.
//   /medir fica fora do layout: a conclusão de lá chama `reagendarLembretes()` direto (G46).
// - Na web: um tick de 60 s, só com a permissão do navegador e o geral ligado, dispara pelo service worker o que
//   venceu desde o tick anterior (o navegador atrasa o intervalo em segundo plano; teto de 15 min). Só funciona com
//   o app aberto; o agendamento de verdade é o do APK.

const DEBOUNCE_MS = 2000;

/** A fila do reagendar: cada chamada espera a anterior terminar (dê certo ou não). */
let fila: Promise<void> = Promise.resolve();

async function reagendarAgora(): Promise<void> {
  const agora = new Date(agoraMs());
  const [cfg, estado] = await Promise.all([lerConfigLembretes(), carregarEstado(agora)]);
  await agendarNativo(planejar(agora, cfg, estado, CATALOGO));
}

/**
 * Planeja e entrega ao Android. Fora do nativo não faz nada. A E7 chama depois de cancelar as do app antigo. As
 * chamadas entram numa fila: duas nunca se cruzam (uma cancelando os pendentes enquanto a outra agenda), e a que
 * falha não trava a seguinte.
 */
export function reagendarLembretes(): Promise<void> {
  if (!isNativo()) return Promise.resolve();
  const esta = fila.then(reagendarAgora);
  fila = esta.catch(() => {});
  return esta;
}

/**
 * Um tick da web: o que venceu na janela (`janelaMs`, por padrão o último minuto; o `ouvirWeb` passa a de
 * `janelaDoTick`), pelo registro do SW. Devolve os ids disparados.
 */
export async function verificarWeb(
  reg: Pick<ServiceWorkerRegistration, "showNotification"> | null,
  jaDisparados: ReadonlySet<number>,
  janelaMs: number = JANELA_WEB_MS,
): Promise<number[]> {
  if (!reg || permissaoWeb() !== "granted") return [];
  const cfg = await lerConfigLembretes();
  if (!cfg.geral) return [];
  const agora = new Date(agoraMs());
  const estado = await carregarEstado(agora);
  // O planejador só devolve o futuro: planeja a partir do começo da janela pra ver o que acabou de vencer.
  const lista = planejar(new Date(agora.getTime() - janelaMs), cfg, estado, CATALOGO);
  return dispararWeb(lista, agora, jaDisparados, reg, janelaMs);
}

/** O que o planejador lê, num texto só: mudou, reagenda. */
async function retrato(): Promise<string> {
  const desde = somarDias(dataLocal(new Date(agoraMs())), -2);
  const [marcadas, sessoes, medicoes, fotos, estado, lembretes] = await Promise.all([
    db.marcacoes.where("data").aboveOrEqual(desde).primaryKeys(),
    db.sessoes.where("data").aboveOrEqual(desde).toArray(),
    db.medicoes.count(),
    db.fotos.count(),
    db.estado.toArray(),
    db.lembretes.toArray(),
  ]);
  return JSON.stringify([marcadas, sessoes.map((s) => [s.id, s.fimEm ?? null]), medicoes, fotos, estado, lembretes]);
}

/** Só rota interna do app ("/item/x"); nada de "//outro" nem endereço completo. */
const rotaInterna = (r: unknown): r is string => typeof r === "string" && r.startsWith("/") && !r.startsWith("//");

function ouvirNativo(navegar: { current: NavigateFunction }): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const agendarLogo = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void reagendarLembretes().catch((e: unknown) => console.error("Lembretes: não deu pra reagendar.", e));
    }, DEBOUNCE_MS);
  };
  const sub = liveQuery(retrato).subscribe({
    next: agendarLogo,
    error: (e: unknown) => console.error("Lembretes: não deu pra ler o banco.", e),
  });
  const volta = AppNativo.addListener("appStateChange", ({ isActive }) => {
    if (isActive) agendarLogo();
  });
  const toque = LocalNotifications.addListener("localNotificationActionPerformed", (a) => {
    const rota: unknown = a.notification?.extra?.rota;
    if (rotaInterna(rota)) navegar.current(rota);
  });
  return () => {
    clearTimeout(timer);
    sub.unsubscribe();
    void volta.then((h) => h.remove());
    void toque.then((h) => h.remove());
  };
}

function ouvirWeb(): () => void {
  let vivo = true;
  let reg: Pick<ServiceWorkerRegistration, "showNotification"> | null = null;
  const ja = new Set<number>();
  let ultimo: number | null = null; // o instante do tick anterior: a janela do próximo vai até ele
  const conferir = () => {
    const agora = agoraMs();
    const janela = janelaDoTick(agora, ultimo);
    ultimo = agora;
    void verificarWeb(reg, ja, janela)
      .then((ids) => ids.forEach((id) => ja.add(id)))
      .catch((e: unknown) => console.error("Lembretes: não deu pra conferir os lembretes.", e));
  };
  // Um tick logo que o registro do SW fica pronto (ao abrir o app), e depois a cada 60 s.
  void registroDoSW().then((r) => {
    if (!vivo) return;
    reg = r;
    conferir();
  });
  const tick = setInterval(conferir, JANELA_WEB_MS);
  return () => {
    vivo = false;
    clearInterval(tick);
  };
}

export function useLembretes(): void {
  const navigate = useNavigate();
  // A referência: trocar de tela não refaz os ouvintes (nem reagenda).
  const navegar = useRef(navigate);
  useEffect(() => {
    navegar.current = navigate;
  }, [navigate]);
  useEffect(() => (isNativo() ? ouvirNativo(navegar) : ouvirWeb()), []);
}
