# TallyPrime Report Validator

A full-stack application that extracts **Profit & Loss** and **Balance Sheet** data from TallyPrime using its HTTP/XML interface, stores the results in SQLite, and validates stored values against freshly fetched TallyPrime data.

## Key Features

- Extract P&L and Balance Sheet reports from TallyPrime via HTTP/XML
- Support This Month, Last Month, Two Months Ago, and custom date ranges
- Store normalized financial values and original Tally XML in SQLite
- Re-fetch reports and validate stored values against fresh TallyPrime data
- Account-level mismatch and missing-account detection
- Paise-level tolerance for negligible rounding differences
- React dashboard for sync, validation, and stored-report management

## Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Sync Reports

![Sync Reports](docs/screenshots/sync-reports.png)

### Validation

![Validation](docs/screenshots/validation.png)

### Stored Reports

![Stored Reports](docs/screenshots/stored-reports.png)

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
- TallyPrime HTTP server enabled on port `9000`
- A TallyPrime company containing sample data

## Quick Start

### 1. Backend

From the project root:

```powershell
npm install
copy .env.example .env
npm start
```

The backend runs on:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/api/health
```

### 2. Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

The Vite development server proxies `/api` requests to the backend.

### 3. TallyPrime

Make sure:

- TallyPrime is running
- The required company is loaded
- TallyPrime's HTTP server is enabled
- The company name entered in the application exactly matches the company loaded in TallyPrime

## Usage

### Sync Reports

Open the **Sync Reports** page and provide:

- Exact TallyPrime company name
- Reporting period
- Profit & Loss and/or Balance Sheet

The application requests the report from TallyPrime, extracts the financial values, and stores them in SQLite.

Example API request:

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

### Validate Reports

Open the **Validation** page and select the same company, period, and report type.

The application:

1. Retrieves the stored report from SQLite.
2. Requests the same report again from TallyPrime.
3. Extracts the fresh values.
4. Compares stored and fresh values account by account.
5. Reports mismatches or missing accounts.

A successful validation returns:

```json
{
  "valid": true
}
```

## Testing

Run backend tests from the project root:

```powershell
npm test
```

Check JavaScript syntax:

```powershell
node --check .\services\reportExtractor.js
```

Build the frontend for production:

```powershell
cd frontend
npm run build
```

For offline development, the project also includes a synthetic demo sync:

```powershell
npm run sync:demo
```

The demo uses synthetic XML and is intended only for local testing. The actual assignment workflow uses live TallyPrime HTTP/XML responses.

## Database

The application uses **sql.js** to persist SQLite data without requiring native SQLite build tools.

Each stored report contains information including:

- Company
- Report type
- Reporting period
- From/to dates
- Normalized financial values
- Original Tally XML response
- Timestamp

The local `database.db` file is excluded from Git using `.gitignore`.

## Assignment Coverage

| Requirement                 | Implementation                                                            |
| --------------------------- | ------------------------------------------------------------------------- |
| Extract P&L from TallyPrime | HTTP/XML sync through `POST /api/tally/sync`                              |
| Extract Balance Sheet       | HTTP/XML sync through `POST /api/tally/sync`                              |
| Store extracted values      | SQLite persistence using sql.js                                           |
| Support reporting periods   | This Month, Last Month, Two Months Ago, and custom dates                  |
| Validate stored P&L values  | Fresh TallyPrime request compared against stored values                   |
| Detect differences          | Account-level comparison with mismatch and missing-account reporting      |
| Handle rounding differences | Paise-level comparison tolerance                                          |
| Demonstrate workflow        | React frontend with Dashboard, Sync, Validation, and Stored Reports pages |

## API Endpoints

| Method | Endpoint              | Purpose                                   |
| ------ | --------------------- | ----------------------------------------- |
| GET    | `/api/health`         | Check backend/Tally connectivity          |
| POST   | `/api/tally/sync`     | Extract and store reports                 |
| POST   | `/api/tally/validate` | Validate stored values against TallyPrime |
| GET    | `/api/tally/reports`  | Retrieve stored reports                   |

## Notes

The application is designed around the assignment's core workflow:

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
Compare Values
    |
    v
Validation Result
```
