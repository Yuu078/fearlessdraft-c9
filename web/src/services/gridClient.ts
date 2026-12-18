export const GRID_CENTRAL_DATA_ENDPOINT = "https://api-op.grid.gg/central-data/graphql";
export const GRID_SERIES_STATE_ENDPOINT =
  "https://api-op.grid.gg/live-data-feed/series-state/graphql";

export const GET_SERIES_STATE_QUERY = `query GetSeriesState($seriesId: ID!) {
  seriesState(id: $seriesId) {
    id
    started
    finished
    title { name }
    teams { id name }
    games {
      sequenceNumber
      finished
      teams {
        name
        side
        won
        players {
          id
          name
          character { id name }
        }
      }
    }
  }
}`;

export const GET_RECENT_LOL_SERIES_QUERY = `query GetRecentLoLSeries {
  allSeries(
    filter: { titleId: 3, types: ESPORTS }
    orderBy: StartTimeScheduled
    orderDirection: DESC
    first: 5
  ) {
    edges {
      node {
        id
        startTimeScheduled
        tournament { name }
        teams { baseInfo { name } }
      }
    }
  }
}`;

export interface GridCompletedGame {
  gameNumber: number;
  blueTeam: string;
  redTeam: string;
  winnerSide: "BLUE" | "RED";
  bluePicks: string[];
  redPicks: string[];
}

export interface GridSeriesSnapshot {
  id: string;
  label: string;
  tournament: string;
  patch: string;
  blueTeam: string;
  redTeam: string;
  targetGameNumber: number;
  completedGames: GridCompletedGame[];
  rawGraphqlPayload: Record<string, unknown>;
}

interface RawGridTeam {
  name?: string;
  side?: string;
  won?: boolean;
  players?: Array<{ character?: { name?: string; id?: string }; championId?: string }>;
}

interface RawGridGame {
  sequenceNumber?: number;
  finished?: boolean;
  teams?: RawGridTeam[];
}

export function parseGridSeriesPayload(
  rawPayload: Record<string, unknown>,
  meta?: { id?: string; label?: string; patch?: string }
): GridSeriesSnapshot {
  const data = (rawPayload.data ?? {}) as {
    seriesState?: {
      id?: string;
      title?: { name?: string };
      patch?: string;
      teams?: Array<{ name?: string }>;
      games?: RawGridGame[];
    };
  };
  const series = data.seriesState;
  if (!series || !Array.isArray(series.games)) {
    throw new Error("Invalid GRID GraphQL payload: missing data.seriesState.games");
  }

  const topTeams = series.teams ?? [];
  const blueDefault = topTeams[0]?.name || "Cloud9";
  const redDefault = topTeams[1]?.name || "Opponent";

  const completedGames: GridCompletedGame[] = [];
  for (const g of series.games) {
    if (g.finished === false) continue;
    const seq = Number(g.sequenceNumber ?? completedGames.length + 1);
    const gTeams = g.teams ?? [];
    if (gTeams.length !== 2) continue;

    let blueTeam = blueDefault;
    let redTeam = redDefault;
    let winnerSide: "BLUE" | "RED" = "BLUE";
    let bluePicks: string[] = [];
    let redPicks: string[] = [];

    gTeams.forEach((tm, idx) => {
      const side = (tm.side || (idx === 0 ? "blue" : "red")).toLowerCase();
      const picks = (tm.players ?? [])
        .map((p) => (p.character?.id || p.character?.name || p.championId || "").trim())
        .filter(Boolean);
      if (side === "blue") {
        blueTeam = tm.name || blueDefault;
        bluePicks = picks;
        if (tm.won) winnerSide = "BLUE";
      } else {
        redTeam = tm.name || redDefault;
        redPicks = picks;
        if (tm.won) winnerSide = "RED";
      }
    });

    if (bluePicks.length === 5 && redPicks.length === 5) {
      completedGames.push({
        gameNumber: seq,
        blueTeam,
        redTeam,
        winnerSide,
        bluePicks,
        redPicks,
      });
    }
  }

  completedGames.sort((a, b) => a.gameNumber - b.gameNumber);

  return {
    id: meta?.id || String(series.id || "grid-series"),
    label: meta?.label || `${blueDefault} vs ${redDefault} · Game ${completedGames.length + 1}`,
    tournament: series.title?.name || "LTA North Bo5 Playoff",
    patch: meta?.patch || series.patch || "16.24.1",
    blueTeam: blueDefault,
    redTeam: redDefault,
    targetGameNumber: completedGames.length + 1,
    completedGames,
    rawGraphqlPayload: rawPayload,
  };
}

function buildGridRawPayload(
  id: string,
  tournament: string,
  blueTeam: string,
  redTeam: string,
  games: Array<{
    seq: number;
    blueName: string;
    redName: string;
    winner: "BLUE" | "RED";
    bluePicks: string[];
    redPicks: string[];
  }>
): Record<string, unknown> {
  return {
    data: {
      seriesState: {
        id,
        started: true,
        finished: false,
        title: { name: tournament },
        teams: [{ name: blueTeam }, { name: redTeam }],
        games: games.map((g) => ({
          sequenceNumber: g.seq,
          finished: true,
          teams: [
            {
              name: g.blueName,
              side: "blue",
              won: g.winner === "BLUE",
              players: g.bluePicks.map((champ, idx) => ({
                id: `${g.blueName}-p${idx + 1}`,
                character: { id: champ, name: champ },
              })),
            },
            {
              name: g.redName,
              side: "red",
              won: g.winner === "RED",
              players: g.redPicks.map((champ, idx) => ({
                id: `${g.redName}-p${idx + 1}`,
                character: { id: champ, name: champ },
              })),
            },
          ],
        })),
      },
    },
  };
}

