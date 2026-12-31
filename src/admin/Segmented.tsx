import Icon from './Icon';
import type { IconName } from './Icon';

interface SegmentedProps<T extends string> {
  label: string;
  className: string;
  options: { value: T; label: string; icon: IconName }[];
  value: T;
  onChange: (value: T) => void;
}

/** A switch between a few views, with a marker that slides to the chosen one */
export default function Segmented<T extends string>({ label, className, options, value, onChange }: SegmentedProps<T>) {
  const at = options.findIndex(option => option.value === value);
  return (
    <div role="group" aria-label={label} className={`cms-segmented ${className}`} style={{ '--at': at } as React.CSSProperties}>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          <Icon name={option.icon} />
          {option.label}
        </button>
      ))}
    </div>
  );
}
