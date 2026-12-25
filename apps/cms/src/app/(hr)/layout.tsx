import { ToastProvider } from '@cleanstart/ui';
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';

import { IconDefaults } from '@/hr/theme/IconDefaults';
import { ThemeProvider } from '@/hr/theme/ThemeProvider';
import { THEME_BOOTSTRAP } from '@/hr/theme/theme-script';

import '@/hr/styles/hr.css';

export const metadata: Metadata = {
  title: { default: 'CleanStart Hiring', template: '%s · CleanStart Hiring' },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function HrRootLayout({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <html lang="en" data-app="hiring" data-theme="light" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap with no user input */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="bg-canvas text-fg">
        <ThemeProvider>
          <IconDefaults>
            <ToastProvider>{children}</ToastProvider>
          </IconDefaults>
        </ThemeProvider>
      </body>
    </html>
  );
}
