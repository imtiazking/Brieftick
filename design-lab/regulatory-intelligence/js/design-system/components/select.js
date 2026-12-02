/**
 * Premium single / searchable / multi select (DS-002, DS-003).
 * Custom dark glass panel — not native white browser menus.
 */

import { dsIcons } from '../icons.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {HTMLElement} root
 * @param {{
 *   id: string,
 *   label?: string,
 *   placeholder?: string,
 *   options: Array<{value: string, label: string}>,
 *   value?: string | string[],
 *   multiple?: boolean,
 *   searchable?: boolean,
 *   clearable?: boolean,
 *   selectAll?: boolean,
 *   onChange?: (value: string | string[]) => void,
 *   flyout?: { mode: 'fixed', zIndex?: number, panelClass?: string, onOpenChange?: (open: boolean) => void },
 * }} opts
 */
export function mountSelect(root, opts) {
  const multiple = Boolean(opts.multiple);
  let value = multiple
    ? [...(Array.isArray(opts.value) ? opts.value : opts.value ? [opts.value] : [])]
    : opts.value ?? '';
  let open = false;
  let query = '';
  let flyoutCleanup = null;

  const el = document.createElement('div');
  el.className = 'ri-ds-select';
  el.dataset.selectId = opts.id;

  function optionForValue(v) {
    return opts.options.find((o) => o.value === v);
  }

  function hasSelectedValue() {
    if (multiple) return value.length > 0;
    return optionForValue(value) != null;
  }

  function selectedLabel() {
    if (multiple) {
      if (!value.length) return opts.placeholder || 'Select…';
      if (value.length === 1) {
        return opts.options.find((o) => o.value === value[0])?.label || value[0];
      }
      return `${value.length} selected`;
    }
    const match = optionForValue(value);
    if (match) return match.label;
    if (value === '' || value === undefined || value === null) return opts.placeholder || 'Select…';
    return String(value);
  }

  function clearFlyoutListeners() {
    flyoutCleanup?.();
    flyoutCleanup = null;
  }

  function restorePortaledPanel() {
    if (opts.flyout?.mode !== 'fixed') return;
    const panel =
      document.querySelector(`.ri-ds-select__panel[data-select-portal="${CSS.escape(opts.id)}"]`) ||
      el.querySelector('.ri-ds-select__panel');
    if (!panel) return;
    if (panel.parentElement === document.body) {
      el.appendChild(panel);
    }
    panel.classList.remove('ri-ds-select__panel--portaled', 'is-flipped');
    panel.style.position = '';
    panel.style.top = '';
    panel.style.left = '';
    panel.style.right = '';
    panel.style.bottom = '';
    panel.style.width = '';
    panel.style.minWidth = '';
    panel.style.maxHeight = '';
    panel.style.zIndex = '';
    panel.style.overflow = '';
  }

  function positionFixedFlyout() {
    const fly = opts.flyout;
    if (!fly || fly.mode !== 'fixed' || !open) return;
    const trigger = el.querySelector('.ri-ds-select__trigger');
    const panel = el.querySelector('.ri-ds-select__panel');
    if (!trigger || !panel) return;

    if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }
    panel.classList.add('ri-ds-select__panel--portaled');
    panel.dataset.selectPortal = opts.id;
    if (fly.panelClass) panel.classList.add(fly.panelClass);

    const gap = 6;
    const maxH = 280;
    const z = fly.zIndex ?? 12040;
    panel.style.position = 'fixed';
    panel.style.zIndex = String(z);
    panel.style.maxHeight = `${maxH}px`;
    panel.style.overflow = 'auto';
    panel.style.display = 'block';

    const r = trigger.getBoundingClientRect();
    const minW = Math.max(Math.round(r.width), 168);
    const vw = window.innerWidth;
    let left = Math.max(12, Math.min(Math.round(r.left), vw - minW - 12));
    panel.style.left = `${left}px`;
    panel.style.right = 'auto';
    panel.style.width = `${minW}px`;
    panel.style.minWidth = `${minW}px`;

    const ph = Math.min(maxH, panel.scrollHeight || maxH);
    const vh = window.innerHeight;
    let top = Math.round(r.bottom + gap);
    let flip = false;
    if (top + ph > vh - 12 && r.top - gap - ph >= 12) {
      top = Math.round(r.top - gap - ph);
      flip = true;
    }
    panel.style.top = `${top}px`;
    panel.classList.toggle('is-flipped', flip);
  }

  function bindFlyoutReflow() {
    clearFlyoutListeners();
    const onReflow = () => positionFixedFlyout();
    window.addEventListener('resize', onReflow, { passive: true });
    window.addEventListener('scroll', onReflow, { passive: true, capture: true });
    flyoutCleanup = () => {
      window.removeEventListener('resize', onReflow);
      window.removeEventListener('scroll', onReflow, true);
    };
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    if (!q) return opts.options;
    return opts.options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q),
    );
  }

  function isSelected(v) {
    return multiple ? value.includes(v) : value === v;
  }

  function setOpen(next) {
    open = next;
    el.classList.toggle('is-open', open);
    const trigger = el.querySelector('.ri-ds-select__trigger');
    if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    opts.flyout?.onOpenChange?.(open);
    if (!open) {
      clearFlyoutListeners();
      restorePortaledPanel();
    } else if (opts.flyout?.mode === 'fixed') {
      queueMicrotask(() => {
        positionFixedFlyout();
        bindFlyoutReflow();
      });
    }
    if (open && opts.searchable) {
      queueMicrotask(() => el.querySelector('.ri-ds-select__search')?.focus());
    }
  }

  function emit() {
    opts.onChange?.(multiple ? [...value] : value);
    render();
  }

  function toggleValue(v) {
    if (multiple) {
      value = value.includes(v) ? value.filter((x) => x !== v) : [...value, v];
      emit();
      return;
    }
    value = v;
    setOpen(false);
    emit();
  }

  function renderChips() {
    if (!multiple || !value.length) return '';
    return `<div class="ri-ds-chips" data-chips>
      ${value
        .map((v) => {
          const label = opts.options.find((o) => o.value === v)?.label || v;
          return `<span class="ri-ds-chip">${escapeHtml(label)}
            <button type="button" class="ri-ds-chip__remove" data-remove="${escapeHtml(v)}" aria-label="Remove ${escapeHtml(label)}">${dsIcons.x}</button>
          </span>`;
        })
        .join('')}
    </div>`;
  }

  function render() {
    const options = filtered();
    el.innerHTML = `
      ${opts.label ? `<div class="ri-ds-field__label" id="${escapeHtml(opts.id)}-label">${escapeHtml(opts.label)}</div>` : ''}
      <button type="button" class="ri-ds-select__trigger" aria-haspopup="listbox" aria-expanded="${open ? 'true' : 'false'}" aria-labelledby="${opts.label ? `${escapeHtml(opts.id)}-label` : ''}">
        <span class="ri-ds-select__value ${hasSelectedValue() ? '' : 'is-placeholder'}">${escapeHtml(selectedLabel())}</span>
        <span class="ri-ds-select__chevron">${dsIcons.chevronDown}</span>
      </button>
      <div class="ri-ds-select__panel" role="listbox" ${multiple ? 'aria-multiselectable="true"' : ''} hidden="${open ? 'false' : 'true'}">
        ${
          opts.searchable
            ? `<input class="ri-ds-select__search" type="search" placeholder="Search options…" value="${escapeHtml(query)}" aria-label="Search options" />`
            : ''
        }
        ${options
          .map(
            (o) => `<button type="button" class="ri-ds-select__option ${isSelected(o.value) ? 'is-selected' : ''}" role="option" aria-selected="${isSelected(o.value) ? 'true' : 'false'}" data-value="${escapeHtml(o.value)}">
              <span class="ri-ds-select__check">${dsIcons.check}</span>
              <span>${escapeHtml(o.label)}</span>
            </button>`,
          )
          .join('') || `<div class="ri-ds-field__hint" style="padding:8px 10px">No matching options</div>`}
        ${
          multiple || opts.clearable
            ? `<div class="ri-ds-select__actions">
                ${multiple && opts.selectAll ? `<button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-action="all" style="min-height:28px;padding:4px 8px;font-size:12px">Select all</button>` : ''}
                ${opts.clearable !== false ? `<button type="button" class="ri-ds-btn ri-ds-btn--tertiary" data-action="clear" style="min-height:28px;padding:4px 8px;font-size:12px">Clear</button>` : ''}
              </div>`
            : ''
        }
      </div>
      ${renderChips()}
    `;
    const panel = el.querySelector('.ri-ds-select__panel');
    if (panel) panel.hidden = !open;
    if (open && opts.flyout?.mode === 'fixed') {
      queueMicrotask(() => {
        positionFixedFlyout();
        if (!flyoutCleanup) bindFlyoutReflow();
      });
    }
  }

  function portaledPanelEl() {
    if (opts.flyout?.mode !== 'fixed') return null;
    return document.querySelector(`.ri-ds-select__panel[data-select-portal="${CSS.escape(opts.id)}"]`);
  }

  function handleSelectInteraction(event) {
    const portaled = portaledPanelEl();
    if (!el.contains(event.target) && !portaled?.contains(event.target)) return;
    const target = event.target.closest('[data-value], [data-action], [data-remove], .ri-ds-select__trigger');
    if (!target) return;
    if (target.matches('.ri-ds-select__trigger')) {
      setOpen(!open);
      render();
      return;
    }
    if (target.hasAttribute('data-remove')) {
      const v = target.getAttribute('data-remove');
      value = value.filter((x) => x !== v);
      emit();
      return;
    }
    if (target.getAttribute('data-action') === 'clear') {
      value = multiple ? [] : '';
      setOpen(false);
      emit();
      return;
    }
    if (target.getAttribute('data-action') === 'all') {
      value = opts.options.map((o) => o.value);
      emit();
      return;
    }
    if (target.hasAttribute('data-value')) {
      toggleValue(target.getAttribute('data-value'));
    }
  }

  el.addEventListener('click', handleSelectInteraction);
  if (opts.flyout?.mode === 'fixed') {
    document.addEventListener('click', handleSelectInteraction);
  }

  el.addEventListener('input', (event) => {
    if (event.target.matches('.ri-ds-select__search')) {
      query = event.target.value;
      render();
      const search = el.querySelector('.ri-ds-select__search');
      if (search) {
        search.focus();
        search.setSelectionRange(query.length, query.length);
      }
    }
  });

  el.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
      render();
    }
  });

  const onDoc = (event) => {
    const portaled =
      opts.flyout?.mode === 'fixed'
        ? document.querySelector(`.ri-ds-select__panel[data-select-portal="${CSS.escape(opts.id)}"]`)
        : null;
    const insidePanel = portaled?.contains(event.target);
    if (!el.contains(event.target) && !insidePanel && open) {
      setOpen(false);
      render();
    }
  };
  document.addEventListener('mousedown', onDoc);

  root.appendChild(el);
  render();

  return {
    getValue: () => (multiple ? [...value] : value),
    setValue: (next) => {
      value = multiple ? [...(Array.isArray(next) ? next : next ? [next] : [])] : next ?? '';
      render();
    },
    destroy: () => {
      if (open) {
        open = false;
        opts.flyout?.onOpenChange?.(false);
      }
      clearFlyoutListeners();
      restorePortaledPanel();
      document.removeEventListener('mousedown', onDoc);
      if (opts.flyout?.mode === 'fixed') {
        document.removeEventListener('click', handleSelectInteraction);
      }
      el.remove();
    },
  };
}
