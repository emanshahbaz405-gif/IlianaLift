import { useLanguage } from '@/i18n/useLanguage';
import type { TranslationKey } from '@/i18n/translations';
import { CATEGORY_FIELDS, type ElevatorCategory, type FieldDef, type Specs } from '@/lib/elevatorCatalog';

interface SpecsFormProps {
  category: ElevatorCategory;
  specs: Specs;
  onChange: (key: string, value: string | number) => void;
  issues: Map<string, 'required' | 'range'>;
  /** Optional subset of field keys to render (used by the guided, step-by-step form). */
  fieldKeys?: readonly string[];
}

export function SpecsForm({ category, specs, onChange, issues, fieldKeys }: SpecsFormProps) {
  const { t } = useLanguage();
  const fields = CATEGORY_FIELDS[category].filter((field) => !fieldKeys || fieldKeys.includes(field.key));

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((field) => (
        <SpecField
          key={field.key}
          field={field}
          label={t(`field.${field.key}` as TranslationKey)}
          value={specs[field.key] ?? ''}
          onChange={(value) => onChange(field.key, value)}
          issue={issues.get(field.key)}
        />
      ))}
    </div>
  );
}

interface SpecFieldProps {
  field: FieldDef;
  label: string;
  value: string | number;
  onChange: (value: string | number) => void;
  issue?: 'required' | 'range';
}

function SpecField({ field, label, value, onChange, issue }: SpecFieldProps) {
  const { t } = useLanguage();

  const showError = Boolean(issue);
  const errorText =
    issue === 'required'
      ? t('designer.errorRequired', { field: label })
      : field.kind === 'number'
        ? t('designer.errorRange', { field: label, min: field.min, max: field.max })
        : t('designer.errorRequired', { field: label });

  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-primary-900">{label}</span>

      {field.kind === 'select' ? (
        <select
          className="input-field"
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
        >
          {field.options.map((option) => (
            <option key={option} value={option}>
              {t(`option.${option}` as TranslationKey)}
            </option>
          ))}
        </select>
      ) : (
        <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-primary-500 focus-within:ring-4 focus-within:ring-primary-100">
          <input
            className="w-full bg-transparent px-4 py-3 text-sm text-primary-950 placeholder:text-slate-400 focus:outline-none"
            type="number"
            inputMode="decimal"
            min={field.min}
            max={field.max}
            step={field.step}
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
          />
          {field.unit && (
            <span className="flex items-center border-s border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-500" dir="ltr">
              {field.unit}
            </span>
          )}
        </div>
      )}

      {showError && <span className="block text-xs text-error-600">{errorText}</span>}
    </label>
  );
}
