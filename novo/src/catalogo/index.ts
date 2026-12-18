import { PERFIL } from "@perfil";
import type { Catalogo } from "./tipos";

export const CATALOGO: Catalogo = PERFIL.catalogo;
export * from "./tipos";
export function expoe(texto: string): boolean {
  return PERFIL.expoe(texto);
}
export { validarCatalogo, validarPerfil, type RegrasDoCatalogo } from "./validar";
