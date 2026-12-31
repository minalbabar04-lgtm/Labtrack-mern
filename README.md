# LabTrack – Pathology Laboratory Management System

LabTrack is a MERN stack application for organizing routine pathology laboratory work. It provides a React interface backed by an Express API and MongoDB records for patients, laboratory tests, appointments, samples, test results, bills, and payments.

> **Verification note:** This README distinguishes features present in the source from checks that were actually reported as performed. Manual UI checks and API checks are not described as automated tests.

## 1. Project Overview

The application brings patient and laboratory test records together with four operational modules: appointment management, sample collection, test results and reports, and billing. The React frontend calls the backend through Axios. Express routes delegate requests to controllers, and Mongoose models define the MongoDB documents and references.

The project also includes Dashboard, Patient Management, and Test Management screens. The four additional modules use existing patient and test records rather than separate patient or test collections.

## 2. Technologies Used

| Technology | Use in this project |
|---|---|
| MongoDB | Application database |
| Mongoose | MongoDB models, references, and schema validation |
| Express.js | Backend HTTP API and middleware |
| Node.js | Backend JavaScript runtime |
| React.js 18 | Frontend components and pages |
| Vite | Frontend development server and build tool |
| Axios | Frontend HTTP client |

The backend manifest also declares `cors` and `dotenv`; the frontend uses `lucide-react` for icons.

## 3. Main Features

- Dashboard, patient, and laboratory test screens.
- Search and paginated list views in the newer operational modules.
- Appointment creation, details, editing, status, and deletion.
- Sample registration, generated sample numbers, status tracking, and tracking history.
- Test result parameters with reference ranges and High/Low/Normal interpretation, drafts, status, and approval.
- Invoices based on existing patient tests, with subtotal, discount, total, balance, and payment history.
- Form feedback and record details in the module interfaces.
- Browser print layouts for test reports and invoices. The source uses the browser print dialog; it does not implement a server-side PDF generator or a dedicated PDF download endpoint.

## 4. Four Main Modules

### Appointments

Appointments refer to an existing patient and store an appointment date, doctor name, reason, and status (`Pending`, `Confirmed`, `Completed`, or `Cancelled`). The API supports listing with search and pagination, viewing one appointment, creating, updating, and deleting records.

### Sample Collection

Samples reference an existing patient and laboratory test. The backend generates a unique sample number. The model supports sample types (`Blood`, `Urine`, `Stool`, `Other`) and statuses (`Pending`, `Collected`, `Received`, `Rejected`). Status changes can be recorded in tracking history. The API supports list, detail, create, update, and delete operations.

### Test Results & Reports

Test results reference a patient and laboratory test. A result can contain named parameters, values, units, and optional reference limits. Model validation classifies a numeric value as `Low`, `High`, or `Normal` when the relevant reference bounds are present; otherwise the interpretation can be `Unclassified`. Result states include `Pending`, `Processing`, `Completed`, and `Approved`, and the API includes draft-capable create/update behavior, patient history, detail/report reads, and approval. The frontend offers a report view with browser print/save-to-PDF behavior.

### Billing & Payments

Bills reference a patient and one or more existing tests. The billing flow calculates subtotal, discount, total, amount paid, and balance, and assigns an invoice number. Payments reference a bill and patient, and include amount, method (`Cash`, `UPI`, `Card`, `Bank Transfer`), and status. The UI includes invoice details, payment history, payment entry, and a refund action. These UI/API capabilities are documented as implemented source behavior; payment or refund execution is **not** claimed as tested.

## 5. Project Folder Structure

```text
labtrack-mern/
├── backend/
│   ├── config/                 # MongoDB connection setup
│   ├── controllers/            # Request handlers and business logic
│   ├── middleware/             # Shared error handling
│   ├── models/                 # Mongoose schemas and models
│   ├── routes/                 # Express route definitions
│   ├── scripts/                # Backend verification helper
│   ├── package.json
│   └── server.js               # Express application entry point
├── frontend/
│   ├── src/
│   │   ├── components/         # Shared UI, including Sidebar
│   │   ├── pages/              # Dashboard and module screens
│   │   ├── services/           # Axios API configuration and helpers
│   │   ├── App.jsx             # Page selection/navigation integration
│   │   └── main.jsx            # React entry point
│   ├── package.json
│   └── vite.config.js
├── CODE0_DOCUMENTATION.md     # Development and verification record
└── README.md
```

## 6. System Architecture

```mermaid
flowchart LR
    U[User browser] --> R[React 18 and Vite frontend]
    R -->|Axios HTTP requests| E[Express API on Node.js]
    E --> C[Routes and controllers]
    C --> M[Mongoose models]
    M --> D[(MongoDB)]
```

The frontend is configured to call `http://localhost:5000/api`. The backend reads its MongoDB connection string from `MONGO_URI` and uses port `5000` unless `PORT` is set.

