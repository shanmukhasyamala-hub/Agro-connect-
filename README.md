# Agro Connect 🚜
**Farm Equipment Network • EST. 2026**

Agro Connect is a full-stack, mobile-responsive agricultural marketplace and farm machinery rental platform built for farmers, tractor owners, dealers, and wholesalers. It combines hyper-local equipment rentals with verified agri-input catalogs, real-time Firestore syncing, zero-billing interactive maps, and live inline admin editing.

---

## ✨ Key Features

- **Role-Based Platform (11 Pages):**
  - **Home:** Global search, quick-access categories, featured nearby rentals, and verified partner trust bar.
  - **Agri-Inputs Catalog:** Dedicated pages for **Seeds**, **Fertilizers**, **Crop Protection**, and **Organic Products** with dynamic seller/partner counts and an interactive **View Sellers** drawer.
  - **Agriculture Equipment (Rentals & Sales):** Toggle between renting nearby tractors/implements and buying new/used stock, complete with booking request drawers and cost breakdowns.
  - **Farmer Services:** On-ground services (soil testing, drone spraying, farm labor, agronomy advisory).
  - **Wholesale & Distribution:** Two-way B2B portal including a **Supply Wholesale to Agro Connect** submission form for FPOs, manufacturers, and bulk suppliers.
  - **Become a Dealer / Owner Onboarding:** Guided registration for tractor owners (with RC & implement photo previews) and agricultural dealerships.
  - **About Us & Contact Us:** Brand story, support channels, and inquiry form.
- **Zero-Billing Interactive Maps:** Powered by **Leaflet + OpenStreetMap** with custom Deep Forest Green (`#143A28`) and Harvest Gold (`#D99B26`) verified owner pins—no Google Maps billing required.
- **Multi-Method Firebase Authentication:** Supports **Google Sign-In**, **Email & Password**, and **Phone OTP** (`+91`) with a pre-sign-in intent selector (*Buying*, *Renting*, *Selling/Renting Out*, *Dealer/Wholesale Partner*).
- **Live Inline Admin Edit Mode:**
  - When signed in with the admin account, an **`Admin Edit Mode: ON / OFF`** toolbar unlocks inline editing directly on the storefront—allowing live updates to photos, titles, prices, seller details, services, and contact info without leaving the page.
  - Regular farmers, guests, and dealers never see admin controls.
- **Real-Time Cross-Device Sync & Free Media Hosting:**
  - Uses **Cloud Firestore** (`onSnapshot`) so admin edits appear immediately across all phones and laptops.
  - Uses **Cloudinary Unsigned Uploads** to host product and equipment images on a free tier, storing only the public `secure_url` in Firestore.
- **Mobile-First Routing:** SPA fallback routing configured via `vercel.json` and History API handling so subpages and phone back-button navigation work cleanly without 404 errors.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite, `lucide-react`
- **Maps:** `leaflet`, `react-leaflet`, OpenStreetMap tiles
- **Backend & Auth:** Firebase Authentication, Cloud Firestore (`agro-connect-68954`)
- **Media Hosting:** Cloudinary (Unsigned Upload Preset)
- **Deployment:** Vercel

---

## 🚀 Local Setup

1. **Clone the repository**
   ```bash
   git clone [https://github.com/shanmukhasyamala-hub/](https://github.com/shanmukhasyamala-hub/)<your-repo-name>.git
   cd <your-repo-name>
