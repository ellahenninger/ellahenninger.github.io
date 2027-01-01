import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { isOwnPage, uploadPath, visibleFields } from '../content/schema';
import type { Field, Item, ListField, Problem, SimpleField } from '../content/schema';
import Icon from './Icon';
import { loadUpload, uploadImage, uploadPdf } from './uploads';

interface FieldsProps {
  fields: Field[];
  item: Item;
  /** The item around the list this one is in */
  parent?: Item;
  path?: Problem['path'];
  problems: Problem[];
  /** Also points out empty fields, after trying to publish */
  strict: boolean;
  onChange: (item: Item) => void;
}

const isInside = (path: Problem['path'], start: Problem['path']) => start.every((step, index) => path[index] === step);

/** The form for one item: a section of the site, or an entry of a list */
export default function Fields({ fields, item, parent = {}, path = [], problems, strict, onChange }: FieldsProps) {
  return visibleFields(fields, parent).map(field => {
    const here = [...path, field.key];
    const change = (value: unknown) => onChange({ ...item, [field.key]: value });

    if (field.type === 'list') {
      return (
        <ListEditor
          key={field.key} field={field} item={item} path={here} strict={strict}
          problems={problems.filter(problem => isInside(problem.path, here))} onChange={change}
        />
      );
    }
    const isEmpty = item[field.key] === undefined || item[field.key] === '';
    const problem = strict || !isEmpty ? problems.find(entry => isInside(entry.path, here))?.message : undefined;
    return <SimpleEditor key={field.key} field={field} item={item} problem={problem} onChange={change} />;
  });
}

interface EditorProps {
  field: SimpleField;
  item: Item;
  problem?: string;
  onChange: (value: unknown) => void;
}

function SimpleEditor({ field, item, problem, onChange }: EditorProps) {
  const id = useId();
  const value = item[field.key];
  const text = typeof value === 'string' ? value : '';
  const describedBy = [field.help && `${id}-help`, problem && `${id}-problem`].filter(Boolean).join(' ') || undefined;
  const common = { id, 'aria-describedby': describedBy, 'aria-invalid': problem ? true as const : undefined };
  const optional = !field.required && field.type !== 'checkbox';

  let control: ReactNode;
  switch (field.type) {
    case 'checkbox':
      return (
        <div className="cms-field cms-check">
          <input {...common} type="checkbox" className="cms-switch" checked={value === true} onChange={event => onChange(event.target.checked)} />
          <label htmlFor={id}>{field.label}</label>
          {field.help && <p className="cms-help" id={`${id}-help`}>{field.help}</p>}
        </div>
      );
    case 'textarea':
      control = <textarea {...common} rows={2} value={text} onChange={event => onChange(event.target.value)} />;
      break;
    case 'rich':
      control = <RichEditor common={common} value={text} onChange={onChange} />;
      break;
    case 'lines':
      control = (
        <textarea
          {...common} rows={4} value={Array.isArray(value) ? value.join('\n') : ''}
          onChange={event => onChange(event.target.value.split('\n'))}
        />
      );
      break;
    case 'select':
      control = (
        <select {...common} value={text} onChange={event => onChange(event.target.value)}>
          {field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      );
      break;
    case 'number':
      control = (
        <input
          {...common} type="number" className="short" min={field.min} max={field.max} value={typeof value === 'number' ? value : ''}
          onChange={event => onChange(event.target.value === '' ? undefined : event.target.valueAsNumber)}
        />
      );
      break;
    case 'date':
      control = <input {...common} type="date" className="short" value={text} onChange={event => onChange(event.target.value)} />;
      break;
    case 'link':
      control = <LinkEditor common={common} value={text} title={typeof item.title === 'string' ? item.title : ''} onChange={onChange} />;
      break;
    case 'image':
      control = <UploadEditor common={common} kind="image" upload={file => uploadImage(file, field.maxSide)} value={text} required={field.required} onChange={onChange} />;
      break;
    case 'pdf':
      control = <UploadEditor common={common} kind="pdf" upload={uploadPdf} value={text} required={field.required} onChange={onChange} />;
      break;
    case 'youtube':
      control = <input {...common} type="text" value={text} onChange={event => onChange(findVideoId(event.target.value))} />;
      break;
    default:
      control = <input {...common} type={field.type === 'email' ? 'email' : 'text'} value={text} onChange={event => onChange(event.target.value)} />;
  }

  return (
    <div className="cms-field">
      <label htmlFor={id}>{field.label}{optional && <span> (optional)</span>}</label>
      {control}
      {problem && <p className="cms-problem" id={`${id}-problem`}>{problem}</p>}
      {field.help && <p className="cms-help" id={`${id}-help`}>{field.help}</p>}
    </div>
  );
}

type Common = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true };

