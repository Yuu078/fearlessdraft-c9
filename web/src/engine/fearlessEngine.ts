import { CHAMPION_MAP, CHAMPION_PROFILES, ChampionProfile, ROLES, Role } from "../data/champions";
import { GridSeriesSnapshot } from "../services/gridClient";

export type DraftSide = "BLUE" | "RED";
export type DraftActionType = "BAN" | "PICK";

export interface DraftTurn {
  index: number;
  side: DraftSide;
  action: DraftActionType;
  phase: 1 | 2;
  slotIndex: number; // 0..4
  label: string;
}

export const DRAFT_SEQUENCE: DraftTurn[] = [
  // Ban Phase 1 (6)
  { index: 0, side: "BLUE", action: "BAN", phase: 1, slotIndex: 0, label: "Blue Ban 1" },
  { index: 1, side: "RED", action: "BAN", phase: 1, slotIndex: 0, label: "Red Ban 1" },
  { index: 2, side: "BLUE", action: "BAN", phase: 1, slotIndex: 1, label: "Blue Ban 2" },
  { index: 3, side: "RED", action: "BAN", phase: 1, slotIndex: 1, label: "Red Ban 2" },
  { index: 4, side: "BLUE", action: "BAN", phase: 1, slotIndex: 2, label: "Blue Ban 3" },
  { index: 5, side: "RED", action: "BAN", phase: 1, slotIndex: 2, label: "Red Ban 3" },
  // Pick Phase 1 (6)
  { index: 6, side: "BLUE", action: "PICK", phase: 1, slotIndex: 0, label: "Blue Pick 1 (B1)" },
  { index: 7, side: "RED", action: "PICK", phase: 1, slotIndex: 0, label: "Red Pick 1 (R1)" },
  { index: 8, side: "RED", action: "PICK", phase: 1, slotIndex: 1, label: "Red Pick 2 (R2)" },
  { index: 9, side: "BLUE", action: "PICK", phase: 1, slotIndex: 1, label: "Blue Pick 2 (B2)" },
  { index: 10, side: "BLUE", action: "PICK", phase: 1, slotIndex: 2, label: "Blue Pick 3 (B3)" },
  { index: 11, side: "RED", action: "PICK", phase: 1, slotIndex: 2, label: "Red Pick 3 (R3)" },
  // Ban Phase 2 (4)
  { index: 12, side: "RED", action: "BAN", phase: 2, slotIndex: 3, label: "Red Ban 4" },
  { index: 13, side: "BLUE", action: "BAN", phase: 2, slotIndex: 3, label: "Blue Ban 4" },
  { index: 14, side: "RED", action: "BAN", phase: 2, slotIndex: 4, label: "Red Ban 5" },
  { index: 15, side: "BLUE", action: "BAN", phase: 2, slotIndex: 4, label: "Blue Ban 5" },
  // Pick Phase 2 (4)
  { index: 16, side: "RED", action: "PICK", phase: 2, slotIndex: 3, label: "Red Pick 4 (R4)" },
  { index: 17, side: "BLUE", action: "PICK", phase: 2, slotIndex: 3, label: "Blue Pick 4 (B4)" },
  { index: 18, side: "BLUE", action: "PICK", phase: 2, slotIndex: 4, label: "Blue Pick 5 (B5)" },
  { index: 19, side: "RED", action: "PICK", phase: 2, slotIndex: 4, label: "Red Pick 5 (R5)" },
];

export interface FearlessLockRecord {
  champId: string;
  gameNumber: number;
  teamName: string;
  side: DraftSide;
}

export interface CurrentDraftBoard {
  seriesId: string;
  targetGameNumber: number;
  blueTeam: string;
  redTeam: string;
  fearlessLocked: FearlessLockRecord[];
  blueBans: string[];
  redBans: string[];
  bluePicks: string[];
  redPicks: string[];
  turnIndex: number;
}

export interface RolePinchMetric {
  role: Role;
  totalPool: number;
  lockedCount: number;
  remainingTotal: number;
  remainingSTier: number;
  depletionPct: number;
  severity: "CRITICAL" | "ELEVATED" | "STABLE";
  advice: string;
}

export interface CompProfile {
  adPct: number;
  apPct: number;
  engageScore: number; // 0..100
  frontlineScore: number; // 0..100
  waveclearScore: number; // 0..100
  filledRoles: Role[];
  missingRoles: Role[];
}

export interface DraftEvaluation {
  blueComp: CompProfile;
  redComp: CompProfile;
  blueWinPct: number; // e.g. 52.4
  winDeltaLabel: string; // e.g. "+2.4% Cloud9 Edge"
  pinchMetrics: RolePinchMetric[];
  mostPressuredRole: RolePinchMetric;
}

