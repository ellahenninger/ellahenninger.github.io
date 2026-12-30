import { Bytes, doc, getDoc, setDoc } from 'firebase/firestore';
import { uploadPath } from '../content/schema';
import { db } from './firebase';

// Files are kept in the database itself, which avoids a paid Firebase plan. One document holds up to 1 MB.
const MAX_BYTES = 950_000;
const MAX_SIDE = 1400;

const loaded = new Map<string, Promise<string | null>>();

/** Makes an uploaded file viewable here, before it is part of the published site */
export function loadUpload(path: string) {
  let url = loaded.get(path);
  if (!url) {
    const [, id, extension] = path.match(uploadPath)!;
    url = getDoc(doc(db, 'uploads', id)).then(snapshot => {
      if (!snapshot.exists()) return null;
      const bytes = (snapshot.data().data as Bytes).toUint8Array();
      const type = extension === 'pdf' ? 'application/pdf' : 'image/jpeg';
      return URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
    });
    // A failed download may be tried again later
    url.catch(() => loaded.delete(path));
    loaded.set(path, url);
  }
  return url;
}

async function save(blob: Blob, extension: 'jpg' | 'pdf') {
  const id = crypto.randomUUID();
  const data = Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer()));
  await setDoc(doc(db, 'uploads', id), { type: blob.type, data });
  return `/uploads/${id}.${extension}`;
}

async function readImage(file: File) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error('This file is not an image the browser can read. Use a JPG or PNG.');
  }
}

/** Scales the image down and saves it. This also removes hidden data such as the place a photo was taken. */
export async function uploadImage(file: File) {
  const image = await readImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.88, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES) return save(blob, 'jpg');
  }
  throw new Error('This image is too detailed. Try a smaller version.');
}

export async function uploadPdf(file: File) {
  const start = await file.slice(0, 4).text();
  if (start !== '%PDF') throw new Error('This file is not a PDF.');
  if (file.size > MAX_BYTES) {
    throw new Error(`This PDF has ${(file.size / 1e6).toFixed(1)} MB. The limit is 0.9 MB, so export a smaller version.`);
  }
  return save(new Blob([file], { type: 'application/pdf' }), 'pdf');
}
