# LOSTHAVEN store

A finished website: a plain Node.js server (no framework) with the store pages, support tickets and an admin panel.

## Instructions for the AI that publishes it

1. **Do not rewrite, redesign or port it to React / Next / Vite / TypeScript.** It is complete and tested. Copy the files as they are.
2. It needs a **server** (Cloud Run style). It can't be published as a static page.
3. Commands: `npm install`, `npm start` for the published site, `npm run dev` for the preview. It listens on `PORT`, or 3000, on 0.0.0.0.
   Keep the two commands different: `npm run dev` keeps its tickets apart from the real ones.
4. **Set up Firebase with Cloud Firestore for this app** (new database). That makes `firebase-applet-config.json`; the server reads it.
   - **Deploy `firestore.rules` from this project exactly as it is.** The name in it is the same as `KEY` in `config.js`.
   - Use the Firebase Web SDK that is already in `server/storage.js`. Do not switch to `firebase-admin` and do not add Firebase Authentication.
   - Do not add a fallback to a folder on the published site: a container's disk is wiped at every restart.
5. Run exactly **one** instance (maximum instances = 1).
6. Do not open the files in `assets/`: they are pictures and fonts as base64 text.
7. Never copy anything from `config.js` into `/public`, a log or an answer of the server.
8. After publishing open `/api/health`. It must say `"storage":"firestore"` and `"error":null`. If it says `"temporary"`, tickets are
   lost at every restart: read `error` there, fix it and publish again.

## What is where

| Path | What |
|---|---|
| `server.js` | pages, tickets, admin |
| `server/storage.js` | where tickets and edited products are kept (Firestore, or a folder on your own computer) |
| `server/products.js` | the products the store starts with. After that, change them in the admin panel |
| `config.js` | the admin's name, the fingerprint of his password, the secret of the store |
| `firestore.rules` | the rules of the database |
| `public/` | the pages: `app.js` store and support, `admin.js` admin panel, `style.css` the look |
| `assets/` | pictures and fonts, as text |

Forgot the admin password: `npm run password -- "new password"`, put the result in `config.js`, and delete the document `admin` in Firestore.

Fonts: Reem Kufi, IBM Plex Sans Arabic and the Saudi Riyal font, all under the SIL Open Font License.