export interface TacticalRecommendation {
  champ: ChampionProfile;
  action: DraftActionType;
  score: number;
  winDeltaImpact: number;
  rationale: string;
  tags: string[];
}

export function extractFearlessLocks(series: GridSeriesSnapshot): FearlessLockRecord[] {
  const seen = new Set<string>();
  const locks: FearlessLockRecord[] = [];
  for (const g of series.completedGames) {
    if (g.gameNumber >= series.targetGameNumber) continue;
    for (const champId of g.bluePicks) {
      if (!seen.has(champId)) {
        seen.add(champId);
        locks.push({ champId, gameNumber: g.gameNumber, teamName: g.blueTeam, side: "BLUE" });
      }
    }
    for (const champId of g.redPicks) {
      if (!seen.has(champId)) {
        seen.add(champId);
        locks.push({ champId, gameNumber: g.gameNumber, teamName: g.redTeam, side: "RED" });
      }
    }
  }
  return locks;
}

export function createInitialBoard(series: GridSeriesSnapshot): CurrentDraftBoard {
  return {
    seriesId: series.id,
    targetGameNumber: series.targetGameNumber,
    blueTeam: series.blueTeam,
    redTeam: series.redTeam,
    fearlessLocked: extractFearlessLocks(series),
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    turnIndex: 0,
  };
}

export function getUnavailableMap(board: CurrentDraftBoard): {
  fearlessSet: Set<string>;
  banSet: Set<string>;
  pickSet: Set<string>;
  allUnavailable: Set<string>;
} {
  const fearlessSet = new Set(board.fearlessLocked.map((r) => r.champId));
  const banSet = new Set([...board.blueBans, ...board.redBans]);
  const pickSet = new Set([...board.bluePicks, ...board.redPicks]);
  const allUnavailable = new Set([...fearlessSet, ...banSet, ...pickSet]);
  return { fearlessSet, banSet, pickSet, allUnavailable };
}

export function applyDraftStep(board: CurrentDraftBoard, champId: string): CurrentDraftBoard {
  if (board.turnIndex >= DRAFT_SEQUENCE.length) {
    throw new Error("Draft sequence is already complete.");
  }
  const { allUnavailable } = getUnavailableMap(board);
  if (allUnavailable.has(champId)) {
    throw new Error(`Champion ${champId} is locked by Fearless Draft rules or already drafted.`);
  }

  const turn = DRAFT_SEQUENCE[board.turnIndex];
  const next: CurrentDraftBoard = {
    ...board,
    blueBans: [...board.blueBans],
    redBans: [...board.redBans],
    bluePicks: [...board.bluePicks],
    redPicks: [...board.redPicks],
    turnIndex: board.turnIndex + 1,
  };

  if (turn.action === "BAN") {
    if (turn.side === "BLUE") next.blueBans.push(champId);
    else next.redBans.push(champId);
  } else {
    if (turn.side === "BLUE") next.bluePicks.push(champId);
    else next.redPicks.push(champId);
  }

  return next;
}

export function analyzeRolePinches(
  board: CurrentDraftBoard,
  catalog: ChampionProfile[] = CHAMPION_PROFILES
): RolePinchMetric[] {
  const { allUnavailable } = getUnavailableMap(board);

  return ROLES.map((role) => {
    const roleChamps = catalog.filter((c) => c.role === role);
    const remaining = roleChamps.filter((c) => !allUnavailable.has(c.id));
    const remainingSTier = remaining.filter((c) => c.tier === "S").length;
    const lockedCount = roleChamps.length - remaining.length;
    const depletionPct = Math.round((lockedCount / Math.max(1, roleChamps.length)) * 100);

    let severity: RolePinchMetric["severity"] = "STABLE";
    let advice = `${remainingSTier} S-Tier / ${remaining.length} total open.`;

    if (remainingSTier <= 1) {
      severity = "CRITICAL";
      advice = `CRITICAL PINCH: Only ${remainingSTier} S-Tier left — target ban forces B-Tier fallback.`;
    } else if (remainingSTier <= 2) {
      severity = "ELEVATED";
      advice = `Pool narrowing (${remainingSTier} S-Tier left) — prioritize early flex protection.`;
    }

    return {
      role,
      totalPool: roleChamps.length,
      lockedCount,
      remainingTotal: remaining.length,
      remainingSTier,
      depletionPct,
      severity,
      advice,
    };
  });
}

