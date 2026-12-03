import { fetchLocalesLite } from "@/features/locales/api";
import { api, getApiBaseUrl } from "@/lib/api";
import { createListStore, fetchLive } from "@/lib/fast-data";
import { dia, hojaFecha } from "@/lib/fecha-lima";
import type {
  CreateHojaRutaInput,
  HistorialFilters,
  HojaHistorialDetail,
  HojaHistorialItem,
  HojaPagoFoto,
  HojaRutaFilaData,
  HojaRutaGastoData,
  HojaRutaPayloadData,
  LocalOption,
} from "./types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(...values: unknown[]) {
  for (const value of values) {
    if (value == null) continue;
    const next = String(value).trim();
    if (next && next !== "null" && next !== "undefined") return next;
  }
  return "";
}

function num(...values: unknown[]) {
  for (const value of values) {
    if (value == null || value === "") continue;
    const parsed = typeof value === "number" ? value : Number(String(value).replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function asRows(payload: unknown, ...keys: string[]): UnknownRecord[] {
  if (Array.isArray(payload)) return payload.filter(isRecord);
  if (isRecord(payload)) {
    for (const key of keys) {
      const nested = payload[key];
      if (Array.isArray(nested)) return nested.filter(isRecord);
    }
  }
  return [];
}

function qs(params: Record<string, string | null | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null || !String(value).trim()) continue;
    search.set(key, String(value).trim());
  }
  const out = search.toString();
  return out ? `?${out}` : "";
}

function parseResumen(row: UnknownRecord): HojaHistorialItem | null {
  const id = text(row.id);
  if (!id) return null;
  const fechaRaw = text(row.fecha);
  const createdAt = text(row.created_at);
  return {
    id,
    conductorId: text(row.conductor_id),
    conductorNombre: text(row.conductor_nombre) || "Sin conductor",
    operadorAcompanante: text(row.operador_acompanante),
    placa: text(row.placa),
    fecha: fechaRaw ? hojaFecha(fechaRaw, createdAt || null) : null,
    caja: num(row.caja),
    totalGalones: num(row.total_galones),
    totalBaldes: num(row.total_baldes),
    totalLitros: num(row.total_litros),
    totalGastos: num(row.total_gastos),
    totalGeneral: num(row.total_general),
    vuelto: num(row.vuelto),
    createdAt: text(row.created_at) || null,
  };
}

function parseFilaData(row: UnknownRecord): HojaRutaFilaData {
  return {
    localNombre: text(row.localNombre, row.local_nombre),
    localDireccion: text(row.localDireccion, row.local_direccion),
    galones: num(row.galones),
    galonesPrecio: num(row.galonesPrecio, row.galones_precio),
    baldes: num(row.baldes),
    baldesPrecio: num(row.baldesPrecio, row.baldes_precio),
    litros: num(row.litros),
    litrosPrecio: num(row.litrosPrecio, row.litros_precio),
  };
}

function parseGastoData(row: UnknownRecord): HojaRutaGastoData {
  return {
    descripcion: text(row.descripcion),
    monto: num(row.monto),
  };
}

function resolvePagoUri(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBaseUrl();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function parsePagoFoto(row: UnknownRecord): HojaPagoFoto | null {
  const uri = text(row.uri, row.url, row.ruta_archivo, row.rutaArchivo);
  if (!uri) return null;
  return {
    id: text(row.id) || uri,
    localNombre: text(row.localNombre, row.local_nombre, row.descripcion) || "Local",
    uri: resolvePagoUri(uri),
  };
}

function parsePagosLista(raw: unknown): HojaPagoFoto[] {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(data)) return [];
  return data
    .filter(isRecord)
    .map(parsePagoFoto)
    .filter((item): item is HojaPagoFoto => Boolean(item));
}

function parsePayloadData(raw: unknown, createdAt?: string | null): HojaRutaPayloadData | null {
  let data = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!isRecord(data)) return null;
  const filas = Array.isArray(data.filas) ? data.filas.filter(isRecord).map(parseFilaData) : [];
  const gastos = Array.isArray(data.gastos) ? data.gastos.filter(isRecord).map(parseGastoData) : [];
  const pagos = parsePagosLista(data.pagos);
  return {
    chofer: text(data.chofer),
    operadorAcompanante: text(data.operadorAcompanante, data.operador_acompanante),
    placa: text(data.placa),
    fecha: hojaFecha(text(data.fecha) || null, createdAt || text(data.created_at) || null),
    caja: num(data.caja),
    filas,
    gastos,
    pagos,
  };
}

