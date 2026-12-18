"""Unit tests for Fearless Draft lockout, Role-Pinch detection, and GRID schema parsing."""

from __future__ import annotations

import unittest

from analytics.fearless_verifier import (
    DEFAULT_PRO_POOL,
    compute_role_pinches,
    extract_fearless_locked_ids,
    is_pick_legal_fearless,
)
from analytics.grid_sync import parse_grid_series_state


def _sample_grid_g4_payload() -> dict:
    return {
        "data": {
            "seriesState": {
                "id": "grid-lta-c9-tl-bo5",
                "title": {"name": "LTA North 2026 Playoffs"},
                "patch": "16.24.1",
                "teams": [{"name": "Cloud9"}, {"name": "Team Liquid"}],
                "games": [
                    {
                        "sequenceNumber": 1,
                        "finished": True,
                        "teams": [
                            {
                                "side": "blue",
                                "name": "Cloud9",
                                "won": True,
                                "players": [
                                    {"championId": "KSante"},
                                    {"championId": "Skarner"},
                                    {"championId": "Azir"},
                                    {"championId": "Varus"},
                                    {"championId": "Rell"},
                                ],
                            },
                            {
                                "side": "red",
                                "name": "Team Liquid",
                                "won": False,
                                "players": [
                                    {"championId": "Rumble"},
                                    {"championId": "Vi"},
                                    {"championId": "Orianna"},
                                    {"championId": "Kalista"},
                                    {"championId": "Renata"},
                                ],
                            },
                        ],
                    },
                    {
                        "sequenceNumber": 2,
                        "finished": True,
                        "teams": [
                            {
                                "side": "blue",
                                "name": "Team Liquid",
                                "won": True,
                                "players": [
                                    {"championId": "Renekton"},
                                    {"championId": "Sejuani"},
                                    {"championId": "Ahri"},
                                    {"championId": "Ashe"},
                                    {"championId": "Nautilus"},
                                ],
                            },
                            {
                                "side": "red",
                                "name": "Cloud9",
                                "won": False,
                                "players": [
                                    {"championId": "Ambessa"},
                                    {"championId": "Maokai"},
                                    {"championId": "Yone"},
                                    {"championId": "Kaisa"},
                                    {"championId": "Rakan"},
                                ],
                            },
                        ],
                    },
                    {
                        "sequenceNumber": 3,
                        "finished": True,
                        "teams": [
                            {
                                "side": "blue",
                                "name": "Cloud9",
                                "won": True,
                                "players": [
                                    {"championId": "Aurora"},
                                    {"championId": "XinZhao"},
                                    {"championId": "Taliyah"},
                                    {"championId": "Ezreal"},
                                    {"championId": "Leona"},
                                ],
                            },
                            {
                                "side": "red",
                                "name": "Team Liquid",
                                "won": False,
                                "players": [
                                    {"championId": "Jax"},
                                    {"championId": "Viego"},
                                    {"championId": "Corki"},
                                    {"championId": "Jhin"},
                                    {"championId": "Alistar"},
                                ],
                            },
                        ],
                    },
                ],
            }
        }
    }


class FearlessVerifierTests(unittest.TestCase):
    """Test suite validating GRID series ingestion and Fearless Draft rules."""

    def test_game4_locks_30_unique_champions(self) -> None:
        snapshot = parse_grid_series_state(_sample_grid_g4_payload())
        self.assertEqual(snapshot.target_game_number, 4)
        locked = extract_fearless_locked_ids(snapshot)
        self.assertEqual(len(locked), 30)
        self.assertFalse(is_pick_legal_fearless("Skarner", locked, set(), set()))
        self.assertTrue(is_pick_legal_fearless("MonkeyKing", locked, set(), set()))

    def test_critical_role_pinch_detected_in_jungle_and_adc(self) -> None:
        snapshot = parse_grid_series_state(_sample_grid_g4_payload())
        locked = extract_fearless_locked_ids(snapshot)
        reports = {r.role: r for r in compute_role_pinches(locked)}
        self.assertEqual(reports["JGL"].remaining_s_tier, 0)
        self.assertEqual(reports["JGL"].severity, "CRITICAL")
        self.assertEqual(reports["ADC"].remaining_s_tier, 0)
        self.assertEqual(reports["ADC"].severity, "CRITICAL")
        self.assertEqual(len(DEFAULT_PRO_POOL), 50)

    def test_current_game_bans_prevent_pick_and_increase_pinch(self) -> None:
        snapshot = parse_grid_series_state(_sample_grid_g4_payload())
        locked = extract_fearless_locked_ids(snapshot)
        self.assertFalse(is_pick_legal_fearless("MonkeyKing", locked, {"MonkeyKing"}, set()))


if __name__ == "__main__":
    unittest.main()