/** Accepts every kind of YouTube address, or the id itself */
function findVideoId(text: string) {
  return text.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? text.trim();
}

const shortcutKey = /Mac|iP(hone|ad)/.test(navigator.userAgent) ? '⌘' : 'Ctrl+';

/** A text box with buttons for bold, italic and links */
function RichEditor({ common, value, onChange }: { common: Common; value: string; onChange: (value: string) => void }) {
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [address, setAddress] = useState('');

  function replace(start: number, end: number, before: string, after: string) {
    const chosen = value.slice(start, end) || 'text';
    onChange(value.slice(0, start) + before + chosen + after + value.slice(end));
    requestAnimationFrame(() => {
      boxRef.current?.focus();
      boxRef.current?.setSelectionRange(start + before.length, start + before.length + chosen.length);
    });
  }

  /** The selection without spaces at its ends, which would break the markup */
  function selection(): [number, number] {
    const { selectionStart: start = 0, selectionEnd: end = 0 } = boxRef.current ?? {};
    const chosen = value.slice(start, end);
    return [start + chosen.length - chosen.trimStart().length, end - (chosen.length - chosen.trimEnd().length)];
  }

  function wrap(mark: string) {
    const [start, end] = selection();
    if (start <= end) replace(start, end, mark, mark);
  }

  function toggleLink() {
    setRange(range ? null : selection());
    if (range) boxRef.current?.focus();
  }

  function addLink() {
    const target = address.trim();
    if (!range || !target) return;
    replace(...range, '[', `](${/^(https?:\/\/|mailto:)/i.test(target) ? target : `https://${target}`})`);
    setRange(null);
    setAddress('');
  }

  return (
    <div className="cms-rich">
      <div className="cms-toolbar">
        <button type="button" aria-label="Bold" title={`Bold (${shortcutKey}B)`} onClick={() => wrap('**')}><strong>B</strong></button>
        <button type="button" aria-label="Italic" title={`Italic (${shortcutKey}I)`} onClick={() => wrap('*')}><em>I</em></button>
        <button type="button" aria-label="Link" title={`Link (${shortcutKey}K)`} aria-expanded={range !== null} onClick={toggleLink}><Icon name="link" /></button>
        {range && (
          <span className="cms-link-row">
            <input
              type="text" aria-label="Web address of the link" placeholder="https://" autoFocus value={address}
              onChange={event => setAddress(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') addLink();
                if (event.key === 'Escape') toggleLink();
              }}
            />
            <button type="button" onClick={addLink}>Add</button>
          </span>
        )}
      </div>
      <textarea
        {...common} ref={boxRef} rows={3} value={value} onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
          const action = { b: () => wrap('**'), i: () => wrap('*'), k: toggleLink }[event.key.toLowerCase()];
          if (!action) return;
          event.preventDefault();
          action();
        }}
      />
    </div>
  );
}

/** "Building Bridges: Actor Involvement" becomes "building-bridges-actor-involvement" */
function toPageName(title: string) {
  const words = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.slice(0, 6).join('-') || 'new-paper';
}