export const PRO_SERIES_PRESETS: GridSeriesSnapshot[] = [
  parseGridSeriesPayload(
    buildGridRawPayload(
      "grid-lta-2026-c9-tl",
      "LTA North 2026 Upper Bracket · Bo5",
      "Cloud9",
      "Team Liquid",
      [
        {
          seq: 1,
          blueName: "Cloud9",
          redName: "Team Liquid",
          winner: "BLUE",
          bluePicks: ["KSante", "Skarner", "Azir", "Varus", "Rell"],
          redPicks: ["Rumble", "Vi", "Orianna", "Kalista", "Renata"],
        },
        {
          seq: 2,
          blueName: "Team Liquid",
          redName: "Cloud9",
          winner: "BLUE",
          bluePicks: ["Renekton", "Sejuani", "Ahri", "Ashe", "Nautilus"],
          redPicks: ["Ambessa", "Maokai", "Yone", "Kaisa", "Rakan"],
        },
        {
          seq: 3,
          blueName: "Cloud9",
          redName: "Team Liquid",
          winner: "BLUE",
          bluePicks: ["Aurora", "XinZhao", "Taliyah", "Ezreal", "Leona"],
          redPicks: ["Jax", "Viego", "Corki", "Jhin", "Alistar"],
        },
      ]
    ),
    {
      id: "c9-tl-g4",
      label: "Cloud9 vs Team Liquid · Bo5 Game 4 (30 Locked)",
    }
  ),
  parseGridSeriesPayload(
    buildGridRawPayload(
      "grid-lta-2026-c9-fly",
      "LTA North 2026 Grand Finals · Silver Scrapes Bo5",
      "Cloud9",
      "FlyQuest",
      [
        {
          seq: 1,
          blueName: "Cloud9",
          redName: "FlyQuest",
          winner: "BLUE",
          bluePicks: ["KSante", "Skarner", "Azir", "Varus", "Rell"],
          redPicks: ["Rumble", "Vi", "Orianna", "Kalista", "Renata"],
        },
        {
          seq: 2,
          blueName: "FlyQuest",
          redName: "Cloud9",
          winner: "BLUE",
          bluePicks: ["Renekton", "Sejuani", "Ahri", "Ashe", "Nautilus"],
          redPicks: ["Ambessa", "Maokai", "Yone", "Kaisa", "Rakan"],
        },
        {
          seq: 3,
          blueName: "Cloud9",
          redName: "FlyQuest",
          winner: "RED",
          bluePicks: ["Aurora", "XinZhao", "Taliyah", "Ezreal", "Leona"],
          redPicks: ["Jax", "Viego", "Corki", "Jhin", "Alistar"],
        },
        {
          seq: 4,
          blueName: "Cloud9",
          redName: "FlyQuest",
          winner: "BLUE",
          bluePicks: ["Gnar", "MonkeyKing", "Syndra", "Xayah", "Braum"],
          redPicks: ["Gragas", "Nocturne", "Viktor", "Zeri", "Poppy"],
        },
      ]
    ),
    {
      id: "c9-fly-g5",
      label: "Cloud9 vs FlyQuest · Bo5 Game 5 (40 Locked)",
    }
  ),
  parseGridSeriesPayload(
    buildGridRawPayload("grid-c9-scrim-g1", "Cloud9 Pre-Match Scrim · Clean Bo5", "Cloud9", "100 Thieves", []),
    {
      id: "c9-clean-g1",
      label: "Cloud9 Scrim Sandbox · Game 1 (0 Locked)",
    }
  ),
];

export interface GridLiveResult {
  ok: boolean;
  latencyMs: number;
  status: number;
  summary: string;
  snapshot?: GridSeriesSnapshot;
  raw?: Record<string, unknown>;
}

export async function queryLiveGridGraphql(
  endpointUrl: string,
  apiKey: string,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<GridLiveResult> {
  const key = apiKey.trim();
  if (!key) {
    return {
      ok: false,
      latencyMs: 0,
      status: 0,
      summary: "Enter a GRID API Key (distributed on Devpost hackathon resources) to run live GraphQL calls.",
    };
  }
  const t0 = performance.now();
  try {
    const resp = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify({ query, variables }),
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - t0));
    const json = (await resp.json()) as Record<string, unknown>;
    if (!resp.ok || json.errors) {
      return {
        ok: false,
        latencyMs,
        status: resp.status,
        summary: `GRID GraphQL HTTP ${resp.status}: ${JSON.stringify(json.errors ?? json).slice(0, 180)}`,
        raw: json,
      };
    }
    let parsed: GridSeriesSnapshot | undefined;
    try {
      parsed = parseGridSeriesPayload(json, { id: String(variables.seriesId || "live-grid") });
    } catch {
      parsed = undefined;
    }
    return {
      ok: true,
      latencyMs,
      status: resp.status,
      summary: parsed
        ? `Loaded live GRID series ${parsed.blueTeam} vs ${parsed.redTeam} (${parsed.completedGames.length} completed games).`
        : `GRID GraphQL 200 OK (${latencyMs} ms).`,
      snapshot: parsed,
      raw: json,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.max(1, Math.round(performance.now() - t0)),
      status: 0,
      summary: `Network notice: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
