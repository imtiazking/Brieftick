/**
 * Connected-mode dashboard widget helpers — reuse tenant-work / governance catalogue only.
 */
import { REFERENCE_REGULATORS } from '../data/reference-regulators-snapshot.js';
import { getConnectedCatalogue, isAuthorisedUatLabRow } from '../platform/connected-catalogue.js';
import { getState } from '../store.js';
import { daysBetween, DEMO_TODAY } from '../workflow-helpers.js';
import { displayRegisterStatus } from './concept1-business-copy.js';

const REGULATOR_BY_DESIGN_ID = new Map(REFERENCE_REGULATORS.map((r) => [r.designLabRegulatorId, r]));
const REGULATOR_BY_ACRONYM = new Map(
  REFERENCE_REGULATORS.filter((r) => r.acronym).map((r) => [String(r.acronym).toUpperCase(), r]),
);

export function isHighMaterialityChange(c) {
  const m = String(c?.materiality || '').trim();
  return /^(high|critical)/i.test(m);
}

export function isOpenChangeStatus(c) {
  const s = String(c?.statusCode || c?.status || '').trim();
  return !/^(implemented|closed|complete|superseded)/i.test(s);
}

export function materialOpenChanges(changes) {
  return (changes || []).filter((c) => isHighMaterialityChange(c) && isOpenChangeStatus(c));
}

export function obligationControlCoverageRows(obls, controls, risks, counts = {}) {
  const mapped = new Set();
  for (const c of controls || []) {
    for (const id of c.obligationIds || []) mapped.add(id);
  }
  for (const r of risks || []) {
    for (const id of r.obligationIds || []) mapped.add(id);
  }
  const total = obls?.length ?? 0;
  const linked = (obls || []).filter((o) => mapped.has(o.id)).length;
  const controlsWithObl = (controls || []).filter((c) => (c.obligationIds || []).length > 0).length;
  const risksWithObl = (risks || []).filter((r) => (r.obligationIds || []).length > 0).length;
  const countTotal = Number.isFinite(counts.obligations) ? counts.obligations : total;
  const rows = [
    { label: 'Operational obligations', value: countTotal },
    { label: 'Obligations linked via control/risk', value: linked },
    { label: 'Controls with obligation IDs', value: controlsWithObl },
    { label: 'Risks with obligation IDs', value: risksWithObl },
  ];
  if (countTotal > 0) {
    rows.push({
      label: 'Coverage (% obligations linked)',
      value: Math.round((linked / countTotal) * 100),
    });
  }
  return {
    rows,
    hasMappingSignal: controlsWithObl > 0 || risksWithObl > 0 || linked > 0,
    obligationCount: countTotal,
    noObligationsToAssess: countTotal === 0,
    hasValidDenominator: countTotal > 0,
  };
}

export function evidenceCoverageRows(cat, obls) {
  const evidence = cat?.evidence || [];
  const evCount = cat?.tenantGovernanceCounts?.evidence ?? evidence.length;
  const oblCount = cat?.tenantWorkCounts?.obligations ?? (obls || []).length;
  const linkedOblIds = new Set();
  for (const o of obls || []) {
    if ((o.evidenceIds || []).length > 0) linkedOblIds.add(o.id);
  }
  const obligationsWithEvidence = linkedOblIds.size;
  const rows = [{ label: 'Evidence artefacts (register inventory)', value: evCount }];
  if (oblCount > 0) {
    rows.push(
      { label: 'Operational obligations', value: oblCount },
      { label: 'Obligations with linked evidence', value: obligationsWithEvidence },
      { label: 'Obligations without linked evidence', value: Math.max(0, oblCount - obligationsWithEvidence) },
    );
  } else {
    rows.push({ label: 'Operational obligations', value: 0 });
  }
  return {
    rows,
    inventoryOnly: oblCount === 0,
    evidenceInventory: evCount,
    obligationsWithEvidence,
    obligationCount: oblCount,
  };
}

export function dashboardOrganisationScope(state = getState()) {
  const session = state.platformConfig?.backendSession;
  const cat = getConnectedCatalogue(state);
  return {
    organisationId: session?.organisationId || state.connectivity?.activeOrganisationId || '',
    organisationName: session?.organisationName || 'Selected organisation',
    dataScope: cat?.dataScope || 'operational',
  };
}

