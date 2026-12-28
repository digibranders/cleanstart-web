import { ADVISORY_STATUS_OPTIONS } from '../../../../../lib/advisory-status';
import { APPLICATION_STAGES, STAGE_LABELS } from '../../../../../lib/careers/stages';

export type ListFilterFieldConfig =
  | {
      readonly kind: 'options';
      readonly name: string;
      readonly label: string;
      readonly options: ReadonlyArray<{ readonly label: string; readonly value: string }>;
    }
  | {
      readonly kind: 'relationship';
      readonly name: string;
      readonly label: string;
      readonly relationTo: string;
      /** Field on the related collection used as the option label. Defaults to 'name'. */
      readonly labelField?: string;
    }
  | {
      /** A range of days on a timestamp field, read as India time. */
      readonly kind: 'date';
      readonly name: string;
      readonly label: string;
    };

const STATUS_FILTER: ListFilterFieldConfig = {
  kind: 'options',
  name: '_status',
  label: 'Status',
  options: [
    { label: 'Draft', value: 'draft' },
    { label: 'Published', value: 'published' },
  ],
};

/** The answers the careers form offers (`JobApplyForm.tsx` in apps/web); the stored value is the label. */
const HEARD_FROM = ['LinkedIn', 'Job board', 'Referral', 'Search engine', 'Event / conference', 'Other'] as const;

/**
 * Per-collection multiselect filter definitions for the list-view filter
 * bar (`ListFilterBar`). A collection with no entry here renders no bar —
 * the mechanism is opt-in per collection, not automatic for every list.
 */
export const LIST_FILTER_FIELDS: Record<string, ReadonlyArray<ListFilterFieldConfig>> = {
  blogs: [
    { kind: 'relationship', name: 'categories', label: 'Category', relationTo: 'categories' },
    { kind: 'relationship', name: 'authors', label: 'Author', relationTo: 'authors' },
    STATUS_FILTER,
  ],
  advisories: [
    { kind: 'options', name: 'fixStatus', label: 'Status', options: ADVISORY_STATUS_OPTIONS },
    STATUS_FILTER,
  ],
  videos: [
    {
      kind: 'options',
      name: 'format',
      label: 'Category',
      options: [
        { label: 'Explainer', value: 'explainer' },
        { label: 'Product demo', value: 'demo' },
      ],
    },
    {
      kind: 'options',
      name: 'syncState',
      label: 'Review state',
      options: [
        { label: 'Needs review', value: 'needs-review' },
        { label: 'Synced', value: 'synced' },
        { label: 'Missing on YouTube', value: 'missing' },
        { label: 'Manual', value: 'manual' },
      ],
    },
    { kind: 'relationship', name: 'topics', label: 'Topic', relationTo: 'videoTopics' },
    STATUS_FILTER,
  ],
  news: [
    {
      kind: 'relationship',
      name: 'newsCategories',
      label: 'Category',
      relationTo: 'newsCategories',
    },
    { kind: 'relationship', name: 'authors', label: 'Author', relationTo: 'authors' },
    STATUS_FILTER,
  ],
  guides: [
    { kind: 'relationship', name: 'authors', label: 'Author', relationTo: 'authors' },
    STATUS_FILTER,
  ],
  'case-studies': [
    { kind: 'relationship', name: 'industryRef', label: 'Industry', relationTo: 'industries' },
    STATUS_FILTER,
  ],
  knowledgeBase: [
    {
      kind: 'relationship',
      name: 'category',
      label: 'Category',
      relationTo: 'knowledgeCategories',
    },
    STATUS_FILTER,
  ],
  events: [
    {
      kind: 'options',
      name: 'registrationMode',
      label: 'Registration',
      options: [
        { label: 'In-house form', value: 'internal' },
        { label: 'External URL', value: 'external' },
      ],
    },
    {
      kind: 'options',
      name: 'eventStatus',
      label: 'Event status',
      options: [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Postponed', value: 'postponed' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    STATUS_FILTER,
  ],
  'career-applications': [
    { kind: 'relationship', name: 'job', label: 'Role', relationTo: 'jobs', labelField: 'title' },
    {
      kind: 'options',
      name: 'stage',
      label: 'Stage',
      options: APPLICATION_STAGES.map((value) => ({ label: STAGE_LABELS[value], value })),
    },
    { kind: 'date', name: 'createdAt', label: 'Applied' },
    {
      kind: 'options',
      name: 'howDidYouHear',
      label: 'Heard from',
      options: HEARD_FROM.map((value) => ({ label: value, value })),
    },
    {
      kind: 'options',
      name: 'turnstilePassed',
      label: 'Human check',
      options: [
        { label: 'Passed', value: 'true' },
        { label: 'Not verified', value: 'false' },
      ],
    },
  ],
  resumes: [
    {
      kind: 'options',
      name: 'mimeType',
      label: 'File type',
      options: [
        { label: 'PDF', value: 'application/pdf' },
        { label: 'Word (docx)', value: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
        { label: 'Word (doc)', value: 'application/msword' },
      ],
    },
    { kind: 'date', name: 'createdAt', label: 'Received' },
  ],
};

export type ListSort = { readonly label: string; readonly value: string };

/** Ready-made orders for the list header. Column headers still sort too. */
export const LIST_SORTS: Record<string, ReadonlyArray<ListSort>> = {
  'career-applications': [
    { label: 'Newest first', value: '-createdAt' },
    { label: 'Oldest first', value: 'createdAt' },
    { label: 'Name, A to Z', value: 'firstName' },
    { label: 'Last stage change', value: '-stageChangedAt' },
  ],
};
