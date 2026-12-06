/**
 * rs-heating-insights – flow temperature (actual vs. what the rooms need) and heat
 * demand per room, for one boiler group of the heating tab.
 *
 * Data: roommind/heating/analysis (flow samples, per-room full-load hours per day)
 * plus the HA history of the flow sensor and the oil meter / burner the tab
 * already reads. kWh are an estimate: oil used that day × 10 kWh/L × 90 %,
 * shared out by each room's full-load hours.
 */
import { LitElement, html, css, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, CompressorGroup, CompressorReleaseStatus } from "../../types";
import { localize } from "../../utils/localize";
import { numericSeries, type HistoryPoint } from "../../utils/heating-history";
import {
  localDay,
  oilPerDay,
  roomEnergy,
  summarize,
  type RoomHeatRooms,
} from "../../utils/heating-energy";

interface AnalysisResult {
  flow_samples: [number, number | null, number, number][];
  rooms: RoomHeatRooms[];
}

const ROOM_COLORS = [
  "#ff7043",
  "#42a5f5",
  "#66bb6a",
  "#ab47bc",
  "#ffca28",
  "#26c6da",
  "#ec407a",
  "#8d6e63",
  "#78909c",
  "#d4e157",
];

@customElement("rs-heating-insights")
export class RsHeatingInsights extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public group!: CompressorGroup;
  @property({ attribute: false }) public status?: CompressorReleaseStatus;
  /** HA history the heating tab already loaded (flow/boiler, oil meter, burner). */
  @property({ attribute: false }) public history: Record<string, HistoryPoint[]> = {};
  @property({ type: Number }) public rangeStart = 0;
  @property({ type: Number }) public rangeEnd = 0;

  @state() private _data: AnalysisResult | null = null;
  @state() private _error = "";
  private _loadedFor = "";

  protected updated(): void {
    const key = `${this.group?.id}|${Math.floor(this.rangeEnd / 600_000)}`;
    if (this.group && key !== this._loadedFor) {
      this._loadedFor = key;
      void this._load();
    }
  }

  private async _load() {
    try {
      this._data = await this.hass.callWS<AnalysisResult>({
        type: "roommind/heating/analysis",
        group_id: this.group.id,
        days: 30,
      });
      this._error = "";
    } catch (err) {
      this._error =
        err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err);
    }
  }

  render() {
    if (!this.hass || !this.group) return nothing;
    const l = this.hass.language;
    return html`
      <ha-card>
        <div class="card-header">
          <ha-icon icon="mdi:thermometer-water"></ha-icon>
          <span class="card-title">${localize("heating.flow_title", l)}</span>
        </div>
        <div class="card-body">${this._renderFlow()}</div>
      </ha-card>
      <ha-card>
        <div class="card-header">
          <ha-icon icon="mdi:radiator"></ha-icon>
          <span class="card-title">${localize("heating.rooms_title", l)}</span>
        </div>
        <div class="card-body">${this._renderRooms()}</div>
      </ha-card>
    `;
  }

  private _renderFlow() {
    const l = this.hass.language;
    const g = this.group;
    const st = this.status;
    const sensor = g.flow_temp_sensor || g.boiler_temp_sensor;
    if (!sensor) return html`<div class="hint">${localize("heating.flow_no_sensor", l)}</div>`;
    const fmt = (v: number | null | undefined) => (v == null ? "–" : `${v.toFixed(0)} °C`);
    const curve = st?.flow_curve;
    const actual = numericSeries(this.history[sensor] ?? []);
    const samples = (this._data?.flow_samples ?? []).filter(
      (s) => s[0] * 1000 >= this.rangeStart && s[0] * 1000 <= this.rangeEnd,
    );
    const diff =
      st?.flow_temp != null && st?.flow_recommended != null
        ? st.flow_temp - st.flow_recommended
        : null;
    const series = [
      {
        id: "flow_actual",
        type: "line",
        name: localize("heating.flow_actual", l),
        color: "rgb(255, 87, 34)",
        data: actual,
        showSymbol: false,
        step: "end",
      },
      {
        id: "flow_needed",
        type: "line",
        name: localize("heating.flow_needed", l),
        color: "rgb(76, 175, 80)",
        data: samples.map((s) => [s[0] * 1000, s[3]]),
        showSymbol: true,
        symbolSize: 4,
        connectNulls: false,
      },
    ];
    const options = {
      xAxis: { type: "time", min: this.rangeStart, max: this.rangeEnd },
      yAxis: { type: "value", name: "°C", scale: true },
      legend: { show: true },
      tooltip: { trigger: "axis" },
      dataZoom: [{ type: "inside", xAxisIndex: 0, filterMode: "none" }],
      grid: { top: 40, left: 40, right: 16, bottom: 30, containLabel: true },
    };
    // Recommended flow over outdoor temperature: samples and the fitted heating curve
    const allSamples = (this._data?.flow_samples ?? []).filter((s) => s[1] != null);
    const curveLine = curve
      ? [
          [-10, curve.at_m10],
          [0, curve.at_0],
          [10, curve.at_10],
        ]
      : [];
    const curveSeries = [
      {
        id: "curve_actual",
        type: "scatter",
        name: localize("heating.flow_actual", l),
        color: "rgba(255, 87, 34, 0.5)",
        symbolSize: 5,
        data: allSamples.map((s) => [s[1], s[2]]),
      },
      {
        id: "curve_needed",
        type: "scatter",
        name: localize("heating.flow_needed", l),
        color: "rgba(76, 175, 80, 0.6)",
        symbolSize: 5,
        data: allSamples.map((s) => [s[1], s[3]]),
      },
      {
        id: "curve_fit",
        type: "line",
        name: localize("heating.flow_curve", l),
        color: "rgb(46, 125, 50)",
        showSymbol: false,
        lineStyle: { width: 3 },
        data: curveLine,
      },
    ];
    const curveOptions = {
      xAxis: { type: "value", name: localize("heating.outdoor_axis", l), min: -15, max: 20 },
      yAxis: { type: "value", name: "°C", scale: true },
      legend: { show: true },
      tooltip: { trigger: "item" },
      grid: { top: 40, left: 40, right: 16, bottom: 30, containLabel: true },
    };
    return html`
      <div class="kpis">
        <div class="kpi">
          <div class="kpi-value">${fmt(st?.flow_temp)}</div>
          <div class="kpi-label">${localize("heating.flow_actual", l)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-value">${fmt(st?.flow_recommended)}</div>
          <div class="kpi-label">${localize("heating.flow_needed_now", l)}</div>
          ${
            diff != null && Math.abs(diff) >= 3
              ? html`<div class="kpi-hint ${diff > 0 ? "warn" : ""}">
                  ${localize(diff > 0 ? "heating.flow_too_hot" : "heating.flow_too_cold", l, {
                    k: Math.abs(diff).toFixed(0),
                  })}
                </div>`
              : nothing
          }
        </div>
        ${
          curve
            ? html`<div class="kpi">
                <div class="kpi-value">${curve.at_m10} / ${curve.at_0} / ${curve.at_10} °C</div>
                <div class="kpi-label">${localize("heating.flow_curve_points", l)}</div>
                <div class="kpi-hint">
                  ${localize("heating.flow_curve_slope", l, { slope: curve.slope.toFixed(2) })}
                </div>
              </div>`
            : html`<div class="kpi">
                <div class="kpi-value">${st?.flow_samples ?? 0}</div>
                <div class="kpi-label">${localize("heating.flow_learning", l)}</div>
              </div>`
        }
      </div>
      <ha-chart-base
        .hass=${this.hass}
        .data=${series}
        .options=${options}
        .height=${"260px"}
        style="height: 260px"
      ></ha-chart-base>
      ${
        allSamples.length
          ? html`<div class="section-label">${localize("heating.flow_curve_title", l)}</div>
              <ha-chart-base
                .hass=${this.hass}
                .data=${curveSeries}
                .options=${curveOptions}
                .height=${"260px"}
                style="height: 260px"
              ></ha-chart-base>`
          : nothing
      }
      <div class="hint">${localize("heating.flow_hint", l)}</div>
    `;
  }

  private _roomName(id: string, name: string) {
    return name || this.hass.areas?.[id]?.name || id;
  }

  private _renderRooms() {
    const l = this.hass.language;
    if (this._error) return html`<div class="hint">${this._error}</div>`;
    if (!this._data) return html`<div class="hint">${localize("panel.loading", l)}</div>`;
    const rooms = this._data.rooms;
    if (rooms.length === 0)
      return html`<div class="hint">${localize("heating.rooms_none", l)}</div>`;
    const g = this.group;
    const start = Date.now() - 30 * 86_400_000;
    const oil = oilPerDay(
      g.oil_sensor ? this.history[g.oil_sensor] : undefined,
      g.burner_entity ? this.history[g.burner_entity] : undefined,
      g.oil_nozzle_lph ?? 0,
      start,
      Date.now(),
    );
    const { unit, byRoom } = roomEnergy(rooms, oil);
    const days = [...new Set(rooms.flatMap((r) => r.days.map((d) => d.day)))].sort();
    const fromDay = localDay(this.rangeStart);
    const shown = days.filter((d) => d >= fromDay);
    const chartDays = shown.length >= 2 ? shown : days.slice(-7);
    const series = rooms.map((r, i) => ({
      id: r.area_id,
      type: "bar",
      stack: "rooms",
      name: this._roomName(r.area_id, r.name),
      color: ROOM_COLORS[i % ROOM_COLORS.length],
      data: chartDays.map((d) => [d, Number((byRoom[r.area_id][d] ?? 0).toFixed(2))]),
    }));
    const unitLabel = localize(unit === "kwh" ? "heating.unit_kwh" : "heating.unit_load_h", l);
    const options = {
      xAxis: { type: "category", data: chartDays },
      yAxis: { type: "value", name: unitLabel },
      legend: { show: true, type: "scroll" },
      tooltip: { trigger: "axis" },
      grid: { top: 40, left: 40, right: 16, bottom: 30, containLabel: true },
    };
    const summary = summarize(rooms, byRoom, localDay(Date.now()));
    const fmt = (v: number | null) => (v == null ? "–" : v.toFixed(unit === "kwh" ? 1 : 2));
    const change = (now: number | null, before: number | null) => {
      if (now == null || before == null || before === 0) return html`<span class="muted">–</span>`;
      const pct = ((now - before) / before) * 100;
      return html`<span class=${pct <= -5 ? "good" : pct >= 5 ? "bad" : "muted"}
        >${pct > 0 ? "+" : ""}${pct.toFixed(0)} %</span
      >`;
    };
    return html`
      <ha-chart-base
        .hass=${this.hass}
        .data=${series}
        .options=${options}
        .height=${"280px"}
        style="height: 280px"
      ></ha-chart-base>
      <div class="table">
        <div class="row head">
          <span>${localize("heating.rooms_room", l)}</span>
          <span>${localize("heating.rooms_per_day", l, { unit: unitLabel })}</span>
          <span>${localize("heating.rooms_change", l)}</span>
          <span>${localize("heating.rooms_weather", l)}</span>
        </div>
        ${summary.map((s) => {
          const r = rooms.find((x) => x.area_id === s.area_id)!;
          return html`<div class="row">
            <span class="name">${this._roomName(r.area_id, r.name)}</span>
            <span>${fmt(s.recent)}</span>
            <span>${change(s.recent, s.previous)}</span>
            <span>${change(s.recentNorm, s.previousNorm)}</span>
          </div>`;
        })}
      </div>
      <div class="hint">
        ${localize(unit === "kwh" ? "heating.rooms_hint_kwh" : "heating.rooms_hint_h", l)}
      </div>
    `;
  }

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    ha-card {
      overflow: hidden;
    }
    .card-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px 20px 8px;
    }
    .card-header ha-icon {
      --mdc-icon-size: 20px;
      opacity: 0.75;
    }
    .card-title {
      flex: 1;
      font-size: 16px;
      font-weight: 500;
    }
    .card-body {
      padding: 8px 20px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 10px;
    }
    .kpi {
      padding: 12px;
      border-radius: 10px;
      background: rgba(127, 127, 127, 0.08);
    }
    .kpi-value {
      font-size: 20px;
      font-weight: 500;
    }
    .kpi-label,
    .kpi-hint {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .kpi-hint.warn {
      color: var(--warning-color, #ff9800);
    }
    .section-label {
      font-size: 14px;
      font-weight: 500;
      margin-top: 8px;
    }
    .table {
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow-x: auto;
    }
    .row {
      display: grid;
      grid-template-columns: minmax(120px, 2fr) repeat(3, minmax(80px, 1fr));
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 13px;
      text-align: right;
    }
    .row:nth-child(even) {
      background: rgba(127, 127, 127, 0.06);
    }
    .row.head {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .row .name,
    .row.head span:first-child {
      text-align: left;
    }
    .good {
      color: var(--success-color, #4caf50);
    }
    .bad {
      color: var(--error-color, #f44336);
    }
    .muted {
      color: var(--secondary-text-color);
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color);
      line-height: 1.5;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "rs-heating-insights": RsHeatingInsights;
  }
}
