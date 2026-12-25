export const PDF_MIME = 'application/pdf';
export const DOC_MIME = 'application/msword';
export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export type ResumeMime = typeof PDF_MIME | typeof DOC_MIME | typeof DOCX_MIME;

const OLD_WORD_START = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ZIP_START = 'PK\x03\x04';

const toText = (bytes: Uint8Array): string => new TextDecoder('latin1').decode(bytes);

/**
 * What a resume is, read from the file itself. The type a browser sends cannot
 * be trusted: phones leave it empty, and a renamed file carries the wrong one.
 * Used by the job form and by the CMS, so the form never takes a file the CMS
 * will refuse.
 */
export const resumeTypeFromBytes = (bytes: Uint8Array): ResumeMime | null => {
  // PDF readers accept a header anywhere in the first 1,024 bytes.
  const start = toText(bytes.subarray(0, 1024));
  if (start.includes('%PDF-')) return PDF_MIME;
  // Rich text saved with a .doc name is common, and Word opens it.
  if (start.startsWith('{\\rtf')) return DOC_MIME;
  if (start.startsWith(ZIP_START)) return toText(bytes).includes('word/') ? DOCX_MIME : null;
  return OLD_WORD_START.every((byte, index) => bytes[index] === byte) ? DOC_MIME : null;
};