export function computeCompProfile(champIds: string[]): CompProfile {
  const champs = champIds.map((id) => CHAMPION_MAP[id]).filter(Boolean);
  if (champs.length === 0) {
    return {
      adPct: 50,
      apPct: 50,
      engageScore: 0,
      frontlineScore: 0,
      waveclearScore: 0,
      filledRoles: [],
      missingRoles: [...ROLES],
    };
  }

  const totalAd = champs.reduce((s, c) => s + c.ad, 0);
  const totalAp = champs.reduce((s, c) => s + c.ap, 0);
  const dmgTotal = Math.max(1, totalAd + totalAp);

  const avgEngage = champs.reduce((s, c) => s + c.engage, 0) / champs.length;
  const avgFrontline = champs.reduce((s, c) => s + c.frontline, 0) / champs.length;
  const avgWaveclear = champs.reduce((s, c) => s + c.waveclear, 0) / champs.length;

  const filledSet = new Set(champs.map((c) => c.role));
  const filledRoles = ROLES.filter((r) => filledSet.has(r));
  const missingRoles = ROLES.filter((r) => !filledSet.has(r));

  return {
    adPct: Math.round((totalAd / dmgTotal) * 100),
    apPct: Math.round((totalAp / dmgTotal) * 100),
    engageScore: Math.min(100, Math.round(avgEngage * 11.5)),
    frontlineScore: Math.min(100, Math.round(avgFrontline * 11.5)),
    waveclearScore: Math.min(100, Math.round(avgWaveclear * 11.5)),
    filledRoles,
    missingRoles,
  };
}

function scoreSideStrength(picks: string[], enemyPicks: string[], comp: CompProfile): number {
  const champs = picks.map((id) => CHAMPION_MAP[id]).filter(Boolean);
  if (champs.length === 0) return 50;

  let score = 50;
  for (const c of champs) {
    score += c.tier === "S" ? 3.2 : c.tier === "A" ? 2.1 : 1.0;
    for (const enemyId of enemyPicks) {
      if (c.counters.includes(enemyId)) score += 1.9;
    }
  }
  // Synergy overlap bonus
  for (let i = 0; i < champs.length; i++) {
    for (let j = i + 1; j < champs.length; j++) {
      const overlap = champs[i].synergyTags.filter((t) => champs[j].synergyTags.includes(t)).length;
      score += overlap * 0.9;
    }
  }
  // Balanced damage split reward once 2+ picks exist
  if (champs.length >= 2) {
    const balance = 1 - Math.abs(comp.adPct - 50) / 50;
    score += balance * 4.5;
    if (comp.engageScore >= 60) score += 2.2;
    if (comp.frontlineScore >= 55) score += 1.8;
  }
  return score;
}

export function evaluateDraftState(board: CurrentDraftBoard): DraftEvaluation {
  const blueComp = computeCompProfile(board.bluePicks);
  const redComp = computeCompProfile(board.redPicks);
  const pinchMetrics = analyzeRolePinches(board);

  const blueStrength = scoreSideStrength(board.bluePicks, board.redPicks, blueComp);
  const redStrength = scoreSideStrength(board.redPicks, board.bluePicks, redComp);
  const diff = (blueStrength - redStrength) * 0.85;
  const blueWinPct = Number(Math.max(32, Math.min(68, 50 + diff)).toFixed(1));
  const delta = Number((blueWinPct - 50).toFixed(1));

  const winDeltaLabel =
    delta > 0.2
      ? `+${delta}% ${board.blueTeam} Edge`
      : delta < -0.2
      ? `+${Math.abs(delta).toFixed(1)}% ${board.redTeam} Edge`
      : "Even Draft Equilibrium";

  const sortedPinch = [...pinchMetrics].sort((a, b) => {
    const sevOrder = { CRITICAL: 0, ELEVATED: 1, STABLE: 2 };
    if (sevOrder[a.severity] !== sevOrder[b.severity]) {
      return sevOrder[a.severity] - sevOrder[b.severity];
    }
    return b.depletionPct - a.depletionPct;
  });

  return {
    blueComp,
    redComp,
    blueWinPct,
    winDeltaLabel,
    pinchMetrics,
    mostPressuredRole: sortedPinch[0],
  };
}

