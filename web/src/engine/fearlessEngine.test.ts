import { describe, expect, it } from "vitest";
import { CHAMPION_PROFILES } from "../data/champions";
import { PRO_SERIES_PRESETS, parseGridSeriesPayload } from "../services/gridClient";
import {
  DRAFT_SEQUENCE,
  analyzeRolePinches,
  applyDraftStep,
  computeCompProfile,
  createInitialBoard,
  evaluateDraftState,
  getTacticalRecommendations,
} from "./fearlessEngine";

describe("FearlessDraft Tactical Engine", () => {
  it("contains 75 curated pro champions with 15 per role", () => {
    expect(CHAMPION_PROFILES).toHaveLength(75);
    const byRole = CHAMPION_PROFILES.reduce<Record<string, number>>((acc, c) => {
      acc[c.role] = (acc[c.role] ?? 0) + 1;
      return acc;
    }, {});
    expect(byRole).toEqual({ TOP: 15, JGL: 15, MID: 15, ADC: 15, SUP: 15 });
  });

  it("defaults to Cloud9 vs FlyQuest Bo5 Game 5 with 40 locked champions", () => {
    const g5 = PRO_SERIES_PRESETS[0];
    expect(g5.id).toBe("c9-fly-g5");
    const board = createInitialBoard(g5);
    expect(board.targetGameNumber).toBe(5);
    expect(board.fearlessLocked).toHaveLength(40);
  });

  it("locks 30 unique champions in Cloud9 vs Team Liquid Bo5 Game 4", () => {
    const g4 = PRO_SERIES_PRESETS.find((p) => p.id === "c9-tl-g4");
    expect(g4).toBeDefined();
    const board = createInitialBoard(g4!);
    expect(board.targetGameNumber).toBe(4);
    expect(board.fearlessLocked).toHaveLength(30);
  });

  it("rejects drafting a champion already locked from Games 1-4", () => {
    const board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    expect(() => applyDraftStep(board, "Skarner")).toThrow(/Fearless Draft/i);
    expect(() => applyDraftStep(board, "Azir")).toThrow(/Fearless Draft/i);
    expect(() => applyDraftStep(board, "MonkeyKing")).toThrow(/Fearless Draft/i);
  });

  it("detects CRITICAL Role-Pinch in Jungle and ADC during Game 5", () => {
    const board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    const pinches = Object.fromEntries(analyzeRolePinches(board).map((p) => [p.role, p]));
    expect(pinches.JGL.remainingSTier).toBe(0);
    expect(pinches.JGL.severity).toBe("CRITICAL");
    expect(pinches.ADC.remainingSTier).toBe(0);
    expect(pinches.ADC.severity).toBe("CRITICAL");
  });

  it("completes a full 20-turn Game 5 draft into 5 Blue + 5 Red picks with 100% damage split", () => {
    let board = createInitialBoard(PRO_SERIES_PRESETS[0]);
    for (let step = 0; step < DRAFT_SEQUENCE.length; step++) {
      const rec = getTacticalRecommendations(board, 1);
      expect(rec).toHaveLength(1);
      board = applyDraftStep(board, rec[0].champ.id);
    }
    expect(board.turnIndex).toBe(20);
    expect(board.blueBans).toHaveLength(5);
    expect(board.redBans).toHaveLength(5);
    expect(board.bluePicks).toHaveLength(5);
    expect(board.redPicks).toHaveLength(5);

    const ev = evaluateDraftState(board);
    expect(ev.blueComp.adPct + ev.blueComp.apPct + ev.blueComp.truePct).toBe(100);
    expect(ev.redComp.adPct + ev.redComp.apPct + ev.redComp.truePct).toBe(100);
    expect(ev.blueWinPct).not.toBe(50);

    const sampleComp = computeCompProfile(board.bluePicks);
    expect(sampleComp.frontlineScore).toBeGreaterThan(0);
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
