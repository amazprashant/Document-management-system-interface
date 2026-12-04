# Document Management System: Frontend

React + TypeScript frontend for a Document Management System. Users sign in with an OTP, upload tagged PDF/image documents, search them with filters, preview them, and download them individually or as a ZIP.

- **Repository:** _add GitHub URL_
- **Live demo (Vercel):** _add URL after running `vercel --prod`_

## Features

| Area | What it does |
|---|---|
| Login | Mobile number, then OTP. The returned token is stored in `localStorage` and sent as the `token` header. |
| Admin | Static create-user form (username and password, Zod-validated). Mocked: the API has no endpoint for it. |
| Upload | Date picker, Category (`major_head`), dependent Name/Department (`minor_head`), tag chips with autocomplete, remarks, and a PDF/image-only file picker (10 MB max). |
| Search | Filter by category, tags and from/to date, with server-side pagination. |
| Results | Virtualized list, preview modal (PDF/image, with an "unsupported" fallback), single download, and download-all as ZIP. |

### Advanced requirements (Section 6)

| # | Requirement | Where |
|---|---|---|
| 6.1 | Optimistic upload, tag and delete, with rollback | `src/hooks/useUploadDocument.ts`, `useDocumentActions.ts`, `optimistic.ts` |
| 6.2 | Virtualized results (`@tanstack/react-virtual`) | `src/components/ResultsList.tsx` |
| 6.3 | ZIP built in a Web Worker (`fflate`) | `src/workers/zip.worker.ts`, `src/utils/zipClient.ts` |
| 6.4 | Zod validation of requests, forms and responses | `src/schemas/`, `schema` option in `src/api/client.ts` |
| 6.5 | Offline cache of recent searches (IndexedDB via `idb`) | `src/lib/searchCache.ts`, `src/api/search.ts` |

## Setup

**Requirements:** Node.js 20.19+ or 22+ (Vite 8 and Vitest 5 do not run on Node 18).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server, with `/api` proxied to the backend |
| `npm run build` | Type-check and production build |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests once (`npm run test:watch` to watch) |
| `npm run lint` | Lint with oxlint |

### Logging in
Use your own mobile number. The OTP is sent by the real backend (`generateOTP`), so only request one for a number you own.

## Testing optimistic updates and offline mode

- **Rollback:** switch on **Simulate failure** in the navbar, then upload a file, delete a row, or add a tag. The change appears instantly and is rolled back with an error message when the (simulated) request fails.
- **Virtualization:** on the Search page, switch on **Use 1,500 mock rows**.
- **Offline cache:** run a search while online, then go offline (DevTools, Network, Offline) and run the same search again. A banner shows the cached results.

## Tests

`npm test` covers:
- the Zod schemas (mobile, OTP, upload form and payload, search filters, response normalization, tags)
- file validation (type, extension, size)
- the dependent dropdowns on the Upload page and the search date-range rule
- the tag input (add, duplicate, remove, autocomplete)
- the date, filter, file-kind and ZIP-name utilities

## Deployment (Vercel)

```bash
npm install -g vercel
vercel login
vercel --prod
```

`vercel.json` does two things: it proxies `/api/*` to `https://apis.allsoft.co/api/*` (so the browser never makes a cross-origin call), and it rewrites every other path to `index.html` so client-side routes survive a refresh. The `/api` rule must stay first.

## Project structure

```
src/
  api/          client.ts (fetch wrapper, token header, schema validation), auth, tags,
                search, documents, files, mock (delete/add-tag mocks)
  components/   Navbar, Layout, ProtectedRoute, TagInput, SearchForm, ResultsList,
                PreviewModal, Pagination
  context/      AuthContext (token in localStorage)
  hooks/        useAuth, useTags, useSearch, useUploadDocument, useDocumentActions,
                useOnlineStatus, useDebounce, optimistic helpers
  lib/          searchCache.ts (IndexedDB)
  pages/        Login, Upload, Search, AdminUsers
  schemas/      Zod schemas: auth, user, upload, search, tags
  utils/        date, file, filters, errors, mockData, zipClient, zipNames
  workers/      zip.worker.ts
  constants/    categories.ts
  test/         setup.ts
```

## API notes

Base URL: `https://apis.allsoft.co/api/documentManagement/`. All calls are `POST`, and authenticated calls send the token in a header literally named `token`.

| Endpoint | Used for |
|---|---|
| `generateOTP` | Send an OTP to `mobile_number` |
| `validateOTP` | Exchange `mobile_number` + `otp` for a token |
| `saveDocumentEntry` | Upload: multipart with `file` and a JSON `data` string |
| `searchDocumentEntry` | Search: filters plus `start` and `length` for paging |
| `documentTags` | Tag lookup and autocomplete: `{ term }` |

Notes and assumptions:
- Dates are sent as `DD-MM-YYYY`.
- The Postman collection has no sample responses, so response schemas are deliberately loose: they require only what the app needs (for example, the token) and accept alternative field names. Adjust `src/schemas/*.ts` if the real shapes differ.
- `user_id` in the upload payload is the logged-in mobile number.
- There is no API for deleting documents, adding tags to existing documents, or creating users. These are mocked in `src/api/mock.ts` (delete and add-tag use a localStorage overlay applied to real search results; the admin form just shows a success message).
- Preview and download fetch the file URL returned by the search. If that host does not allow CORS, downloads will fail.
- Never put an LLM API key in the client bundle. The bonus features (natural-language search, OCR auto-tagging) are not implemented.
