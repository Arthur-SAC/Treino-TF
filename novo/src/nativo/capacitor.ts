import { LocalNotifications } from "@capacitor/local-notifications";
import { salvarConfigLembrete } from "../dados/lembretes";
import { agoraMs } from "../rotina/data";
import { TEXTO_CANAL, TEXTO_TESTE } from "./textos";
import type { Lembrete } from "./tipos";

// O adaptador do APK (E6, Task 23; port de src/lib/lembretes/agendar.ts e permissao.ts), sobre o
// @capacitor/local-notifications 8.3.1 que já está no APK v2: nada de plugin nem permissão nova (NATIVE_VERSION 2).
//
// - Canal próprio `lembretes` (Review Focus 6), criado antes do primeiro `schedule`, com importância alta (4: aparece
//   por cima, com som e vibração) e visibilidade PRIVADA na tela bloqueada (G45: o texto só aparece desbloqueado).
//   Sem `sound`: o Android usa o som padrão de notificação. A importância só vale quando o canal nasce; depois o
//   Android obedece ao que ela ajustar no canal (inclusive a exceção do "Não perturbe"), e o app não sobrescreve.
//   Se criar o canal falhar, agenda sem `channelId` (canal padrão do plugin): lembrete no canal errado é melhor que
//   nenhum.
// - Todos os pendentes do app são lembretes do planejador: cancela tudo e agenda de novo. O id é estável por tipo,
//   dia e sequência (planejar.ts), e a lista sai sem id repetido (Review Focus 5). O "Testar" (ID_TESTE, fora do
//   esquema) sobrevive ao cancelamento (G37).
// - Exato só com a permissão de alarme exato: sem ela, `schedule` com exato abre sozinho a tela do sistema (e cada
//   volta pro app reagendava e abria de novo). Sem a permissão de notificação, cancela os pendentes (nada de lembrete
//   velho voltar quando ela der a permissão) e não agenda nada, sem lançar.

export interface NotificacaoAgendada {
  id: number;
  title: string;
  body: string;
  schedule: { at: Date; allowWhileIdle: boolean };
  channelId?: string;
  smallIcon?: string;
  isExactNotification?: boolean;
  extra: { rota: string };
}

export interface CanalNotificacao {
  id: string;
  name: string;
  description?: string;
  importance?: 1 | 2 | 3 | 4 | 5;
  visibility?: -1 | 0 | 1;
  vibration?: boolean;
}

/** O pedaço do plugin que os lembretes usam (o teste passa um falso). */
export interface PluginNotificacoes {
  createChannel(c: CanalNotificacao): Promise<void>;
  checkPermissions(): Promise<{ display: string }>;
  requestPermissions(): Promise<{ display: string }>;
  checkExactNotificationSetting(): Promise<{ exact_alarm: string }>;
  changeExactNotificationSetting(): Promise<unknown>;
  getPending(): Promise<{ notifications: Array<{ id: number }> }>;
  cancel(o: { notifications: Array<{ id: number }> }): Promise<void>;
  schedule(o: { notifications: NotificacaoAgendada[] }): Promise<unknown>;
}

const doAparelho = () => LocalNotifications as unknown as PluginNotificacoes;

export const CANAL_LEMBRETES = "lembretes";
/** Id reservado do "Testar": fora do esquema tipo·aammdd·seq (o maior é 899123199), e o reagendar não cancela. */
export const ID_TESTE = 999999999;
/** O ícone pequeno que o APK v2 já tem (o mesmo do app antigo). */
const ICONE = "ic_stat_treino";
/** Visibilidade na tela bloqueada (NotificationCompat): 0 = privada (G45). */
const PRIVADA = 0;
/** Importância alta (NotificationManager.IMPORTANCE_HIGH). */
const ALTA = 4;

