import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { App } from "./App";
import { Ajustes } from "./telas/Ajustes";
import { TelaCamada } from "./telas/Camada";
import { Exercicio } from "./telas/Exercicio";
import { ErroTela } from "./telas/ErroTela";
import { Inicio } from "./telas/Inicio";
import { ItemAberto } from "./telas/ItemAberto";
import { Lista } from "./telas/Lista";
import { Compras } from "./telas/lista/Compras";
import { Medir } from "./telas/Medir";
import { Progresso } from "./telas/Progresso";
import { ProgressoFotos } from "./telas/ProgressoFotos";
import { ProgressoMedidas } from "./telas/ProgressoMedidas";
import { Sessao } from "./telas/Sessao";
import { TelaGuia } from "./telas/TelaGuia";
import { TravaDeMedir } from "./medir/TravaDeMedir";
import { ProvedorDesfazer } from "./ui/Desfazer";

export const rotas: RouteObject[] = [
  {
    element: (
      <TravaDeMedir>
        <App />
      </TravaDeMedir>
    ),
    errorElement: <ErroTela />,
    children: [
      { path: "/", element: <Inicio /> },
      { path: "/item/:id", element: <ItemAberto /> },
      { path: "/exercicio/:id", element: <Exercicio /> },
      { path: "/treino/:treinoId", element: <Sessao /> },
      { path: "/lista", element: <Lista /> },
      { path: "/lista/compras", element: <Compras /> },
      // As camadas: o React Router 7 rankeia /lista (e /lista/compras) acima deste splat.
      { path: "/lista/*", element: <TelaCamada /> },
      { path: "/progresso", element: <Progresso /> },
      { path: "/progresso/medidas", element: <ProgressoMedidas /> },
      { path: "/progresso/fotos/:data", element: <ProgressoFotos /> },
      { path: "/ajustes", element: <Ajustes /> },
      { path: "/guia/:id", element: <TelaGuia /> },
      // Caminho que não existe (link velho, digitado errado): cai no Início sem empilhar.
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
  // Fora da casca e da trava: sem barra de abas, com o próprio "Desfazer".
  {
    path: "/medir",
    errorElement: <ErroTela />,
    element: (
      <ProvedorDesfazer>
        <Medir />
      </ProvedorDesfazer>
    ),
  },
];

export function criarRoteador() {
  return createBrowserRouter(rotas, { basename: import.meta.env.BASE_URL });
}
