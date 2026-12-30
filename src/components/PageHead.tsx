import type { ReactNode } from 'react';
import './PageHead.css';

interface PageHeadProps {
  title: string;
  children?: ReactNode;
}

/** Page title, with room for an action next to it */
export default function PageHead({ title, children }: PageHeadProps) {
  return (
    <div className="page-head">
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}
