// Runs the CMS with a test database on this computer: npm run cms:demo
// Needs the Firebase CLI and Java. Everything in the test database is gone afterwards.
import { createServer } from 'vite';

const editor = 'demo@example.com';
const response = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/demo-ella/databases/(default)/documents/editors/${editor}`, {
  method: 'PATCH',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { name: { stringValue: 'Ella' } } }),
});
if (!response.ok) throw new Error(`The test database did not accept the demo editor (${response.status})`);

const server = await createServer({ mode: 'demo', server: { port: 5174, strictPort: true } });
await server.listen();
console.log(`Open http://localhost:5174/admin/ and add an account with the address ${editor}. Stop with Ctrl+C.`);
