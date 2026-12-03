import type { HojaPagoFoto } from "@/features/hoja-ruta/types";
import { getAccessToken, getSessionToken } from "@/lib/secure-store";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

async function blobToDataUrl(blob: Blob) {
  return new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function authHeaders() {
  const [userId, sessionToken] = await Promise.all([getAccessToken(), getSessionToken()]);
  const headers: Record<string, string> = {};
  if (userId) headers["X-User-Id"] = userId;
  if (sessionToken) headers["X-Session-Token"] = sessionToken;
  return headers;
}

async function toDataUrl(uri: string): Promise<string | null> {
  if (!uri) return null;
  if (uri.startsWith("data:")) return uri;
  try {
    const headers = await authHeaders();
    const response = await fetch(uri, { credentials: "include", headers });
    if (!response.ok) return null;
    const blob = await response.blob();
    const fromReader = await blobToDataUrl(blob);
    if (fromReader) return fromReader;
  } catch {
    /* RN a veces no arma el data URL con FileReader; baja el archivo. */
  }
  if (Platform.OS === "web") return null;
  try {
    const target = `${FileSystem.cacheDirectory ?? ""}hr-pago-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    const downloaded = await FileSystem.downloadAsync(uri, target, {
      headers: await authHeaders(),
    });
    if (downloaded.status !== 200) return null;
    const b64 = await FileSystem.readAsStringAsync(downloaded.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return null;
  }
}

/** Convierte las fotos de pago a data URL para que el PDF las incruste. */
export async function embedPagoFotos(pagos: HojaPagoFoto[]): Promise<HojaPagoFoto[]> {
  const out: HojaPagoFoto[] = [];
  for (const pago of pagos) {
    const uri = (await toDataUrl(pago.uri)) || pago.uri;
    out.push({ ...pago, uri });
  }
  return out;
}
