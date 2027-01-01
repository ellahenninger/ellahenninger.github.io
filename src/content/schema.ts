// Describes every editable field. The CMS builds its forms from this, and both the CMS and
// the publishing script check content against it. Node runs this file directly, so it may
// only import other plain TypeScript files, with their extension.
import { readPeriod } from './periods.ts';
import type { Content, SectionKey } from './types.ts';

interface Common {
  key: string;
  label: string;
  help?: string;
  required?: boolean;
  /** Shows the field only when this is true for the item around the list, e.g. the CV section */
  when?: (parent: Item) => boolean;
}

export type Item = Record<string, unknown>;

export type SimpleField = Common & (
  | { type: 'text' | 'textarea' | 'rich' | 'url' | 'email' | 'date' | 'period' | 'youtube' | 'pdf' | 'checkbox' }
  /** Uploads are scaled down to this many pixels, about twice the size shown */
  | { type: 'image'; maxSide: number }
  /** A web address, or a page on this site */
  | { type: 'link' }
  /** One text per line */
  | { type: 'lines' }
  | { type: 'number'; min: number; max: number }
  | { type: 'select'; options: { value: string; label: string }[] }
);

export type ListField = Common & {
  type: 'list';
  itemName: string;
  fields: Field[];
  /** Sorted by date, newest first, instead of by hand */
  byDate?: boolean;
  /** New items go to the end of the list instead of the start */
  addLast?: boolean;
  titleOf: (item: Item) => string;
  noteOf?: (item: Item) => string;
  create: () => Item;
};

export type Field = SimpleField | ListField;

export interface SectionSchema {
  title: string;
  help?: string;
  /** Page that shows this content */
  page: string;
  fields: Field[];
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const plain = (value: unknown) => text(value).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*/g, '');
const markupHelp = 'Select text and use the buttons to make it bold, italic or a link.';
const paragraphHelp = `Leave an empty line between paragraphs. ${markupHelp}`;

const cvItemFields: Field[] = [
  { key: 'years', label: 'Period', type: 'period', required: true, help: 'For example “Sept. 2021 – June 2023” or “since July 2023”.', when: section => section.layout === 'periods' },
  { key: 'years', label: 'Year', type: 'text', when: section => section.layout === 'list' },
  { key: 'title', label: 'Title', type: 'text', required: true, when: section => section.layout === 'periods' || section.layout === 'skills' },
  { key: 'short', label: 'Short name on the timeline', type: 'text', help: 'One or two words, for example “Mannheim”.', when: section => section.layout === 'periods' },
  { key: 'content', label: 'Text', type: 'rich', help: markupHelp, when: section => section.layout !== 'journals' },
  { key: 'content', label: 'Journals', type: 'textarea', required: true, help: 'Separate the names with commas.', when: section => section.layout === 'journals' },
  { key: 'level', label: 'Language level', type: 'number', min: 1, max: 6, help: 'From 1 (A1) to 6 (C2). Leave empty for no bar.', when: section => section.layout === 'skills' },
];

