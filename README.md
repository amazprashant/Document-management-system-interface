# Document Management System: Frontend

React + TypeScript frontend for a Document Management System. Users sign in with an OTP, upload tagged PDF/image documents, search them with filters, preview them, and download them individually or as a ZIP. The backend (.NET + MySQL) is provided; this repository is the frontend only.

- **Repository:** _add GitHub URL_
- **Live demo (Vercel):** _add URL after running `vercel --prod`_

## Contents

1. [Overview](#overview)
2. [Setup](#setup)
3. [Environment variables](#environment-variables)
4. [Running the app](#running-the-app)
5. [Running the tests](#running-the-tests)
6. [Architecture](#architecture)
7. [API notes](#api-notes)
8. [Assumptions and limitations](#assumptions-and-limitations)
9. [Testing aids](#testing-aids)
10. [Deployment](#deployment)

## Overview

| Area | What it does |
|---|---|
| Login | Mobile number, then OTP. The returned token is kept in `localStorage` and sent in the `token` header on every authenticated request. |
| Upload | Date, Category (`major_head`), dependent Name/Department (`minor_head`), tag chips with autocomplete, remarks, and a drag-and-drop PDF/image file picker (10 MB max). |
| Search | Filter by category, tags and from/to date, with server-side pagination (`start` / `length`). |
| Results | Virtualized list, preview modal (PDF/image, with an "unsupported" fallback), single download, and download-all as ZIP. |
| User management | Static create-user form (username and password, Zod-validated). Mocked, see [assumptions](#assumptions-and-limitations). |

The UI is an AdminLTE-style admin panel (sidebar, top bar, breadcrumbs, cards) built with Bootstrap 5 and Bootstrap Icons. It is responsive: phone, tablet and desktop layouts.

### Advanced requirements (Section 6 of the assignment)

| # | Requirement | Implementation |
|---|---|---|
| 6.1 | Optimistic UI with rollback | `useMutation` with `onMutate` (snapshot and apply), `onError` (rollback) and `onSettled` (refetch) for upload, delete and add-tag. See `src/hooks/useUploadDocument.ts`, `useDocumentActions.ts`, `optimistic.ts`. |
| 6.2 | Virtualized results | `@tanstack/react-virtual` in `src/components/ResultsList.tsx`, with measured row heights. |
| 6.3 | ZIP in a Web Worker | `src/workers/zip.worker.ts` fetches files and zips them with `fflate`; the main thread only shows progress. |
| 6.4 | Runtime schema validation | Zod validates form data, request payloads and every API response. |
| 6.5 | Offline cache | The last 10 searches are stored in IndexedDB (via `idb`) and served when the network is down. |

The bonus items (natural-language search, OCR auto-tagging) are **not** implemented.

## Setup

**Prerequisites:** Node.js **20.19 or newer** (22 recommended) and npm. Vite 8 and Vitest 5 do not run on Node 18.

```bash
git clone <repository-url>
cd Document-management-system-interface
npm install
```

## Environment variables

**None are required.** There is no `.env` file and the code does not read `import.meta.env` or `process.env`.

The backend address is configured in two places instead:

| File | Purpose |
|---|---|
| `vite.config.ts` (`server.proxy`) | Dev server: forwards `/api/*` to `https://apis.allsoft.co` |
| `vercel.json` (`rewrites`) | Production: the same forwarding, plus the SPA fallback |

To point the app at a different backend, change the host in both files. Never put secrets (for example an LLM API key) in client code or in a `VITE_*` variable, because they are bundled into the public JavaScript.

## Running the app

```bash
npm run dev       # http://localhost:5173
```

Sign in with **your own** mobile number. The OTP is generated and delivered by the real backend (`generateOTP`), so only request one for a number you own. How the backend delivers it (SMS, WhatsApp or other) is not specified by the API.

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with the `/api` proxy |
| `npm run build` | Type-check (`tsc -b`) and production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit and component tests once |
| `npm run test:watch` | Run the tests in watch mode |
| `npm run lint` | Lint with oxlint |

## Running the tests

```bash
npm test
```

Vitest runs in a jsdom environment with React Testing Library (setup in `src/test/setup.ts`). The suite covers:

- **Schemas:** mobile number, OTP, upload form and payload, search filters and the date-range rule, response normalization, tags.
- **File validation:** type (MIME and extension) and size limit.
- **Components and pages:** the dependent Category/Name dropdowns on Upload, the tag input, the file dropzone, the search form, login (two steps, errors), user management, and sidebar logout.
- **Utilities:** date conversion, filter matching, file-kind detection, ZIP file naming, password strength, auto-dismissing messages.

Tests do not call the real API; network modules are mocked.

## Architecture

### Data flow

```
 Page / component
        │  uses
        ▼
 hook  (TanStack Query: useQuery / useMutation, optimistic cache patches)
        │  calls
        ▼
 api/*  (thin functions: build payload, validate with Zod, call post())
        │
        ▼
 api/client.ts  post()  ── adds `token` header ── fetch('/api/documentManagement/…')
        │                                              │
        └── validates the response with a Zod schema   └─ Vite proxy (dev) / Vercel rewrite (prod)
```

- **`api/client.ts`:** one `post()` for all calls. It sends JSON or `FormData`, attaches the token, converts failures to `ApiError`, and optionally parses the response with a Zod schema.
- **Server state** lives in TanStack Query. **Auth state** is a small React context (`AuthContext`) backed by `localStorage`. There is no global store.
- **Schemas** (`src/schemas/`) are the single source of truth for both TypeScript types and runtime validation.
- **Errors** are turned into user-readable messages in one place (`src/utils/errors.ts`).

### Key design decisions

- **Optimistic updates:** every cached search result (`['search', filters, page, pageSize, mock]`) is patched in `onMutate`, and the snapshot is restored in `onError`. Mutations use `networkMode: 'always'` so they fail fast offline (and roll back) instead of pausing.
- **Offline search:** `searchDocuments` writes each successful result to IndexedDB and falls back to it when `navigator.onLine` is false or the request fails with a network error. The query uses `networkMode: 'always'`, otherwise TanStack Query would never run the function while offline. Cached results show a banner, and results refresh when the connection returns.
- **Responsive results list:** a CSS grid that is a 5-column table on wide screens, a two-line row on tablets and small laptops, and a stacked card on phones.
- **Upload page order:** on small screens the order is details, file, action buttons, recent uploads, so the Upload button comes after the file picker.

### Folder structure

```
src/
  api/          client.ts (fetch wrapper), auth, tags, search, documents, files,
                mock.ts (mocked delete / add-tag)
  components/   Layout, Sidebar, Navbar, ProtectedRoute, TagInput, FileDropzone,
                SearchForm, ResultsList, PreviewModal, Pagination
  context/      AuthContext (token in localStorage)
  hooks/        useAuth, useTags, useSearch, useUploadDocument, useDocumentActions,
                useOnlineStatus, useDebounce, useAutoClear, optimistic helpers
  lib/          searchCache.ts (IndexedDB)
  pages/        Login, Upload, Search, AdminUsers
  schemas/      Zod schemas: auth, user, upload, search, tags
  utils/        date, file, filters, errors, mockData, password, zipClient, zipNames
  workers/      zip.worker.ts
  constants/    categories.ts (Personal names, Professional departments)
  test/         setup.ts
```

## API notes

Base URL: `https://apis.allsoft.co/api/documentManagement/`. Every call is a `POST`, and authenticated calls send the token in a header literally named `token`.

| Endpoint | Used for |
|---|---|
| `generateOTP` | Send an OTP to `mobile_number` |
| `validateOTP` | Exchange `mobile_number` + `otp` for a token |
| `saveDocumentEntry` | Upload: multipart with `file` and a JSON `data` string |
| `searchDocumentEntry` | Search: filters plus `start` and `length` for paging |
| `documentTags` | Tag lookup and autocomplete: `{ term }` |

## Assumptions and limitations

These are things the assignment or Postman collection does not state, or that the API cannot do. Please read them before judging the behaviour.

### No delete, add-tag or user endpoints (mocked)
- The Postman collection has **no endpoint for deleting a document, adding a tag to an existing document, or creating a user**.
- To still demonstrate optimistic updates (6.1), **delete** and **add-tag** are mocked in `src/api/mock.ts`. They wait 700 ms and then record the change in a `localStorage` overlay that is applied to real search results, so a "deleted" document stays hidden after a refetch. **Nothing is deleted on the server**, and the change exists only in this browser.
- **User management** is a static demo: users are stored in `localStorage` (usernames only; passwords are never stored) and nothing is sent to the backend.
- New tags are saved by the backend as a side effect of uploading a document (as the assignment describes); there is no separate "create tag" call.

### Date format: `DD-MM-YYYY`
- The browser date picker produces `YYYY-MM-DD`. Dates are converted to **`DD-MM-YYYY`** before they are sent (`document_date` on upload, `from_date` / `to_date` on search).
- I chose this format because the Postman upload example uses `"document_date" : "12-02-2024"`. The collection does not state the format for search, so I assumed the same one. **This is unverified against the live API**; if searches by date return nothing or errors, this is the first thing to check (`src/utils/date.ts`).
- Dates coming back from the API are assumed to be in the same format.

### Mock data
- **1,500 mock rows:** the switch on the Search page replaces API results with generated rows so the virtualized list can be tested with 1,000+ items. The filters still work on them. These rows have no real file, so Preview and Download are disabled.
- **Simulate failure:** a switch in the top bar that makes upload, delete and add-tag fail on purpose, so the rollback can be seen. See [Testing aids](#testing-aids).
- **Category lists:** the Personal names (John, Tom, Emily) and Professional departments (Accounts, HR, IT, Finance) are hard-coded in `src/constants/categories.ts`, because there is no endpoint for them.

### Other assumptions
- **Response shapes are guessed.** The collection has no sample responses, so the Zod response schemas are deliberately loose: they require only what the app needs (for example, a token) and accept alternative field names (`token` or `data.token`; `file_url`, `file_path` or `document_path`; a bare array or a DataTables-style `{ data, recordsTotal }`). If the real shapes differ, adjust `src/schemas/*.ts`.
- **`user_id` on upload** is the logged-in mobile number.
- **`major_head` values** are sent as `Personal` / `Professional`. The Postman example uses `Company`, so the backend's accepted values are unconfirmed.
- **File names:** if a search row has no file-name field, the name is taken from the file URL without its query string.
- **File links expire.** Search results carry S3 presigned URLs that expire after about 30 minutes (`X-Amz-Expires=1800`). Preview or download from an old result list, or from the offline cache, fails until you search again.
- **Preview and download need CORS.** Files are fetched from the URL the search returns. If that host does not allow cross-origin requests, downloads and the ZIP fail with a network error. The `token` header is not sent when fetching files.
- **Download all** zips the rows currently shown (the current page), not every match across all pages.
- **File rules:** PDF and images only (checked by MIME type and extension), 10 MB maximum. The limit is my choice; the assignment gives none.
- **Token storage:** the token is kept in `localStorage`, which is simple but readable by any script on the page. There is no token refresh or expiry handling.
- **Never put secrets in the client bundle.** No LLM or other API keys are used.

## Testing aids

| Control | Where | Effect |
|---|---|---|
| **Simulate failure** | Top bar | Upload, delete and add-tag fail after a short delay, and the optimistic change is rolled back with an error message. Stored in `localStorage`, so it survives a refresh; switch it off to get normal behaviour. |
| **Use 1,500 mock rows** | Search page | Shows generated rows to exercise virtualization. Switch it off to return to the real API. |
| **Offline mode** | Browser DevTools, Network, Offline | Run a search while online, go offline, run the same search again: the cached results appear with a banner. |

## Deployment

```bash
npm install -g vercel
vercel login
vercel          # preview deployment
vercel --prod   # production deployment (submit this URL)
```

`vercel.json` does two things: it proxies `/api/*` to `https://apis.allsoft.co/api/*` (so the browser never makes a cross-origin call to the API), and it rewrites every other path to `index.html` so client-side routes survive a refresh. The `/api` rule must stay first. No environment variables need to be set on Vercel.
