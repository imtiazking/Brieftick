/**
 * DS-002 form adapter — replaces native <select> in forms/dialogs while preserving
 * FormData, form.elements[name], and programmatic setValue for hydrators.
 */
import { mountSelect } from '../design-system/components/select.js';

/** @type {WeakMap<HTMLFormElement, Map<string, { setValue: (v: string) => void; getValue: () => string }>>} */
const FORM_SELECT_REGISTRY = new WeakMap();

function labelForSelect(select) {
  const labelEl = select.closest('label');
  if (labelEl) {
    const clone = labelEl.cloneNode(true);
    clone.querySelectorAll('select').forEach((n) => n.remove());
    const text = clone.textContent?.replace(/\s+/g, ' ').trim();
    if (text) return text;
  }
  return select.getAttribute('aria-label') || select.name || 'Select';
}

function optionsFromNative(select) {
  return [...select.options].map((o) => ({
    value: o.value,
    label: o.textContent?.trim() || o.value,
  }));
}

/**
 * @param {HTMLSelectElement} select
 * @param {{ flyout?: { mode: 'fixed', zIndex?: number } }} [opts]
 */
export function replaceNativeSelectWithDs(select, opts = {}) {
  if (!select || select.dataset.dsReplaced === '1' || select.hidden) return null;
  if (select.hasAttribute('data-ds-keep-native')) return null;

  const name = select.name || select.id || `ds-select-${select.dataset.dsSelectId || Math.random().toString(36).slice(2, 8)}`;
  const host = document.createElement('div');
  host.className = 'ri-ds-select-host ri-ds-form-select-host';
  host.dataset.dsFormSelect = name;
  select.parentNode?.insertBefore(host, select);

  select.classList.add('ri-ds-select-native-fallback');
  select.hidden = true;
  select.tabIndex = -1;
  if (select.name) {
    select.dataset.dsOriginalName = select.name;
    select.removeAttribute('name');
  }

  let hidden = null;
  if (select.form && select.dataset.dsOriginalName) {
    hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = select.dataset.dsOriginalName;
    hidden.value = select.value;
    select.after(hidden);
  } else if (select.hasAttribute('data-ri-select-org')) {
    host.dataset.riSelectOrgHost = '1';
    host.dataset.dsSelectValue = select.value || '';
  }

  const flyout = opts.flyout ?? { mode: 'fixed', zIndex: 12050 };
  const options = optionsFromNative(select);
  const api = mountSelect(host, {
    id: `form-${name}-${Math.random().toString(36).slice(2, 8)}`,
    label: labelForSelect(select),
    options,
    value: select.value,
    searchable: options.length > 6,
    flyout,
    onChange: (v) => {
      const next = multipleValue(v);
      if (hidden) hidden.value = next;
      if (host.dataset.riSelectOrgHost) host.dataset.dsSelectValue = next;
      select.value = next;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      hidden?.dispatchEvent(new Event('input', { bubbles: true }));
      hidden?.dispatchEvent(new Event('change', { bubbles: true }));
    },
  });

  if (select.form && select.dataset.dsOriginalName) {
    let registry = FORM_SELECT_REGISTRY.get(select.form);
    if (!registry) {
      registry = new Map();
      FORM_SELECT_REGISTRY.set(select.form, registry);
    }
    registry.set(select.dataset.dsOriginalName, api);
  }

  select.dataset.dsReplaced = '1';
  return api;
}

function multipleValue(v) {
  if (Array.isArray(v)) return v[0] ?? '';
  return v ?? '';
}

function shouldUpgradeOperationalSelect(select) {
  if (select.dataset.dsReplaced === '1' || select.hidden) return false;
  if (select.hasAttribute('data-ds-keep-native')) return false;
  if (select.closest('#scenario-select-host')) return false;

  if (select.classList.contains('ri-select') || select.classList.contains('ri-ds-select')) return true;
  if (select.hasAttribute('data-ri-select-org')) return true;
  if (select.closest('dialog, .ri-modal')) return true;

  for (const { name } of select.attributes) {
    if (
      name.startsWith('data-connected') ||
      name.startsWith('data-finding-') ||
      name.startsWith('data-attention') ||
      name.startsWith('data-my-tasks') ||
      name.startsWith('data-intake-filter') ||
      name.startsWith('data-work-filter') ||
      name === 'data-connected-calendar-window-select'
    ) {
      return true;
    }
  }
  return select.id === 'work-view';
}

export function upgradeFormSelects(root = document, opts = {}) {
  const fly = { mode: 'fixed', zIndex: opts.zIndex ?? 12050 };
  root.querySelectorAll('select').forEach((select) => {
    if (!shouldUpgradeOperationalSelect(select)) return;
    replaceNativeSelectWithDs(select, { flyout: fly });
  });
}

/**
 * @param {HTMLFormElement} form
 * @param {string} name
 * @param {string} value
 */
export function setFormSelectValue(form, name, value) {
  const api = FORM_SELECT_REGISTRY.get(form)?.get(name);
  if (api) api.setValue(value ?? '');
  const el = form.elements.namedItem(name);
  if (el && 'value' in el) {
    /** @type {HTMLInputElement} */ (el).value = value ?? '';
  }
}

/**
 * Regulatory change create — DS-002 publication picker (replaces native combobox UI).
 */
export function mountCreateChangePublicationDsSelect(root = document) {
  const combobox = root.querySelector('[data-create-change-pub-combobox]');
  if (!combobox || combobox.dataset.dsMounted === '1') return;
  const panel = combobox.closest('[data-connected-create-change]');
  const hidden =
    combobox.querySelector('[data-create-change-publication]') ||
    panel?.querySelector('[data-create-change-publication]');
  if (!hidden) return;

  const optionButtons = [...combobox.querySelectorAll('[data-create-change-pub-option]')];
  const options = optionButtons.map((btn) => ({
    value: btn.dataset.pubId || '',
    label: btn.textContent?.trim() || btn.dataset.pubId || '',
  }));
  if (!options.length) return;

  combobox.dataset.dsMounted = '1';
  combobox.querySelector('[data-create-change-pub-trigger]')?.setAttribute('hidden', '');
  const menu = combobox.querySelector('[data-create-change-pub-menu]');
  if (menu) menu.hidden = true;

  const host = document.createElement('div');
  host.className = 'ri-ds-select-host';
  host.dataset.dsCreateChangePublication = '1';
  combobox.insertBefore(host, combobox.firstChild);

  const selectedEl = panel?.querySelector('[data-create-change-publication-selected]');

  mountSelect(host, {
    id: 'create-change-publication',
    label: 'Publication',
    placeholder: 'Select publication…',
    searchable: true,
    options,
    value: hidden.value || '',
    flyout: { mode: 'fixed', zIndex: 12050, panelClass: 'ri-ds-select__panel--create-change' },
    onChange: (v) => {
      const pubId = multipleValue(v);
      hidden.value = pubId;
      const match = options.find((o) => o.value === pubId);
      if (selectedEl) {
        selectedEl.hidden = !pubId;
        selectedEl.textContent = pubId ? `Selected publication: ${match?.label || pubId}` : '';
      }
    },
  });
}