export const schema: Record<SectionKey, SectionSchema> = {
  home: {
    title: 'Home',
    page: '/',
    fields: [
      { key: 'portrait', label: 'Portrait', type: 'image', maxSide: 1000, required: true },
      { key: 'role', label: 'Role', type: 'textarea', required: true, help: 'Each line appears on its own line.' },
      { key: 'intro', label: 'Introduction', type: 'rich', required: true, help: markupHelp },
      { key: 'interests', label: 'Research interests', type: 'lines', help: 'One per line.' },
    ],
  },
  about: {
    title: 'About',
    page: '/about',
    fields: [
      { key: 'research', label: 'My Research', type: 'rich', required: true, help: paragraphHelp },
      { key: 'findings', label: 'Key Research Findings', type: 'rich', help: paragraphHelp },
      { key: 'videoId', label: 'YouTube video', type: 'youtube', help: 'Paste the address of the video. Leave empty for no video.' },
      { key: 'videoPoster', label: 'Video cover image', type: 'image', maxSide: 1280, help: 'Shown until the visitor presses play.' },
      {
        key: 'workshops', label: 'Workshops & Conferences', type: 'list', itemName: 'workshop', byDate: true,
        titleOf: item => text(item.title), noteOf: item => [text(item.date), text(item.location)].filter(Boolean).join(' · '),
        create: () => ({ title: '', description: 'Paper presentation', location: '', date: '' }),
        fields: [
          { key: 'title', label: 'Title', type: 'text', required: true },
          { key: 'description', label: 'What you did', type: 'text' },
          { key: 'location', label: 'Place', type: 'text' },
          { key: 'date', label: 'Date', type: 'date', required: true },
        ],
      },
    ],
  },
  research: {
    title: 'Research',
    page: '/research',
    help: 'The page sorts entries by date, newest first. Publications also appear on the CV timeline.',
    fields: [
      {
        key: 'projects', label: 'Entries', type: 'list', itemName: 'entry', byDate: true,
        titleOf: item => text(item.title), noteOf: item => [text(item.type), text(item.journal), text(item.date).slice(0, 4)].filter(Boolean).join(' · '),
        create: () => ({ id: crypto.randomUUID(), type: 'Publication', title: '', authors: 'Ella Henninger', link: '', date: '' }),
        fields: [
          {
            key: 'type', label: 'Type', type: 'select', required: true,
            options: ['Publication', 'Work in progress', 'Policy brief'].map(value => ({ value, label: value })),
          },
          { key: 'title', label: 'Title', type: 'text', required: true },
          { key: 'authors', label: 'Authors', type: 'text', required: true, help: 'Separate the names with commas. “Ella Henninger” appears in bold.' },
          { key: 'journal', label: 'Journal', type: 'text' },
          { key: 'date', label: 'Date', type: 'date', required: true, help: 'Sets the order. The page shows only the year.' },
          { key: 'link', label: 'Link', type: 'link', required: true, help: 'The address of the paper. No address yet? Create a page for it on this site.' },
          { key: 'description', label: 'Short description', type: 'textarea', help: 'One sentence. Not shown for photo tiles.' },
          { key: 'abstract', label: 'Abstract', type: 'rich', help: markupHelp },
          { key: 'thumbnail', label: 'Image', type: 'image', maxSide: 800 },
          { key: 'isPhoto', label: 'Show as a photo tile', type: 'checkbox', help: 'For photos. Leave off for charts and maps, so nothing is cut off.' },
        ],
      },
    ],
  },
  teaching: {
    title: 'Teaching',
    page: '/teaching',
    help: 'Courses are grouped by institution.',
    fields: [
      {
        key: 'classes', label: 'Courses', type: 'list', itemName: 'course',
        titleOf: item => text(item.title), noteOf: item => [text(item.institution), text(item.term)].filter(Boolean).join(' · '),
        create: () => ({ title: '', term: '', institution: 'ETH Zurich', description: '' }),
        fields: [
          { key: 'title', label: 'Title', type: 'text', required: true },
          { key: 'term', label: 'Term', type: 'text', required: true, help: 'For example “Spring 2026”.' },
          { key: 'institution', label: 'Institution', type: 'text', required: true },
          { key: 'description', label: 'Description', type: 'rich', help: markupHelp },
          { key: 'link', label: 'More information', type: 'url', help: 'Optional web address.' },
        ],
      },
    ],
  },
  cv: {
    title: 'CV',
    page: '/cv',
    fields: [
      { key: 'pdf', label: 'PDF to download', type: 'pdf' },
      {
        key: 'sections', label: 'Sections', type: 'list', itemName: 'section', addLast: true,
        titleOf: item => text(item.title), noteOf: item => `${(item.items as Item[] | undefined)?.length ?? 0} entries`,
        create: () => ({ title: '', layout: 'list', items: [] }),
        fields: [
          { key: 'title', label: 'Title', type: 'text', required: true },
          {
            key: 'layout', label: 'Style', type: 'select', required: true,
            options: [
              { value: 'list', label: 'List' },
              { value: 'periods', label: 'Periods, also shown on the timeline' },
              { value: 'skills', label: 'Skills' },
              { value: 'journals', label: 'Journal names' },
            ],
          },
          { key: 'lane', label: 'Name on the timeline', type: 'text', help: 'One word. Leave empty to use the title. Only for sections with periods.' },
          {
            key: 'items', label: 'Entries', type: 'list', itemName: 'entry',
            titleOf: item => text(item.title) || plain(item.content), noteOf: item => text(item.years),
            create: () => ({}),
            fields: cvItemFields,
          },
        ],
      },
    ],
  },
  contact: {
    title: 'Contact & links',
    page: '/about',
    help: 'The contact block on the About page, and the icons at the bottom of every page.',
    fields: [
      { key: 'address', label: 'Address', type: 'rich', required: true, help: markupHelp },
      { key: 'email', label: 'Email', type: 'email', required: true },
      { key: 'profile', label: 'ETH profile', type: 'url' },
      { key: 'mapQuery', label: 'Place on the map', type: 'text', help: 'What you would type into Google Maps. Leave empty for no map.' },
      { key: 'github', label: 'GitHub', type: 'url', help: 'Leave a link empty to remove its icon.' },
      { key: 'linkedin', label: 'LinkedIn', type: 'url' },
      { key: 'scholar', label: 'Google Scholar', type: 'url' },
      { key: 'orcid', label: 'ORCID', type: 'url' },
    ],
  },
};

export const sectionKeys = Object.keys(schema) as SectionKey[];

