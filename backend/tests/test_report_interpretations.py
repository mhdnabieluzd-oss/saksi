"""Reporter interpretations are inferences only: no restated verified facts, no Verified/Unverified labels."""

from __future__ import annotations

from saksi.agents.reporter import clean_interpretations


def test_drops_interpretations_that_restate_verified_findings() -> None:
    values = ["Verified: the Q4 shipment schedule was archived with 7z.",
              "VERIFIED that the session reached 198.51.100.77.",
              "Whether the transfer is still active is unknown."]
    assert clean_interpretations(values) == ["Whether the transfer is still active is unknown."]


def test_strips_unverified_and_malay_labels() -> None:
    values = ["Unverified: a second host may have been touched.",
              "Belum disahkan: kemungkinan akaun lain terlibat.",
              "unverified: the dump contents are not visible."]
    assert clean_interpretations(values) == [
        "a second host may have been touched.",
        "kemungkinan akaun lain terlibat.",
        "the dump contents are not visible.",
    ]


def test_keeps_plain_inferences_and_drops_empty_values() -> None:
    assert clean_interpretations(["  ", "Intent appears to be data theft."]) == ["Intent appears to be data theft."]


def test_story_timeline_backfills_when_llm_returns_empty_timeline() -> None:
    from saksi.agents.reporter import _story_timeline
    from saksi.models import Event, Finding, Story, StoryStep

    ev = Event(
        id="EV-00001", ts="2026-11-03T01:10:00Z", source="web", source_file="web.log",
        event_type="http_request", severity="high", message="SQLi attempt", raw="raw", sha256="a" * 64,
    )
    finding = Finding(
        id="F-001", title="SQL injection on portal", summary="SQLi observed",
        tactic="Initial Access", technique_id="T1190", technique_name="Exploit Public-Facing Application",
        evidence_ids=["EV-00001"], first_seen="2026-11-03T01:10:00Z", status="verified",
    )
    story = Story(
        case_id="CASE-TEST", severity="high", summary="Intrusion",
        steps=[StoryStep(order=1, ts="2026-11-03T01:10:00Z", title="SQL injection on portal",
                         tactic="Initial Access", technique_id="T1190", description="SQLi",
                         finding_id="F-001", event_ids=["EV-00001"], node_ids=[], edge_ids=[])],
    )
    rows = _story_timeline(story, [finding], {"EV-00001": ev})
    assert len(rows) == 1
    assert rows[0].ts == "2026-11-03T01:10:00Z"
    assert "T1190" in rows[0].description
    assert rows[0].evidence_ids == ["EV-00001"]

    rows_no_story = _story_timeline(None, [finding], {"EV-00001": ev})
    assert len(rows_no_story) == 1
    assert rows_no_story[0].evidence_ids == ["EV-00001"]