/** Activos only + cache compartida con Asignar / otras pantallas. */
export async function fetchLocalesActivos(opts?: { force?: boolean }): Promise<LocalOption[]> {
  const rows = await fetchLocalesLite({ force: opts?.force, onlyActivos: true });
  return rows.map((item) => ({
    id: item.id,
    nombre: item.nombre,
    direccion: item.direccion,
    cantidadBaldesVacios: item.cantidadBaldesVacios,
    precioLitro: item.precioLitro,
    precioBalde18: item.precioBalde18,
    precioGalonera: item.precioGalonera,
  }));
}

export async function fetchUserPlaca(userId: number | string): Promise<string> {
  const payload = await fetchLive<unknown>(`/api/users/${userId}`).catch(() => null);
  if (!isRecord(payload)) return "";
  const nested = payload.usuario ?? payload.user ?? payload.data ?? payload;
  if (!isRecord(nested)) return "";
  return text(nested.placa);
}

export { fetchCajaDelDia } from "@/features/caja-diaria/api";

export async function fetchPagosDelDia(fecha: string): Promise<HojaPagoFoto[]> {
  const payload = await fetchLive<unknown>(
    `/api/hojas-ruta/pagos-del-dia${qs({ fecha: dia(fecha) })}`,
  ).catch(() => null);
  return asRows(payload, "pagos")
    .map(parsePagoFoto)
    .filter((item): item is HojaPagoFoto => Boolean(item));
}

export async function createHojaRuta(input: CreateHojaRutaInput): Promise<{ id: string }> {
  const payload = await api<{ id?: number | string; success?: boolean }>("/api/hojas-ruta", {
    method: "POST",
    body: {
      operador_acompanante: input.operadorAcompanante,
      placa: input.placa,
      fecha: dia(input.fecha),
      caja: input.caja,
      total_galones: input.totalGalones,
      total_baldes: input.totalBaldes,
      total_litros: input.totalLitros,
      total_gastos: input.totalGastos,
      total_general: input.totalGeneral,
      vuelto: input.vuelto,
      data: input.data,
    },
  });
  return { id: String(payload.id ?? "") };
}

function hojasRutaStore(filters: HistorialFilters) {
  return createListStore<HojaHistorialItem>(
    `hojas-ruta:${qs({
      fecha_desde: filters.fechaDesde,
      fecha_hasta: filters.fechaHasta,
      conductor_id: filters.conductorId,
    })}`,
  );
}

export function peekHojasRuta(filters: HistorialFilters) {
  return hojasRutaStore(filters).peek();
}

/** Lista historial. Admin/asesor: todas (+ filtro conductor). Operador: solo propias (API). */
export async function fetchHojasRuta(
  filters: HistorialFilters,
  opts?: { force?: boolean },
): Promise<HojaHistorialItem[]> {
  const store = hojasRutaStore(filters);
  if (!opts?.force && store.fresh()) {
    const cached = store.peek();
    if (cached) return cached;
  }
  const payload = await fetchLive<unknown>(
    `/api/hojas-ruta${qs({
      fecha_desde: filters.fechaDesde,
      fecha_hasta: filters.fechaHasta,
      conductor_id: filters.conductorId,
    })}`,
  );
  const items = asRows(payload, "hojas")
    .map(parseResumen)
    .filter((item): item is HojaHistorialItem => Boolean(item));
  store.remember(items);
  return items;
}

export async function fetchHojaRutaById(id: string): Promise<HojaHistorialDetail> {
  const payload = await api<unknown>(`/api/hojas-ruta/${id}`);
  const row =
    isRecord(payload) && isRecord(payload.hoja)
      ? payload.hoja
      : isRecord(payload)
        ? payload
        : null;
  if (!row) throw new Error("No se pudo obtener el detalle");
  const resumen = parseResumen(row);
  if (!resumen) throw new Error("Hoja no encontrada");
  const data = parsePayloadData(row.data, text(row.created_at) || null);
  const extras = parsePagosLista(row.comprobantes_pago);
  if (data && extras.length && !(data.pagos && data.pagos.length)) {
    data.pagos = extras;
  } else if (data && extras.length) {
    const seen = new Set(data.pagos.map((item) => item.uri));
    for (const extra of extras) {
      if (seen.has(extra.uri)) continue;
      seen.add(extra.uri);
      data.pagos.push(extra);
    }
  }
  return {
    ...resumen,
    data,
  };
}

export async function deleteHojaRuta(id: string): Promise<void> {
  await api(`/api/hojas-ruta/${id}`, { method: "DELETE" });
}
