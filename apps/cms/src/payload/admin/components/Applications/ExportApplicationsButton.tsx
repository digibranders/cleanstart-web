'use client';

import { useListQuery } from '@payloadcms/ui';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { showToast } from '../ToastBus';

import { failureText } from './update';

/** Downloads the applications the list shows, with its filters and search, as CSV. */
export const ExportApplicationsButton = (): ReactElement => {
  const { data, query } = useListQuery();
  const [busy, setBusy] = useState(false);
  const total = data?.totalDocs ?? 0;

  const download = async (): Promise<void> => {
    setBusy(true);
    try {
      const res = await fetch('/api/career-applications/export-csv', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ where: query.where ?? {}, ...(query.search ? { search: query.search } : {}) }),
      });
      if (!res.ok) throw new Error('The CMS could not make the file. Try again.');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(await res.blob());
      link.download = `applications-${new Date().toLocaleDateString('en-CA')}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      const cutAt = res.headers.get('x-applications-truncated-at');
      showToast(
        cutAt
          ? { message: `Only the newest ${Number(cutAt).toLocaleString()} were exported. Filter by date for the rest.`, type: 'warning' }
          : { message: 'Exported.', type: 'success' },
      );
    } catch (error) {
      showToast({ message: `Not exported. ${failureText(error)}`, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className="cs-btn cs-btn--subtle"
      disabled={busy || total === 0}
      title={`Download these ${total.toLocaleString()} applications as CSV`}
      onClick={() => void download()}
    >
      {busy ? 'Exporting' : 'Export CSV'}
    </button>
  );
};
