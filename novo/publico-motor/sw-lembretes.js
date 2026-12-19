// Lembretes do app novo (E6, Task 23): o toque na notificação abre ou foca o app na rota do lembrete.
// Importado pelo sw.js do vite-plugin-pwa (workbox.importScripts). A URL sai do escopo do próprio registro, nunca de
// uma base escrita aqui (G36: a base muda na troca da E7). Rota que tenta sair do escopo abre o início do app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const escopo = self.registration.scope;
  const dados = event.notification.data;
  const rota = dados && typeof dados.rota === "string" ? dados.rota : "";
  let url = escopo;
  try {
    const alvo = new URL(rota.replace(/^\/+/, ""), escopo).href;
    if (alvo.startsWith(escopo)) url = alvo;
  } catch (e) {
    url = escopo;
  }
  event.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const doApp = janelas.find((j) => j.url.startsWith(escopo));
      if (doApp) {
        await doApp.focus();
        if (typeof doApp.navigate === "function") {
          try {
            await doApp.navigate(url);
          } catch (e) {
            // Janela que o SW não controla não navega por aqui: fica focada onde estava.
          }
        }
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
