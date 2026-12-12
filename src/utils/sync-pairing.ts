import { PAIRING_TYPE, SyncNetwork, SyncPairingPayload } from "@/types/sync";

export function normalizeServerAddress(raw: string, port: number, apiPath: string): string | null {
    const value = raw.trim().replace(/\/+$/, "");
    if (!value) return null;
    const withScheme = /^https?:\/\//i.test(value) ? value : `http://${value}`;
    try {
        const url = new URL(withScheme);
        if (!url.port && !/^https?:\/\/[^/]+:\d+/i.test(withScheme)) url.port = String(port);
        const path = url.pathname.replace(/\/+$/, "");
        url.pathname = path && path !== "/" ? path : apiPath;
        return url.toString().replace(/\/+$/, "");
    } catch {
        return null;
    }
}

export function pairingUrls(network: SyncNetwork, extra: string): string[] {
    const manual = normalizeServerAddress(extra, network.port, network.apiPath);
    const detected = network.addresses.map(address => `http://${address}:${network.port}${network.apiPath}`);
    return Array.from(new Set(manual ? [manual, ...detected] : detected));
}

export function pairingPayload(name: string, token: string, urls: string[]): string {
    const payload: SyncPairingPayload = { t: PAIRING_TYPE, v: 1, name, token, urls };
    return JSON.stringify(payload);
}
