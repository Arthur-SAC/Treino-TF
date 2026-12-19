import type { Lembrete } from "./tipos";

// O adaptador web (E6, Task 23). O navegador não agenda: um tick de 60 s (useLembretes) dispara o que venceu desde o
// tick anterior (`janelaDoTick`) pelo service worker. No Chrome do Android `new Notification()` lança TypeError (Review Focus 1), então
// só `registration.showNotification`; e nada aqui derruba o app. O toque na notificação é do sw-lembretes.js
// (novo/publico-motor/), que abre ou foca `data.rota` sob o escopo do próprio registro.

/** O intervalo do tick e o mínimo que ele olha pra trás: o que venceu antes já passou (o app estava fechado). */
export const JANELA_WEB_MS = 60_000;
/** O teto da janela: com a aba em segundo plano o navegador atrasa o tick; lembrete mais velho que isso já passou. */
export const JANELA_MAX_WEB_MS = 15 * 60_000;

/**
 * Quanto pra trás o tick de `agoraMs` olha: até o tick anterior (`ultimoMs`), porque o navegador atrasa o intervalo
 * com a aba em segundo plano e o que venceu entre os dois ticks não pode se perder; no mínimo um minuto (primeiro
 * tick, relógio que voltou) e no máximo `JANELA_MAX_WEB_MS`. Repetição não acontece: `jaDisparados` segura.
 */
export function janelaDoTick(agoraMs: number, ultimoMs: number | null): number {
  if (ultimoMs === null) return JANELA_WEB_MS;
  return Math.min(JANELA_MAX_WEB_MS, Math.max(JANELA_WEB_MS, agoraMs - ultimoMs));
}

type RegistroSW = Pick<ServiceWorkerRegistration, "showNotification">;

/** Dispara o que venceu na janela (`(agora − janelaMs, agora]`) e ainda não foi disparado; devolve os ids disparados. */
export function dispararWeb(
  lista: Lembrete[],
  agora: Date,
  jaDisparados: ReadonlySet<number>,
  reg: RegistroSW | null,
  janelaMs: number = JANELA_WEB_MS,
): number[] {
  if (!reg) return [];
  const t = agora.getTime();
  const disparados: number[] = [];
  for (const l of lista) {
    const quando = l.quando.getTime();
    if (quando > t || quando <= t - janelaMs || jaDisparados.has(l.id) || disparados.includes(l.id)) continue;
    try {
      void reg
        .showNotification(l.titulo, { body: l.corpo, icon: `${import.meta.env.BASE_URL}icons/icone-192.png`, tag: String(l.id), data: { rota: l.rota } })
        .catch((e: unknown) => console.error("Lembretes: o navegador recusou a notificação.", e));
      disparados.push(l.id);
    } catch {
      /* sem permissão ou sem SW ativo: o tick seguinte tenta o que ainda estiver no minuto */
    }
  }
  return disparados;
}

/** A permissão de notificação do navegador, sem construir `Notification` (que lança no Android). */
export function permissaoWeb(): NotificationPermission | "indisponivel" {
  return typeof Notification === "undefined" || !Notification ? "indisponivel" : Notification.permission;
}

/** Pede a permissão de notificação do navegador (a tela de /ajustes chama). Nunca lança. */
export async function pedirPermissaoWeb(): Promise<NotificationPermission | "indisponivel"> {
  if (permissaoWeb() === "indisponivel") return "indisponivel";
  try {
    return await Notification.requestPermission();
  } catch {
    return permissaoWeb();
  }
}

/** O registro do SW quando ficar pronto; `null` sem SW (dev, navegador sem suporte). Nunca rejeita. */
export function registroDoSW(): Promise<RegistroSW | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || !navigator.serviceWorker) return Promise.resolve(null);
  return navigator.serviceWorker.ready.then(
    (r) => r,
    () => null,
  );
}
