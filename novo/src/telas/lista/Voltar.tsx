import { Link, useLocation, useNavigate } from "react-router-dom";
import { PERFIL } from "@perfil";
import { LINK } from "../../ui/estilos";

// O "‹ voltar" das camadas da Lista sobe sempre um nível, venha ela de onde vier.
// - Chegou pelo nível de cima (a entrada levou `estadoDeOrigem(pai)`): volta pelo histórico, e o voltar do
//   Android depois disso continua subindo, sem descer de novo.
// - Chegou direto (busca, link externo, recarregar): troca a entrada pelo nível de cima (`replace`), sem empilhar.

interface Origem { de: string }

/** O estado que a entrada passa no `<Link state>`: o caminho de onde ela saiu. */
export function estadoDeOrigem(de: string): Origem {
  return { de };
}

export function Voltar({ para, rotulo }: { para: string; rotulo: string }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const veioDoPai = (state as Partial<Origem> | null)?.de === para;
  return (
    <Link
      to={para}
      replace
      onClick={(e) => {
        if (!veioDoPai) return;
        e.preventDefault();
        navigate(-1);
      }}
      // Uma linha só, mesmo em 320 px: o rótulo longo corta com reticências em vez de quebrar.
      className={`${LINK} -ml-1 max-w-full whitespace-nowrap ${PERFIL.marca.classes.rotulo}`}
    >
      <span className="min-w-0 truncate">‹ {rotulo}</span>
    </Link>
  );
}
