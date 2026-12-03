export type PreciosLocal = {
  precioLitro: number | null;
  precioBalde: number | null;
  precioBalde18: number | null;
  precioBalde20: number | null;
  precioGalonera: number | null;
  operadoresVenPrecio: boolean;
};

export type BaldesVaciosLocal = {
  cantidadBaldesVacios18: number | null;
  cantidadBaldesVacios20: number | null;
  cantidadBaldesVacios: number | null;
};

export const emptyPrecios = (): PreciosLocal => ({
  precioLitro: null,
  precioBalde: null,
  precioBalde18: null,
  precioBalde20: null,
  precioGalonera: null,
  operadoresVenPrecio: false,
});

export function parseMoney(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100) / 100;
}

export function parseQty(value: unknown): number | null {
  if (value == null || value === "") return null;
  const parsed = typeof value === "number" ? value : parseInt(String(value).replace(",", "."), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.floor(parsed);
}

export function moneyText(value: number | null | undefined) {
  if (value == null) return "";
  return value % 1 === 0 ? String(value) : value.toFixed(2);
}

export function formatSoles(value: number | null | undefined) {
  const text = moneyText(value);
  return text ? `S/ ${text}` : "";
}

function balde18De(precios: Pick<PreciosLocal, "precioBalde" | "precioBalde18">) {
  return precios.precioBalde18 ?? precios.precioBalde ?? null;
}

/** Si solo hay el total legado, se asume 18 L. El total se usa en recojo / hoja. */
export function parseBaldesVacios(row: {
  cantidad_baldes_vacios_18?: unknown;
  cantidad_baldes_vacios_20?: unknown;
  cantidad_baldes_vacios?: unknown;
  cantidadBaldesVacios18?: unknown;
  cantidadBaldesVacios20?: unknown;
  cantidadBaldesVacios?: unknown;
}): BaldesVaciosLocal {
  const c18 = parseQty(row.cantidad_baldes_vacios_18 ?? row.cantidadBaldesVacios18);
  const c20 = parseQty(row.cantidad_baldes_vacios_20 ?? row.cantidadBaldesVacios20);
  const legado = parseQty(row.cantidad_baldes_vacios ?? row.cantidadBaldesVacios);
  if (c18 == null && c20 == null) {
    return {
      cantidadBaldesVacios18: legado,
      cantidadBaldesVacios20: null,
      cantidadBaldesVacios: legado,
    };
  }
  return {
    cantidadBaldesVacios18: c18,
    cantidadBaldesVacios20: c20,
    cantidadBaldesVacios: (c18 ?? 0) + (c20 ?? 0),
  };
}

export function formatBaldesVacios(local: Partial<BaldesVaciosLocal>): string {
  const parts: string[] = [];
  if (local.cantidadBaldesVacios18 != null) parts.push(`${local.cantidadBaldesVacios18} de 18 L`);
  if (local.cantidadBaldesVacios20 != null) parts.push(`${local.cantidadBaldesVacios20} de 20 L`);
  return parts.join(" · ");
}

function lineaBalde(cantidad: number | null | undefined, precio: number | null, litros: 18 | 20) {
  if (cantidad == null && precio == null) return null;
  if (precio != null) {
    return `${cantidad != null ? `${cantidad} × ` : ""}${formatSoles(precio)} / balde ${litros} L`;
  }
  return `${cantidad} de ${litros} L`;
}

export function hasPrecios(
  precios: Pick<PreciosLocal, "precioLitro" | "precioBalde" | "precioBalde18" | "precioBalde20" | "precioGalonera">,
) {
  return (
    precios.precioLitro != null ||
    balde18De(precios) != null ||
    precios.precioBalde20 != null ||
    precios.precioGalonera != null
  );
}

/** Admin/asesor siempre ven. Operador solo si el local lo permite y hay montos. */
export function canSeePrecios(
  precios: PreciosLocal,
  canManage: boolean,
) {
  if (!hasPrecios(precios)) return false;
  return canManage || precios.operadoresVenPrecio;
}

export function formatPrecios(
  precios: Pick<PreciosLocal, "precioLitro" | "precioBalde" | "precioBalde18" | "precioBalde20" | "precioGalonera"> &
    Partial<BaldesVaciosLocal>,
) {
  const parts: string[] = [];
  if (precios.precioLitro != null) parts.push(`${formatSoles(precios.precioLitro)} / L`);
  const linea18 = lineaBalde(precios.cantidadBaldesVacios18, balde18De(precios), 18);
  if (linea18) parts.push(linea18);
  const linea20 = lineaBalde(precios.cantidadBaldesVacios20, precios.precioBalde20, 20);
  if (linea20) parts.push(linea20);
  if (precios.precioGalonera != null) parts.push(`${formatSoles(precios.precioGalonera)} / gal.`);
  return parts.join(" · ");
}
