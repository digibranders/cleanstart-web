import type { ReactElement } from 'react';

import { fileKind, fileSize } from '../../../lib/careers/format';
import type { ScreeningFile } from '../../../lib/careers/screening/shape';

import { fileHref } from './file-href';

/** A stored resume or cover letter: shown on the page when it is a PDF, always there to download. */
export const FileViewer = ({ title, file, preview = true }: { readonly title: string; readonly file: ScreeningFile; readonly preview?: boolean }): ReactElement => {
  const kind = fileKind(file.mimeType);
  return (
    <section className="cs-file">
      <div className="cs-file__bar">
        <div className="cs-file__names">
          <h2 className="cs-application__heading">{title}</h2>
          <p className="cs-applicant__sub" title={file.filename}>
            {file.filename} ({kind}, {fileSize(file.filesize)})
          </p>
        </div>
        {kind === 'PDF' ? (
          <a className="cs-btn cs-btn--subtle" href={fileHref(file.id)} target="_blank" rel="noreferrer">
            Open in new tab
          </a>
        ) : null}
        <a className="cs-btn cs-btn--subtle" href={fileHref(file.id, true)}>
          Download
        </a>
      </div>
      {!preview ? null : kind === 'PDF' ? (
        <iframe className="cs-file__preview" src={`${fileHref(file.id)}#navpanes=0&view=FitH`} title={title} />
      ) : (
        <p className="cs-file__none">Word files cannot be shown in the browser. Download it to read it.</p>
      )}
    </section>
  );
};
