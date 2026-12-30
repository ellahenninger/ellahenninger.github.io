import type { Content } from './types';
import home from './data/home.json';
import about from './data/about.json';
import research from './data/research.json';
import teaching from './data/teaching.json';
import cv from './data/cv.json';
import contact from './data/contact.json';

/** The content this version of the site was built with */
export const bundledContent = { home, about, research, teaching, cv, contact } as Content;
