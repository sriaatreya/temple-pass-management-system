# Temple Pass Management System

A comprehensive pass management system for temple events, featuring duty pass issuance, vehicle pass management, children tag tracking, and detailed reporting.

## Features

### Duty Pass Management
- Employee registration via public URL with name, phone, department, designation
- Registration generates unique transaction ID and QR code
- WhatsApp notification placeholder with QR code and transaction ID
- Admin/Super Admin reviews registrations and assigns duty points
- Duty pass card printing (4x6 inches) with customizable header, footer, photo, QR code
- After printing, user returns to same PC for next pass issuance

### Vehicle Pass Management
- Vehicle registration with vehicle number, owner name, department, type, purpose
- QR code generation for each vehicle pass
- Admin/Super Admin approval workflow
- A4/Legal page printing with header, footer, authorized signature
- Complete vehicle details on printed pass

### Children Tag System
- Pre-generate tags 1 to 50,000 with QR codes
- QR code scanning at entry point for data entry (child name, father name, mobile, state)
- Verification counter mobile app scans QR to display and verify data
- Batch printing of tags with QR codes

### Dashboard & Analytics
- Duty Pass: registration total, issued total, pending, printed
- Vehicle Pass: registration total, issued total, pending
- Children Tags: total, assigned, verified, remaining
- Date-wise analysis with selectable date range

### Reports
- Abstract report: duty pass registration summary by date range and transaction range
- Detail report: full record details with filtering by status, date, entity type
- PDF and Excel export for all reports
- Printing status and pending status tracking

### User Management & Access Control
- Role-based access: Super Admin, Admin, User
- Phone number + password authentication
- Super Admin: full access including pass settings, color/image customization
- Admin: registration management, duty point assignment, approvals
- User: basic access, registration viewing

### Pass Customization (Super Admin Only)
- Header/footer image upload for each pass type
- Header/footer background color and text color customization
- Card background and text color settings
- Authorized signature image upload
- Live preview of pass design

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite (via better-sqlite3) - can be migrated to SQL Server
- **QR Code**: qrcode (server) + qrcode.react (client)
- **PDF Export**: jsPDF
- **Excel Export**: xlsx (SheetJS)
- **Auth**: JWT with bcryptjs password hashing

## Project Structure

```
temple-pass-management-system/
├── server/                  # Express API server
│   ├── src/
│   │   ├── db/             # Database schema and initialization
│   │   ├── middleware/     # Auth middleware (JWT, role checks)
│   │   ├── routes/         # API routes
│   │   │   ├── auth.ts           # Login, user management
│   │   │   ├── departments.ts    # Department CRUD
│   │   │   ├── dutyPoints.ts     # Duty point CRUD
│   │   │   ├── dutyPass.ts       # Duty pass registration & workflow
│   │   │   ├── vehiclePass.ts    # Vehicle pass registration & workflow
│   │   │   ├── childrenTags.ts   # Children tag generation & scanning
│   │   │   ├── passSettings.ts   # Pass customization (super admin)
│   │   │   └── dashboard.ts      # Dashboard stats & reports
│   │   └── index.ts        # Server entry point
│   └── package.json
├── client/                  # React frontend
│   ├── src/
│   │   ├── context/        # Auth context provider
│   │   ├── components/     # Layout, shared components
│   │   ├── pages/          # All page components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── DutyPassRegistration.tsx  # Public registration form
│   │   │   ├── DutyPassList.tsx          # Admin list + assign duty points
│   │   │   ├── DutyPassPrint.tsx         # 4x6 card print view
│   │   │   ├── VehiclePassRegistration.tsx
│   │   │   ├── VehiclePassList.tsx
│   │   │   ├── VehiclePassPrint.tsx      # A4 print view
│   │   │   ├── ChildrenTags.tsx          # Tag management
│   │   │   ├── ChildrenTagScan.tsx       # QR scan + data entry
│   │   │   ├── ChildrenTagPrint.tsx      # Batch tag printing
│   │   │   ├── Departments.tsx
│   │   │   ├── DutyPoints.tsx
│   │   │   ├── PassSettings.tsx          # Super admin customization
│   │   │   ├── Users.tsx
│   │   │   └── Reports.tsx               # Abstract + detail reports
│   │   ├── api.ts           # Axios instance with auth interceptors
│   │   ├── App.tsx          # Routes and protected routes
│   │   └── main.tsx         # Entry point
│   └── package.json
└── package.json             # Root monorepo config
```

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Install all dependencies
cd server && npm install
cd ../client && npm install
```

### Running

```bash
# Start the API server (port 3001)
cd server && npm run dev

# Start the frontend dev server (port 5173)
cd client && npm run dev
```

### Default Login
- **Phone**: 9999999999
- **Password**: admin123
- **Role**: Super Admin

### Employee Registration URL
Share `/duty-pass/register` URL with employees for self-registration.

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/login | Login | Public |
| GET | /api/auth/me | Current user | Auth |
| POST | /api/auth/users | Create user | Admin |
| GET | /api/auth/users | List users | Admin |
| GET | /api/departments | List departments | Auth |
| POST | /api/departments | Create department | Admin |
| GET | /api/duty-points | List duty points | Auth |
| POST | /api/duty-points | Create duty point | Admin |
| POST | /api/duty-pass/register | Register for duty pass | Public |
| GET | /api/duty-pass | List registrations | Admin |
| PUT | /api/duty-pass/:id/assign | Assign duty point | Admin |
| PUT | /api/duty-pass/:id/print | Mark as printed | Auth |
| GET | /api/duty-pass/:id/print-data | Get print data | Auth |
| POST | /api/vehicle-pass/register | Register vehicle pass | Auth |
| GET | /api/vehicle-pass | List vehicle passes | Admin |
| PUT | /api/vehicle-pass/:id/approve | Approve vehicle pass | Admin |
| POST | /api/children-tags/generate | Generate tag batch | Admin |
| GET | /api/children-tags | List tags | Auth |
| POST | /api/children-tags/:tag/assign | Assign tag data | Auth |
| POST | /api/children-tags/:tag/verify | Verify tag | Auth |
| GET | /api/pass-settings | Get pass settings | Auth |
| PUT | /api/pass-settings/:type | Update colors | Super Admin |
| POST | /api/pass-settings/:type/header-image | Upload header | Super Admin |
| POST | /api/pass-settings/:type/signature-image | Upload signature | Super Admin |
| GET | /api/dashboard/summary | Dashboard stats | Admin |
| GET | /api/dashboard/analysis | Date-wise analysis | Admin |
| GET | /api/dashboard/report/abstract | Abstract report | Admin |
| GET | /api/dashboard/report/detail | Detail report | Admin |
