interface Props {
  svg: string; // conteúdo do próprio app; o validador recusa desenho com código
  titulo: string;
}

// Desenho de "onde medir". Largura toda e altura até 36vh: o campo de digitar fica logo abaixo.
export function Desenho({ svg, titulo }: Props) {
  return (
    <span
      role="img"
      aria-label={titulo}
      className="block [&>svg]:block [&>svg]:max-h-[36vh] [&>svg]:w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