/** Files uploaded in the CMS. The name doubles as the id in the database. */
export const uploadPath = /^\/uploads\/([A-Za-z0-9-]{8,64})\.(jpg|pdf)$/;
const builtInImage = /^\/Images\/[^?#]+\.(jpe?g|png|webp)$/i;
const builtInPdf = /^\/files\/[^?#]+\.pdf$/i;
const webAddress = /^https?:\/\/[^\s/]+\.[^\s]+$/i;
const ownPage = /^\/research\/[a-z0-9]+(-[a-z0-9]+)*$/;

export function isOwnPage(link: string) {
  return ownPage.test(link);
}

export interface Problem {
  /** Where, for example ["projects", 3, "title"] */
  path: (string | number)[];
  message: string;
}

/** The fields that apply to an item, given the item around its list */
export function visibleFields(fields: Field[], parent: Item) {
  return fields.filter(field => !field.when || field.when(parent));
}

function checkFormat(field: SimpleField, value: string): string | null {
  switch (field.type) {
    case 'url':
      return webAddress.test(value) ? null : 'Enter a full web address, starting with https://';
    case 'link':
      return webAddress.test(value) || ownPage.test(value) ? null : 'Enter a full web address, starting with https://, or create a page on this site.';
    case 'email':
      return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(value) ? null : 'Enter a valid email address.';
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? null : 'Choose a date.';
    case 'period':
      return readPeriod(value) ? null : 'Write it like “Sept. 2021 – June 2023” or “since July 2023”.';
    case 'youtube':
      return /^[\w-]{11}$/.test(value) ? null : 'This is not the address of a YouTube video.';
    case 'image':
      return builtInImage.test(value) || (uploadPath.test(value) && value.endsWith('.jpg')) ? null : 'Upload the image again.';
    case 'pdf':
      return builtInPdf.test(value) || (uploadPath.test(value) && value.endsWith('.pdf')) ? null : 'Upload the PDF again.';
    case 'select':
      return field.options.some(option => option.value === value) ? null : 'Choose one of the options.';
    default:
      return null;
  }
}

/** Keeps only known, filled-in fields, in a fixed order, so two versions can be compared */
function cleanFields(fields: Field[], value: Item, parent: Item): Item {
  const result: Item = typeof value.id === 'string' ? { id: value.id } : {};
  for (const field of visibleFields(fields, parent)) {
    const entry = value[field.key];
    if (field.type === 'list') {
      result[field.key] = (Array.isArray(entry) ? entry : []).map(item => cleanFields(field.fields, item as Item, value));
    } else if (field.type === 'lines') {
      result[field.key] = (Array.isArray(entry) ? entry : []).map(line => text(line).trim()).filter(Boolean);
    } else if (field.type === 'checkbox') {
      if (entry === true) result[field.key] = true;
    } else if (field.type === 'number') {
      if (typeof entry === 'number') result[field.key] = entry;
    } else if (text(entry).trim()) {
      result[field.key] = text(entry).trim();
    } else if (field.required) {
      result[field.key] = '';
    }
  }
  return result;
}

export function cleanSection<K extends SectionKey>(key: K, value: unknown): Content[K] {
  const item = value && typeof value === 'object' ? value as Item : {};
  return cleanFields(schema[key].fields, item, {}) as unknown as Content[K];
}

function checkFields(fields: Field[], value: Item, parent: Item, path: Problem['path']): Problem[] {
  return visibleFields(fields, parent).flatMap((field): Problem[] => {
    const entry = value[field.key];
    const here = [...path, field.key];
    if (field.type === 'list') {
      return ((entry ?? []) as Item[]).flatMap((item, index) => checkFields(field.fields, item, value, [...here, index]));
    }
    if (field.type === 'number') {
      const isFine = entry === undefined || (typeof entry === 'number' && Number.isInteger(entry) && entry >= field.min && entry <= field.max);
      return isFine ? [] : [{ path: here, message: `Enter a whole number from ${field.min} to ${field.max}.` }];
    }
    if (field.type === 'checkbox' || field.type === 'lines') return [];
    const written = text(entry).trim();
    if (!written) return field.required ? [{ path: here, message: 'This field is needed.' }] : [];
    const message = checkFormat(field, written);
    return message ? [{ path: here, message }] : [];
  });
}

export function checkSection(key: SectionKey, value: unknown): Problem[] {
  const problems = checkFields(schema[key].fields, value as Item, {}, []);
  if (key === 'research') {
    const { projects } = value as Content['research'];
    projects.forEach((project, index) => {
      if (isOwnPage(project.link) && projects.findIndex(other => other.link === project.link) < index) {
        problems.push({ path: ['projects', index, 'link'], message: 'Another entry already uses this page address.' });
      }
    });
  }
  if (key === 'cv' && (value as Content['cv']).sections.length === 0) {
    problems.push({ path: ['sections'], message: 'The CV needs at least one section.' });
  }
  return problems;
}
