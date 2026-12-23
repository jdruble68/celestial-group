# PanelShop OS

A standalone, zero-install shop management web app built for startup **industrial control panel shops** (build-to-print & full-service, industrial & aerospace).

## How to Run
1. Open **`index.html`** in Chrome, Edge, Firefox, or Safari (just double-click it — no server, Node.js, or Python installation required).
2. All your quotes, BOMs, jobs, parts, and checklists are saved automatically in your browser's local storage.
3. Use **⬇ Backup** / **⬆ Restore** in the bottom-left sidebar anytime to save a `.json` backup or transfer your shop data to another computer.

## Included Modules
- **Dashboard:** Active shop jobs, open quote pipeline, average quoted margin, 6-stage production board, and UL 508A readiness tracker.
- **Quotes & BOM Estimator:** Build-to-print and full-service quoting with BOM markup, consumables %, 5 labor categories (Design, PLC/HMI, Fab, Wiring, QA/FAT), live gross margin, CSV BOM import, printable Customer Quote (Save as PDF), and 1-click **Convert to Active Job**.
- **Jobs, Traceability & FAT:** Track procurement status (`To Order` → `Installed`), Vendor PO#, and manufacturer **Lot / Serial Numbers** per component, complete a 15-point **Factory Acceptance Test (FAT)** checklist, and print **Job Travelers**, **FAT Reports**, and **Certificates of Conformance (CoC)**.
- **Parts Library:** Pre-loaded with common industrial control components (nVent Hoffman, Phoenix Contact, Allen-Bradley, AutomationDirect, Panduit) with UL status (`UL Listed`, `UL Recognized`, `Non-UL`).
- **UL 508A & Aerospace Readiness Hub:** Step-by-step UL 508A shop certification checklist, Aerospace/SpaceX vendor readiness checklist, NFPA 79 wire color code table, and NEMA enclosure rating guide.

## CSV BOM Import Format
When clicking **Import CSV** inside a Quote, format your CSV columns as:
```csv
PartNum,Mfr,Description,Qty,UnitCost
2904601,Phoenix Contact,QUINT4 24VDC 10A Power Supply,2,248.50
3209510,Phoenix Contact,PT 2.5 Push-In Terminal Block,50,1.15
```

## Deploying to Railway
This folder is ready to deploy directly to **Railway** (zero npm dependencies, automatic `PORT` binding, `/health` endpoint):
1. Push the `PanelShopOS` folder to a GitHub repo and connect it to a new Railway service (or run `railway up` from this folder).
2. In Railway **Variables**, add:
   - `SHOP_USER` = your brother-in-law's login username
   - `SHOP_PASS` = a strong password
3. **Live Routes on Railway:**
   - `/` and `/website/` → Public **Celestial Group LLC** website & RFQ form (open to everyone)
   - `/capability-statement.html` → 1-Page Capability Statement (open to everyone)
   - `/shop` → **PanelShop OS** internal app (password-protected by `SHOP_USER` / `SHOP_PASS`)