function LinkEditor({ common, value, title, onChange }: { common: Common; value: string; title: string; onChange: (value: string) => void }) {
  if (isOwnPage(value)) {
    return (
      <div className="cms-own-page">
        <span id={common.id}>Page on this site: <strong>{value}</strong></span>
        <button type="button" className="cms-quiet" onClick={() => onChange('')}>Use a web address instead</button>
      </div>
    );
  }
  return (
    <div className="cms-own-page">
      <input {...common} type="text" value={value} onChange={event => onChange(event.target.value)} />
      {!value && (
        <button type="button" className="cms-quiet" onClick={() => onChange(`/research/${toPageName(title)}`)}>
          Create a page on this site
        </button>
      )}
    </div>
  );
}

/** Address of an image or PDF: either part of the site, or an upload that is still in the database */
function useFileUrl(value: string) {
  const [found, setFound] = useState<{ path: string; url: string | null }>();
  const isUpload = uploadPath.test(value);

  useEffect(() => {
    if (!isUpload) return;
    let cancelled = false;
    loadUpload(value).then(url => {
      if (!cancelled) setFound({ path: value, url });
    }, console.error);
    return () => {
      cancelled = true;
    };
  }, [value, isUpload]);

  if (!isUpload) return value;
  return found?.path === value ? found.url ?? value : '';
}

interface UploadEditorProps {
  common: Common;
  kind: 'image' | 'pdf';
  /** Stores a file and returns its address */
  upload: (file: File) => Promise<string>;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
}

