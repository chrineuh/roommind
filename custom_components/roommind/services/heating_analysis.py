"""Heat demand per room and day, from the room history RoomMind already keeps.

A room's heating power share (MPC, 0–100 %) over time gives its full-load
hours per day: 4 h at 50 % = 2 full-load hours. Together with the degree
hours (room minus outdoor temperature over time) a day becomes comparable
across weather: full-load hours per 100 Kelvin-hours. The panel turns
full-load hours into kWh with the oil the boiler used that day.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import UTC, datetime

from homeassistant.util import dt as dt_util

from ..utils.history_store import HistoryStore

MAX_STEP_S = 3600  # a longer gap between rows is missing data, not an hour of heating


def _num(value: object) -> float | None:
    try:
        f = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    return f if f == f else None  # NaN


def _rows(store: HistoryStore, area_id: str, start: float, end: float) -> list[dict]:
    """History rows, with the finer detail rows where those exist (last 48 h)."""
    detail = store.read_detail(area_id, None, start, end)
    first_detail = min((_num(r.get("timestamp")) or end for r in detail), default=end)
    history = [
        r for r in store.read_history(area_id, None, start, end) if (_num(r.get("timestamp")) or 0) < first_detail
    ]
    rows = [*history, *detail]
    rows.sort(key=lambda r: _num(r.get("timestamp")) or 0)
    return rows


def room_heat_days(store: HistoryStore, area_id: str, start: float, end: float) -> list[dict]:
    """Per local day: full-load heating hours, degree hours (room above outdoor) and mean outdoor temperature."""
    rows = _rows(store, area_id, start, end)
    days: dict[str, dict[str, float]] = defaultdict(
        lambda: {"load_h": 0.0, "degree_h": 0.0, "out_sum": 0.0, "out_n": 0}
    )
    for row, nxt in zip(rows, rows[1:], strict=False):
        ts, ts_next = _num(row.get("timestamp")), _num(nxt.get("timestamp"))
        if ts is None or ts_next is None or ts_next <= ts:
            continue
        hours = min(ts_next - ts, MAX_STEP_S) / 3600
        day = dt_util.as_local(datetime.fromtimestamp(ts, tz=UTC)).date().isoformat()
        d = days[day]
        power = _num(row.get("heating_power"))
        if power is not None and power > 0:
            d["load_h"] += power / 100 * hours
        room, outdoor = _num(row.get("room_temp")), _num(row.get("outdoor_temp"))
        if room is not None and outdoor is not None:
            d["degree_h"] += max(0.0, room - outdoor) * hours
        if outdoor is not None:
            d["out_sum"] += outdoor
            d["out_n"] += 1
    return [
        {
            "day": day,
            "load_h": round(d["load_h"], 2),
            "degree_h": round(d["degree_h"], 1),
            "outdoor_avg": round(d["out_sum"] / d["out_n"], 1) if d["out_n"] else None,
        }
        for day, d in sorted(days.items())
    ]
