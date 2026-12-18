import { describe, expect, it } from "vitest";
import { CHAMPION_PROFILES } from "../data/champions";
import { PRO_SERIES_PRESETS, parseGridSeriesPayload } from "../services/gridClient";
import {
  DRAFT_SEQUENCE,
  analyzeRolePinches,
  applyDraftStep,
  createInitialBoard,
  evaluateDraftState,
  getTacticalRecommendations,
} from "./fearlessEngine";

describe("FearlessDraft Tactical Engine", () => {
  it("contains 55 curated pro champions with 11 per role", () => {
    expect(CHAMPION_PROFILES).toHaveLength(55);
    const byRole = CHAMPION_PROFILES.reduce<Record<string, number>>((acc, c) => {
      acc[c.role] = (acc[c.role] ?? 0) + 1;
      return acc;
    }, {});
    expect(byRole).toEqual({ TOP: 11, JGL: 11, MID: 11, ADC: 11, SUP: 11 });
  });

  it("locks 30 unique champions in Cloud9 vs Team Liquid Bo5 Game 4", () => {
    const g4 = PRO_SERIES_PRESETS.find((p) => p.id === "c9-tl-g4");
    expect(g4).toBeDefined();
    const board = createInitialBoard(g4!);
    expect(board.targetGameNumber).toBe(4);
    expect(board.fearlessLocked).toHaveLength(30);
  });

  it("locks 40 unique champions in Cloud9 vs FlyQuest Bo5 Game 5", () => {
    const g5 = PRO_SERIES_PRESETS.find((p) => p.id === "c9-fly-g5");
    expect(g5).toBeDefined();
    const board = createInitialBoard(g5!);
    expect(board.targetGameNumber).toBe(5);
    expect(board.fearlessLocked).toHaveLength(40);
  });

  it("rejects drafting a champion already locked from Games 1-3", () => {
    const board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    expect(() => applyDraftStep(board, "Skarner")).toThrow(/Fearless Draft/i);
    expect(() => applyDraftStep(board, "Azir")).toThrow(/Fearless Draft/i);
  });

  it("detects CRITICAL Role-Pinch in Jungle and ADC during Game 4", () => {
    const board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    const pinches = Object.fromEntries(analyzeRolePinches(board).map((p) => [p.role, p]));
    expect(pinches.JGL.remainingSTier).toBe(0);
    expect(pinches.JGL.severity).toBe("CRITICAL");
    expect(pinches.ADC.remainingSTier).toBe(0);
    expect(pinches.ADC.severity).toBe("CRITICAL");
  });

  it("progresses cleanly through Blue Ban -> Red Ban -> Blue Pick and updates Win-Delta", () => {
    let board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    const step1 = getTacticalRecommendations(board, 3);
    expect(step1).toHaveLength(3);
    expect(step1[0].action).toBe("BAN");

    // Advance 6 bans
    const sixBans = ["MonkeyKing", "LeeSin", "Nocturne", "Poppy", "Zeri", "Xayah"];
    for (const champ of sixBans) {
      board = applyDraftStep(board, champ);
    }
    expect(board.turnIndex).toBe(6);
    expect(DRAFT_SEQUENCE[board.turnIndex].action).toBe("PICK");
    expect(DRAFT_SEQUENCE[board.turnIndex].side).toBe("BLUE");

    // Pick first champion for Cloud9 (Blue)
    const pickRec = getTacticalRecommendations(board, 5);
    expect(pickRec[0].action).toBe("PICK");
    board = applyDraftStep(board, pickRec[0].champ.id);
    const ev = evaluateDraftState(board);
    expect(ev.blueComp.filledRoles.length).toBeGreaterThanOrEqual(1);
    expect(ev.blueWinPct).toBeGreaterThan(50);
  });

  it("parses GRID GraphQL seriesState payload accurately", () => {
    const sample = {
      data: {
        seriesState: {
          id: "grid-verify-1",
          title: { name: "LCS Finals" },
          teams: [{ name: "Cloud9" }, { name: "NRG" }],
          games: [
            {
              sequenceNumber: 1,
              finished: true,
              teams: [
                {
                  name: "Cloud9",
                  side: "blue",
                  won: true,
                  players: ["KSante", "Skarner", "Azir", "Varus", "Rell"].map((id) => ({
                    character: { id, name: id },
                  })),
                },
                {
                  name: "NRG",
                  side: "red",
                  won: false,
                  players: ["Rumble", "Vi", "Orianna", "Kalista", "Renata"].map((id) => ({
                    character: { id, name: id },
                  })),
                },
              ],
            },
          ],
        },
      },
    };
    const parsed = parseGridSeriesPayload(sample);
    expect(parsed.targetGameNumber).toBe(2);
    expect(parsed.completedGames).toHaveLength(1);
    expect(parsed.completedGames[0].winnerSide).toBe("BLUE");
  });
});
