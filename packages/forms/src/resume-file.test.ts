import { describe, expect, it } from 'vitest';

import { DOC_MIME, DOCX_MIME, PDF_MIME, resumeTypeFromBytes } from './resume-file';

const bytes = (text: string): Uint8Array => Uint8Array.from(text, (char) => char.charCodeAt(0));

const PDF = '%PDF-1.4\n1 0 obj<<>>endobj\nstartxref\n9\n%%EOF\n';
const OLD_WORD = '\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1 rest of the file';

describe('resumeTypeFromBytes', () => {
  it('knows an ordinary PDF', () => {
    expect(resumeTypeFromBytes(bytes(PDF))).toBe(PDF_MIME);
  });

  it('knows a PDF with extra data after the end or a few bytes before the start, which readers open', () => {
    expect(resumeTypeFromBytes(bytes(PDF + '\0'.repeat(3000)))).toBe(PDF_MIME);
    expect(resumeTypeFromBytes(bytes(`\r\n${PDF}`))).toBe(PDF_MIME);
  });

  it('knows an old Word file and a rich text file, which people both name .doc', () => {
    expect(resumeTypeFromBytes(bytes(OLD_WORD))).toBe(DOC_MIME);
    expect(resumeTypeFromBytes(bytes('{\\rtf1\\ansi Dana}'))).toBe(DOC_MIME);
  });

  it('knows a DOCX, and does not take any other zip for one', () => {
    expect(resumeTypeFromBytes(bytes('PK\x03\x04 [Content_Types].xml word/document.xml'))).toBe(DOCX_MIME);
    expect(resumeTypeFromBytes(bytes('PK\x03\x04 xl/workbook.xml'))).toBeNull();
  });

  it('refuses everything else, an empty file included', () => {
    expect(resumeTypeFromBytes(bytes(''))).toBeNull();
    expect(resumeTypeFromBytes(bytes('MZ\x90 a program'))).toBeNull();
    expect(resumeTypeFromBytes(bytes('<html><script>1</script></html>'))).toBeNull();
    expect(resumeTypeFromBytes(bytes(`${' '.repeat(2000)}%PDF-1.4`))).toBeNull();
  });
});