## 7. MongoDB Database and Collections

Mongoose models in the backend define these collections (MongoDB/Mongoose may pluralize model names for collection names):

| Model | Purpose and relationships |
|---|---|
| `Patient` | Existing patient records used by all modules |
| `Test` | Existing laboratory tests; associated with a patient |
| `Appointment` | Appointment details; references `Patient` |
| `Sample` | Sample number, collection data, status, and tracking; references `Patient` and `Test` |
| `TestResult` | Result parameters, interpretation, state, and notes; references `Patient` and `Test` |
| `Bill` | Invoice totals and status; references `Patient` and one or more `Test` records |
| `Payment` | Payment amount, method, and status; references a `Bill` and `Patient` |

The four modules reuse the existing `Patient` and `Test` models. No credentials or actual database URI are included in this document.

## 8. Installation Requirements

- Node.js and npm installed. The manifests do not declare a specific Node.js engine version.
- MongoDB Community Server running locally, or an authorized MongoDB deployment accessible to the backend.
- A current desktop browser for the frontend.
- Dependencies installed separately in `backend` and `frontend`.

### Local MongoDB

Install MongoDB Community Server using the official instructions for your operating system and start the MongoDB service. For a local default instance, the backend URI can be:

```text
mongodb://127.0.0.1:27017/labtrack
```

This names the local database `labtrack`; it contains no username or password. If MongoDB is configured with authentication, use your own private authenticated URI in the local environment file and do not commit or share it.

## 9. Backend Setup Instructions

From the project root, install backend dependencies:

```bash
cd backend
npm install
```

Create `backend/.env` with a local MongoDB URI and optional port:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/labtrack
PORT=5000
```

Start the backend from the `backend` directory:

```bash
npm start
```

The backend package also defines `npm run dev` for the Nodemon development command. The API root is `GET http://localhost:5000/` when using the default port.

## 10. Frontend Setup Instructions

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Use the local URL printed by Vite. The frontend Axios configuration currently targets `http://localhost:5000/api`, so the backend should be available on port 5000 for the default setup. To create a production build, the declared command is:

```bash
npm run build
```

## 11. Environment Variables

| Variable | Required | Meaning |
|---|---:|---|
| `MONGO_URI` | Yes | MongoDB connection URI consumed by the backend connection configuration |
| `PORT` | No | Backend port; defaults to `5000` in `server.js` |

The frontend API base URL is currently configured in source as `http://localhost:5000/api`; no frontend environment variable for it was found in the inspected API configuration. Keep `.env` files containing credentials out of version control.

## 12. API Endpoints

The following routes are mounted by `backend/server.js`. `:id`, `:patientId`, and `:paymentId` are path parameters. Request body requirements are enforced by controller/model validation.

| Module | Method | Endpoint | Purpose |
|---|---|---|---|
| Health/root | GET | `/` | Returns the backend root success response |
| Patients | GET | `/api/patients` | List patients |
| Patients | POST | `/api/patients` | Create a patient |
| Patients | GET | `/api/patients/:id` | Get one patient |
| Patients | PUT | `/api/patients/:id` | Update a patient |
| Patients | DELETE | `/api/patients/:id` | Delete a patient |
| Tests | GET | `/api/tests` | List laboratory tests |
| Tests | POST | `/api/tests` | Create a test |
| Tests | GET | `/api/tests/:id` | Get one test |
| Tests | PUT | `/api/tests/:id` | Update a test |
| Tests | DELETE | `/api/tests/:id` | Delete a test |
| Appointments | GET | `/api/appointments` | List, search, and paginate appointments |
| Appointments | POST | `/api/appointments` | Create an appointment |
| Appointments | GET | `/api/appointments/:id` | Get appointment details |
| Appointments | PUT | `/api/appointments/:id` | Update an appointment |
| Appointments | DELETE | `/api/appointments/:id` | Delete an appointment |
| Samples | GET | `/api/samples` | List, search, and paginate samples |
| Samples | POST | `/api/samples` | Register a sample |
| Samples | GET | `/api/samples/:id` | Get sample details and tracking |
| Samples | PUT | `/api/samples/:id` | Update a sample |
| Samples | DELETE | `/api/samples/:id` | Delete a sample |
| Test results | GET | `/api/test-results` | List, search, and paginate results |
| Test results | POST | `/api/test-results` | Create a result or draft |
| Test results | GET | `/api/test-results/history/:patientId` | Get a patient's previous results |
| Test results | GET | `/api/test-results/:id/report` | Get report data for a result |
| Test results | POST | `/api/test-results/:id/approve` | Approve a result |
| Test results | GET | `/api/test-results/:id` | Get one result |
| Test results | PUT | `/api/test-results/:id` | Update a result |
| Test results | DELETE | `/api/test-results/:id` | Delete a result |
| Billing | GET | `/api/billing` | List, search, and paginate bills |
| Billing | POST | `/api/billing` | Create a bill |
| Billing | GET | `/api/billing/:id` | Get invoice details |
| Billing | PUT | `/api/billing/:id` | Update a bill |
| Billing | DELETE | `/api/billing/:id` | Delete a bill |
| Payments | GET | `/api/billing/:id/payments` | List payment history for a bill |
| Payments | POST | `/api/billing/:id/payments` | Record a payment |
| Payments | POST | `/api/billing/payments/:paymentId/refund` | Refund a payment |

