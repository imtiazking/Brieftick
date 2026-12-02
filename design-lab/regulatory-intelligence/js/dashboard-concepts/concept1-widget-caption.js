/**
 * Widget captions — muted by default; amber/red/emerald for material notices only.
 */
import { esc } from './data.js';

const TONE_CLASS = {
  muted: 'ri-dash-c1-caption--muted',
  amber: 'ri-dash-c1-caption--amber',
  red: 'ri-dash-c1-caption--red',
  emerald: 'ri-dash-c1-caption--emerald',
};

/** @param {string|{ lines?: {text,tone}[], info?: string }} footnote */
export function renderWidgetCaption(footnote) {
  if (!footnote) return '';
  if (typeof footnote === 'string') {
    const t = footnote.trim();
    if (!t) return '';
    return `<div class="ri-dash-c1-captions"><p class="ri-dash-c1-caption ri-dash-c1-caption--muted">${esc(t)}</p></div>`;
  }
  const lines = footnote.lines || [];
  const info = footnote.info ? String(footnote.info).trim() : '';
  if (!lines.length && !info) return '';
  const parts = [];
  for (const line of lines) {
    const text = String(line?.text || '').trim();
    if (!text) continue;
    const tone = TONE_CLASS[line.tone] || TONE_CLASS.muted;
    parts.push(`<p class="ri-dash-c1-caption ${tone}">${esc(text)}</p>`);
  }
  if (info) {
    parts.push(
      `<p class="ri-dash-c1-caption ri-dash-c1-caption--muted ri-dash-c1-caption--has-info"><button type="button" class="ri-dash-c1-info" aria-label="Calculation detail" title="${esc(info)}"><span aria-hidden="true">i</span></button></p>`,
    );
  }
  return `<div class="ri-dash-c1-captions">${parts.join('')}</div>`;
}