import { PERFIL } from "@perfil";

// Ícones de aba e de atributo (spec da E1, Task 4). Grade 24×24, traço 2 com ponta e junta
// redondas, sem preenchimento, cor herdada (currentColor). Cantos arredondados como a flor do logo.
// Desenho neutro e literal da atividade; nenhum desenha corpo ou parte do corpo.

function svg(miolo: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" ' +
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    miolo +
    "</svg>"
  );
}

// As abas são do motor; os atributos vêm do perfil (PERFIL.icones).
const ABAS: Record<string, string> = {
  "aba:inicio": '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5"/><path d="M10 20v-5h4v5"/>',
  "aba:lista":
    '<path d="M3.5 6l1.5 1.5L7.5 5"/><path d="M3.5 12l1.5 1.5L7.5 11"/><path d="M3.5 18l1.5 1.5L7.5 17"/>' +
    '<path d="M11 6h9M11 12h9M11 18h9"/>',
  "aba:progresso": '<path d="M4 20h16"/><path d="M4 16l5-5 4 3 7-7"/><path d="M15 7h5v5"/>',
};

export const ICONES: Record<string, string> = Object.fromEntries(
  Object.entries({ ...ABAS, ...PERFIL.icones }).map(([id, miolo]) => [id, svg(miolo)]),
);

interface Props {
  id: string;
  titulo?: string;
  className?: string;
}

export function Icone({ id, titulo, className }: Props) {
  const miolo = ICONES[id];
  if (!miolo) return null;
  const acessivel = titulo ? { role: "img", "aria-label": titulo } : { "aria-hidden": true };
  return (
    <span
      className={["inline-flex shrink-0", className].filter(Boolean).join(" ")}
      {...acessivel}
      dangerouslySetInnerHTML={{ __html: miolo }}
    />
  );
}
