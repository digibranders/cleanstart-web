"use client";

import { Checkbox } from "@base-ui/react/checkbox";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown, Info, Search, X } from "lucide-react";
import styles from "./CleanSightDemo.module.css";

export interface DemoSelectOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

export function DemoSelect<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  prefix,
}: {
  ariaLabel: string;
  value: T;
  options: readonly DemoSelectOption<T>[];
  onChange: (value: T) => void;
  prefix?: string;
}): React.ReactElement {
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
      items={options.map((o) => ({ value: o.value, label: o.label }))}
    >
      <Select.Trigger aria-label={ariaLabel} className={styles.selectTrigger}>
        {prefix && <span className={styles.selectPrefix}>{prefix}</span>}
        <Select.Value className={styles.selectValue} />
        <Select.Icon className={styles.selectIcon}>
          <ChevronDown aria-hidden="true" size={12} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={5} align="start" alignItemWithTrigger={false} className={styles.selectPositioner}>
          <Select.Popup data-lenis-prevent className={styles.selectPopup}>
            <Select.List className={styles.selectList}>
              {options.map((option) => (
                <Select.Item key={option.value} value={option.value} className={styles.selectItem}>
                  <Select.ItemIndicator className={styles.selectIndicator}>
                    <Check aria-hidden="true" size={11} strokeWidth={2.5} />
                  </Select.ItemIndicator>
                  <Select.ItemText className={styles.selectItemText}>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

export function DemoCheckbox({
  checked,
  indeterminate = false,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}): React.ReactElement {
  return (
    <Checkbox.Root
      checked={checked}
      indeterminate={indeterminate}
      onCheckedChange={(next) => onChange(Boolean(next))}
      aria-label={ariaLabel}
      className={styles.checkboxRoot}
    >
      <Checkbox.Indicator className={styles.checkboxIndicator}>
        <Check aria-hidden="true" size={10} strokeWidth={3} />
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

export function DemoSearchInput({
  ariaLabel,
  placeholder,
  value,
  onChange,
}: {
  ariaLabel: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}): React.ReactElement {
  return (
    <label className={styles.search}>
      <Search aria-hidden="true" size={13} className={styles.muted} />
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value.length > 0 && (
        <button
          type="button"
          className={styles.searchClear}
          aria-label="Clear search"
          onClick={() => onChange("")}
        >
          <X aria-hidden="true" size={11} />
        </button>
      )}
    </label>
  );
}

export function InfoDot({
  label,
  text,
  align = "end",
}: {
  label?: string;
  text?: string;
  align?: "start" | "end";
}): React.ReactElement {
  if (!text) {
    return (
      <span className={styles.infoIcon} aria-hidden="true">
        <Info size={11} />
      </span>
    );
  }
  return (
    <span className={styles.hint}>
      <button type="button" className={styles.hintButton} aria-label={`${label}: ${text}`}>
        <Info aria-hidden="true" size={11} />
      </button>
      <span className={styles.hintText} data-align={align} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
