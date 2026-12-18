import { expoe } from "@perfil";
import { ROTULO_TABELA } from "@/medir/backup";

describe("expoe", () => {
  it.each(["Força e flexibilidade íntima", "Preparação TH", "Preparação TRH", "Aparador Intimate", "Lingerie de renda", "Calcinha XG", "Sutiã",
    "Congelar sêmen", "Ambulatório trans", "Superior feminino", "Silicone", "Estradiol"])("%s expõe", (t) => expect(expoe(t)).toBe(true));

  it.each(["Mobilidade avançada", "Consultas", "Trabalho", "Postura no trabalho", "Gingado", "Aparador", "Roupa de casa", "Peça de roupa",
    "Gel da noite", "Sabonete de rosto", "Telefonema", "Core profundo", "Reserva", "Peito", "Hip thrust", "Thrust", "Pele", "Sob-busto", "Busto",
    "Fundação", "Construção", "Preparação", "Adaptação", "Forma", "Manutenção", "Transporte"])("%s não expõe", (t) => expect(expoe(t)).toBe(false));
});

// O resumo do restaurar mostra esses rótulos na tela.
it.each(Object.values(ROTULO_TABELA))("rótulo de tabela do backup %s não expõe", (t) => expect(expoe(t)).toBe(false));
