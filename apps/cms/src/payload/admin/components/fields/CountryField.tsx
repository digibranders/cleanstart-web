'use client';

import type { TextFieldClientProps } from 'payload';
import type { ReactElement } from 'react';

import { COUNTRY_OPTIONS } from '../../../lib/countries';
import { SelectField } from './SelectField';

/** Pick a country by name for a text field that stores its two-letter code. */
export const CountryField = ({ field, path }: TextFieldClientProps): ReactElement => {
  const { admin: _textOnly, ...shared } = field;
  return (
    <SelectField path={path} field={{ ...shared, type: 'select', hasMany: false, options: [...COUNTRY_OPTIONS] }} />
  );
};
