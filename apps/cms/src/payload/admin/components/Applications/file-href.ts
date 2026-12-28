/** By id, never by filename: applicants put their names in filenames, and addresses end up in logs. */
export const fileHref = (id: number, download = false): string =>
  `/api/career-applications/screening/file/${id}${download ? '?download=1' : ''}`;
