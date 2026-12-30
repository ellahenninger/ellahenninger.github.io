import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Show at once, without the animation */
  skip?: boolean;
}

/** Fades its content in the first time it scrolls into view. */
export default function Reveal({ children, className = '', skip = false }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || skip) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add('is-visible');
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [skip]);

  return (
    <div ref={ref} className={`${skip ? '' : 'reveal '}${className}`}>
      {children}
    </div>
  );
}
