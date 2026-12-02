/**
 * DS-002 mount for operational toolbar selects (replaces native white selects on RI ops pages).
 */
import { mountSelect } from '../design-system/components/select.js';
import { mountCreateChangePublicationDsSelect, upgradeFormSelects } from './ds-form-select-adapter.js';

function readFilterValue(host, fallback = '') {
  return host?.dataset?.dsSelectValue ?? fallback;
}

export function mountOperationalSelects(root = document) {
  const lib = root.querySelector('[data-library-type-select-host]');
  if (lib && !lib.dataset.dsMounted) {
    lib.dataset.dsMounted = '1';
    mountSelect(lib, {
      id: 'library-filter-type',
      label: 'Publication type',
      searchable: true,
      options: [
        { value: '', label: 'All types' },
        { value: 'guidance', label: 'Guidance' },
        { value: 'policy', label: 'Policy Statement' },
        { value: 'handbook', label: 'Handbook' },
      ],
      value: '',
      onChange: (v) => {
        lib.dataset.dsSelectValue = v || '';
        lib.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const feedPri = root.querySelector('[data-feed-filter-priority-host]');
  if (feedPri && !feedPri.dataset.dsMounted) {
    feedPri.dataset.dsMounted = '1';
    mountSelect(feedPri, {
      id: 'feed-filter-priority',
      label: 'Priority',
      options: [
        { value: '', label: 'All priorities' },
        { value: 'High', label: 'High' },
        { value: 'Medium', label: 'Medium' },
        { value: 'Low', label: 'Low' },
      ],
      value: '',
      onChange: (v) => {
        feedPri.dataset.dsSelectValue = v || '';
        feedPri.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const feedReg = root.querySelector('[data-feed-filter-reg-host]');
  if (feedReg && !feedReg.dataset.dsMounted) {
    feedReg.dataset.dsMounted = '1';
    mountSelect(feedReg, {
      id: 'feed-filter-reg',
      label: 'Regulator',
      searchable: true,
      options: [
        { value: '', label: 'All regulators' },
        { value: 'FCA', label: 'FCA' },
        { value: 'PRA', label: 'PRA' },
      ],
      value: '',
      onChange: (v) => {
        feedReg.dataset.dsSelectValue = v || '';
        feedReg.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const obStatus = root.querySelector('[data-ob-status-filter-host]');
  if (obStatus && !obStatus.dataset.dsMounted) {
    obStatus.dataset.dsMounted = '1';
    mountSelect(obStatus, {
      id: 'ob-status-filter',
      label: 'Status',
      searchable: true,
      options: [
        { value: '', label: 'All statuses' },
        { value: 'Open', label: 'Open' },
        { value: 'Draft', label: 'Draft' },
        { value: 'IN_REVIEW', label: 'In review' },
        { value: 'Complete', label: 'Complete' },
      ],
      value: '',
      onChange: (v) => {
        obStatus.dataset.dsSelectValue = v || '';
        obStatus.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const obPri = root.querySelector('[data-ob-priority-filter-host]');
  if (obPri && !obPri.dataset.dsMounted) {
    obPri.dataset.dsMounted = '1';
    mountSelect(obPri, {
      id: 'ob-priority-filter',
      label: 'Priority',
      options: [
        { value: '', label: 'All priorities' },
        { value: 'High', label: 'High' },
        { value: 'Medium', label: 'Medium' },
        { value: 'Low', label: 'Low' },
      ],
      value: '',
      onChange: (v) => {
        obPri.dataset.dsSelectValue = v || '';
        obPri.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const iaOwner = root.querySelector('[data-ia-owner-filter-host]');
  if (iaOwner && !iaOwner.dataset.dsMounted) {
    iaOwner.dataset.dsMounted = '1';
    mountSelect(iaOwner, {
      id: 'ia-owner-filter',
      label: 'Owner',
      searchable: true,
      options: [{ value: '', label: 'All owners' }],
      value: '',
      onChange: (v) => {
        iaOwner.dataset.dsSelectValue = v || '';
        iaOwner.dispatchEvent(new CustomEvent('ri-ds-filter-change', { bubbles: true }));
      },
    });
  }

  const triageSize = root.querySelector('[data-triage-page-size-host]');
  if (triageSize && !triageSize.dataset.dsMounted) {
    triageSize.dataset.dsMounted = '1';
    mountSelect(triageSize, {
      id: 'triage-page-size',
      label: 'Per page',
      options: [
        { value: '25', label: '25' },
        { value: '50', label: '50' },
        { value: '100', label: '100' },
      ],
      value: '50',
      onChange: (v) => {
        triageSize.dataset.dsSelectValue = v || '50';
        triageSize.dispatchEvent(new CustomEvent('ri-triage-page-size-change', { bubbles: true }));
      },
    });
    triageSize.dataset.dsSelectValue = '50';
  }

  upgradeFormSelects(root);
  mountCreateChangePublicationDsSelect(root);

  return {
    libraryType: () => readFilterValue(lib),
    feedPriority: () => readFilterValue(feedPri),
    feedRegulator: () => readFilterValue(feedReg),
    obStatus: () => readFilterValue(obStatus),
    obPriority: () => readFilterValue(obPri),
    iaOwner: () => readFilterValue(iaOwner),
    triagePageSize: () => readFilterValue(triageSize, '50'),
  };
}