export function organisationScopeFootnote(state = getState()) {
  const s = dashboardOrganisationScope(state);
  return s.organisationName ? `Organisation: ${s.organisationName}.` : '';
}

export function policyStatusRows(policies) {
  const map = new Map();
  for (const p of policies || []) {
    const key = displayRegisterStatus(p.status || p.reviewStatus || 'Unknown');
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map.entries()].map(([label, value]) => ({ label, value }));
}

function buildUtcMonthBuckets(monthCount) {
  const anchor = new Date();
  anchor.setUTCDate(1);
  const months = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchor);
    d.setUTCMonth(anchor.getUTCMonth() - i);
    months.push({
      label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
      y: d.getUTCFullYear(),
      mo: d.getUTCMonth(),
      value: 0,
    });
  }
  return months;
}

function bucketIsoDate(months, iso) {
  if (!iso) return false;
  const [cy, cm] = String(iso).slice(0, 10).split('-').map(Number);
  const bucket = months.find((m) => m.y === cy && m.mo === cm - 1);
  if (bucket) bucket.value += 1;
  return Boolean(bucket);
}

/** Consultation Tracker register — one row per publication (no duplicate catalogue overlap). */
export function consultationDeadlineBucketsFromTracker(consultations, monthCount = 12) {
  const months = buildUtcMonthBuckets(monthCount);
  const byPub = new Map();
  for (const c of consultations || []) {
    const pid = c?.publicationId;
    if (!pid || byPub.has(pid)) continue;
    byPub.set(pid, c);
  }
  let withClosingDate = 0;
  let inWindow = 0;
  for (const c of byPub.values()) {
    const raw =
      c.consultationClosingDate ||
      c.responseDeadline ||
      c.tracking?.internal_response_deadline ||
      null;
    if (!raw) continue;
    withClosingDate += 1;
    if (bucketIsoDate(months, raw)) inWindow += 1;
  }
  return {
    months: months.map(({ label, value }) => ({ label, value })),
    trackerTotal: byPub.size,
    withClosingDate,
    inWindow,
    source: 'consultations-api',
  };
}

/** Demo / disconnected — catalogue publication fields only. */
export function consultationDeadlineBuckets(pubs, monthCount = 12) {
  const months = buildUtcMonthBuckets(monthCount);
  let dated = 0;
  for (const p of pubs || []) {
    const raw =
      p.consultationDeadline ||
      p.display?.consultationDeadlineStructured ||
      p.consultationDeadlineStructured ||
      p.consultationDeadlineCandidate ||
      null;
    if (!raw) continue;
    dated += 1;
    bucketIsoDate(months, raw);
  }
  return { months: months.map(({ label, value }) => ({ label, value })), datedPublications: dated, source: 'catalogue' };
}

