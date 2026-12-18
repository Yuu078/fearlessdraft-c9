"""Deterministic Fearless Draft lockout and Role-Pinch verifier matching TypeScript engine."""

from __future__ import annotations

from dataclasses import dataclass

from analytics.grid_sync import GridSeriesSnapshot

ROLES = ("TOP", "JGL", "MID", "ADC", "SUP")


@dataclass(frozen=True)
class ChampMeta:
    """Minimal pro-meta descriptor for parity checks with web/src/data/champions.ts."""

    champ_id: str
    role: str
    tier: str


@dataclass(frozen=True)
class RolePinchReport:
    """Per-role Fearless pool depletion metrics."""

    role: str
    total_viable: int
    locked_count: int
    remaining_total: int
    remaining_s_tier: int
    severity: str


DEFAULT_PRO_POOL: tuple[ChampMeta, ...] = (
    # TOP (10)
    ChampMeta("KSante", "TOP", "S"),
    ChampMeta("Rumble", "TOP", "S"),
    ChampMeta("Ambessa", "TOP", "S"),
    ChampMeta("Renekton", "TOP", "S"),
    ChampMeta("Jax", "TOP", "A"),
    ChampMeta("Gnar", "TOP", "A"),
    ChampMeta("Aurora", "TOP", "S"),
    ChampMeta("Camille", "TOP", "A"),
    ChampMeta("Ornn", "TOP", "A"),
    ChampMeta("Sion", "TOP", "B"),
    # JGL (10)
    ChampMeta("Skarner", "JGL", "S"),
    ChampMeta("Vi", "JGL", "S"),
    ChampMeta("Sejuani", "JGL", "S"),
    ChampMeta("Maokai", "JGL", "S"),
    ChampMeta("Viego", "JGL", "S"),
    ChampMeta("XinZhao", "JGL", "A"),
    ChampMeta("MonkeyKing", "JGL", "A"),
    ChampMeta("LeeSin", "JGL", "A"),
    ChampMeta("Nocturne", "JGL", "A"),
    ChampMeta("Ivern", "JGL", "B"),
    # MID (10)
    ChampMeta("Azir", "MID", "S"),
    ChampMeta("Orianna", "MID", "S"),
    ChampMeta("Ahri", "MID", "S"),
    ChampMeta("Yone", "MID", "S"),
    ChampMeta("Taliyah", "MID", "S"),
    ChampMeta("Corki", "MID", "A"),
    ChampMeta("Syndra", "MID", "A"),
    ChampMeta("Viktor", "MID", "A"),
    ChampMeta("Hwei", "MID", "A"),
    ChampMeta("Sylas", "MID", "B"),
    # ADC (10)
    ChampMeta("Varus", "ADC", "S"),
    ChampMeta("Kalista", "ADC", "S"),
    ChampMeta("Ashe", "ADC", "S"),
    ChampMeta("Kaisa", "ADC", "S"),
    ChampMeta("Ezreal", "ADC", "S"),
    ChampMeta("Jhin", "ADC", "A"),
    ChampMeta("Xayah", "ADC", "A"),
    ChampMeta("Zeri", "ADC", "A"),
    ChampMeta("Lucian", "ADC", "A"),
    ChampMeta("MissFortune", "ADC", "B"),
    # SUP (10)
    ChampMeta("Rell", "SUP", "S"),
    ChampMeta("Rakan", "SUP", "S"),
    ChampMeta("Nautilus", "SUP", "S"),
    ChampMeta("Renata", "SUP", "S"),
    ChampMeta("Leona", "SUP", "S"),
    ChampMeta("Alistar", "SUP", "A"),
    ChampMeta("Braum", "SUP", "A"),
    ChampMeta("Poppy", "SUP", "A"),
    ChampMeta("Bard", "SUP", "A"),
    ChampMeta("Lulu", "SUP", "B"),
)


def extract_fearless_locked_ids(snapshot: GridSeriesSnapshot) -> set[str]:
    """Return all unique champion IDs locked across completed games in a Fearless Bo5 series."""
    locked: set[str] = set()
    for game in snapshot.completed_games:
        if game.game_number >= snapshot.target_game_number:
            continue
        locked.update(game.blue_picks)
        locked.update(game.red_picks)
    return locked


def is_pick_legal_fearless(champ_id: str, locked_ids: set[str], current_banned: set[str], current_picked: set[str]) -> bool:
    """Validate whether a champion is eligible to be picked under Global Fearless rules."""
    return champ_id not in locked_ids and champ_id not in current_banned and champ_id not in current_picked


def compute_role_pinches(
    locked_ids: set[str],
    current_banned: set[str] | None = None,
    current_picked: set[str] | None = None,
    catalog: tuple[ChampMeta, ...] = DEFAULT_PRO_POOL,
) -> list[RolePinchReport]:
    """Compute per-role remaining pool depth and trigger CRITICAL/ELEVATED pinch alerts."""
    banned = current_banned or set()
    picked = current_picked or set()
    unavailable = locked_ids | banned | picked

    reports: list[RolePinchReport] = []
    for role in ROLES:
        role_champs = [c for c in catalog if c.role == role]
        remaining = [c for c in role_champs if c.champ_id not in unavailable]
        rem_s = sum(1 for c in remaining if c.tier == "S")
        if rem_s <= 1:
            severity = "CRITICAL"
        elif rem_s <= 2:
            severity = "ELEVATED"
        else:
            severity = "STABLE"
        reports.append(
            RolePinchReport(
                role=role,
                total_viable=len(role_champs),
                locked_count=len(role_champs) - len(remaining),
                remaining_total=len(remaining),
                remaining_s_tier=rem_s,
                severity=severity,
            )
        )
    return reports
