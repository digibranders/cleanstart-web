'use client';

import { IconContext } from '@phosphor-icons/react';
import type { IconProps } from '@phosphor-icons/react';
import type { ReactElement, ReactNode } from 'react';

const DEFAULTS: IconProps = { weight: 'regular', size: 18 };

export function IconDefaults({ children }: { readonly children: ReactNode }): ReactElement {
  return <IconContext.Provider value={DEFAULTS}>{children}</IconContext.Provider>;
}