export function inherentRiskDistribution(risks) {
  const order = ['Critical', 'High', 'Medium', 'Low'];
  const map = new Map();
  for (const r of risks || []) {
    const label = r.inherentRisk || r.residualRisk || r.severity || 'Unrated';
    map.set(label, (map.get(label) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
}

export function connectedCatalogue() {
  return getConnectedCatalogue(getState());
}

const OBLIGATION_STATUS_COLORS = ['#10D99B', '#14B8A6', '#F5C451', '#FFBE45', '#EF6464', '#94A3B8'];

export function buildConnectedObligationStatusModel(m) {
  const cat = getConnectedCatalogue(getState());
  const obls = cat?.obligations || [];
  const count = cat?.tenantWorkCounts?.obligations ?? obls.length;
  if (!m.connected || count === 0) {
    return { zero: true, count: count || 0, segments: [] };
  }
  const map = new Map();
  for (const o of obls) {
    const label = displayRegisterStatus(o.statusCode || o.status || 'Unknown');
    map.set(label, (map.get(label) || 0) + 1);
  }
  const segments = [...map.entries()].map(([label, value], i) => ({
    label,
    value,
    color: OBLIGATION_STATUS_COLORS[i % OBLIGATION_STATUS_COLORS.length],
  }));
  return { zero: false, count, segments };
}

function publicationByIdMap(publications) {
  const map = new Map();
  for (const p of publications || []) {
    if (p?.id) map.set(p.id, p);
  }
  return map;
}

export function operationalWatchlistMatches(matches) {
  return (matches || []).filter((m) => !isAuthorisedUatLabRow(m));
}

export function groupWatchlistMatchesForDisplay(matches, publications, { limit = 8 } = {}) {
  const enriched = enrichWatchlistMatches(operationalWatchlistMatches(matches), publications);
  const byPub = new Map();
  for (const m of enriched) {
    const key = m.publicationId || m.label;
    if (!byPub.has(key)) {
      byPub.set(key, { ...m, matchCount: 0, matchIds: [] });
    }
    const g = byPub.get(key);
    g.matchCount += 1;
    if (m.id) g.matchIds.push(m.id);
  }
  return [...byPub.values()]
    .sort((a, b) => b.matchCount - a.matchCount || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map((g) => {
      const base = g.regulator && g.publicationTitle ? `${g.regulator} · ${g.publicationTitle}` : g.label;
      const short = base.length > 56 ? `${base.slice(0, 53)}…` : base;
      return {
        label: g.matchCount > 1 ? `${short} · ${g.matchCount} watchlist matches` : short,
        value: g.matchCount,
        href: g.href,
        tone: g.matchCount > 1 ? 'amber' : 'emerald',
      };
    });
}

export function enrichWatchlistMatches(matches, publications) {
  const pubById = publicationByIdMap(publications);
  return (matches || []).map((row) => {
    const pubId = row.publication_id || row.publicationId;
    const pub = pubId ? pubById.get(pubId) : null;
    const regulator = pub?.regulator || pub?.display?.regulator || null;
    const title = pub?.title || null;
    const reason = String(row.match_reason || row.matchReason || '').trim();
    const label = title
      ? `${regulator ? `${regulator} · ` : ''}${title.length > 56 ? `${title.slice(0, 53)}…` : title}`
      : reason || `Watchlist match · ${String(pubId || row.id || '').slice(0, 8)}`;
    return {
      ...row,
      publicationId: pubId,
      publicationTitle: title,
      regulator,
      label,
      href: pubId ? `#/publication/${pubId}` : '#/horizon/watchlists',
    };
  });
}

export function publicationJurisdictionLabel(p) {
  const regId = p?.designLabRegulatorId || p?.display?.designLabRegulatorId;
  if (regId && REGULATOR_BY_DESIGN_ID.has(regId)) {
    return REGULATOR_BY_DESIGN_ID.get(regId).jurisdiction;
  }
  const reg = String(p?.regulator || p?.display?.regulator || '').trim();
  if (reg) {
    const hit = REGULATOR_BY_ACRONYM.get(reg.toUpperCase());
    if (hit?.jurisdiction) return hit.jurisdiction;
    const byName = REFERENCE_REGULATORS.find((r) => r.name === reg || r.acronym === reg);
    if (byName?.jurisdiction) return byName.jurisdiction;
    return `Other regulator · ${reg}`;
  }
  return 'Jurisdiction unresolved';
}

export function jurisdictionPublicationCounts(publications, { catalogueTotal = null, topN = 7 } = {}) {
  const map = new Map();
  for (const p of publications || []) {
    const key = publicationJurisdictionLabel(p);
    map.set(key, (map.get(key) || 0) + 1);
  }
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);
  const rows = sorted.slice(0, topN).map(([label, value]) => ({ label, value }));
  const barSum = rows.reduce((s, r) => s + r.value, 0);
  const total =
    catalogueTotal != null && catalogueTotal >= barSum ? catalogueTotal : publications?.length || barSum;
  const gap = total - barSum;
  if (gap > 0) {
    rows.push({ label: 'Other / unclassified', value: gap });
  }
  return rows;
}

export function consultationTrackerSummary(consultations) {
  const byPub = new Map();
  for (const c of consultations || []) {
    const pid = c?.publicationId;
    if (!pid || byPub.has(pid)) continue;
    byPub.set(pid, c);
  }
  const rows = [...byPub.values()];
  const withClosing = rows.filter((c) => c.consultationClosingDate || c.responseDeadline).length;
  return { total: rows.length, withClosing, rows };
}

export function consultationTrackerListRows(consultations, todayIso = DEMO_TODAY) {
  const { rows, withClosing, total } = consultationTrackerSummary(consultations);
  const list = rows
    .map((c) => {
      const close = c.consultationClosingDate || c.responseDeadline || null;
      const days = close ? daysBetween(todayIso, close) : null;
      return {
        label: `${c.regulator || 'Consultation'} · ${(c.title || c.publicationId || '').slice(0, 48)}`,
        value: close ? Math.max(0, days) : null,
        daysToClose: days,
        hasClosing: Boolean(close),
        href: c.publicationId ? `#/publication/${c.publicationId}` : '#/horizon/consultations',
        tone: close && days != null ? (days < 0 ? 'red' : days <= 14 ? 'orange' : days <= 45 ? 'amber' : 'emerald') : 'neutral',
      };
    })
    .sort((a, b) => {
      if (a.hasClosing && !b.hasClosing) return -1;
      if (!a.hasClosing && b.hasClosing) return 1;
      if (a.hasClosing && b.hasClosing) return (a.daysToClose ?? 0) - (b.daysToClose ?? 0);
      return a.label.localeCompare(b.label);
    });
  return { list, total, withClosing };
}

function collectComplianceDueDates(cat) {
  const dates = [];
  for (const e of cat.dashboardCalendar?.events || []) {
    if (!['Obligation', 'Impact Assessment', 'Action'].includes(String(e.recordType || ''))) continue;
    if (e.date) dates.push(e.date);
  }
  for (const o of cat.obligations || []) {
    const d = o.due_date || o.dueDate || o.effectiveDate;
    if (d) dates.push(d);
  }
  for (const a of cat.actions || []) {
    const d = a.dueDate || a.due_date;
    if (d) dates.push(d);
  }
  for (const i of cat.impactAssessments || []) {
    const d = i.dueDate || i.due_date;
    if (d) dates.push(d);
  }
  return dates;
}

function countActionDueDatesInWindow(actions, todayIso, minDays, maxDays) {
  let n = 0;
  for (const a of actions || []) {
    const d = a.dueDate || a.due_date;
    if (!d) continue;
    const days = daysBetween(todayIso, d);
    if (days >= minDays && days <= maxDays) n += 1;
  }
  return n;
}

export function connectedComplianceDeadlineBuckets(todayIso) {
  const cat = getConnectedCatalogue(getState());
  const summary = cat.dashboardMetrics?.summary;
  const dates = collectComplianceDueDates(cat);
  const buckets = deadlineBucketsFromDates(dates, todayIso);
  const actionsDueSoon =
    summary?.actionsDueSoon ?? countActionDueDatesInWindow(cat.actions, todayIso, 0, 7);
  const actionDatesIn7 = countActionDueDatesInWindow(cat.actions, todayIso, 0, 7);
  const next7Idx = buckets.findIndex((b) => b.label === 'Next 7 days');
  if (next7Idx >= 0 && actionsDueSoon > 0) {
    const calNext7 = buckets[next7Idx].value;
    const nonActionNext7 = Math.max(0, calNext7 - actionDatesIn7);
    const reconciledNext7 = nonActionNext7 + Math.max(actionsDueSoon, actionDatesIn7);
    buckets[next7Idx] = {
      ...buckets[next7Idx],
      value: reconciledNext7,
      tone: reconciledNext7 ? 'orange' : 'neutral',
    };
  }
  const hasCalendar = (cat.dashboardCalendar?.events || []).some((e) =>
    ['Obligation', 'Impact Assessment', 'Action'].includes(String(e.recordType || '')),
  );
  return {
    buckets,
    source: hasCalendar ? 'calendar-and-registers' : 'register-rows',
    eventCount: dates.length,
    actionsDueSoon,
    reconciledNext7: next7Idx >= 0 ? buckets[next7Idx].value : 0,
  };
}

function deadlineBucketsFromDates(dates, todayIso) {
  const buckets = { Overdue: 0, 'Next 7 days': 0, 'Next 30 days': 0, 'Next 90 days': 0 };
  for (const due of dates) {
    if (!due) continue;
    const days = daysBetween(todayIso, due);
    if (days < 0) buckets.Overdue += 1;
    else if (days <= 7) buckets['Next 7 days'] += 1;
    else if (days <= 30) buckets['Next 30 days'] += 1;
    else if (days <= 90) buckets['Next 90 days'] += 1;
  }
  return [
    { label: 'Overdue', value: buckets.Overdue, tone: buckets.Overdue ? 'red' : 'emerald' },
    { label: 'Next 7 days', value: buckets['Next 7 days'], tone: buckets['Next 7 days'] ? 'orange' : 'neutral' },
    { label: 'Next 30 days', value: buckets['Next 30 days'], tone: 'amber' },
    { label: 'Next 90 days', value: buckets['Next 90 days'], tone: 'emerald' },
  ];
}

export function isThemeNoiseLabel(label, publication) {
  const t = String(label || '').trim();
  if (!t) return true;
  if (
    /consultation\s+(open|clos|deadline|period|ends?|due)|closing\s+date|response\s+deadline|opens\s+on|closes\s+on|consultation\s+closes/i.test(
      t,
    )
  ) {
    return true;
  }
  if (/\bconsultation\b/i.test(t) && /\b(open|close|clos|deadline|end|until|by|on)\b/i.test(t)) return true;
  if (/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b/.test(t)) return true;
  if (
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\b/i.test(
      t,
    )
  ) {
    return true;
  }
  if (/^(consultation|policy statement|guidance|discussion paper|speech|letter|press release)$/i.test(t)) return true;
  const type = String(publication?.publicationType || publication?.display?.documentType || '').trim();
  if (type && t.toLowerCase() === type.toLowerCase()) return true;
  return false;
}

export function regulatoryThemeCounts(publications, { connected = false } = {}) {
  const counts = new Map();
  if (connected) {
    for (const p of publications || []) {
      const direct = p.regulatoryThemes || p.metadata?.regulatoryThemes || p.display?.regulatoryThemes;
      const themes = Array.isArray(direct)
        ? direct.map((x) => String(x).trim()).filter(Boolean)
        : [];
      for (const label of themes) {
        if (isThemeNoiseLabel(label, p)) continue;
        counts.set(label, (counts.get(label) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value }));
  }
  for (const p of publications || []) {
    const direct = p.regulatoryThemes || p.metadata?.regulatoryThemes || p.display?.regulatoryThemes;
    const themes = Array.isArray(direct)
      ? direct.map((x) => String(x).trim()).filter(Boolean)
      : [];
    const topic = String(p.topic || p.display?.topic || '').trim();
    const candidates = themes.length ? themes : topic && !isThemeNoiseLabel(topic, p) ? [topic] : [];
    for (const label of candidates) {
      if (isThemeNoiseLabel(label, p)) continue;
      counts.set(label, (counts.get(label) || 0) + 1);
    }
  }
  if (counts.size === 0) {
    for (const p of publications || []) {
      const topic = String(p.topic || '').trim();
      if (topic && !isThemeNoiseLabel(topic, p) && topic.length <= 72) {
        counts.set(topic, (counts.get(topic) || 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, value]) => ({ label, value }));
}

export function connectedAttentionHotspotsWeighted(cat, pubs, changes) {
  const matches = enrichWatchlistMatches(cat?.watchlistMatches || [], pubs);
  const scored = new Map();
  let watchlistDistinct = 0;
  for (const m of matches) {
    watchlistDistinct += 1;
    const key = m.label || m.regulator || 'Watchlist match';
    scored.set(key, (scored.get(key) || 0) + 2);
  }
  for (const c of materialOpenChanges(changes)) {
    const key = c.regulator || c.publicationTitle || 'Material change';
    scored.set(key, (scored.get(key) || 0) + 2);
  }
  for (const p of pubs || []) {
    const high =
      p.priority === 'High' ||
      p.aiPriority === 'High' ||
      /high/i.test(String(p.display?.aiPriority || ''));
    if (!high) continue;
    const key = p.regulator || p.display?.regulator || 'High-priority publication';
    scored.set(key, (scored.get(key) || 0) + 1);
  }
  for (const r of cat?.risks || []) {
    if (!/high|critical/i.test(String(r.inherentRisk || r.residualRisk || ''))) continue;
    const key = r.category || r.title || 'Risk register';
    scored.set(key, (scored.get(key) || 0) + 1);
  }
  const rows = [...scored.entries()]
    .map(([label, value]) => ({
      label,
      value,
      tone: value >= 4 ? 'red' : value >= 2 ? 'amber' : 'emerald',
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  return { rows, watchlistDistinct, totalWeight: rows.reduce((n, r) => n + r.value, 0) };
}

export function connectedAttentionHotspots(cat, pubs, changes) {
  return connectedAttentionHotspotsWeighted(cat, pubs, changes).rows;
}