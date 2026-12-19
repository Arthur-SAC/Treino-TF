import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { useLembretes } from "./nativo/useLembretes";
import { BarraAbas } from "./ui/BarraAbas";
import { ProvedorDesfazer } from "./ui/Desfazer";

// Casca das 3 abas. As marcações vivem no banco do aparelho (dados/marcacoes).
export function App() {
  const { pathname } = useLocation();
  // Lembretes (E6): no APK reagenda quando o banco muda; na web, o tick de 60 s.
  useLembretes();

  // O "Desfazer" vale pra tela onde a ação foi feita: trocar de tela remonta o provedor e o aviso some
  // (senão ele cobre o "Marcar como feito" do item aberto).
  return (
    <div className="min-h-screen bg-creme font-corpo text-texto">
      <ProvedorDesfazer key={pathname}>
        <main className="mx-auto max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
          <Outlet />
        </main>
      </ProvedorDesfazer>
      <BarraAbas />
      {/* Tela nova começa no topo; voltar devolve a rolagem de onde ela estava. */}
      <ScrollRestoration />
    </div>
  );
}
