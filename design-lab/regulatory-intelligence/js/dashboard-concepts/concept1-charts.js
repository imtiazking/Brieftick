import { esc } from './data.js';

function polar(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutSlice(cx, cy, rOut, rIn, startDeg, endDeg) {
  const sweep = Math.min(endDeg - startDeg, 359.99);
  const e = startDeg + sweep;
  const large = sweep > 180 ? 1 : 0;
  const o1 = polar(cx, cy, rOut, startDeg);
  const o2 = polar(cx, cy, rOut, e);
  const i1 = polar(cx, cy, rIn, e);
  const i2 = polar(cx, cy, rIn, startDeg);
  return `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)} A ${rOut} ${rOut} 0 ${large} 1 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)} L ${i1.x.toFixed(2)} ${i1.y.toFixed(2)} A ${rIn} ${rIn} 0 ${large} 0 ${i2.x.toFixed(2)} ${i2.y.toFixed(2)} Z`;
}

export function renderConcept1ComboChart(series, { barLegend, lineLegend, footnote }) {
  const months = series.months;
  const W = 440;
  const H = 188;
  const pad = { l: 8, r: 8, t: 12, b: 32 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const maxBar = Math.max(1, ...months.map((m) => m.bar));
  const maxLine = Math.max(1, ...months.map((m) => m.line));
  const n = months.length;
  const step = plotW / n;

  const bars = months
    .map((m, i) => {
      const bh = (m.bar / maxBar) * plotH;
      const x = pad.l + i * step + step * 0.12;
      const w = step * 0.52;
      const y = pad.t + plotH - bh;
      return `<rect class="ri-dash-c1-svg__bar" fill="url(#riC1BarGrad)" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="4"><title>${esc(m.label)}: ${m.bar} publications</title></rect>`;
    })
    .join('');

  const pts = months.map((m, i) => {
    const x = pad.l + i * step + step * 0.38;
    const y = pad.t + plotH - (m.line / maxLine) * plotH;
    return { x, y, m };
  });
  const lineD = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts
    .map(
      (p) => `<circle class="ri-dash-c1-svg__dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5"><title>${esc(p.m.label)}: ${p.m.line} changes</title></circle>`,
    )
    .join('');
  const labels = pts
    .map(
      (p) =>
        `<text class="ri-dash-c1-svg__month" x="${p.x.toFixed(1)}" y="${(H - 8).toFixed(1)}" text-anchor="middle">${esc(p.m.label)}</text>`,
    )
    .join('');

  return `<div class="ri-dash-c1-combo">
    <svg class="ri-dash-c1-svg ri-dash-c1-svg--combo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Regulatory change trend, six month bar and line chart">
      <defs>
        <linearGradient id="riC1BarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#10D99B"/>
          <stop offset="100%" stop-color="#10D99B" stop-opacity="0.28"/>
        </linearGradient>
      </defs>
      <line class="ri-dash-c1-svg__baseline" x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}"/>
      ${bars}
      <path class="ri-dash-c1-svg__line" d="${lineD}"/>
      ${dots}
      ${labels}
    </svg>
    <ul class="ri-dash-c1-chart-legend" aria-hidden="true">
      <li><span class="ri-dash-c1-legend__bar"></span>${esc(barLegend)}</li>
      <li><span class="ri-dash-c1-legend__line"></span>${esc(lineLegend)}</li>
    </ul>
    ${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}
  </div>`;
}

export function renderConcept1ObligationDoughnut(
  segments,
  { footnote, ariaLabel = 'Status distribution', percentDenominator = null } = {},
) {
  const sliceTotal = segments.reduce((s, x) => s + x.value, 0);
  const total = percentDenominator != null && percentDenominator > 0 ? percentDenominator : sliceTotal;
  const cx = 92;
  const cy = 92;
  const rOut = 72;
  const rIn = 50;
  let start = -90;
  const slices =
    sliceTotal > 0
      ? segments
          .filter((s) => s.value > 0)
          .map((seg) => {
            const sweep = (seg.value / sliceTotal) * 360;
            const d = donutSlice(cx, cy, rOut, rIn, start, start + sweep);
            start += sweep;
            return `<path d="${d}" fill="${seg.color}"><title>${esc(seg.label)}: ${seg.value}</title></path>`;
          })
          .join('')
      : `<circle cx="${cx}" cy="${cy}" r="${rOut}" fill="none" stroke="#34414D" stroke-width="18" stroke-dasharray="4 6"/>`;

  const legend = segments
    .map((seg) => {
      const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
      return `<li><span class="ri-dash-c1-doughnut-legend__dot" style="--seg:${seg.color}"></span>
        <span class="ri-dash-c1-doughnut-legend__lbl">${esc(seg.label)}</span>
        <span class="ri-dash-c1-doughnut-legend__vals"><strong>${esc(String(seg.value))}</strong> · ${pct}%</span></li>`;
    })
    .join('');

  return `<div class="ri-dash-c1-doughnut">
    <div class="ri-dash-c1-doughnut__chart">
      <svg viewBox="0 0 184 184" role="img" aria-label="${esc(ariaLabel)}">
        ${slices}
      </svg>
      <div class="ri-dash-c1-doughnut__center">
        <span class="ri-dash-c1-serif ri-dash-c1-doughnut__total">${esc(String(total))}</span>
        <span class="ri-dash-c1-doughnut__cap">Total</span>
      </div>
    </div>
    <ul class="ri-dash-c1-doughnut-legend">${legend}</ul>
    ${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}
  </div>`;
}

export function renderConcept1ExposureBars(rows, { footnote }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const items = rows
    .map(
      (r) => `<div class="ri-dash-c1-exposure__row">
        <div class="ri-dash-c1-exposure__meta">
          <span class="ri-dash-c1-exposure__label">${esc(r.label)}</span>
          <span class="ri-dash-c1-serif ri-dash-c1-exposure__val">${esc(String(r.value))}</span>
        </div>
        <div class="ri-dash-c1-exposure__track"><i style="width:${Math.round((r.value / max) * 100)}%"></i></div>
      </div>`,
    )
    .join('');
  return `<div class="ri-dash-c1-exposure">${items}${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}</div>`;
}

export function renderConcept1Unavailable({ title, message, demo }) {
  const tag = demo ? 'Demonstration unavailable' : 'Data not available';
  return `<div class="ri-dash-c1-chart-unavail" role="status">
    <p class="ri-dash-c1-chart-unavail__title">${esc(title || 'Metric unavailable')}</p>
    <p class="ri-dash-c1-muted">${esc(message)}</p>
    <p class="ri-dash-c1-demo-tag">${esc(tag)}</p>
  </div>`;
}

/** Accurate zero / empty register — not a service fault. Optional chart rows show explicit 0 counts. */
export function renderConcept1ZeroState({ title, message, rows, footnote, ariaLabel }) {
  const chart =
    rows?.length > 0
      ? renderConcept1HBoxChart(rows, { footnote, ariaLabel: ariaLabel || title })
      : '';
  return `<div class="ri-dash-c1-chart-unavail ri-dash-c1-chart-zero" role="status">
    <p class="ri-dash-c1-chart-unavail__title">${esc(title || 'No records')}</p>
    <p class="ri-dash-c1-muted">${esc(message)}</p>
    ${chart}
    <p class="ri-dash-c1-demo-tag">0 records (accurate empty state)</p>
  </div>`;
}

/** Fallback when 5×5 likelihood×impact numerics are unavailable — not a heatmap. */
export function renderConcept1RiskSeverityDistribution(rows, { footnote } = {}) {
  return `<div class="ri-dash-c1-severity-fallback" role="img" aria-label="Risk severity distribution">
    <p class="ri-dash-c1-chart-unavail__title">Risk severity distribution</p>
    <p class="ri-dash-c1-muted">Likelihood × impact matrix unavailable — showing inherent / residual severity labels only.</p>
    ${renderConcept1HBoxChart(rows, { footnote, ariaLabel: 'Risk severity distribution' })}
  </div>`;
}

export function renderConcept1HBoxChart(rows, { footnote, ariaLabel }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const items = rows
    .map(
      (r) => `<div class="ri-dash-c1-hbar__row">
        <span class="ri-dash-c1-hbar__label">${esc(r.label)}</span>
        <div class="ri-dash-c1-hbar__track" title="${esc(r.label)}: ${r.value}"><i style="width:${Math.round((r.value / max) * 100)}%"></i></div>
        <span class="ri-dash-c1-hbar__val">${esc(String(r.value))}</span>
      </div>`,
    )
    .join('');
  return `<div class="ri-dash-c1-hbar" role="img" aria-label="${esc(ariaLabel || 'Horizontal bar chart')}">${items}${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}</div>`;
}

export function renderConcept1VBoxChart(months, { footnote, ariaLabel }) {
  const max = Math.max(1, ...months.map((m) => m.value));
  const W = 440;
  const H = 188;
  const pad = { l: 8, r: 8, t: 12, b: 32 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const n = months.length;
  const step = plotW / Math.max(1, n);
  const bars = months
    .map((m, i) => {
      const bh = (m.value / max) * plotH;
      const x = pad.l + i * step + step * 0.16;
      const w = step * 0.56;
      const y = pad.t + plotH - bh;
      return `<rect class="ri-dash-c1-svg__bar" fill="url(#riC1BarGrad)" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="4"><title>${esc(m.label)}: ${m.value}</title></rect>
        <text class="ri-dash-c1-svg__month" x="${(x + w / 2).toFixed(1)}" y="${(H - 8).toFixed(1)}" text-anchor="middle">${esc(m.label)}</text>`;
    })
    .join('');
  return `<div class="ri-dash-c1-vbar">
    <svg class="ri-dash-c1-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel || 'Monthly bar chart')}">
      <defs><linearGradient id="riC1BarGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10D99B"/><stop offset="100%" stop-color="#10D99B" stop-opacity="0.28"/></linearGradient></defs>
      <line class="ri-dash-c1-svg__baseline" x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}"/>
      ${bars}
    </svg>
    ${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}
  </div>`;
}

export function renderConcept1LineSeries(points, { footnote, ariaLabel }) {
  const W = 440;
  const H = 188;
  const pad = { l: 8, r: 8, t: 12, b: 32 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const max = Math.max(1, ...points.map((p) => p.value));
  const n = points.length;
  const step = plotW / Math.max(1, n);
  const pts = points.map((p, i) => ({
    x: pad.l + i * step + step * 0.38,
    y: pad.t + plotH - (p.value / max) * plotH,
    p,
  }));
  const lineD = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts
    .map(
      (p) => `<circle class="ri-dash-c1-svg__dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5"><title>${esc(p.p.label)}: ${p.p.value}</title></circle>`,
    )
    .join('');
  const labels = pts
    .map(
      (p) => `<text class="ri-dash-c1-svg__month" x="${p.x.toFixed(1)}" y="${(H - 8).toFixed(1)}" text-anchor="middle">${esc(p.p.label)}</text>`,
    )
    .join('');
  return `<div class="ri-dash-c1-line">
    <svg class="ri-dash-c1-svg ri-dash-c1-svg--combo" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel || 'Time series chart')}">
      <line class="ri-dash-c1-svg__baseline" x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}"/>
      <path class="ri-dash-c1-svg__line" d="${lineD}"/>
      ${dots}
      ${labels}
    </svg>
    ${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}
  </div>`;
}

export function renderConcept1ToneHBoxChart(rows, { footnote, ariaLabel }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const items = rows
    .map((r) => {
      const tone = r.tone && /^[a-z]+$/.test(r.tone) ? ` ri-dash-c1-hbar__track--${r.tone}` : '';
      return `<div class="ri-dash-c1-hbar__row">
        <span class="ri-dash-c1-hbar__label">${esc(r.label)}</span>
        <div class="ri-dash-c1-hbar__track${tone}" title="${esc(r.label)}: ${r.value}"><i style="width:${Math.round((r.value / max) * 100)}%"></i></div>
        <span class="ri-dash-c1-hbar__val">${esc(String(r.value))}</span>
      </div>`;
    })
    .join('');
  return `<div class="ri-dash-c1-hbar ri-dash-c1-hbar--tone" role="img" aria-label="${esc(ariaLabel || 'Status chart')}">${items}${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}</div>`;
}

export function renderConcept1RankedList(items, { footnote, ariaLabel }) {
  if (!items.length) {
    return renderConcept1Unavailable({
      title: ariaLabel || 'Ranked view',
      message: 'No ranked items in the current catalogue or register view.',
      demo: false,
    });
  }
  const max = Math.max(1, ...items.map((i) => i.value));
  const rows = items
    .map((item, idx) => {
      const tone = item.tone && /^[a-z]+$/.test(item.tone) ? ` ri-dash-c1-ranked__bar--${item.tone}` : '';
      const inner = item.href
        ? `<a class="ri-dash-c1-ranked__label" href="${esc(item.href)}">${esc(item.label)}</a>`
        : `<span class="ri-dash-c1-ranked__label">${esc(item.label)}</span>`;
      return `<li class="ri-dash-c1-ranked__row">
        <span class="ri-dash-c1-ranked__rank">${idx + 1}</span>
        ${inner}
        <div class="ri-dash-c1-ranked__bar${tone}"><i style="width:${Math.round((item.value / max) * 100)}%"></i></div>
        <span class="ri-dash-c1-ranked__val">${esc(String(item.value))}</span>
      </li>`;
    })
    .join('');
  return `<ol class="ri-dash-c1-ranked" role="img" aria-label="${esc(ariaLabel || 'Ranked list')}">${rows}</ol>${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}`;
}

export function renderConcept1RiskHeatmap(cells, { footnote, ariaLabel }) {
  const size = 5;
  const flat = cells.flat();
  const max = Math.max(1, ...flat);
  const header = ['', 'I1', 'I2', 'I3', 'I4', 'I5']
    .map((h) => `<span class="ri-dash-c1-heat__colhead">${esc(h)}</span>`)
    .join('');
  const rows = [];
  for (let l = size - 1; l >= 0; l -= 1) {
    const cellsHtml = cells[l]
      .map((n, i) => {
        const intensity = n / max;
        const tone = intensity > 0.75 ? 'red' : intensity > 0.45 ? 'orange' : intensity > 0.2 ? 'amber' : n > 0 ? 'emerald' : 'none';
        return `<span class="ri-dash-c1-heat__cell ri-dash-c1-heat__cell--${tone}" title="Likelihood ${l + 1}, Impact ${i + 1}: ${n}">${n > 0 ? esc(String(n)) : ''}</span>`;
      })
      .join('');
    rows.push(`<div class="ri-dash-c1-heat__row"><span class="ri-dash-c1-heat__rowhead">L${l + 1}</span>${cellsHtml}</div>`);
  }
  return `<div class="ri-dash-c1-heat" role="img" aria-label="${esc(ariaLabel || 'Risk heatmap')}">
    <div class="ri-dash-c1-heat__head">${header}</div>
    ${rows.join('')}
    <p class="ri-dash-c1-heat__legend"><span>Likelihood ↑</span><span>Impact →</span></p>
    ${footnote ? `<p class="ri-dash-c1-demo-tag">${esc(footnote)}</p>` : ''}
  </div>`;
}