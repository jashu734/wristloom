# WristLoom — Product Image Audit & Provenance Registry

**Last Audited:** 2026-11-30  
**Total Catalog Records:** 18 (17 unique models; `Omega Speedmaster Professional Moonwatch` `310.30.42.50.01.002` appears twice in DB)  
**Verified Exact-Model External Replacements Applied:** 5 (replaced generic `images.unsplash.com` placeholders)  
**Broken Local Asset Removed:** `public/watches/rado-captain-cook.jpg` (corrupt 111-byte file)

## Product Image Audit Matrix

| Product | Brand | Exact Model / Reference | Current Image Source | Verification | Status |
|---|---|---|---|---|---|
| Submariner Date | Rolex | `126610LN` | `cdn2.ethoswatches.com` (Authorized Rolex Retailer) | HTTP 200 `image/png` (`131 KB`), exact `m126610ln-0001` Oystersteel black dial | **VERIFIED EXACT MODEL** |
| Aquanaut Extra Flat | Patek Philippe | `5167A-001` | `wempe-media.com` (Authorized Patek Philippe Retailer) | HTTP 200 `image/jpeg` (`94 KB`), exact `5167A001` steel / tropical strap | **VERIFIED EXACT MODEL** |
| Royal Oak Selfwinding | Audemars Piguet | `15500ST.OO.1220ST.01` | `img.chrono24.com` (Established Watch Marketplace) | HTTP 200 `image/jpeg` (`50 KB`), exact `15500ST` blue Tapisserie dial | **VERIFIED EXACT MODEL** |
| Santos de Cartier Large | Cartier | `WSSA0018` | `www.cartier.com` (Official Cartier CDN) | HTTP 200 `image/jpeg` (`52 KB`), exact `WSSA0018` silvered opaline Roman dial | **VERIFIED EXACT MODEL** |
| Portugieser Chronograph | IWC Schaffhausen | `IW371605` | `cdn-media.ethoswatches.com` (Authorized IWC Retailer) | HTTP 200 `image/jpeg` (`263 KB`), exact `IW371605` silver dial / blue hands & strap | **VERIFIED EXACT MODEL** |
| Speedmaster Professional Moonwatch (x2) | Omega | `310.30.42.50.01.002` | `/watches/omega-speedmaster.png` (`281 KB`) | Local static asset matching Moonwatch reference | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Presage Cocktail Time | Seiko | `SRPB43J1` | `/watches/seiko-presage-srpb43j1.png` (`1.14 MB`) | Local static asset matching Ice Blue Sunburst `SRPB43J1` | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Captain Cook Automatic | Rado | `R32505313` | `/watches/rado-captain-cook.png` (`1.97 MB`) | Local static asset (corrupt 111-byte `.jpg` removed) | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Carrera Chronograph Glassbox | TAG Heuer | `CBS2210.FC6534` | `/watches/tag-heuer-carrera.jpg` (`79 KB`) | Local static asset matching Glassbox Carrera | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| PRX Powermatic 80 | Tissot | `T137.407.11.041.00` | `/watches/tissot-prx.png` (`1.58 MB`) | Local static asset matching blue waffle PRX | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Promaster Marine Eco-Drive Diver | Citizen | `BN0150-28E` | `/watches/citizen-promaster.webp` (`301 KB`) | Local static asset matching Promaster Diver | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Townsman Automatic Skeleton | Fossil | `ME3098` | `/watches/fossil-townsman.png` (`1.20 MB`) | Local static asset matching Skeleton Townsman | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| G-Shock Octagonal "CasiOak" | Casio | `GA-2100-1A1DR` | `/watches/casio-ga2100.png` (`314 KB`) | Local static asset matching stealth black GA-2100 | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Q Timex Reissue 1979 | Timex | `TW2T80700` | `/watches/timex-q.png` (`744 KB`) | Local static asset matching Q Timex 1979 | **VERIFIED MODEL, VARIANT UNCERTAIN** |
| Volt Champagne Classic | Sonata | `77083YM01` | `/watches/sonata-volt.jpg` (`170 KB`) | Local static asset | **IMAGE FOUND, NOT VERIFIED** |
| Reflex Play Analog-Digital | Fastrack | `38072AP01` | `/watches/fastrack-reflex.jpg` (`56 KB`) | Local static asset | **IMAGE FOUND, NOT VERIFIED** |
| Edge Ceramic Slim | Titan | `1696QC01` | `/watches/titan-edge.jpg` (`100 KB`) | Local static asset | **IMAGE FOUND, NOT VERIFIED** |

## Notes
- All 5 luxury references previously pointing to mismatched `images.unsplash.com` URLs were replaced in PostgreSQL and their image hostnames were added to `images.remotePatterns` in `wristloom-frontend/next.config.ts`.
- All 12 local assets in `public/watches/` are served via Next.js `<Image>` optimization (AVIF/WebP). Four large PNGs (`rado-captain-cook.png`, `tissot-prx.png`, `fossil-townsman.png`, `seiko-presage-srpb43j1.png`) are candidates for future lossy WebP compression in `public/watches/`, though `next/image` already optimizes them on the edge.

