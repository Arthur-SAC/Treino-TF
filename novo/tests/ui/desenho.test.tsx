import { PERFIL } from "@perfil";
import { render, screen } from "@testing-library/react";
import { Desenho } from "@/ui/Desenho";

it("renderiza o SVG com role img e aria-label", () => {
  render(<Desenho svg={PERFIL.medir.fita.figura} titulo="Como medir: regras da fita" />);
  const desenho = screen.getByRole("img", { name: "Como medir: regras da fita" });
  expect(desenho.querySelector("svg")).not.toBeNull();
  // Cabe com o campo de digitar: largura toda, altura limitada.
  expect(desenho).toHaveClass("[&>svg]:w-full", "[&>svg]:max-h-[36vh]");
});
