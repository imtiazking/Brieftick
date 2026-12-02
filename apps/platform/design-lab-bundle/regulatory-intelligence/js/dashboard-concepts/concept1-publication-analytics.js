/**
 * Publication catalogue analytics for dashboard charts (display labels only — records unchanged).
 */
const TYPE_LABEL_ALIASES = new Map([
  ['govuk publication', 'GOV.UK publication'],
  ['gov uk publication', 'GOV.UK publication'],
  ['gov uk', 'GOV.UK publication'],
  ['publication', 'General publication'],
  ['unspecified', 'Unspecified'],
]);

function normaliseTypeToken(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function rawPublicationType(p) {
  return (
    p.publicationType ||
    p.display?.publicationType ||
    p.display?.documentType ||
    p.metadata?.documentType ||
    ''
  );
}

/** Display-only normalisation for inconsistent catalogue type strings. */
export function publicationTypeDisplayLabel(p) {
  const raw = String(rawPublicationType(p) || '').trim();
  if (!raw || raw === '—' || /^unavailable$/i.test(raw)) return 'Unspecified';
  const norm = normaliseTypeToken(raw);
  if (TYPE_LABEL_ALIASES.has(norm)) return TYPE_LABEL_ALIASES.get(norm);
  if (/^govuk/i.test(raw.replace(/[\s._-]/g, ''))) return 'GOV.UK publication';
  if (norm === 'policy statement' || norm === 'policy statements') return 'Policy statement';
  return raw
    .split(/[\s_]+/)
    .map((w) => (w.length <= 3 && /^[a-z]+$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

const DOUGHNUT_TYPE_COLORS = ['#10D99B', '#14B8A6', '#F5C451', '#FFBE45', '#94A3B8', '#64748B'];

/**
 * Top document types plus "Other" so segment values sum to the full catalogue (Publications KPI).
 */
export function buildPublicationTypeDoughnutSegments(pubs, { topN = 5, colors = DOUGHNUT_TYPE_COLORS } = {}) {
  const catalogueTotal = pubs.length;
  const map = new Map();
  for (const p of pubs) {
    const label = publicationTypeDisplayLabel(p);
    map.set(label, (map.get(label) || 0) + 1);
  }
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);
  const segments = [];
  let topSum = 0;
  const headCount = Math.min(topN, sorted.length);
  for (let i = 0; i < headCount; i += 1) {
    const [label, value] = sorted[i];
    segments.push({ label, value, color: colors[i % colors.length] });
    topSum += value;
  }
  const otherValue = catalogueTotal - topSum;
  if (otherValue > 0) {
    segments.push({ label: 'Other', value: otherValue, color: colors[colors.length - 1] });
  }
  return {
    segments: segments.filter((s) => s.value > 0),
    catalogueTotal,
    distinctTypes: sorted.length,
    topTypeSum: topSum,
    otherCount: otherValue,
    reconciled: topSum + otherValue === catalogueTotal,
  };
}

function isoDateOnly(value) {
  if (!value || typeof value !== 'string') return null;
  const t = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(t)) return null;
  return t.slice(0, 10);
}

/**
 * Investigate missing publication_date without inventing values (metadata survey only).
 */
export function analysePublicationPublishedDates(pubs) {
  let withPublishedDate = 0;
  let withoutPublishedDate = 0;
  let withDetectedAt = 0;
  let withEffectiveDate = 0;
  let withStructuredConsultation = 0;
  let withSourceRetrievedAt = 0;
  let withNoAlternateTimestamp = 0;
  const sampleMissingIds = [];

  for (const p of pubs) {
    const primary = isoDateOnly(p.publishedDate);
    if (primary) {
      withPublishedDate += 1;
      continue;
    }
    withoutPublishedDate += 1;
    if (sampleMissingIds.length < 5) sampleMissingIds.push(p.id);

    const detected = isoDateOnly(p.display?.detectedAt);
    const effective = isoDateOnly(p.effectiveDate);
    const consultation = isoDateOnly(p.consultationDeadline || p.display?.consultationDeadlineStructured);
    const retrieved =
      isoDateOnly(p.metadata?.provenance?.retrievedAt) ||
      isoDateOnly(p.metadata?.retrievedAt) ||
      isoDateOnly(p.retrievedAt);

    if (detected) withDetectedAt += 1;
    if (effective) withEffectiveDate += 1;
    if (consultation) withStructuredConsultation += 1;
    if (retrieved) withSourceRetrievedAt += 1;
    if (!detected && !effective && !consultation && !retrieved) withNoAlternateTimestamp += 1;
  }

  return {
    catalogueTotal: pubs.length,
    withPublishedDate,
    withoutPublishedDate,
    withDetectedAt,
    withEffectiveDate,
    withStructuredConsultation,
    withSourceRetrievedAt,
    withNoAlternateTimestamp,
    sampleMissingIds,
    note:
      'Trend and monthly charts use publication_date only. Alternate timestamps (ingestion detected, effective, consultation, source retrieved) are reported for investigation — not substituted as published dates.',
  };
}

export function publicationTypeChartFootnote(rec, orgLine = '') {
  const total = rec.kpiValue ?? rec.catalogueTotal;
  const lines = [
    `Document types across the in-scope catalogue (${total} publications). Percentages are of the full catalogue total.`,
  ];
  if (rec.publicationDateInvestigation?.withoutPublishedDate > 0) {
    const miss = rec.publicationDateInvestigation.withoutPublishedDate;
    lines.push(
      `${miss} publication(s) have no published date on the catalogue record; the change trend chart counts only dated items.`,
    );
  }
  if (orgLine) lines.push(orgLine);
  return lines.join(' ');
}

export function publicationTrendChartFootnote(rec, { sparse = false, orgLine = '' } = {}) {
  const inv = rec.publicationDateInvestigation || {};
  const lines = [
    `Publication volume uses published dates from the regulatory catalogue. Change detections reflect material updates in scope.`,
  ];
  if (inv.withoutPublishedDate > 0) {
    lines.push(
      `${inv.withoutPublishedDate} of ${rec.kpiValue ?? inv.catalogueTotal} catalogue publications lack a published date (not counted in monthly bars).`,
    );
    if (inv.withDetectedAt > 0) {
      lines.push(
        `${inv.withDetectedAt} of those have an ingestion detected timestamp only — suitable for triage, not used as published date.`,
      );
    }
    if (inv.withNoAlternateTimestamp > 0) {
      lines.push(`${inv.withNoAlternateTimestamp} have no published, detected, effective, or source retrieval timestamp in view.`);
    }
  }
  if (sparse) lines.push('No dated publications fell in the last six months; bars show zero.');
  if (orgLine) lines.push(orgLine);
  return lines.join(' ');
}