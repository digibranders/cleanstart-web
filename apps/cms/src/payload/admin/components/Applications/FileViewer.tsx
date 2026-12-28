'use client';

import type { ReactElement } from 'react';
import { useState } from 'react';

import { fileKind, fileSize } from '../../../lib/careers/format';
import type { ScreeningFile } from '../../../lib/careers/screening/shape';

import { fileHref } from './file-href';

/** Something the applicant sent: a stored file, or a cover letter typed into the form. */
export type SentDocument = { title: string; file: ScreeningFile } | { title: string; text: string };

const Preview = ({ sent }: { readonly sent: SentDocument }): ReactElement => {
  if ('text' in sent) return <p className="cs-file__letter">{sent.text}</p>;
  return fileKind(sent.file.mimeType) === 'PDF' ? (
    <iframe key={sent.file.id} className="cs-file__preview" src={`${fileHref(sent.file.id)}#navpanes=0&view=FitH`} title={sent.title} />
  ) : (
    <p className="cs-file__none">Word files cannot be shown in the browser. Download it to read it.</p>
  );
};

/** What the applicant sent, one document at a time, so the open one gets all the room. */
export const FileViewer = ({ documents }: { readonly documents: readonly SentDocument[] }): ReactElement | null => {
  const [openTitle, setOpenTitle] = useState(documents[0]?.title);
  const open = documents.find((one) => one.title === openTitle) ?? documents[0];
  if (!open) return null;
  const file = 'file' in open ? open.file : null;

  return (
    <section className="cs-file" aria-label={open.title}>
      <div className="cs-file__bar">
        {documents.length > 1 ? (
          <div className="cs-file__tabs">
            {documents.map((one) => (
              <button key={one.title} type="button" aria-pressed={one === open} onClick={() => setOpenTitle(one.title)}>
                {one.title}
              </button>
            ))}
          </div>
        ) : (
          <h2 className="cs-application__heading">{open.title}</h2>
        )}
        <span className="cs-file__name" title={file?.filename}>
          {file ? `${file.filename} (${fileKind(file.mimeType)}, ${fileSize(file.filesize)})` : ''}
        </span>
        {file && fileKind(file.mimeType) === 'PDF' ? (
          <a className="cs-btn cs-btn--subtle" href={fileHref(file.id)} target="_blank" rel="noreferrer">
            Open in new tab
          </a>
        ) : null}
        {file ? (
          <a className="cs-btn cs-btn--subtle" href={fileHref(file.id, true)}>
            Download
          </a>
        ) : null}
      </div>
      <Preview sent={open} />
    </section>
  );
};
