import { Link, useLocation } from "react-router-dom";
import { SOMBRA_BARRA } from "./estilos";
import { Icone } from "./icones";

interface Aba {
  para: string;
  rotulo: string;
  icone: string;
  ativa: (caminho: string) => boolean;
}

const ABAS: Aba[] = [
  { para: "/", rotulo: "Início", icone: "aba:inicio", ativa: (c) => c === "/" || ["/item/", "/treino/", "/exercicio/"].some((p) => c.startsWith(p)) },
  { para: "/lista", rotulo: "Lista", icone: "aba:lista", ativa: (c) => c === "/lista" || c.startsWith("/lista/") },
  { para: "/progresso", rotulo: "Progresso", icone: "aba:progresso", ativa: (c) => c === "/progresso" || c.startsWith("/progresso/") || c === "/ajustes" },
];

// Altura da barra sem a área segura: o toast do Desfazer fica acima disso (5rem), nunca em cima.
export const ALTURA_BARRA = "4rem";

// Barra de abas fixa no rodapé: ícone em cima, rótulo embaixo. O item aberto, a sessão de treino e a tela do exercício contam como Início; Ajustes, como Progresso.
export function BarraAbas() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Abas"
      className={`fixed inset-x-0 bottom-0 z-40 bg-card pb-[env(safe-area-inset-bottom)] ${SOMBRA_BARRA}`}
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around">
        {ABAS.map((aba) => {
          const ativa = aba.ativa(pathname);
          return (
            <li key={aba.para} className="flex flex-1">
              <Link
                to={aba.para}
                // Aba troca a entrada: o voltar do Android sai do app em vez de passear pelas abas.
                replace
                aria-current={ativa ? "page" : undefined}
                className={`flex min-h-toque flex-1 touch-manipulation select-none flex-col items-center justify-center gap-0.5 text-xs [-webkit-tap-highlight-color:transparent] ${
                  ativa ? "font-bold text-acao" : "text-texto-secundario"
                }`}
              >
                <Icone id={aba.icone} className="h-6 w-6 [&>svg]:h-6 [&>svg]:w-6" />
                <span>{aba.rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
