import { PERFIL } from "@perfil";
import { validarPerfil } from "@/catalogo";

// O projeto "motor" do Vitest troca @perfil pelo perfil de exemplo (novo/tests/exemplo/perfil.ts).
it("o motor roda com o perfil de exemplo", () => {
  expect(PERFIL.faseInicial).toBe("etapa-um");
  expect(PERFIL.academias.padrao).toBe("norte");
  expect(validarPerfil(PERFIL)).toEqual([]);
});
