process.env.TZ = "America/Maceio";

import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { MARCA } from "./src/perfil/marca";
import { publicoDoMotor } from "./scripts/publico-do-motor";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "..");
const PUBLICO_DO_PERFIL = path.resolve(aqui, "src/perfil/publico");

/** React, roteador e banco: estáticos na abertura e estáveis entre versões do app (Task 26, G44). */
const BIBLIOTECAS_DA_ABERTURA =
  /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run[\\/]router|dexie|dexie-react-hooks)[\\/]/;

// App novo: vive em /Treino-TF/novo/ ao lado do antigo, com service worker próprio.
export default defineConfig({
  root: aqui,
  base: "/Treino-TF/novo/",
  // Os arquivos públicos (ícones) são do perfil; os do motor vêm de novo/publico-motor/ pelo plugin abaixo.
  publicDir: PUBLICO_DO_PERFIL,
  plugins: [
    react(),
    publicoDoMotor({ pasta: path.resolve(aqui, "publico-motor"), publicDirDoPerfil: PUBLICO_DO_PERFIL }),
    // Cor da primeira pintura e título saem da marca na hora do build (nada em tempo de execução).
    {
      name: "marca-no-html",
      transformIndexHtml: {
        order: "pre",
        handler: (html: string) => html.replaceAll("%COR_FUNDO%", MARCA.cores.creme).replaceAll("%TITULO_APP%", MARCA.titulo),
      },
    },
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.svg"],
      manifest: {
        name: MARCA.nome,
        short_name: MARCA.nome,
        description: MARCA.descricao,
        lang: "pt-BR",
        theme_color: MARCA.cores.creme,
        background_color: MARCA.cores.creme,
        display: "standalone",
        orientation: "portrait",
        scope: "/Treino-TF/novo/",
        start_url: "/Treino-TF/novo/",
        icons: [
          // Gerados por novo/scripts/gerar-icones.mjs a partir da flor que ela escolheu.
          { src: "icons/icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icone-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        navigateFallback: "/Treino-TF/novo/index.html",
        // Lembretes (E6): o toque na notificação abre o app na rota (novo/publico-motor/sw-lembretes.js).
        importScripts: ["sw-lembretes.js"],
      },
    }),
  ],
  resolve: {
    // "@" só casa "@/…" (o plugin de alias exige a barra depois da chave), então não engole "@perfil".
    alias: { "@perfil": path.resolve(aqui, "src/perfil/index.ts"), "@": path.resolve(aqui, "src") },
  },
  build: {
    outDir: "../dist/novo",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Task 26 (G44): as bibliotecas num pedaço próprio. Tudo continua no precache do service worker (offline), o
        // maior pedaço do app cai pra perto de metade e o das bibliotecas só muda quando elas mudam. O conteúdo dela
        // fica com o app: separá-lo criaria importação circular entre pedaços (o conteúdo usa funções do motor no
        // topo do módulo), um risco de quebrar a abertura que o ganho não paga.
        // Só as bibliotecas que a abertura já importa de forma estática: o que o motion e o Capacitor carregam sob
        // demanda continua em pedaço próprio, carregado só quando precisa.
        manualChunks: (id) => (BIBLIOTECAS_DA_ABERTURA.test(id) ? "bibliotecas" : undefined),
      },
    },
  },
  test: {
    root: raiz,
    globals: true,
    environment: "happy-dom",
    environmentOptions: { happyDOM: { settings: { disableIframePageLoading: true } } },
    setupFiles: [path.resolve(aqui, "tests/setup.ts")],
    css: false,
    // Testes de tela (Início, níveis, sessão) que levam ~0,3–0,9 s sozinhos chegam a 3–4× isso
    // com todos os arquivos em paralelo (só CPU: happy-dom + render + IndexedDB falso). As esperas
    // reais desnecessárias já saíram (movimento reduzido onde a animação não é o assunto); a folga
    // de 10 s é pra carga, não pra esconder espera.
    testTimeout: 10_000,
    // Dois projetos: "perfil" roda os testes do conteúdo dela com o perfil
    // dela; "motor" roda o resto com o perfil de exemplo no lugar de @perfil.
    projects: [
      { extends: true, test: { name: "perfil", include: ["novo/tests/perfil/**/*.test.{ts,tsx}"] } },
      {
        extends: true,
        resolve: { alias: { "@perfil": path.resolve(aqui, "tests/exemplo/perfil.ts") } },
        test: { name: "motor", include: ["novo/tests/**/*.test.{ts,tsx}"], exclude: ["**/node_modules/**", "novo/tests/perfil/**"] },
      },
    ],
  },
});
