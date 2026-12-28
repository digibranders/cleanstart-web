import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { QuickCreateDialog } from './QuickCreateDialog';

describe('QuickCreateDialog select fields', () => {
  const html = renderToStaticMarkup(
    createElement(QuickCreateDialog, {
      open: true,
      onClose: () => undefined,
      title: 'New job location',
      supportsDrafts: false,
      onSubmit: async () => ({ id: 1 }),
      fields: [
        { name: 'type', type: 'select', label: 'Type', required: true, options: [{ label: 'City', value: 'city' }] },
      ],
    }),
  );

  it('never uses the browser select', () => {
    expect(html).not.toContain('<select');
  });

  it('draws a labelled button that opens a list', () => {
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"/);
    expect(html).toContain('Select…');
  });
});
