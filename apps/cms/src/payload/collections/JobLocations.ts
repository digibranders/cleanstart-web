import type { CollectionConfig } from 'payload';

import { isAdminEditorOrHr } from '../access';
import { slugField } from '../fields/slug';

const ISO_3166_ALPHA_2 = /^[A-Z]{2}$/;

export const JobLocations: CollectionConfig = {
  slug: 'jobLocations',
  labels: { singular: 'Job location', plural: 'Job locations' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'type', 'isoCountry', 'updatedAt'],
    group: 'Taxonomies',
  },
  access: {
    read: () => true,
    create: isAdminEditorOrHr,
    update: isAdminEditorOrHr,
    delete: isAdminEditorOrHr,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField({ source: 'name' }),
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'city',
      options: [
        { label: 'Country', value: 'country' },
        { label: 'Region', value: 'region' },
        { label: 'City', value: 'city' },
      ],
    },
    {
      name: 'isoCountry',
      // Text, not select: a select would need a database enum of every country.
      type: 'text',
      label: 'Country',
      required: true,
      admin: {
        components: {
          Field: '@/payload/admin/components/fields/CountryField.tsx#CountryField',
        },
      },
      validate: (value: string | string[] | null | undefined): true | string => {
        if (typeof value !== 'string' || !ISO_3166_ALPHA_2.test(value)) {
          return 'Pick a country from the list.';
        }
        return true;
      },
    },
  ],
  timestamps: true,
};
