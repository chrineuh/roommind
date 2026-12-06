"""Tests for the flow temperature analysis."""

import pytest

from custom_components.roommind.managers.flow_analyzer import (
    MIN_CURVE_SAMPLES,
    SAMPLE_INTERVAL_S,
    FlowAnalyzer,
    fit_curve,
    recommended_flow,
)


def test_valves_barely_open_means_water_too_hot():
    # Most demanding room at 30 %: 70 °C flow is far more than needed
    rec = recommended_flow(70.0, 21.0, 0.3)
    assert rec is not None and rec < 50


def test_valves_at_target_share_keep_the_flow():
    assert recommended_flow(55.0, 21.0, 0.85) == pytest.approx(55.0, abs=0.1)


def test_saturated_valves_ask_for_hotter_water():
    rec = recommended_flow(45.0, 21.0, 1.0)
    assert rec is not None and rec > 45


def test_no_recommendation_without_real_demand_or_cold_water():
    assert recommended_flow(60.0, 21.0, 0.02) is None
    assert recommended_flow(20.0, 21.0, 0.8) is None


def test_recommendation_is_clamped():
    assert recommended_flow(90.0, 21.0, 1.0) == 85.0
    assert recommended_flow(26.0, 21.0, 0.1) == 25.0


def test_curve_fits_colder_outside_hotter_water():
    samples = [[i, out, 60.0, 30.0 + (20 - out) * 1.2] for i, out in enumerate(range(-10, 15))]
    curve = fit_curve(samples)
    assert curve is not None
    assert curve.slope == pytest.approx(1.2, abs=0.01)
    assert curve.at(0) == pytest.approx(54.0, abs=0.1)
    assert curve.at(-10) > curve.at(10)


def test_curve_needs_samples_and_is_flat_without_outdoor_spread():
    assert fit_curve([[0, 5.0, 60.0, 50.0]] * (MIN_CURVE_SAMPLES - 1)) is None
    flat = fit_curve([[i, 5.0, 60.0, 48.0 + (i % 3)] for i in range(MIN_CURVE_SAMPLES)])
    assert flat is not None and flat.slope == 0.0
    assert flat.at(-10) == flat.at(10)


def test_curve_never_slopes_the_wrong_way():
    samples = [[i, out, 60.0, 40.0 + out] for i, out in enumerate(range(-10, 15))]
    assert fit_curve(samples).slope == 0.0


def test_analyzer_samples_only_while_delivering_and_spaced():
    fa = FlowAnalyzer()
    assert fa.observe("g", 0, 65.0, 2.0, 21.0, 0.4, delivering=False) is None
    assert fa.samples("g") == []
    rec = fa.observe("g", 0, 65.0, 2.0, 21.0, 0.4, delivering=True)
    assert rec is not None
    fa.observe("g", 60, 65.0, 2.0, 21.0, 0.4, delivering=True)
    assert len(fa.samples("g")) == 1  # within the sample interval
    fa.observe("g", SAMPLE_INTERVAL_S, 65.0, 2.0, 21.0, 0.4, delivering=True)
    assert len(fa.samples("g")) == 2
    status = fa.status("g")
    assert status["flow_temp"] == 65.0
    assert status["flow_recommended"] == rec
    assert status["flow_curve"] is None  # too few samples


def test_analyzer_persists_and_prunes():
    fa = FlowAnalyzer()
    for i in range(MIN_CURVE_SAMPLES):
        fa.observe("g", i * SAMPLE_INTERVAL_S, 60.0, float(i % 10 - 5), 21.0, 0.5, delivering=True)
    assert fa.dirty
    fb = FlowAnalyzer()
    fb.load_state(fa.get_state())
    assert len(fb.samples("g")) == MIN_CURVE_SAMPLES
    assert fb.status("g")["flow_curve"] is not None
    fb.prune(set())
    assert fb.samples("g") == []
