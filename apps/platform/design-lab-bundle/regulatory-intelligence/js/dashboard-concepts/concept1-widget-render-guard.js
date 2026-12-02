/**
 * Concept 1 — isolate recoverable widget render failures from the full dashboard view.
 */
import { esc } from './data.js';
import { nextErrorRef } from '../error-views.js';
import { telemetry } from '../platform/telemetry.js';

export function renderConcept1WidgetError(widgetKey, widgetLabel, err) {
  const ref = nextErrorRef();
  const message = err?.message ? String(err.message).slice(0, 240) : 'Widget render failed';
  telemetry.app('error', 'Concept 1 widget render failed', {
    widgetKey,
    widgetLabel,
    ref,
    message,
  });
  return `<div class="ri-dash-c1-widget-error" data-c1-widget-error="1" data-c1-widget-key="${esc(widgetKey || 'unknown')}" role="alert">
    <p class="ri-dash-c1-widget-error__title">${esc(widgetLabel || 'Dashboard widget')}</p>
    <p class="ri-dash-c1-widget-error__msg">This widget could not be rendered with the current connected data.</p>
    <p class="ri-muted ri-dash-c1-widget-error__diag">${esc(message)}</p>
    <p class="ri-muted">Reference: <span class="ri-mono">${esc(ref)}</span></p>
  </div>`;
}

export function runConcept1WidgetRender(widgetKey, widgetLabel, fn) {
  try {
    return fn();
  } catch (err) {
    return {
      html: renderConcept1WidgetError(widgetKey, widgetLabel, err),
      ariaLabel: widgetLabel,
      renderError: true,
      errorMessage: err?.message || String(err),
    };
  }
}