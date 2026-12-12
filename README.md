# Estate Management System

EstateHub is a React/Vite real-estate frontend with an Express/MongoDB API. It includes a rule-based recommendation tool, PKR investment calculator, server-backed accounts and roles, property workflows, private verification uploads, maintenance requests, visit booking, location summaries, administrator audit views, and a property exchange marketplace.

## Requirements

- Node.js 22 or later
- Docker Desktop with the Linux container engine, for the full containerized stack
- MongoDB 7+ for local backend development

## Run the full application with Docker Compose

Start Docker Desktop first, then from the repository root in PowerShell:

```powershell
$env:JWT_SECRET = node -p "require('node:crypto').randomBytes(48).toString('base64url')"
docker compose up --build
```

The frontend is available at <http://localhost:3000>, the API at <http://localhost:5000>, and its health check at <http://localhost:5000/api/health>. Privileged accounts are provisioned separately and cannot be self-registered. Compose requires `JWT_SECRET`; do not commit it.

## Run locally

Start MongoDB, then run each application in a separate PowerShell terminal:

```powershell
cd backend
npm.cmd install
$env:MONGO_URI = "mongodb://localhost:27017/estate_management"
$env:JWT_SECRET = node -p "require('node:crypto').randomBytes(48).toString('base64url')"
npm.cmd run dev
```

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

The frontend defaults to the API on the same host at port 5000. For a different deployment, set `VITE_API_URL` at frontend build time. For a production HTTPS deployment, configure `WEB_ORIGIN` to the exact frontend origin and set `COOKIE_SECURE=true`.

### Provision an administrator or maintenance account

Public registration only allows customer and agent roles. Provision privileged accounts from a trusted operator shell after MongoDB is available:

```powershell
cd backend
$env:MONGO_URI = "mongodb://localhost:27017/estate_management"
$env:ACCOUNT_TYPE = "admin" # or "maintenance"
$env:ACCOUNT_NAME = "Estate Administrator"
$env:ACCOUNT_EMAIL = "admin@example.com"
$env:ACCOUNT_PASSWORD = "Use-a-unique-strong-password-2026"
npm run create-user
```

The script requires a 12–128 character password containing lowercase, uppercase, and numeric characters, and does not print it. Do not place real credentials in source files or commit them.

## Platform features

- **AI & smart recommendations:** transparent rule-based matches for location, budget, property type, bedrooms, and buy/rent preference. No paid AI service is used.
- **Property security & verification:** owner-submitted PDF/JPEG/PNG ownership documents, administrator review, remarks, and verified listing status. Uploads are limited to 5 MB and stored in MongoDB GridFS; download endpoints are private and role/owner checked.
- **Investment & financial analytics:** instant rental yield, annual income/expenses, net income, ROI, and payback calculations in PKR.
- **Location intelligence:** listing counts, availability, average prices/rents, and verified-property counts grouped by recorded location. The public property catalogue includes an OpenStreetMap view with approximate Pakistani city-centre clusters; exact addresses are not geocoded.
- **Unified property workspace:** one search filters the catalogue and map; the same results can be narrowed to the user's shortlist. The PKR investment calculator is on this page as well. The old `/tools` URL scrolls to the calculator.
- **Property & maintenance management:** server-backed property ownership, tenant assignment, categorized complaints, image attachments, staff assignment, status history, and resolution notes.
- **Booking & rental management:** date-specific visit availability, requests, owner/admin approval or rejection, rescheduling, cancellation, and unique active-slot reservations.
- **Analytics & audit logs:** administrator status summaries and append-only action records for property, verification, maintenance, tenant-assignment, and visit changes.
- **Property exchange:** owners can list an available property and specify what they want in return. Authenticated users can submit proposals with a property description and optional PKR adjustment; owners can counter, accept, decline, pause, reopen, or withdraw. Proposal history and private owner/proposer access are enforced by the API.
- **Co-living & roommate finder:** members can list rooms, filter by location, budget, and accommodation type, and privately request to connect. A weighted lifestyle-compatibility score compares routines and household preferences; phone/email details and gender preferences are not collected or shown.
- **Property auctions:** owners can auction an available listing with a start price, bid step, and closing time. The server validates each bid against the current high bid, prevents owner bidding, tracks anonymous public bid history, and automatically closes due auctions.
- **Moving planner:** authenticated customers, agents, and admins can privately create, update, and delete relocation plans, maintain a moving checklist, and estimate packing, transport, utility, and other expenses in PKR.

The existing sample listings and legacy browser-side favorites/activity remain available. Newly created management listings and workflows are stored by the backend. Existing browser-only accounts must register once with the backend; using the same email preserves their locally stored favorites/activity. Existing MongoDB property records are not automatically assigned to an owner; an administrator should review/import legacy records before using owner-only actions.

## API overview

All endpoints are prefixed with `/api`.

