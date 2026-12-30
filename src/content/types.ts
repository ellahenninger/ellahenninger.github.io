export type ProjectType = 'Publication' | 'Work in progress' | 'Policy brief';

export interface Project {
  id: string;
  type: ProjectType;
  title: string;
  authors?: string;
  journal?: string;
  /** ISO format (YYYY-MM-DD) */
  date?: string;
  /** A web address, or /research/<name> for a page on this site */
  link: string;
  description?: string;
  abstract?: string;
  thumbnail?: string;
  /** Photos fill the frame; charts and maps are shown whole */
  isPhoto?: boolean;
}

export interface TeachingClass {
  title: string;
  term: string;
  institution: string;
  description?: string;
  link?: string;
}

export interface Workshop {
  title: string;
  description?: string;
  location?: string;
  date: string;
}

export interface CvItem {
  years?: string;
  title?: string;
  /** Short name for the timeline */
  short?: string;
  /** Language level on the six-step European scale (A1 = 1, C2 = 6) */
  level?: number;
  content?: string;
}

/** "periods" sections also appear on the timeline */
export type CvLayout = 'periods' | 'skills' | 'journals' | 'list';

export interface CvSection {
  title: string;
  layout: CvLayout;
  /** Name on the timeline, when it differs from the title */
  lane?: string;
  items: CvItem[];
}

/** Everything the CMS can edit. Texts may contain **bold**, *italic* and [links](https://…). */
export interface Content {
  home: { portrait: string; role: string; intro: string; interests: string[] };
  about: { research: string; findings: string; videoId?: string; videoPoster?: string; workshops: Workshop[] };
  research: { projects: Project[] };
  teaching: { classes: TeachingClass[] };
  cv: { pdf?: string; sections: CvSection[] };
  contact: {
    address: string;
    email: string;
    profile?: string;
    mapQuery?: string;
    github?: string;
    linkedin?: string;
    scholar?: string;
    orcid?: string;
  };
}

export type SectionKey = keyof Content;