export function getTacticalRecommendations(
  board: CurrentDraftBoard,
  limit = 5,
  catalog: ChampionProfile[] = CHAMPION_PROFILES
): TacticalRecommendation[] {
  if (board.turnIndex >= DRAFT_SEQUENCE.length) return [];

  const turn = DRAFT_SEQUENCE[board.turnIndex];
  const { allUnavailable } = getUnavailableMap(board);
  const available = catalog.filter((c) => !allUnavailable.has(c.id));
  const evalState = evaluateDraftState(board);
  const pinchByRole = Object.fromEntries(evalState.pinchMetrics.map((m) => [m.role, m])) as Record<
    Role,
    RolePinchMetric
  >;

  const alliedPicks = turn.side === "BLUE" ? board.bluePicks : board.redPicks;
  const enemyPicks = turn.side === "BLUE" ? board.redPicks : board.bluePicks;
  const alliedComp = turn.side === "BLUE" ? evalState.blueComp : evalState.redComp;
  const alliedMissingRoles = new Set(alliedComp.missingRoles);
  const enemyChamps = enemyPicks.map((id) => CHAMPION_MAP[id]).filter(Boolean);
  const enemyMissingRoles = new Set(
    (turn.side === "BLUE" ? evalState.redComp : evalState.blueComp).missingRoles
  );

  const scored = available.map((champ): TacticalRecommendation => {
    const rolePinch = pinchByRole[champ.role];
    const reasons: string[] = [];
    const tags: string[] = [];

    let score = champ.tier === "S" ? 42 : champ.tier === "A" ? 31 : 18;

    if (turn.action === "BAN") {
      // Ban value maximizes choking depleted roles opponents still need!
      if (enemyMissingRoles.has(champ.role)) {
        score += 14;
        tags.push(`${champ.role} Open`);
      }
      if (rolePinch.severity === "CRITICAL") {
        score += 24;
        reasons.push(`Critical ${champ.role} Fearless pinch (${rolePinch.remainingTotal} viable left)`);
        tags.push("Pinch Ban");
      } else if (rolePinch.severity === "ELEVATED") {
        score += 15;
        reasons.push(`Compresses ${champ.role} pool down to ${rolePinch.remainingTotal - 1}`);
        tags.push("Choke");
      }

      // Ban counters to our locked picks or high-synergy pairs with enemy
      const threatensUs = alliedPicks.filter((aid) => champ.counters.includes(aid));
      if (threatensUs.length > 0) {
        score += threatensUs.length * 14;
        reasons.push(`Denies counter to ${threatensUs.join(", ")}`);
        tags.push("Protect Comp");
      }
      const enemySynergy = enemyChamps.reduce(
        (acc, ec) => acc + ec.synergyTags.filter((t) => champ.synergyTags.includes(t)).length,
        0
      );
      if (enemySynergy > 0) {
        score += enemySynergy * 7;
        reasons.push("Breaks enemy wombo/engage synergy");
      }
    } else {
      // Pick value prioritizes unfilled role, AP/AD balance, engage/frontline need, synergy, and counters
      if (alliedMissingRoles.has(champ.role)) {
        score += 24;
      } else {
        score -= 22; // Don't double-draft same role unless flex
      }

      if (rolePinch.severity !== "STABLE") {
        score += rolePinch.severity === "CRITICAL" ? 18 : 11;
        reasons.push(`Secures scarce ${champ.role} before ${rolePinch.role} pool dries out`);
        tags.push("Scarce Role");
      }

      const alliedChamps = alliedPicks.map((id) => CHAMPION_MAP[id]).filter(Boolean);
      const synCount = alliedChamps.reduce(
        (acc, ac) => acc + ac.synergyTags.filter((t) => champ.synergyTags.includes(t)).length,
        0
      );
      if (synCount > 0) {
        score += synCount * 8;
        reasons.push(`Synergizes with ${alliedChamps.map((c) => c.name).slice(0, 2).join(" + ")}`);
        tags.push("Synergy");
      }

      const hitsEnemy = enemyPicks.filter((eid) => champ.counters.includes(eid));
      if (hitsEnemy.length > 0) {
        score += hitsEnemy.length * 12;
        reasons.push(`Counter-matchup vs ${hitsEnemy.join(", ")}`);
        tags.push("Counter");
      }

      // Damage split & frontline correction
      if (alliedComp.apPct < 34 && champ.ap >= 7) {
        score += 14;
        reasons.push("Balances heavy-AD draft with Magic DPS");
        tags.push("AP Fix");
      } else if (alliedComp.adPct < 34 && champ.ad >= 7) {
        score += 14;
        reasons.push("Adds physical DPS threat");
        tags.push("AD Fix");
      }
      if (alliedComp.frontlineScore < 50 && champ.frontline >= 7) {
        score += 10;
        reasons.push("Upgrades objective frontline & peel");
        tags.push("Frontline");
      }
    }

    if (reasons.length === 0) {
      reasons.push(champ.coachNote);
    }

    return {
      champ,
      action: turn.action,
      score: Math.round(score),
      winDeltaImpact: Number(((score - 30) * 0.12).toFixed(1)),
      rationale: reasons[0],
      tags: tags.length > 0 ? tags.slice(0, 2) : [champ.tier + "-Tier"],
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
