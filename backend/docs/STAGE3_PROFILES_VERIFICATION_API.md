# ShiftMatch Stage 3 APIs: Worker, Employer, File Storage & TrustShield Verification

## Part A – Worker Profile (`/api/workers`)

All `/api/workers/me*` endpoints require an authenticated, active account with the `worker` role.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/workers/me` | Get (or initialize) the current worker's private profile, including private `documents` with authorized `accessUrl`s. |
| `PUT` | `/api/workers/me` | Update profile fields (`headline`, `description`, `skills`, `experience`, `education`, `certifications`, `languages`, `preferredCategories`, `preferredEmploymentTypes`, `expectedPay`, `preferredLocations`, `maximumTravelDistance`, `qualifications`). |
| `PATCH` | `/api/workers/me/availability` | Update `isAvailableNow`, `shiftPreferences`, and `weeklySchedule`. |
| `POST` | `/api/workers/me/skills` | Add a skill (`{ name, level, yearsOfExperience }`). |
| `DELETE` | `/api/workers/me/skills/:skillId` | Remove a skill by ID. |
| `POST` | `/api/workers/me/documents` | Multipart (`file`, `title`, `documentType`, `category`) upload to private storage. |
| `DELETE` | `/api/workers/me/documents/:documentId` | Delete a private document and remove its stored file. |
| `GET` | `/api/workers/:id` | Public worker profile view (approved public fields only; omits `documents` and `licenceNumber`). |

---

## Part B – Employer Profile (`/api/employers`)

All `POST /api/employers` and `/api/employers/me*` endpoints require an authenticated, active account with the `employer` role. Informal employers (e.g. `household`, `shop`, `restaurant`, `individual`) are not required to provide GSTIN or formal registration numbers.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/employers` | Create an employer profile (`employerType`, `employerName`, `description`, `contactInformation`, `businessCategory`, `address`, `website`, `logo`). |
| `GET` | `/api/employers/me` | Get the current employer's private profile. |
| `PUT` | `/api/employers/me` | Update allowed employer profile fields (`verificationStatus` cannot be self-modified). |
| `PATCH` | `/api/employers/me/location` | Update GeoJSON location (`{ latitude, longitude, label }`). |
| `POST` | `/api/employers/me/documents` | Multipart (`file`, `title`, `documentType`) upload of private supporting evidence. |
| `GET` | `/api/employers/:id` | Public employer profile view (omits `supportingDocuments`). |
| `GET` | `/api/employers/:id/jobs` | Public job listings for the employer. |

---

## Part C – Private File Storage (`/api/files`)

- Allowed image types: `image/jpeg`, `image/png`, `image/webp` (max 5 MB).
- Allowed document types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp` (max 5 MB).
- Executable/script extensions (`.exe`, `.sh`, `.bat`, `.js`, `.php`, `.svg`, etc.) are blocked.
- `GET /api/files/private?key=<fileKey>` streams private files only to the **owner** or an **administrator**.

---

## Part D – TrustShield Verification (`/api/verification` & `/api/admin/verifications`)

Verification levels: `contact_verified`, `identity_verified`, `business_evidence_reviewed`, `enhanced_verified`.  
Statuses: `pending`, `under_review`, `approved`, `rejected`, `resubmission_required`.  
Submitted requests always start as `pending` and include a TrustShield disclaimer.

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/verification/submit` | Authenticated active user | Multipart (`verificationType`, `documentTitle`, optional `employerProfileId`, `file`) submission. |
| `GET` | `/api/verification/me` | Authenticated active user | List current user's verification requests. |
| `GET` | `/api/verification/status/:id` | Owner or Admin | View a specific verification request status. |
| `GET` | `/api/admin/verifications` | Admin only | List verification queue (supports `?status=pending`). |
| `PATCH` | `/api/admin/verifications/:id/review` | Admin only | Approve, reject, or request resubmission; updates employer badge on approval/rejection. |

---

## React Frontend Integration Examples

Using `api` (`axios.create({ baseURL, withCredentials: true })` from `frontend/src/services/api.js`):

```js
// 1. Fetch or update Worker profile
const { data: workerRes } = await api.get('/api/workers/me')
await api.put('/api/workers/me', {
  headline: 'Licensed Electrician',
  preferredCategories: ['Electrical & Repair'],
  qualifications: [{ category: 'electrical', title: 'Wireman Licence' }],
})

// 2. Upload a private Worker document (multipart/form-data)
const form = new FormData()
form.append('title', 'Wireman Certificate')
form.append('documentType', 'certificate')
form.append('file', selectedFile)
await api.post('/api/workers/me/documents', form, {
  headers: { 'Content-Type': 'multipart/form-data' },
})

// 3. Create Employer profile & submit TrustShield verification
await api.post('/api/employers', {
  employerType: 'restaurant',
  employerName: 'The Daily Table',
  businessCategory: 'Hotel & Restaurant',
})

const verifyForm = new FormData()
verifyForm.append('verificationType', 'business_evidence_reviewed')
verifyForm.append('documentTitle', 'Electricity Bill')
verifyForm.append('file', billFile)
await api.post('/api/verification/submit', verifyForm, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
```
