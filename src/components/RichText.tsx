import type { ReactNode } from 'react';

// [text](address), **bold** or *italic*. An address may contain one pair of brackets, as some DOIs do.
const markup = /\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*(.+?)\*/;
const safeAddress = /^(https?:\/\/|mailto:)/i;

function format(text: string, linkClass?: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let rest = text;
  for (let match = rest.match(markup); match; match = rest.match(markup)) {
    const [all, linkText, address, bold, italic] = match;
    if (match.index) parts.push(rest.slice(0, match.index));
    const key = parts.length;
    if (bold) parts.push(<strong key={key}>{format(bold, linkClass)}</strong>);
    else if (italic) parts.push(<em key={key}>{format(italic, linkClass)}</em>);
    else if (safeAddress.test(address)) {
      parts.push(<a key={key} href={address} target="_blank" rel="noopener noreferrer" className={linkClass}>{linkText}</a>);
    } else parts.push(linkText);
    rest = rest.slice(match.index! + all.length);
  }
  if (rest) parts.push(rest);
  return parts;
}

/** Text with simple markup on one line of the page flow */
export default function RichText({ text = '', linkClass }: { text?: string; linkClass?: string }) {
  return <>{format(text, linkClass)}</>;
}

/** Several paragraphs, separated by empty lines */
export function Paragraphs({ text = '', linkClass }: { text?: string; linkClass?: string }) {
  return text.split(/\n\s*\n/).filter(part => part.trim()).map((part, index) => (
    <p key={index}><RichText text={part.trim()} linkClass={linkClass} /></p>
  ));
}
