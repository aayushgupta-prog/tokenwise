"use client";

interface ChoiceGroupProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value | null;
  onChange: (value: Value) => void;
}

/** Buttons where at most one is on. Wraps on narrow screens. */
export function ChoiceGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceGroupProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-x-1 gap-y-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 cursor-pointer rounded-control border border-transparent px-2 text-sm min-[400px]:px-3.5 min-[400px]:text-[0.9375rem] font-medium text-muted transition-[background-color,border-color,color,transform] duration-150 ease-out hover:text-ink active:scale-[0.97] aria-pressed:border-line-strong aria-pressed:bg-raised aria-pressed:text-ink"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