function UploadEditor({ common, kind, upload, value, required, onChange }: UploadEditorProps) {
  const [status, setStatus] = useState<'idle' | 'busy'>('idle');
  const [error, setError] = useState('');
  const [isOver, setIsOver] = useState(false);
  const url = useFileUrl(value);
  // The form may have changed while the file was on its way
  const changeRef = useRef(onChange);
  useEffect(() => {
    changeRef.current = onChange;
  });

  async function receive(file: File) {
    setStatus('busy');
    setError('');
    try {
      changeRef.current(await upload(file));
    } catch (cause) {
      const isOurs = cause instanceof Error && !('code' in cause);
      if (!isOurs) console.error(cause);
      setError(isOurs ? cause.message : 'The upload did not work. Please try again.');
    }
    setStatus('idle');
  }

  return (
    <div
      className={isOver ? 'cms-upload is-over' : 'cms-upload'}
      onDragOver={event => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setIsOver(false);
        const file = event.dataTransfer.files[0];
        if (file && status === 'idle') void receive(file);
      }}
    >
      {kind === 'image' && url && <img src={url} alt="" />}
      {kind === 'pdf' && url && <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">Open the current PDF</a>}
      <div>
        <label className="cms-file">
          {status === 'busy' ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          <input
            {...common} type="file" accept={kind === 'image' ? 'image/*' : 'application/pdf'} disabled={status === 'busy'}
            onChange={event => {
              const file = event.target.files?.[0];
              if (file) void receive(file);
              event.target.value = '';
            }}
          />
        </label>
        {value && !required && <button type="button" className="cms-quiet" onClick={() => onChange('')}>Remove</button>}
        <span className="cms-drop">or drop a file here</span>
      </div>
      {error && <p className="cms-problem" role="alert">{error}</p>}
    </div>
  );
}

/** Small image in front of a list entry */
function Thumb({ value }: { value: string }) {
  const url = useFileUrl(value);
  return <span className="cms-thumb">{url && <img src={url} alt="" loading="lazy" />}</span>;
}

interface ListEditorProps {
  field: ListField;
  item: Item;
  path: Problem['path'];
  problems: Problem[];
  strict: boolean;
  onChange: (items: Item[]) => void;
}

function ListEditor({ field, item, path, problems, strict, onChange }: ListEditorProps) {
  const items = (item[field.key] ?? []) as Item[];
  const [open, setOpen] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  const order = items.map((_, index) => index);
  if (field.byDate) {
    // Entries without a date are new, so they come first
    const date = (index: number) => (items[index].date as string) || '9999';
    order.sort((a, b) => date(b).localeCompare(date(a)));
  }

  function add() {
    const atEnd = field.byDate || field.addLast;
    const index = atEnd ? items.length : 0;
    onChange(atEnd ? [...items, field.create()] : [field.create(), ...items]);
    setOpen(index);
    setDeleting(null);
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(':scope > .open input, :scope > .open select, :scope > .open textarea')?.focus();
    });
  }

  function remove(index: number) {
    onChange(items.filter((_, other) => other !== index));
    setDeleting(null);
    setOpen(null);
  }

  function move(index: number, by: number) {
    const next = [...items];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
    setDeleting(null);
    if (open === index) setOpen(index + by);
    else if (open === index + by) setOpen(index);
  }

  /** Opens or closes an entry. The row stays under the pointer when another entry closes above it. */
  function toggle(index: number, row: HTMLElement) {
    const before = row.getBoundingClientRect().top;
    flushSync(() => setOpen(open === index ? null : index));
    row.closest('.cms-form')?.scrollBy(0, row.getBoundingClientRect().top - before);
  }

  const imageKey = field.fields.find(entry => entry.type === 'image')?.key;
  const listProblem = problems.find(problem => problem.path.length === path.length)?.message;

  return (
    <section className="cms-list">
      <header>
        <h3>{field.label} <span>{items.length}</span></h3>
        <button type="button" className="cms-add" onClick={add}><Icon name="plus" />Add {field.itemName}</button>
      </header>
      {listProblem && <p className="cms-problem">{listProblem}</p>}
      <ol ref={listRef}>
        {order.map(index => {
          const entry = items[index];
          const here = [...path, index];
          const itemProblems = problems.filter(problem => isInside(problem.path, here));
          const isOpen = open === index;
          const name = field.titleOf(entry) || `New ${field.itemName}`;
          return (
            <li key={typeof entry.id === 'string' ? entry.id : index} className={isOpen ? 'open' : ''}>
              <div className="cms-row">
                <button type="button" className="cms-row-title" aria-expanded={isOpen} onClick={event => toggle(index, event.currentTarget)}>
                  {imageKey && <Thumb value={(entry[imageKey] as string | undefined) ?? ''} />}
                  <span className="cms-row-text">
                    <span>{name}</span>
                    <small>
                      {itemProblems.length > 0 && <b>Not complete</b>}
                      {field.noteOf?.(entry)}
                    </small>
                  </span>
                </button>
                {!field.byDate && (
                  <>
                    <button type="button" className="cms-icon" aria-label={`Move up: ${name}`} title="Move up" disabled={index === 0} onClick={() => move(index, -1)}><Icon name="up" /></button>
                    <button type="button" className="cms-icon" aria-label={`Move down: ${name}`} title="Move down" disabled={index === items.length - 1} onClick={() => move(index, 1)}><Icon name="down" /></button>
                  </>
                )}
                <Icon name="chevron" />
              </div>
              {isOpen && (
                <div className="cms-item">
                  <Fields
                    fields={field.fields} item={entry} parent={item} path={here} problems={itemProblems} strict={strict}
                    onChange={changed => onChange(items.map((other, position) => (position === index ? changed : other)))}
                  />
                  <div className="cms-delete">
                    {deleting === index ? (
                      <>
                        <span>Delete this {field.itemName}?</span>
                        <button type="button" className="cms-danger" onClick={() => remove(index)}>Yes, delete</button>
                        <button type="button" className="cms-quiet" onClick={() => setDeleting(null)}>Keep</button>
                      </>
                    ) : (
                      <button type="button" className="cms-quiet" onClick={() => setDeleting(index)}>Delete {field.itemName}</button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
