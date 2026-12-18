"""GRID Esports GraphQL schema normalizer and Riot Data Dragon CDN metadata client."""

from __future__ import annotations

import json
import urllib.request
from dataclasses import dataclass
from typing import Any

DDRAGON_VERSIONS_URL = "https://ddragon.leagueoflegends.com/api/versions.json"
GRID_CENTRAL_DATA_URL = "https://api-op.grid.gg/central-data/graphql"
GRID_SERIES_STATE_URL = "https://api-op.grid.gg/live-data-feed/series-state/graphql"


@dataclass(frozen=True)
class GridGameRecord:
    """Single completed game record inside a Best-of-5 Fearless series."""

    game_number: int
    blue_team: str
    red_team: str
    winner_side: str
    blue_picks: tuple[str, ...]
    red_picks: tuple[str, ...]


@dataclass(frozen=True)
class GridSeriesSnapshot:
    """Normalized GRID Series State representation for Bo5 Fearless Draft."""

    series_id: str
    tournament: str
    patch: str
    blue_team: str
    red_team: str
    target_game_number: int
    completed_games: tuple[GridGameRecord, ...]


def fetch_latest_ddragon_patch(timeout: int = 12) -> str:
    """Fetch the latest live Riot Data Dragon patch string."""
    req = urllib.request.Request(
        DDRAGON_VERSIONS_URL,
        headers={"User-Agent": "FearlessDraft-Copilot/1.0"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        versions = json.loads(resp.read().decode("utf-8"))
    if not versions or not isinstance(versions, list):
        raise ValueError("Unexpected empty versions list from Riot Data Dragon.")
    return str(versions[0])


def fetch_ddragon_champion_ids(patch: str, timeout: int = 15) -> set[str]:
    """Fetch all canonical champion IDs for a given Data Dragon patch."""
    url = f"https://ddragon.leagueoflegends.com/cdn/{patch}/data/en_US/champion.json"
    req = urllib.request.Request(url, headers={"User-Agent": "FearlessDraft-Copilot/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    data = payload.get("data", {})
    if not isinstance(data, dict) or not data:
        raise ValueError(f"Empty Data Dragon champion catalog for patch {patch}")
    return set(data.keys())


def parse_grid_series_state(raw_payload: dict[str, Any]) -> GridSeriesSnapshot:
    """Parse and validate a GRID seriesState GraphQL JSON response into a typed snapshot."""
    series = raw_payload.get("data", {}).get("seriesState")
    if not isinstance(series, dict):
        raise ValueError("Missing data.seriesState object in GRID GraphQL payload.")

    games_raw = series.get("games")
    if not isinstance(games_raw, list):
        raise ValueError("Missing games array in GRID seriesState payload.")

    teams = series.get("teams") or []
    team_names = [str(t.get("name", f"Team {idx + 1}")) for idx, t in enumerate(teams)]
    blue_default = team_names[0] if len(team_names) > 0 else "Cloud9"
    red_default = team_names[1] if len(team_names) > 1 else "Opponent"

    parsed_games: list[GridGameRecord] = []
    for g in games_raw:
        if not g.get("finished", True):
            continue
        seq = int(g.get("sequenceNumber", len(parsed_games) + 1))
        g_teams = g.get("teams") or []
        if len(g_teams) != 2:
            raise ValueError(f"Game {seq} must contain exactly 2 team entries.")

        blue_picks: list[str] = []
        red_picks: list[str] = []
        winner = "BLUE"
        blue_name = blue_default
        red_name = red_default

        for idx, tm in enumerate(g_teams):
            side = str(tm.get("side") or ("blue" if idx == 0 else "red")).lower()
            champs = tuple(
                str(p.get("character", {}).get("name") or p.get("championId") or "").strip()
                for p in (tm.get("players") or [])
                if (p.get("character", {}).get("name") or p.get("championId"))
            )
            if len(champs) != 5:
                raise ValueError(f"Game {seq} side {side} must have 5 drafted champions, got {len(champs)}.")
            if side == "blue":
                blue_picks = list(champs)
                blue_name = str(tm.get("name") or blue_default)
                if tm.get("won"):
                    winner = "BLUE"
            else:
                red_picks = list(champs)
                red_name = str(tm.get("name") or red_default)
                if tm.get("won"):
                    winner = "RED"

        parsed_games.append(
            GridGameRecord(
                game_number=seq,
                blue_team=blue_name,
                red_team=red_name,
                winner_side=winner,
                blue_picks=tuple(blue_picks),
                red_picks=tuple(red_picks),
            )
        )

    parsed_games.sort(key=lambda item: item.game_number)
    return GridSeriesSnapshot(
        series_id=str(series.get("id") or "unknown-series"),
        tournament=str(series.get("title", {}).get("name") or "LCS / LTA North"),
        patch=str(series.get("patch") or "16.24.1"),
        blue_team=blue_default,
        red_team=red_default,
        target_game_number=len(parsed_games) + 1,
        completed_games=tuple(parsed_games),
    )
