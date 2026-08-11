# TallyPrime Report Validator

A full-stack application that integrates with **TallyPrime over
HTTP/XML** to extract **Profit & Loss** and **Balance Sheet** reports,
store normalized report data in SQLite, and validate stored values
against fresh TallyPrime responses.

## Features

- Extract Profit & Loss and Balance Sheet reports through TallyPrime
  HTTP/XML.
- Support This Month, Last Month, Two Months Ago, and custom date
  ranges.
- Store normalized financial values and the original TallyPrime XML
  response.
- Validate stored reports against a fresh TallyPrime response.
- Detect account-level value mismatches and missing accounts.
- Apply paise-level tolerance for insignificant rounding differences.
- TallyPrime-style Balance Sheet and Profit & Loss presentation.
- Indian-number formatting and two-column accounting layouts.
- React UI for Dashboard, Sync Reports, Validation, Stored Reports,
  Balance Sheet, and Profit & Loss.

## Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Sync Reports

![Sync Reports](docs/screenshots/sync-reports.png)

### Validation

![Validation](docs/screenshots/validation.png)

### Stored Reports

![Stored Reports](docs/screenshots/stored-reports.png)

### Balance Sheet

![Balance Sheet](docs/screenshots/balance-sheet.png)

### Profit & Loss

![Profit & Loss](docs/screenshots/profit-loss.png)

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS

### Backend

- Node.js
- Express
- Axios
- fast-xml-parser
- sql.js
- dotenv
- Pino
- Morgan

## Architecture

```text
React Frontend
      |
      | REST API
      v
Express Backend
      |
      +---- TallyPrime HTTP/XML
      |
      +---- XML Parsing & Report Extraction
      |
      +---- SQLite / sql.js
      |
      +---- Validation
              |
              +---- Stored Values
              |
              +---- Fresh Tally Values
```

## Project Structure

```text
tallyprime-report-validator/
├── config/
├── controllers/
├── database/
├── docs/
│   └── screenshots/
├── frontend/
├── middleware/
├── repositories/
├── routes/
├── scripts/
├── services/
├── test/
├── utils/
├── app.js
├── server.js
├── demo.http
├── package.json
├── package-lock.json
└── README.md
```

## Requirements

- Node.js 18+
- TallyPrime installed on Windows
- A TallyPrime company containing the required/sample data
- TallyPrime HTTP/XML server enabled on port `9000`

## Quick Start

### Backend

From the project root:

```powershell
npm install
copy .env.example .env
npm start
```

Backend:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/api/health
```

### Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5173
```

The Vite development server proxies `/api` requests to the backend.

### TallyPrime

Make sure:

1.  TallyPrime is running.
2.  The required company is open.
3.  TallyPrime HTTP/XML connectivity is enabled.
4.  The company name entered in the application exactly matches the
    company name in TallyPrime.

## Usage

### Sync Reports

Open **Sync Reports** and select:

- Company
- Reporting period
- Profit & Loss and/or Balance Sheet

The application:

1.  Builds the TallyPrime XML request.
2.  Sends it to TallyPrime.
3.  Parses the XML response.
4.  Extracts the financial values.
5.  Stores the report in SQLite.
6.  Returns the freshly extracted values to the UI.

Example:

```http
POST http://localhost:3000/api/tally/sync
Content-Type: application/json

{
  "company": "YOUR EXACT TALLY COMPANY NAME",
  "period": "this_month",
  "reportTypes": [
    "Profit and Loss",
    "Balance Sheet"
  ]
}
```

### Validation

The Validation page compares a stored report with a newly fetched
TallyPrime report.

Workflow:

```text
Stored SQLite Report
        |
        v
Fresh TallyPrime Request
        |
        v
Fresh Extracted Values
        |
        v
Account-by-Account Comparison
        |
        +---- Match
        +---- Value Mismatch
        +---- Missing Account
```

Successful validation:

```json
{
  "valid": true
}
```

A small paise-level tolerance is used to avoid false failures caused by
insignificant rounding differences.

## Balance Sheet

The Balance Sheet page loads the current Balance Sheet directly from
TallyPrime.

The raw signed values are preserved for extraction, storage, and
validation. Only the presentation layer converts them into TallyPrime's
display convention.

- Positive raw values are displayed under **Liabilities**.
- Negative raw values are displayed under **Assets** as positive
  magnitudes.
- `Difference in opening balances` is preserved when TallyPrime
  returns it.
- `Profit & Loss A/c` is positioned according to the TallyPrime-style
  report layout.
