"""Tests for the heat demand per room and day."""

from datetime import datetime, timedelta

from homeassistant.util import dt as dt_util

from custom_components.roommind.services.heating_analysis import room_heat_days


def _in_range(rows, start, end):
    out = []
    for r in rows:
        try:
            if start <= float(r["timestamp"]) <= end:
                out.append(r)
        except (KeyError, ValueError):
            out.append(r)  # a corrupt row the reader passes through
    return out


class _Store:
    def __init__(self, history, detail=()):
        self._history, self._detail = list(history), list(detail)

    def read_history(self, area_id, max_age, start, end):
        return _in_range(self._history, start, end)

    def read_detail(self, area_id, max_age, start, end):
        return _in_range(self._detail, start, end)


def _row(ts, power, room=21.0, outdoor=1.0):
    return {"timestamp": str(ts), "heating_power": str(power), "room_temp": str(room), "outdoor_temp": str(outdoor)}


def test_full_load_hours_and_degree_hours_per_day():
    day = dt_util.start_of_local_day(dt_util.now()) - timedelta(days=2)
    t0 = (day + timedelta(hours=6)).timestamp()
    # 4 h at 50 % → 2 full-load hours; 20 K above outdoor for 4 h → 80 Kelvin-hours
    rows = [_row(t0 + h * 1800, 50) for h in range(9)]
    days = room_heat_days(_Store(rows), "lr", t0 - 1, t0 + 5 * 3600)
    assert len(days) == 1
    assert days[0]["load_h"] == 2.0
    assert days[0]["degree_h"] == 80.0
    assert days[0]["outdoor_avg"] == 1.0
    assert (
        days[0]["day"]
        == datetime.fromtimestamp(t0, tz=dt_util.UTC).astimezone(dt_util.DEFAULT_TIME_ZONE).date().isoformat()
    )


def test_gaps_are_capped_and_detail_replaces_history():
    t0 = dt_util.now().timestamp() - 20 * 3600
    history = [_row(t0, 100), _row(t0 + 10 * 3600, 100), _row(t0 + 11 * 3600, 0)]
    detail = [_row(t0 + 10 * 3600, 0), _row(t0 + 10.5 * 3600, 0)]
    days = room_heat_days(_Store(history, detail), "lr", t0 - 1, t0 + 12 * 3600)
    total = sum(d["load_h"] for d in days)
    # The 10 h gap counts as at most one hour; the detail rows (0 %) replace the later history
    assert total == 1.0


def test_missing_values_are_skipped():
    t0 = dt_util.now().timestamp() - 3 * 3600
    rows = [
        {"timestamp": str(t0), "heating_power": "", "room_temp": "", "outdoor_temp": ""},
        {"timestamp": "bad"},
        _row(t0 + 3600, 0),
    ]
    days = room_heat_days(_Store(rows), "lr", t0 - 1, t0 + 7200)
    assert all(d["load_h"] == 0 for d in days)
