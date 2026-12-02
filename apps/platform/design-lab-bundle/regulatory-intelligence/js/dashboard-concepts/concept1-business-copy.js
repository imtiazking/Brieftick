/**
 * Customer-facing dashboard copy (widgets, footnotes, zero states).
 */

export function businessDemoFootnote(m) {
  if (m.connected) return '';
  if (m.suppressDemo || m.operational) return 'Sign in to view live data for your organisation.';
  return 'Illustrative preview for layout review.';
}

/** Organisation is shown in the header — do not repeat in widget captions. */
export function withOrganisationNote(_state, sentence) {
  return String(sentence || '').trim();
}

const STATUS_LABELS = new Map([
  ['NOT_TESTED', 'Not tested'],
  ['NOT_TESTED_YET', 'Not tested yet'],
  ['ACTIVE_OBLIGATION', 'Active obligation'],
  ['PENDING_REVIEW', 'Pending review'],
  ['IN_PROGRESS', 'In progress'],
  ['IMPLEMENTED', 'Implemented'],
  ['CLOSED', 'Closed'],
  ['EFFECTIVE', 'Effective'],
  ['INEFFECTIVE', 'Ineffective'],
]);

export function displayRegisterStatus(code) {
  const raw = String(code || '').trim();
  if (!raw) return 'Unknown';
  if (STATUS_LABELS.has(raw)) return STATUS_LABELS.get(raw);
  if (/^[A-Z][A-Z0-9_]+$/.test(raw)) {
    return raw
      .toLowerCase()
      .split('_')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }
  return raw;
}

export function complianceDeadlineFootnote({ actionsDueSoon = 0 } = {}) {
  if (actionsDueSoon <= 0) return '';
  return {
    lines: [
      {
        text: `${actionsDueSoon} remediation action(s) due within 7 days are included in Next 7 days.`,
        tone: 'amber',
      },
    ],
  };
}

export function connectedWidgetFootnote(m) {
  return m.connected ? '' : businessDemoFootnote(m);
}

export const REGISTER_FOOTNOTES = {
  risks: '',
  controls: '',
  assurance: '',
  findings: '',
  obligations: '',
  changes: '',
  evidence: '',
  policies: '',
  consultations: '',
  watchlist: '',
  publications: '',
};