- Report rows follow the TallyPrime XML order, with only the required
  presentation adjustment for `Profit & Loss A/c`.

## Profit & Loss

The Profit & Loss page also loads the current report from TallyPrime.

The UI follows TallyPrime's two-column presentation and account-group
ordering. Common rows include:

- Opening Stock
- Purchase Accounts
- Direct Expenses
- Closing Stock
- Cost of Sales
- Gross Profit / Gross Loss
- Sales Accounts
- Direct Incomes
- Indirect Expenses
- Indirect Incomes
- Nett Profit / Nett Loss

If TallyPrime returns a row with a blank amount, the row is preserved
rather than fabricated or incorrectly removed.

## Database

The application uses **sql.js** for SQLite persistence without requiring
native SQLite build tools.

Stored report information includes:

- Company
- Report type
- Reporting period
- From/to dates
- Normalized financial values
- Original TallyPrime XML response
- Timestamp

The local `database.db` file is excluded from Git through `.gitignore`.

## API Endpoints

---

Method Endpoint Purpose

---

GET `/api/health` Check
application/backend
health

POST `/api/tally/sync` Fetch, extract, and
store reports

POST `/api/tally/validate` Compare stored values
with fresh TallyPrime
values

GET `/api/tally/reports` Retrieve stored report
metadata

---

## Testing

Run backend tests:

```powershell
npm test
```

Check the report extractor:

```powershell
node --check .\serviceseportExtractor.js
```

Build the frontend:

```powershell
cd frontend
npm run build
```

For offline/local development, the project also provides a synthetic
demo sync if the script is present:

```powershell
npm run sync:demo
```

The demo uses synthetic XML and is intended only for local testing. The
assignment workflow uses live TallyPrime HTTP/XML responses.

## Screenshots

Screenshots are stored in `docs/screenshots/`.

```text
docs/screenshots/
├── dashboard.png
├── sync-reports.png
├── validation.png
├── stored-reports.png
├── balance-sheet.png
└── profit-loss.png
```

## Assignment Coverage

---

Requirement Implementation

---

Extract P&L HTTP/XML sync through
`/api/tally/sync`

Extract Balance Sheet HTTP/XML sync through
`/api/tally/sync`

Store extracted values SQLite persistence using `sql.js`

Store original XML Original TallyPrime response stored
with the report

Reporting periods This Month, Last Month, Two Months
Ago, custom dates

Validate stored values Fresh TallyPrime response compared
with stored values

Detect differences Account-level mismatch reporting

Detect missing accounts Missing-account comparison

Handle rounding Paise-level tolerance

Demonstrate workflow React UI for Sync, Validation,
Stored Reports, Balance Sheet, and
Profit & Loss

---

## Core Workflow

```text
TallyPrime
    |
    | HTTP/XML
    v
Extract Report Values
    |
    v
SQLite Database
    |
    | Fresh TallyPrime Request
    v
Compare Stored vs Fresh Values
    |
    v
Validation Result
```

## Important Design Decisions

### Raw values are preserved

The extraction layer does not change signed Balance Sheet values.

For example:

```text
BSMAINAMT = -57050000.00
```

remains `-57050000.00` internally and in storage. The UI displays it as
a positive Asset amount only because that matches TallyPrime's Balance
Sheet presentation.

### Live report pages use live TallyPrime data

The Balance Sheet and Profit & Loss viewer pages request the selected
report from TallyPrime and render the returned values. This avoids
displaying an older stored snapshot when TallyPrime's current data has
changed.

### Validation uses stored versus fresh values

The report viewer answers:

> What does TallyPrime show right now?

The Validation page answers:

> Does the stored report still match TallyPrime right now?

## Submission Checklist

- [ ] TallyPrime is running and the required company is available.
- [ ] TallyPrime HTTP/XML connectivity works.
- [ ] `npm test` passes.
- [ ] `node --check .\services\reportExtractor.js` passes.
- [ ] Frontend production build succeeds with `npm run build`.
- [ ] Sync Reports successfully fetches P&L and Balance Sheet.
- [ ] Balance Sheet displays the expected liabilities and assets.
- [ ] `Difference in opening balances` appears when TallyPrime returns
      it.
- [ ] Profit & Loss displays the expected rows and amounts.
- [ ] Validation detects a deliberate value mismatch.
- [ ] Validation detects a missing account.
- [ ] Paise-level differences within the configured tolerance do not
      create false failures.
- [ ] Screenshots are present and up to date.
- [ ] `.env` and local database files are not accidentally committed.
- [ ] `README.md` accurately describes the submitted project.
