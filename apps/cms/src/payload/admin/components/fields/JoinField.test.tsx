import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const value = { docs: [7, { id: 8, title: 'Named' }] };
vi.mock('@payloadcms/ui', () => ({ useField: () => ({ value }) }));

const { JoinField } = await import('./JoinField');

it('links records that arrive as bare ids', () => {
  const out = renderToStaticMarkup(
    <JoinField
      {...({ path: 'items', field: { type: 'join', name: 'items', collection: 'things' } } as unknown as Parameters<
        typeof JoinField
      >[0])}
    />,
  );
  expect(out).toContain('href="/admin/collections/things/7"');
  expect(out).toContain('#7');
  expect(out).toContain('Named');
  expect(out).not.toContain('undefined');
});
