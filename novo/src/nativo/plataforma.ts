import { Capacitor } from "@capacitor/core";

// Port de src/lib/plataforma.ts (E6, Task 23).

/** Rodando dentro do APK? No Chrome (PWA) e nos testes, false. */
export const isNativo = (): boolean => Capacitor.isNativePlatform();
