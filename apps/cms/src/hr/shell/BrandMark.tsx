import type { ReactElement } from 'react';

// The two paths of the CleanStart mark (payload/admin Icon.tsx), in currentColor.
const CHEVRON =
  'M24.4225 10.3232V22.0552L15.8302 27.1981V15.272L12.4902 17.1971L12.5841 17.2503V31.1484L14.0052 31.9967L28.0097 23.8112V8.32301L27.9503 8.28857L24.4225 10.3232Z';
const OUTLINE =
  'M15.8294 15.219L5.13978 8.92732L14.136 3.991L24.4187 9.87577V10.3203L27.9464 8.28563L13.9356 0L0 8.32006V23.6079L3.24914 25.5518V11.7695L12.4895 17.1942L15.8294 15.2691V15.219Z';

/** Mark plus "CleanStart Hiring". `onBar` is the version for the green top bar. */
export function BrandMark({ onBar = false }: { readonly onBar?: boolean }): ReactElement {
  return (
    <span className={onBar ? 'flex items-center gap-2.5 text-on-bar' : 'flex items-center gap-2.5 text-fg'}>
      <svg
        aria-hidden="true"
        width="22"
        height="24"
        viewBox="0 0 28 32"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        className="block shrink-0"
      >
        <path d={CHEVRON} fill="currentColor" />
        <path d={OUTLINE} fill="currentColor" />
      </svg>
      <span className="text-heading">CleanStart Hiring</span>
    </span>
  );
}
