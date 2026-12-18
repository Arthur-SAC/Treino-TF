import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ICONES, Icone } from "@/ui/icones";
import { conferirDesenhoIcone } from "./ajuda";

// Os ícones de atributo são do perfil (novo/tests/perfil/icones.test.tsx); as abas são do motor.
const ABAS = ["inicio", "lista", "progresso"];

describe("ícones", () => {
  it("existem os ícones das 3 abas", () => {
    for (const a of ABAS) expect(ICONES[`aba:${a}`], a).toBeTruthy();
  });

  it("todo ícone é 24×24, traço 2, sem fill de cor fixa (só currentColor ou none)", () => {
    for (const [id, svg] of Object.entries(ICONES)) conferirDesenhoIcone(id, svg);
  });

  it("<Icone> sem título é aria-hidden; com título vira role=img com aria-label", () => {
    const { container, rerender } = render(<Icone id="aba:inicio" className="x" />);
    const el = container.firstElementChild!;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.getAttribute("role")).toBeNull();
    expect(el.classList.contains("x")).toBe(true);
    expect(el.querySelector("svg")).not.toBeNull();
    rerender(<Icone id="aba:inicio" titulo="Início" />);
    const comTitulo = container.firstElementChild!;
    expect(comTitulo.getAttribute("role")).toBe("img");
    expect(comTitulo.getAttribute("aria-label")).toBe("Início");
    expect(comTitulo.getAttribute("aria-hidden")).toBeNull();
  });
});
