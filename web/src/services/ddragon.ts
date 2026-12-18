export const FALLBACK_DDRAGON_PATCH =
  import.meta.env.VITE_DDRAGON_FALLBACK_PATCH || "16.24.1";

export interface DDragonCatalog {
  patch: string;
  championNames: Record<string, string>;
  iconUrl: (champId: string) => string;
  splashUrl: (champId: string) => string;
  liveFetched: boolean;
}

export function buildIconUrl(patch: string, champId: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${patch}/img/champion/${champId}.png`;
}

export function buildSplashUrl(champId: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${champId}_0.jpg`;
}

export async function fetchLiveDDragonCatalog(): Promise<DDragonCatalog> {
  try {
    const vResp = await fetch("https://ddragon.leagueoflegends.com/api/versions.json");
    if (!vResp.ok) throw new Error(`HTTP ${vResp.status}`);
    const versions = (await vResp.json()) as string[];
    const patch = versions[0] || FALLBACK_DDRAGON_PATCH;

    const cResp = await fetch(
      `https://ddragon.leagueoflegends.com/cdn/${patch}/data/en_US/champion.json`
    );
    if (!cResp.ok) throw new Error(`HTTP ${cResp.status}`);
    const payload = (await cResp.json()) as {
      data?: Record<string, { id: string; name: string }>;
    };
    const championNames: Record<string, string> = {};
    for (const [key, item] of Object.entries(payload.data ?? {})) {
      championNames[key] = item.name;
    }

    return {
      patch,
      championNames,
      iconUrl: (champId: string) => buildIconUrl(patch, champId),
      splashUrl: (champId: string) => buildSplashUrl(champId),
      liveFetched: true,
    };
  } catch {
    return {
      patch: FALLBACK_DDRAGON_PATCH,
      championNames: {},
      iconUrl: (champId: string) => buildIconUrl(FALLBACK_DDRAGON_PATCH, champId),
      splashUrl: (champId: string) => buildSplashUrl(champId),
      liveFetched: false,
    };
  }
}
