import { useNavigate } from "react-router-dom";

// Erro inesperado numa tela: aviso curto e um caminho de volta. Fica fora da casca (a casca pode ser o que quebrou).
export function ErroTela() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-creme px-6 text-center font-corpo text-texto">
      <p className="font-titulo text-2xl">Algo deu errado nesta tela.</p>
      <p className="text-texto-secundario">Volte ao início e tente de novo.</p>
      <button
        type="button"
        onClick={() => navigate("/", { replace: true })}
        className="min-h-toque touch-manipulation select-none rounded-2xl bg-acao px-6 py-3 text-base font-bold text-card [-webkit-tap-highlight-color:transparent]"
      >
        Voltar ao início
      </button>
    </div>
  );
}
