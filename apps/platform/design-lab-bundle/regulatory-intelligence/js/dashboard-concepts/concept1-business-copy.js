/**
 * Customer-facing dashboard copy (widgets, footnotes, zero states).
 */
import { organisationScopeFootnote } from './concept1-connected-widgets.js';

export function businessDemoFootnote(m) {
  if (m.connected) return '';
  if (m.suppressDemo || m.operational) return 'Sign in to view live data for your organisation.';
  return 'Illustrative preview for layout review.';
}

export function withOrganisationNote(state, sentence) {
  const org = organisationScopeFootnote(state);
  const text = String(sentence || '').trim();
  if (!org) return text;
  if (!text) return org;
  return `${text} ${org}`;
}

export const REGISTER_FOOTNOTES = {
  risks: 'From your risk register.',
  controls: 'From your controls register.',
  assurance: 'From assurance reviews.',
  findings: 'From your findings register.',
  obligations: 'From your obligations register.',
  changes: 'From your regulatory change register.',
  evidence: 'From your evidence register.',
  policies: 'From your policy register.',
  consultations: 'From your consultation tracker.',
  watchlist: 'From your watchlist matches.',
  publications: 'From your regulatory publications catalogue.',
};