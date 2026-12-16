'use client';

import { useRef, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';

import type { CruxRecord, LabResult } from '../../../lib/dashboards/overview-types';
import { Dropdown } from './Dropdown';
import { RecordCard, Tile } from './WebVitals';

type Strategy = 'mobile' | 'desktop';
type Part<T> = { state: 'idle' | 'loading' | 'error' | 'unconfigured' } | { state: 'ready'; data: T };

const IDLE = { state: 'idle' } as const;

export function PageCheck({ paths }: { paths: string[] }): ReactElement {
  const [url, setUrl] = useState('');
  const [strategy, setStrategy] = useState<Strategy>('mobile');
  const [field, setField] = useState<Part<CruxRecord[]>>(IDLE);
  const [lab, setLab] = useState<Part<LabResult>>(IDLE);
  const [badUrl, setBadUrl] = useState(false);
  const [checked, setChecked] = useState('');
  const epoch = useRef(0);

  const load = async <T,>(
    part: 'field' | 'lab',
    query: URLSearchParams,
    set: (value: Part<T>) => void,
    pick: (body: { records?: CruxRecord[]; lab?: LabResult }) => T | undefined,
    run: number,
  ): Promise<void> => {
    set({ state: 'loading' });
    try {
      const res = await fetch(`/api/dashboards/pagespeed?part=${part}&${query}`, { credentials: 'include' });
      const body = await res.json();
      if (run !== epoch.current) return;
      if (body.error === 'bad_url') setBadUrl(true);
      if (body.configured === false) return set({ state: 'unconfigured' });
      if (body.url) setChecked(body.url);
      const data = body.ok ? pick(body) : undefined;
      set(data === undefined ? { state: 'error' } : { state: 'ready', data });
    } catch {
      if (run === epoch.current) set({ state: 'error' });
    }
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const run = ++epoch.current;
    const query = new URLSearchParams({ url, strategy });
    setBadUrl(false);
    setChecked('');
    void load('field', query, setField, (b) => b.records, run);
    void load('lab', query, setLab, (b) => b.lab, run);
  };

  // A result belongs to the URL and device it was run for, so editing either clears it.
  const reset = (): void => {
    epoch.current += 1;
    setBadUrl(false);
    setChecked('');
    setField(IDLE);
    setLab(IDLE);
  };

  const formFactor = strategy === 'mobile' ? 'PHONE' : 'DESKTOP';
  const records = field.state === 'ready' ? field.data.filter((r) => r.formFactor === formFactor) : [];
  const record = records.find((r) => r.scope !== 'origin') ?? records[0];
  const busy = lab.state === 'loading';

  return (
    <>
      <header className="cs-analytics__head">
        <h2>Check a page</h2>
      </header>
      <form className="cs-analytics__filters" onSubmit={submit}>
        <input
          className="cs-analytics__input"
          type="text"
          list="cs-analytics-pages"
          aria-label="Page path or URL"
          aria-invalid={badUrl}
          placeholder="/about-us or a full cleanstart.com URL"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            reset();
          }}
          required
        />
        <datalist id="cs-analytics-pages">
          {paths.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <Dropdown
          ariaLabel="Device"
          value={strategy}
          options={[
            { value: 'mobile', label: 'Mobile' },
            { value: 'desktop', label: 'Desktop' },
          ]}
          onChange={(v) => {
            setStrategy(v as Strategy);
            reset();
          }}
        />
        <button type="submit" className="cs-analytics__refresh-btn" disabled={busy}>
          {busy ? 'Running…' : 'Check page'}
        </button>
      </form>

      <div aria-live="polite">
        {badUrl && <div className="cs-analytics__empty">Enter a path or an https URL on cleanstart.com.</div>}
        {field.state === 'unconfigured' && (
          <div className="cs-analytics__empty">Needs setup: CRUX_API_KEY is not set on the CMS.</div>
        )}

        {checked && <p className="cs-analytics__note">Results for {checked}</p>}

        {!badUrl && field.state !== 'idle' && field.state !== 'unconfigured' && (
          <>
            <h3 className="cs-analytics__sub">Real visitors, last 28 days</h3>
            {field.state === 'loading' && <div className="cs-analytics__empty">Loading…</div>}
            {field.state === 'error' && <div className="cs-analytics__empty">Couldn’t load visitor data.</div>}
            {field.state === 'ready' &&
              (record ? (
                <>
                  {record.scope === 'origin' && (
                    <p className="cs-analytics__note">
                      Google has no data for this page alone, so these are the numbers for the whole site.
                    </p>
                  )}
                  <RecordCard rec={record} />
                </>
              ) : (
                <div className="cs-analytics__empty">Google has no visitor data for this page or site.</div>
              ))}
          </>
        )}

        {!badUrl && lab.state !== 'idle' && lab.state !== 'unconfigured' && (
          <>
            <h3 className="cs-analytics__sub">Lab test</h3>
            {lab.state === 'loading' && (
              <div className="cs-analytics__empty">Running Lighthouse. This takes about 20 to 40 seconds.</div>
            )}
            {lab.state === 'error' && (
              <div className="cs-analytics__empty">
                The test didn’t finish. Check that the page loads, then try again.
              </div>
            )}
            {lab.state === 'ready' && (
              <div className="cs-analytics__panel">
                <h3>Performance score: {lab.data.score} out of 100</h3>
                <div className="cs-analytics__cwv-tiles">
                  <Tile label="LCP" metric={lab.data.lcp} unit="ms" />
                  <Tile label="Blocking time" metric={lab.data.tbt} unit="ms" />
                  <Tile label="CLS" metric={lab.data.cls} unit="" />
                </div>
                {lab.data.fixes.length > 0 && (
                  <>
                    <p className="cs-analytics__note">Things to fix first</p>
                    <ul className="cs-analytics__fixes">
                      {lab.data.fixes.map((fix) => (
                        <li key={fix.title}>
                          {fix.title}
                          {fix.detail ? <span>{fix.detail}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default PageCheck;
