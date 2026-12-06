"""Which flow temperature the rooms actually need.

While the boiler delivers heat, every room that heats reports how much of
its full heating power its controller asks for (the MPC power share). A
radiator gives off heat roughly with (water - room)^1.3. If even the room
that needs the most only asks for 40 %, the water is hotter than necessary:
the same heat would come from a lower flow temperature with the valves
further open. That flow is

    T_rec = T_room + (T_flow - T_room) * (p_max / P_TARGET) ** (1 / N)

with p_max the largest power share of the heating rooms and P_TARGET the
share the room should run at (85 %, some headroom). Samples are collected
while the boiler runs; a straight heating curve (recommended flow over the
outdoor temperature) is fitted to them, so the recommendation does not jump
with one room and shows what to set on the boiler's own heating curve.
"""

from __future__ import annotations

from dataclasses import dataclass, field

RADIATOR_EXPONENT = 1.3
TARGET_SHARE = 0.85  # power share the most demanding room should run at
MIN_SHARE = 0.05  # below this a room is not really heating; no recommendation from it
SAMPLE_INTERVAL_S = 10 * 60
MAX_SAMPLES = 3000  # ~3 weeks at one sample per 10 minutes of heating
MIN_FLOW = 25.0
MAX_FLOW = 85.0
MIN_CURVE_SAMPLES = 20
MIN_OUTDOOR_SPREAD = 3.0  # K of outdoor range before the curve gets a slope
CURVE_REFERENCE = 20.0  # heating curves start at 20 °C outdoor


def recommended_flow(flow: float, room_target: float, max_share: float) -> float | None:
    """Flow temperature that lets the most demanding room run at TARGET_SHARE, None without real demand."""
    if max_share < MIN_SHARE or flow <= room_target:
        return None
    ratio = min(1.6, max(0.25, max_share / TARGET_SHARE))
    rec = float(room_target + (flow - room_target) * ratio ** (1 / RADIATOR_EXPONENT))
    return round(min(MAX_FLOW, max(MIN_FLOW, rec)), 1)


@dataclass
class HeatingCurve:
    """rec = base + slope * (CURVE_REFERENCE - outdoor)."""

    base: float
    slope: float
    samples: int

    def at(self, outdoor: float) -> float:
        return round(min(MAX_FLOW, max(MIN_FLOW, self.base + self.slope * (CURVE_REFERENCE - outdoor))), 1)


def fit_curve(samples: list[list[float | None]]) -> HeatingCurve | None:
    """Least-squares line through (outdoor, recommended) samples; flat when outdoor barely varied."""
    pts = [(float(s[1]), float(s[3])) for s in samples if len(s) >= 4 and s[1] is not None and s[3] is not None]
    if len(pts) < MIN_CURVE_SAMPLES:
        return None
    xs = [CURVE_REFERENCE - o for o, _ in pts]
    ys = [r for _, r in pts]
    n = len(pts)
    mx, my = sum(xs) / n, sum(ys) / n
    if max(xs) - min(xs) < MIN_OUTDOOR_SPREAD:
        return HeatingCurve(base=my, slope=0.0, samples=n)
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True))
    slope = max(0.0, sxy / sxx)  # colder outside never needs cooler water
    return HeatingCurve(base=my - slope * mx, slope=slope, samples=n)


@dataclass
class _GroupFlow:
    samples: list[list[float | None]] = field(default_factory=list)  # [ts, outdoor, flow, recommended]
    last_sample: float = float("-inf")
    current_flow: float | None = None
    current_rec: float | None = None


class FlowAnalyzer:
    """Collect flow samples per boiler group and fit its heating curve."""

    def __init__(self) -> None:
        self._groups: dict[str, _GroupFlow] = {}
        self.dirty = False

    def load_state(self, data: dict) -> None:
        for gid, samples in (data or {}).items():
            self._groups[gid] = _GroupFlow(samples=[list(s) for s in samples][-MAX_SAMPLES:])

    def get_state(self) -> dict:
        return {gid: g.samples for gid, g in self._groups.items() if g.samples}

    def prune(self, group_ids: set[str]) -> None:
        for gid in list(self._groups):
            if gid not in group_ids:
                del self._groups[gid]
                self.dirty = True

    def observe(
        self,
        group_id: str,
        now: float,
        flow: float | None,
        outdoor: float | None,
        room_target: float | None,
        max_share: float,
        delivering: bool,
    ) -> float | None:
        """Feed one cycle; returns the recommendation of this cycle (None when not delivering)."""
        g = self._groups.setdefault(group_id, _GroupFlow())
        g.current_flow = flow
        g.current_rec = None
        if not delivering or flow is None or room_target is None:
            return None
        rec = recommended_flow(flow, room_target, max_share)
        g.current_rec = rec
        if rec is not None and now - g.last_sample >= SAMPLE_INTERVAL_S:
            g.samples.append([round(now), outdoor if outdoor is None else round(outdoor, 1), round(flow, 1), rec])
            g.samples = g.samples[-MAX_SAMPLES:]
            g.last_sample = now
            self.dirty = True
        return rec

    def status(self, group_id: str) -> dict:
        g = self._groups.get(group_id)
        if g is None:
            return {}
        curve = fit_curve(g.samples)
        return {
            "flow_temp": round(g.current_flow, 1) if g.current_flow is not None else None,
            "flow_recommended": g.current_rec,
            "flow_samples": len(g.samples),
            "flow_curve": (
                {"at_m10": curve.at(-10), "at_0": curve.at(0), "at_10": curve.at(10), "slope": round(curve.slope, 2)}
                if curve
                else None
            ),
        }

    def samples(self, group_id: str) -> list[list[float | None]]:
        g = self._groups.get(group_id)
        return list(g.samples) if g else []

    def reset(self, group_id: str) -> None:
        if self._groups.pop(group_id, None) is not None:
            self.dirty = True
