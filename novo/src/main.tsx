import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { criarRoteador } from "./rotas";
import { semearPartidaNoMaximo } from "./dados/medicoes";
import { iniciarSomNoMaximo } from "./dados/som";
import { pedirArmazenamentoPersistente } from "./dados/armazenamento";
import "./index.css";

const roteador = criarRoteador();

// Medidas, fotos e treinos só existem aqui: pede logo na abertura pro navegador não apagar o banco.
void pedirArmazenamentoPersistente();

// O app abre mesmo que o som, a semente da partida (ou o banco) falhe ou trave: no máximo 1,5 s de espera.
Promise.all([iniciarSomNoMaximo(1500), semearPartidaNoMaximo(1500)])
  .catch(() => {})
  .finally(() => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <RouterProvider router={roteador} />
      </StrictMode>,
    );
  });
