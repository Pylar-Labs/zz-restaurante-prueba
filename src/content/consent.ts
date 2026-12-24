// Decisiones del aviso de cookies, sin DOM: elección guardada, qué cargar y qué cookies borrar.
// Lo importan el script del navegador y los tests de Node (type stripping).

export const STORAGE_KEY = "cookie-consent";
export type Choice = "accepted" | "rejected";
export type Ids = { ga4Id?: string; metaPixelId?: string };

// El almacén llega como función: en algunos navegadores solo nombrar `localStorage` ya lanza.
type Store = () => Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readChoice(store: Store): Choice | null {
  try {
    const value = store().getItem(STORAGE_KEY);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

export function writeChoice(store: Store, choice: Choice): void {
  try {
    store().setItem(STORAGE_KEY, choice);
  } catch {
    // Que no sobreviva una elección anterior: sin poder guardar, vale como "sin elección".
    try {
      store().removeItem(STORAGE_KEY);
    } catch {
      // Sin almacén no hay nada que limpiar.
    }
  }
}

export function toLoad(choice: Choice | null, ids: Ids): Ids {
  return choice === "accepted" ? ids : {};
}

// Valores para asignar a `document.cookie`. Google y Meta las ponen en el dominio padre, así que
// se caducan también en cada sufijo del host (el navegador ignora los que no correspondan).
export function expiredCookies(cookie: string, hostname: string): string[] {
  const names = cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name.startsWith("_ga") || name === "_fbp" || name === "_fbc");
  const labels = hostname.split(".");
  const domains = labels.slice(0, -1).map((_, i) => `; Domain=.${labels.slice(i).join(".")}`);
  return names.flatMap((name) => ["", ...domains].map((domain) => `${name}=; Max-Age=0; Path=/${domain}`));
}
