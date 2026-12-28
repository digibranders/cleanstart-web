/** Every ISO 3166-1 alpha-2 code. The names come from the browser, so only the codes are kept here. */
const CODES =
  `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
  CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
  GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
  KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT
  MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW
  SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ
  UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/);

/** What people type when it is neither the listed name nor the code. */
const OTHER_NAMES: Readonly<Record<string, ReadonlyArray<string>>> = {
  AE: ['UAE'],
  CI: ['Ivory Coast'],
  CZ: ['Czech Republic'],
  GB: ['UK', 'Great Britain', 'England', 'Scotland', 'Wales'],
  KR: ['Republic of Korea'],
  MM: ['Burma'],
  NL: ['Holland'],
  SZ: ['Swaziland'],
  TR: ['Turkey'],
  US: ['USA', 'America'],
};

export type CountryOption = {
  /** Two-letter code, which is what gets saved. */
  readonly value: string;
  readonly label: string;
  readonly keywords: ReadonlyArray<string>;
};

const names = new Intl.DisplayNames(['en'], { type: 'region' });

export const COUNTRY_OPTIONS: ReadonlyArray<CountryOption> = CODES.map((code) => ({
  value: code,
  label: names.of(code) ?? code,
  keywords: [code, ...(OTHER_NAMES[code] ?? [])],
})).sort((a, b) => a.label.localeCompare(b.label, 'en'));
