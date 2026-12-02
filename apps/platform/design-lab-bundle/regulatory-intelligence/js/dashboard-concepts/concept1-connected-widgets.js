/**
 * Connected-mode dashboard widget helpers — reuse tenant-work / governance catalogue only.
 */
import { getConnectedCatalogue } from '../platform/connected-catalogue.js';
import { getState } from '../store.js';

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
  const id = s.organisationId ? s.organisationId.slice(0, 8) : '—';
  return `Organisation: ${s.organisationName} · ${id}… · dataScope=${s.dataScope}`;
}

export function policyStatusRows(policies) {
  const map = new Map();
  for (const p of policies || []) {
    const key = p.status || p.reviewStatus || 'Unknown';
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

export function connectedAttentionHotspots(cat, pubs, changes) {
  const scored = new Map();
  for (const m of cat?.watchlistMatches || []) {
    const key = m.regulatorAcronym || m.regulator || m.publicationTitle || 'Watchlist match';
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
    const key = p.regulator || p.display?.regulator || p.topic || 'Publication';
    scored.set(key, (scored.get(key) || 0) + 1);
  }
  for (const r of cat?.risks || []) {
    if (!/high|critical/i.test(String(r.inherentRisk || r.residualRisk || ''))) continue;
    const key = r.category || r.title || 'Risk register';
    scored.set(key, (scored.get(key) || 0) + 1);
  }
  return [...scored.entries()]
    .map(([label, value]) => ({
      label,
      value,
      tone: value >= 4 ? 'red' : value >= 2 ? 'amber' : 'emerald',
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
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