## 13. Testing and Verification Results

These results reflect the available project verification record in `CODE0_DOCUMENTATION.md` and user-confirmed manual checks. They are not all automated tests.

### Passed

- **Backend syntax:** a multi-file `node --check` syntax check was recorded as passing with exit code 0 and no output.
- **Manual GET API checks:** the following requests were manually verified to return `success=true`:
  - `GET http://localhost:5000/`
  - `GET http://localhost:5000/api/appointments`
  - `GET http://localhost:5000/api/samples`
  - `GET http://localhost:5000/api/test-results`
  - `GET http://localhost:5000/api/billing`
- The four list responses included database records. This is evidence that MongoDB-backed reads worked for those requests at the time they were checked. No specific MongoDB connection log is claimed here.
- **User-confirmed manual UI checks:** for Appointments, Sample Collection, Test Results & Reports, and Billing & Payments, the user confirmed Add, View, Edit, and form validation checks passed. These were reported as manual UI checks; automated browser testing was not performed.

### Failed or blocked

- The earlier 30-request API smoke-test run was blocked: every request failed with local `EACCES` access errors before an API response could be verified. This is recorded as an environment access limitation, not evidence that the API returned 30 failures.
- Vite development/build checks encountered `EPERM` errors involving Vite temporary configuration files and, in a build attempt using the runner config loader, creation of `frontend/dist`. No successful frontend build or automated browser run is recorded.
- An earlier backend startup attempt reported a MongoDB connection failure and exited. The later successful GET requests returning records establish read access at that later check, but do not establish what a startup log said or guarantee current availability.

### Not verified / pending

- Successful API POST, PUT, PATCH, and DELETE behavior was not claimed as tested. Successful writes were intentionally excluded from the safe smoke-check scope.
- Payment recording, refunds, and payment-related API flows were not verified.
- API validation/error-path response checks and a direct MongoDB document audit remain unverified.
- Automated frontend/browser tests and a successful Vite build remain pending because of the recorded environment errors.
- The backend `npm test` script is a placeholder that exits with “Error: no test specified”; it is not an implemented test suite.

## 14. Code0 AI Development Experience

`CODE0_DOCUMENTATION.md` records Code0-assisted work across the four modules and project integration. The documented development scope includes React pages and forms, Axios calls, Express routes and controllers, Mongoose models and references, error handling, and navigation integration. The source shows these project components; the documentation does not attribute individual lines or unrecorded prompts to Code0.

## 15. Challenges and Solutions

- **Local API smoke tests:** requests from the verification script were blocked by `EACCES`, so no endpoint response was inferred from that run. Separate manually confirmed GET checks later returned success and records.
- **Vite temporary/output files:** local Vite commands encountered `EPERM` while writing a temporary config file and the build output directory. A config-loader runner attempt proceeded through module transformation but still hit a filesystem permission error at `frontend/dist`. No application source workaround was made or claimed.
- **MongoDB startup evidence:** one earlier backend start attempt failed at database connection, while later manually checked GET requests returned records. The README reports both observations without claiming a particular connection log or uninterrupted availability.


## 16. Screenshots
### Patients Management
![Patients](screenshots/patients.png)

### Laboratory Tests
![Laboratory Tests](screenshots/tests.png)


### Dashboard
![LabTrack Dashboard](screenshots/dashboard.png)

### Appointments
![Appointments Management](screenshots/appointments.png)

### Sample Collection
![Sample Collection](screenshots/sample-collection.png)

### Test Results & Reports
![Test Results](screenshots/test-results.png)

### Billing & Payments
![Billing and Payments](screenshots/billing-payments.png)


## 17. Future Enhancements

- Add a repeatable automated backend test suite and automated browser coverage.
- Configure the frontend API base URL through a Vite environment variable.
- Resolve the local Vite filesystem permission issue and rerun the production build.
- Add a dedicated PDF generation/download workflow if downloadable PDF files are required beyond browser print/save.
- Add documented and verified payment/refund API tests, using an isolated test database.

## 18. Author and Project Information

- **Project:** LabTrack – Pathology Laboratory Management System
- **Project type:** MERN stack web application
- **Author:** Not specified in the inspected project metadata.
- **Development and verification notes:** [`CODE0_DOCUMENTATION.md`](./CODE0_DOCUMENTATION.md)
