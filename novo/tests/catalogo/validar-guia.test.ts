import { PERFIL } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo/validar";
import type { Perfil } from "@/catalogo/perfil";
import type { Catalogo } from "@/catalogo/tipos";
import { base } from "./base";

// E6, Task 5b (G3): instrução usada como guia ou posição tem título (o h1 da tela e o que a busca indexa),
// não vazio e sem expor, porque é rótulo visível. O texto da instrução continua fora do `expoe`.

const comGuia = (titulo?: string): Catalogo => {
  const c = base();
  c.atributos[0].guias = ["i-manha"];
  if (titulo !== undefined) c.instrucoes["i-manha"].titulo = titulo;
  return c;
};

describe("validarCatalogo: título do guia", () => {
  it("guia com título não dá erro", () => expect(validarCatalogo(comGuia("Chá sem pressa"))).toEqual([]));

  it("validador: guia sem título dá erro; título que expoe dá erro", () => {
    expect(validarCatalogo(comGuia())).toContain('Instrução "i-manha": guia sem título');
    expect(validarCatalogo(comGuia("   "))).toContain('Instrução "i-manha": guia sem título');
    // `expoe` do exemplo: a palavra "segredo"
    expect(validarCatalogo(comGuia("O segredo do chá"))).toContain('Instrução "i-manha": título visível expõe ("O segredo do chá")');
  });

  it("o mesmo guia em dois atributos dá o erro uma vez só", () => {
    const c = comGuia();
    c.atributos.push({ ...structuredClone(c.atributos[0]), id: "outro" });
    expect(validarCatalogo(c).filter((e) => e === 'Instrução "i-manha": guia sem título')).toHaveLength(1);
  });

  it("instrução que não é guia não precisa de título, e o texto dela não passa pelo expoe", () => {
    const c = base();
    c.instrucoes["i-manha"].passos = ["Guarde o segredo e prepare o chá."];
    expect(validarCatalogo(c)).toEqual([]);
  });
});

describe("validarPerfil: título da posição", () => {
  const comPosicoes = (titulo?: string): Perfil => {
    const catalogo = structuredClone(PERFIL.catalogo) as Catalogo;
    const id = "manha"; // instrução de item do exemplo, sem título
    if (titulo !== undefined) catalogo.instrucoes[id].titulo = titulo;
    // As posições do exemplo continuam na ordem (senão ficam órfãs); a "manha" entra no fim.
    return { ...PERFIL, catalogo, posicoes: { ordem: [...PERFIL.posicoes!.ordem, id], inicioMin: PERFIL.posicoes!.inicioMin, intervaloMin: 60 } };
  };

  it("o perfil de exemplo, com o guia, é válido", () => expect(validarPerfil(PERFIL)).toEqual([]));

  it("posição sem título ou com título que expõe dá erro", () => {
    expect(validarPerfil(comPosicoes())).toContain('Instrução "manha": posição sem título');
    expect(validarPerfil(comPosicoes("Um segredo"))).toContain('Instrução "manha": título visível expõe ("Um segredo")');
    expect(validarPerfil(comPosicoes("Sentada de lado"))).toEqual([]);
  });
});
