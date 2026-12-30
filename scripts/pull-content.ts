// Copies the published content from the CMS into the site, before it is built:
//   src/content/data/*.json, public/uploads/* and public/content-version.json
// Published content is public, so this needs no password. If anything is wrong it stops
// without writing, and the live site stays as it is.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { checkSection, cleanSection, sectionKeys, uploadPath } from '../src/content/schema.ts';

const root = new URL('../', import.meta.url);
const file = (path: string) => new URL(path, root);
const { projectId, apiKey } = JSON.parse(readFileSync(file('firebase.web.json'), 'utf8'));
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const project = emulator ? 'demo-ella' : projectId;

interface FirestoreDocument {
  fields: Record<string, { stringValue?: string; integerValue?: string; bytesValue?: string }>;
}

async function read(path: string): Promise<FirestoreDocument['fields'] | null> {
  const host = emulator ? `http://${emulator}` : 'https://firestore.googleapis.com';
  const key = emulator ? '' : `?key=${apiKey}`;
  const response = await fetch(`${host}/v1/projects/${project}/databases/(default)/documents/${path}${key}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Reading ${path} failed with status ${response.status}`);
  return (await response.json() as FirestoreDocument).fields;
}

const signatures = { jpg: 'ffd8ff', pdf: '25504446' };

async function readUpload(path: string) {
  const [, id, extension] = path.match(uploadPath)!;
  const data = (await read(`uploads/${id}`))?.data?.bytesValue;
  if (!data) throw new Error(`The uploaded file ${path} is missing`);
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.toString('hex', 0, 4).startsWith(signatures[extension as 'jpg' | 'pdf'])) {
    throw new Error(`The uploaded file ${path} is not a real ${extension} file`);
  }
  return bytes;
}

async function pull() {
  if (!project) return console.log('The CMS is not connected yet, so the content in the repository is used.');
  const version = (await read('published/meta'))?.version?.integerValue;
  if (!version) return console.log('Nothing has been published in the CMS yet, so the content in the repository is used.');

  const sections: { path: string; json: string }[] = [];
  for (const key of sectionKeys) {
    const path = `src/content/data/${key}.json`;
    const published = (await read(`published/${key}`))?.json?.stringValue;
    if (!published) {
      sections.push({ path, json: readFileSync(file(path), 'utf8') });
      continue;
    }
    const content = cleanSection(key, JSON.parse(published));
    const problems = checkSection(key, content);
    if (problems.length > 0) {
      throw new Error(problems.map(({ path, message }) => `${key}/${path.join('/')}: ${message}`).join('\n'));
    }
    sections.push({ path, json: `${JSON.stringify(content, null, 2)}\n` });
  }

  const used = new Set(sections.flatMap(({ json }) => json.match(/\/uploads\/[A-Za-z0-9-]+\.(jpg|pdf)(?=")/g) ?? []));
  const uploads = new Map<string, Buffer>();
  for (const path of used) {
    // An uploaded file never changes, so one that is already here can stay
    if (!existsSync(file(`public${path}`))) uploads.set(path, await readUpload(path));
  }

  // Everything is fine: now write
  mkdirSync(file('public/uploads'), { recursive: true });
  for (const name of readdirSync(file('public/uploads'))) {
    if (!used.has(`/uploads/${name}`)) rmSync(file(`public/uploads/${name}`));
  }
  for (const [path, bytes] of uploads) writeFileSync(file(`public${path}`), bytes);
  for (const { path, json } of sections) writeFileSync(file(path), json);
  writeFileSync(file('public/content-version.json'), `${JSON.stringify({ version: Number(version) })}\n`);
  console.log(`Content version ${version}: ${sections.length} sections, ${uploads.size} new files.`);
}

pull().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
