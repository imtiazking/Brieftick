/**
 * Regulatory Calendar — regulator / jurisdiction options from the authoritative FORGENIQ
 * reference catalogue (packages/reference-data), merged with connected landscape / ops API
 * when available. No duplicate hardcoded regulator rows.
 */
import { REFERENCE_REGULATORS } from './data/reference-regulators-snapshot.js';
import { getConnectedRegulators } from './store.js';
import { isConnectedBackendActive } from './platform/connected-mode.js';
import { getConnectedLandscape, isConnectedLandscapeReady } from './platform/connected-landscape.js';

export const JURISDICTION_ALL = '';

const UK = 'United Kingdom';

function norm(s) {
  return String(s || '')
    .trim()
    .toLowerCase();
}

function uniqStrings(values) {
  return [...new Set(values.map((v) => String(v || '').trim()).filter(Boolean))];
}

function canonicalRegulatorId(row) {
  return row.designLabRegulatorId || row.regulatorId || row.externalKey || row.external_key || row.id;
}

function entryFromReference(r) {
  const id = r.designLabRegulatorId || r.regulatorId;
  const filterValue = r.acronym || r.regulatorId;
  return {
    id,
    name: r.name,
    filterValue,
    matchValues: uniqStrings([r.acronym, r.name, r.regulatorId, r.designLabRegulatorId]),
    jurisdiction: r.jurisdiction || '—',
    sourceId: null,
    regulatorId: r.regulatorId,
  };
}

/**
 * @returns {Array<{ id: string, name: string, filterValue: string, matchValues: string[], jurisdiction: string, regulatorId?: string }>}
 */
export function calendarRegulatorCatalogue(state) {
  const entries = new Map();

  const mergeEntry = (id, patch) => {
    if (!id) return;
    const prev = entries.get(id);
    if (!prev) {
      entries.set(id, patch);
      return;
    }
    entries.set(id, {
      ...prev,
      ...patch,
      name: patch.name || prev.name,
      filterValue: prev.filterValue || patch.filterValue,
      matchValues: uniqStrings([...(prev.matchValues || []), ...(patch.matchValues || [])]),
    });
  };

  for (const r of REFERENCE_REGULATORS) {
    mergeEntry(canonicalRegulatorId(r), entryFromReference(r));
  }

  if (isConnectedLandscapeReady(state)) {
    for (const r of getConnectedLandscape(state).regulators || []) {
      const id = r.designLabRegulatorId || r.externalKey;
      if (!id || !id.startsWith('REG-')) continue;
      const filterValue = r.shortName || r.acronym;
      mergeEntry(id, {
        id,
        name: r.name,
        filterValue,
        matchValues: uniqStrings([filterValue, r.shortName, r.name, id, r.externalKey]),
        jurisdiction: r.jurisdiction || '—',
        regulatorId: id,
      });
    }
  }

  if (isConnectedBackendActive(state)) {
    getConnectedRegulators(state).forEach((r) => {
      const id = r.externalKey || r.external_key;
      if (!id) return;
      const ref = REFERENCE_REGULATORS.find((x) => x.regulatorId === id);
      if (ref) {
        mergeEntry(id, entryFromReference(ref));
        return;
      }
      const filterValue = r.acronym || r.shortName;
      mergeEntry(id, {
        id,
        name: r.name || filterValue,
        filterValue,
        matchValues: uniqStrings([filterValue, r.acronym, r.name, id]),
        jurisdiction: r.jurisdiction || '—',
        regulatorId: id,
      });
    });
  }

  return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Alignment counts for acceptance — no duplicate rows. */
export function calendarCatalogueAlignment(state) {
  const calendar = calendarRegulatorCatalogue(state);
  const landscapeSeed = (state.landscapeRegulators || []).map((r) => r.id);
  const presentationSources = (state.regulatorySources || []).filter(
    (s) => s.sourceType === 'regulator' || s.authorityType?.includes('Regulator'),
  );
  const refIds = REFERENCE_REGULATORS.map((r) => r.regulatorId);
  const calendarIds = calendar.map((c) => c.regulatorId || c.id);
  return {
    referenceRegulators: refIds.length,
    calendarRegulators: calendar.length,
    landscapeSeedRegulators: landscapeSeed.length,
    presentationSourceRows: presentationSources.length,
    missingFromCalendarVsReference: refIds.filter((id) => !calendarIds.includes(id)),
    inLandscapeSeedNotInReference: landscapeSeed.filter((id) => !refIds.includes(id)),
  };
}

export function calendarJurisdictionOptions(state) {
  const set = new Set(REFERENCE_REGULATORS.map((r) => r.jurisdiction).filter(Boolean));
  if (isConnectedLandscapeReady(state)) {
    for (const r of getConnectedLandscape(state).regulators || []) {
      if (r.jurisdiction) set.add(r.jurisdiction);
    }
  }
  const labels = [...set].sort((a, b) => {
    if (a === UK) return -1;
    if (b === UK) return 1;
    return a.localeCompare(b);
  });
  return [{ value: JURISDICTION_ALL, label: 'All jurisdictions' }, ...labels.map((l) => ({ value: l, label: l }))];
}

export function filterRegulatorsByJurisdiction(catalogue, jurisdiction) {
  if (!jurisdiction) return catalogue;
  return catalogue.filter((e) => e.jurisdiction === jurisdiction);
}

export function eventMatchesRegulatorFilter(event, filterValue, catalogue) {
  if (!filterValue) return true;
  const evReg = String(event.regulator || '').trim();
  if (!evReg) return false;
  const entry = catalogue.find((e) => e.filterValue === filterValue || e.id === filterValue);
  if (entry) return entry.matchValues.some((m) => norm(m) === norm(evReg));
  return norm(evReg) === norm(filterValue);
}