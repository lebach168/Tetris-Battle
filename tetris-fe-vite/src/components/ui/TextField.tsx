import { type ComponentProps, useId } from 'react';

export default function TextField({
  label,
  hideLabel = false,
  className = '',
  ...props
}: ComponentProps<'input'> & { label: string; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </label>
      <input
        id={id}
        className="h-11 w-full border-[3px] border-line bg-white px-3 placeholder:text-ink-soft focus:border-ink focus:outline-none"
        {...props}
      />
    </div>
  );
}
