# Editing the website

You edit the website at **https://ellahenninger.github.io/admin/**. Sign in with your Google account.

- After signing in, a short welcome shows your last login in this browser. **Los geht’s** opens the editor.
- Changes are saved as a draft while you type. The preview on the right shows how they will look.
- Every part has its own address, for example `/admin/research/`, so you can bookmark it or send it to the other editor.
- Nobody else sees a draft until you press **Publish**. The website is then updated, which takes about a minute. The top of the editor shows **Website is updating…** and then **Website is up to date**.
- A blue dot marks a part with changes that are not published yet. **Undo changes** goes back to the published version.
- Images and PDFs are uploaded in the form. Large images are made smaller for you. A PDF can have up to 0.9 MB.

## Setting it up

This is needed once. Steps 1 to 5 and step 7 are for the owner of the website, step 6 is for the developer.

### 1. Create the Firebase project

1. Open https://console.firebase.google.com and create a project, for example "ella-website". Google Analytics is not needed. The free plan is enough.
2. Go to **Authentication**, choose **Get started**, and turn on **Google** as a sign-in method.
3. In Authentication, open **Settings → Authorized domains** and add `ellahenninger.github.io`.

### 2. Create the database

1. Go to **Firestore Database** and choose **Create database**.
2. Choose a location in Europe, for example Zurich (`europe-west6`). It cannot be changed later.
3. Choose **production mode**.

### 3. Say who may edit

In the database, start a collection named `editors`. Add one document for each person:

- **Document ID:** the person's Google email address, in lower case
- **Field:** `name`, with the person's name

To remove someone's access later, delete their document. The addresses are only in the database, not in the public repository.

### 4. Register the website

1. Open **Project settings → General → Your apps** and add a **web app**. Firebase Hosting is not needed.
2. Send the developer these four values: `apiKey`, `authDomain`, `projectId` and `appId`. They are not secret: every visitor of a Firebase website can see them. The rules of the database protect the content.

### 5. Give the developer access

Open **Project settings → Users and permissions** and add the developer's Google account as **Editor**.

### 6. Connect the website (developer)

1. Fill in the four values in `firebase.web.json`.
2. Install the rules of the database: `firebase deploy --only firestore:rules --project <projectId>`. Do this before anyone starts editing.
3. Merge everything into `main`, then run `npm run deploy` once, so that the editor is online.

### 7. Allow the Publish button to update the website

The button needs a key from GitHub. It must come from the account that owns the repository.

1. On GitHub, open **Settings → Developer settings → Personal access tokens → Fine-grained tokens** and choose **Generate new token**.
2. Under **Repository access**, choose **Only select repositories** and select `ellahenninger.github.io`.
3. Under **Permissions**, add **Actions** with **Read and write**. Nothing else is needed.
4. Copy the key. In the website editor, open **Settings** and paste it there. Do not send it to anyone.

The key can only start and stop updates of the website. It cannot change the code. When it expires, the editor says so, and you add a new one the same way.

## For developers

| What | Where |
| --- | --- |
| Backup of the published content, written by each update | `src/content/data/*.json` |
| Fields, help texts and checks | `src/content/schema.ts` |
| The editor | `src/admin/`, served at `/admin/` |
| Access rules of the database | `firestore.rules` |
| Copies published content into the site | `scripts/pull-content.ts` |
| Workflow behind the Publish button | `.github/workflows/publish.yml` |
| Writes every page as complete HTML for search engines and AI agents | `src/prerender.tsx`, `scripts/pages.ts` |

- **Try it without a Firebase project:** `npm run cms:demo` starts the editor with a test database on your computer. It needs the Firebase CLI and Java 21 or later.
- **The database is the only place to edit content.** The first publish stores every part of the website there.
- **The files in `src/content/data` and `public/uploads` are an automatic backup.** Each update overwrites them and commits them to `main`, so do not edit them by hand. Older texts can be found with `git log -p src/content/data`.
- **Titles, descriptions, `sitemap.xml`, `robots.txt` and `llms.txt` are written during each build,** from the published content. There is nothing to maintain by hand. To see the result, run `npm run build` and look in `dist`.
- **Bad content never goes online:** if a check fails, the workflow stops and the website stays as it is.