| Area | Routes | Access |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH /auth/me` | Public registration/login; account routes require a session |
| Accounts | `GET /auth/users?role=customer\|maintenance` | Admin |
| Properties | `GET/POST /properties`, `GET /properties/mine`, `PATCH/DELETE /properties/:id`, `PUT /properties/:id/tenants` | Public listing; mutations are owner/agent/admin restricted; tenant assignment is admin-only |
| Property exchange | `GET /exchanges`, `POST /exchanges`, `GET /exchanges/mine`, `PATCH /exchanges/:id`, `GET/POST /exchanges/:id/proposals`, `GET /exchanges/proposals/mine`, `PATCH /exchanges/proposals/:proposalId` | Public listings; owners create/manage their listings, authenticated customers/agents propose, and only the owner/proposer/admin can view or update proposal history |
| Co-living | `GET /coliving`, `POST /coliving`, `GET /coliving/mine`, `PATCH /coliving/:id`, `POST /coliving/:id/requests`, `GET /coliving/requests/mine`, `PATCH /coliving/requests/:requestId` | Public room listings; signed-in customers/agents host or request; only the host/requester/admin can see private requests and their lifestyle details |
| Auctions | `GET /auctions`, `GET /auctions/:id`, `POST /auctions`, `GET /auctions/mine`, `POST /auctions/:id/bids`, `PATCH /auctions/:id` | Public auction details and anonymized bid history; owners/admins create or cancel eligible auctions; customer/agent bids are server-validated |
| Moving planner | `GET/POST /moving-plans`, `PATCH/DELETE /moving-plans/:id` | Authenticated customer/agent/admin access; each plan and checklist is scoped to its creator |
| Verification | `POST /verifications`, `GET /verifications/mine`, `GET /verifications`, `GET /verifications/:id/document`, `PATCH /verifications/:id`, `GET /verifications/summary` | Owners submit/view; admin reviews; documents are private |
| Maintenance | `POST/GET /maintenance`, `PATCH /maintenance/:id`, `GET /maintenance/:id/images/:imageId`, `GET /maintenance/summary` | Tenant/owner access is scoped; staff/admin manage the queue |
| Visits | `POST/GET /visits`, `PATCH/DELETE /visits/:id`, `GET /visits/availability/:propertyId`, `PUT /visits/availability` | Requesters and property owners; admin oversight |
| Insights | `GET /insights/locations`, `GET /insights/dashboard`, `GET /insights/audit` | Authenticated location view; admin analytics and audit log |

Sessions use signed, expiring, `HttpOnly` cookies. Keep `JWT_SECRET` private and use HTTPS plus `COOKIE_SECURE=true` in production. The API enforces role checks independently of frontend navigation.

## Kubernetes

Create the `estate-backend-secrets` Secret with `jwt-secret` and the `estate-backend-config` ConfigMap with `web-origin` set to the exact public frontend origin before applying `k8s/backend-deployment.yaml`. The MongoDB deployment must use a persistent volume and production credentials/network restrictions; HTTPS termination and backups should be configured in the cluster.

## Testing

```powershell
cd backend
npm.cmd test
npm.cmd audit --omit=dev
cd ../frontend
npm.cmd test
npm.cmd run build
```

The tests cover password hashing/session signatures, request-model validation (including exchange, co-living, and auction workflows), lifestyle matching, auction bid rules, upload content signatures, recommendation matching, and calculator edge cases. Database-backed endpoint integration tests require a running MongoDB instance.

## Deployment

The GitHub Actions workflow builds and publishes frontend and backend images to GitHub Container Registry when changes are pushed to `main`. Configure image names, MongoDB credentials, `JWT_SECRET`, allowed frontend origin, and HTTPS for the target environment before deployment. The `Jenkinsfile` provides a basic image-build pipeline.

## Jenkins pipeline

Create a Pipeline job in Jenkins and set **Pipeline script from SCM** to this Git repository with `Jenkinsfile` as the script path. The job runs on a Windows or Linux agent with Node.js 22, npm, Docker, and kubectl available on `PATH`.

Pipeline parameters:

- `IMAGE_REGISTRY`: optional registry prefix such as `ghcr.io/your-user`
- `IMAGE_TAG`: optional image tag; the Jenkins build number is used by default
- `PUSH_IMAGES`: push both images to the registry
- `REGISTRY_CREDENTIALS_ID`: Jenkins **Username with password** credential used for registry login
- `DEPLOY_TO_KUBERNETES`: apply the Kubernetes manifests and wait for both deployments
- `KUBECONFIG_CREDENTIALS_ID`: Jenkins **Secret file** credential containing the target kubeconfig

Before Kubernetes deployment, create `estate-backend-secrets` and `estate-backend-config` in the target namespace. The backend deployment requires a secret key named `jwt-secret` and reads `web-origin` from the optional `estate-backend-config` ConfigMap. For Docker Desktop Kubernetes, apply the MongoDB, backend, frontend, and service manifests first and keep the Jenkins deployment option disabled if no external cluster is required.
