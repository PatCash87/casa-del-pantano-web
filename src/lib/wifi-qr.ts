/**
 * Pure client- and server-safe helpers for Wi-Fi QR payloads and WhatsApp links.
 */

export function escapeWifiQrField(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiQrPayload(ssid: string, password: string): string {
  const cleanSsid = escapeWifiQrField(ssid.trim());
  const cleanPassword = escapeWifiQrField(password);
  if (!cleanPassword) {
    return `WIFI:T:nopass;S:${cleanSsid};;`;
  }
  return `WIFI:T:WPA;S:${cleanSsid};P:${cleanPassword};;`;
}

export function normalizeWhatsappNumber(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const digits = normalizeWhatsappNumber(phone);
  if (!digits) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
