# Verified Official Data Sources (`Smart Visa & Travel Document Tracker`)

**Last Live Verification Date:** `2026-12-23`  
**Policy:** Zero fake travellers, zero fictional passports/visas/trips, and zero fabricated country entry rules. All 35 seeded destination rules (`ISO 3166-1 alpha-2`) are verified directly from primary government, European Union, Indian Ministry, or WHO portals listed below (`HTTP 200`). Demo functional testing uses strictly 2 accounts marked `(Demo account)` holding sample entries prefixed `DEMO-0000`.

---

## 1. European Union — Schengen 90/180-Day Short-Stay & Passport Validity Rules
- **Source Name:** European Commission — Directorate-General for Migration and Home Affairs
- **Source URL:** `https://home-affairs.ec.europa.eu/policies/schengen/border-crossing/short-stay-calculator_en`
- **Verified Rules Used:**
  - Non-EU nationals are limited to a maximum stay of **90 days within any rolling 180-day window** across the Schengen Area.
  - Both entry and exit days count as full stay days.
  - Travel document requirements: issued within the previous **10 years** on the date of entry AND valid for at least **3 months** after the intended date of departure from the Schengen Area.

---

## 2. Country-by-Country Entry, Passport Validity & Medical Rules (35 Verified Destinations)
- **Source Name:** GOV.UK Foreign Travel Advice (FCDO Official Country Entry Requirements) & Check UK Visa
- **Verified Individual URLs (all returning HTTP `200` on `2026-12-23`):**
  - **France (`FR`):** `https://www.gov.uk/foreign-travel-advice/france/entry-requirements`
  - **Germany (`DE`):** `https://www.gov.uk/foreign-travel-advice/germany/entry-requirements`
  - **Italy (`IT`):** `https://www.gov.uk/foreign-travel-advice/italy/entry-requirements`
  - **Spain (`ES`):** `https://www.gov.uk/foreign-travel-advice/spain/entry-requirements`
  - **Netherlands (`NL`):** `https://www.gov.uk/foreign-travel-advice/netherlands/entry-requirements`
  - **Switzerland (`CH`):** `https://www.gov.uk/foreign-travel-advice/switzerland/entry-requirements`
  - **Austria (`AT`):** `https://www.gov.uk/foreign-travel-advice/austria/entry-requirements`
  - **Greece (`GR`):** `https://www.gov.uk/foreign-travel-advice/greece/entry-requirements`
  - **Portugal (`PT`):** `https://www.gov.uk/foreign-travel-advice/portugal/entry-requirements`
  - **United Kingdom (`GB`):** `https://www.gov.uk/check-uk-visa`
  - **United States (`US`):** `https://www.gov.uk/foreign-travel-advice/usa/entry-requirements`
  - **Canada (`CA`):** `https://www.gov.uk/foreign-travel-advice/canada/entry-requirements`
  - **Australia (`AU`):** `https://www.gov.uk/foreign-travel-advice/australia/entry-requirements`
  - **New Zealand (`NZ`):** `https://www.gov.uk/foreign-travel-advice/new-zealand/entry-requirements`
  - **United Arab Emirates (`AE`):** `https://www.gov.uk/foreign-travel-advice/united-arab-emirates/entry-requirements`
  - **Singapore (`SG`):** `https://www.gov.uk/foreign-travel-advice/singapore/entry-requirements`
  - **Thailand (`TH`):** `https://www.gov.uk/foreign-travel-advice/thailand/entry-requirements`
  - **Japan (`JP`):** `https://www.gov.uk/foreign-travel-advice/japan/entry-requirements`
  - **South Korea (`KR`):** `https://www.gov.uk/foreign-travel-advice/south-korea/entry-requirements`
  - **Malaysia (`MY`):** `https://www.gov.uk/foreign-travel-advice/malaysia/entry-requirements`
  - **Indonesia (`ID`):** `https://www.gov.uk/foreign-travel-advice/indonesia/entry-requirements`
  - **Vietnam (`VN`):** `https://www.gov.uk/foreign-travel-advice/vietnam/entry-requirements`
  - **Maldives (`MV`):** `https://www.gov.uk/foreign-travel-advice/maldives/entry-requirements`
  - **Sri Lanka (`LK`):** `https://www.gov.uk/foreign-travel-advice/sri-lanka/entry-requirements`
  - **Nepal (`NP`):** `https://www.gov.uk/foreign-travel-advice/nepal/entry-requirements`
  - **India (`IN`):** `https://www.gov.uk/foreign-travel-advice/india/entry-requirements`
  - **Turkey (`TR`):** `https://www.gov.uk/foreign-travel-advice/turkey/entry-requirements`
  - **Saudi Arabia (`SA`):** `https://www.gov.uk/foreign-travel-advice/saudi-arabia/entry-requirements`
  - **Qatar (`QA`):** `https://www.gov.uk/foreign-travel-advice/qatar/entry-requirements`
  - **Oman (`OM`):** `https://www.gov.uk/foreign-travel-advice/oman/entry-requirements`
  - **Mauritius (`MU`):** `https://www.gov.uk/foreign-travel-advice/mauritius/entry-requirements`
  - **Egypt (`EG`):** `https://www.gov.uk/foreign-travel-advice/egypt/entry-requirements`
  - **Kenya (`KE`):** `https://www.gov.uk/foreign-travel-advice/kenya/entry-requirements`
  - **South Africa (`ZA`):** `https://www.gov.uk/foreign-travel-advice/south-africa/entry-requirements`
  - **Brazil (`BR`):** `https://www.gov.uk/foreign-travel-advice/brazil/entry-requirements`

---

## 3. WHO International Travel & Health — Yellow Fever (ICVP) Rules & Indian e-Visa
- **World Health Organization (WHO):** `https://www.who.int/health-topics/yellow-fever`
  - Single-dose International Certificate of Vaccination or Prophylaxis (ICVP) confers lifelong validity under amended IHR regulations; becomes valid **10 days** post-vaccination.
- **Bureau of Immigration / Indian e-Visa Portal (Ministry of Home Affairs, Govt. of India):** `https://indianvisaonline.gov.in/evisa/tvoa.html`
  - Travellers arriving from Yellow Fever endemic/risk countries without an ICVP face up to **6 days mandatory quarantine**.
- **U.S. Department of State — International Travel Advisories:** `https://travel.state.gov/content/travel/en/international-travel.html`
- **Ministry of External Affairs, India:** `https://www.mea.gov.in` & **Passport Seva:** `https://www.passportindia.gov.in`
