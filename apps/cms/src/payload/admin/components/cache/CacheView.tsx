import { DefaultTemplate } from '@payloadcms/next/templates';
import type { AdminViewServerProps } from 'payload';
import type { ReactElement } from 'react';

import { redirectToLogin } from '../../lib/redirect-to-login';
import { CacheClient } from './CacheClient';

/**
 * Custom `views.cache` route (`/admin/cache`). A NEW custom view (not
 * overriding a built-in key) gets `templateType: undefined` from Payload's
 * RootPage, which renders it with NO chrome — so we wrap the content in
 * `DefaultTemplate` ourselves to get the full admin layout (sidebar nav +
 * header), mirroring AnalyticsView and Payload's own NotFound view.
 *
 * The interactive controls + admin gating live in the client `CacheClient`;
 * this server component owns only the chrome.
 */
export const CacheView = ({
  initPageResult,
  params,
  searchParams,
}: AdminViewServerProps): ReactElement => {
  const { req, permissions, visibleEntities, locale } = initPageResult;
  if (!req.user) return redirectToLogin(req, '/cache');
  return (
    <DefaultTemplate
      i18n={req.i18n}
      {...(locale ? { locale } : {})}
      {...(params ? { params } : {})}
      payload={req.payload}
      permissions={permissions}
      {...(searchParams ? { searchParams } : {})}
      user={req.user}
      visibleEntities={visibleEntities}
    >
      <div className="cs-dashboard cs-cache">
        <CacheClient />
      </div>
    </DefaultTemplate>
  );
};

export default CacheView;