/** Cria (ou mantém: é idempotente) o canal dos lembretes. `false` se falhou: quem agenda segue sem canal próprio. */
export async function prepararCanal(plugin: PluginNotificacoes = doAparelho()): Promise<boolean> {
  try {
    await plugin.createChannel({
      id: CANAL_LEMBRETES, name: TEXTO_CANAL.nome, description: TEXTO_CANAL.descricao, importance: ALTA, visibility: PRIVADA, vibration: true,
    });
    return true;
  } catch (e) {
    console.error("Lembretes: não deu pra criar o canal; seguem no canal padrão.", e);
    return false;
  }
}

async function temPermissao(plugin: PluginNotificacoes): Promise<boolean> {
  try {
    return (await plugin.checkPermissions()).display === "granted";
  } catch {
    return false;
  }
}

async function alarmeExato(plugin: PluginNotificacoes): Promise<boolean> {
  try {
    return (await plugin.checkExactNotificationSetting()).exact_alarm === "granted";
  } catch {
    return false;
  }
}

function paraNotificacao(l: Lembrete, comCanal: boolean, exato: boolean): NotificacaoAgendada {
  return {
    id: l.id,
    title: l.titulo,
    body: l.corpo,
    schedule: { at: l.quando, allowWhileIdle: true },
    ...(comCanal ? { channelId: CANAL_LEMBRETES } : {}),
    smallIcon: ICONE,
    isExactNotification: exato,
    extra: { rota: l.rota },
  };
}

/** Entrega ao Android a lista do planejador: canal, cancela os pendentes (menos o teste) e agenda com permissão. */
export async function agendarNativo(lista: Lembrete[], plugin: PluginNotificacoes = doAparelho()): Promise<void> {
  const comCanal = await prepararCanal(plugin);
  const { notifications } = await plugin.getPending();
  const cancelar = notifications.filter((n) => n.id !== ID_TESTE).map((n) => ({ id: n.id }));
  if (cancelar.length > 0) await plugin.cancel({ notifications: cancelar });
  if (!(await temPermissao(plugin))) return;
  const unicos = [...new Map(lista.map((l) => [l.id, l] as const)).values()];
  if (unicos.length === 0) return;
  const exato = await alarmeExato(plugin);
  await plugin.schedule({ notifications: unicos.map((l) => paraNotificacao(l, comCanal, exato)) });
}

/** O "Testar" de /ajustes: uma notificação em 10 s no mesmo canal, com o id reservado. */
export async function testarLembrete(plugin: PluginNotificacoes = doAparelho()): Promise<void> {
  const comCanal = await prepararCanal(plugin);
  if (!(await temPermissao(plugin))) return;
  const exato = await alarmeExato(plugin);
  const teste: Lembrete = {
    id: ID_TESTE, quando: new Date(agoraMs() + 10_000), titulo: TEXTO_TESTE.titulo, corpo: TEXTO_TESTE.corpo, rota: "/ajustes", dia: "",
  };
  await plugin.schedule({ notifications: [paraNotificacao(teste, comCanal, exato)] });
}

export type EstadoPermissao = "ok" | "sem-notificacao" | "sem-alarme-exato";

export async function estadoPermissao(plugin: PluginNotificacoes = doAparelho()): Promise<EstadoPermissao> {
  if (!(await temPermissao(plugin))) return "sem-notificacao";
  if (!(await alarmeExato(plugin))) return "sem-alarme-exato";
  return "ok";
}

/** Pede a permissão de notificação; aceita, liga o geral dos lembretes. */
export async function ativarLembretes(plugin: PluginNotificacoes = doAparelho()): Promise<EstadoPermissao> {
  let display: string;
  try {
    display = (await plugin.requestPermissions()).display;
  } catch {
    return "sem-notificacao";
  }
  if (display !== "granted") return "sem-notificacao";
  await salvarConfigLembrete({ id: "geral", ligado: true });
  return estadoPermissao(plugin);
}

/** Abre a tela do sistema "Alarmes e lembretes" (o alarme exato); devolve como ficou. */
export async function pedirAlarmeExato(plugin: PluginNotificacoes = doAparelho()): Promise<EstadoPermissao> {
  try {
    await plugin.changeExactNotificationSetting();
  } catch {
    /* sem a tela no aparelho: segue com o que tem */
  }
  return estadoPermissao(plugin);
}
