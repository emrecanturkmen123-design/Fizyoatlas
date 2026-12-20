# Fizyo Atlas

Fizyoterapi öğrencisi için Türkçe 3D anatomi sitesi. React + Vite + Three.js, Cloudflare Worker + D1.
Canlı: https://atlas.fizyoatlas.workers.dev

## Az token harca
- `docs/`, `public/models/`, `dist/`, `package-lock.json` okunmaz (çok büyük).
- `app/page.tsx`, `app/scene.tsx`, `app/globals.css` baştan sona okunmaz. Satırları çok uzundur:
  `grep -noE '.{0,80}ARANAN.{0,80}' app/page.tsx`
- Bir oturum = bir dal = bir iş. İş bitince yeni oturum aç.
- Önce yalnız ilgili kontrolü çalıştır, hepsini en sonda.

## Harita (app/)
| Konu | Dosyalar |
|---|---|
| Sayfa, menü, paneller | `page.tsx`, `lesson-routes.ts`, `workspace-route.ts` |
| 3D sahne, model yükleme | `scene.tsx`, `model-download.ts`, `model-demand.ts` |
| Kas bilgisi | `education-data.ts`, `trunk-muscle-data.ts`, `innervation.ts` |
| Ölçüm | `measurement-study.tsx`, `goniometry-*`, `muscle-testing-*`, `spine-measure*` |
| Sorular, günlük test | `learning-data.ts`, `quiz-*`, `daily-plan.ts` |
| Arama | `workspace-search.ts`, `anatomy-search.ts` |
| Vakalar | `clinical-cases.ts`, `case-*`, `clinical-panel.tsx` |
| Bölge dersleri | `course-catalog.tsx`, `regional-course*`, `knee-course*` |

## Komutlar (Node 22.13 veya üstü)
- Tip kontrolü: `npm run check`
- Tek kontrol: `VALIDATION_REPORT_PATH=/tmp/r.json node scripts/run-validation-suite.mjs validate-quiz.mjs`
- Hepsi: `VALIDATION_REPORT_PATH=/tmp/r.json node scripts/run-validation-suite.mjs`
- Yayın: `npm run deploy:cloudflare` (yalnız kullanıcı isteyince, yalnız güncel `main`'den)

## Dallar (güncel `main`'den, iş başlarken açılır)
| Sıra | Dal | İş |
|---|---|---|
| 0 | `sayfa-bolme` | `page.tsx` küçük dosyalara ayrılır. Tek başına yapılır; 8 kontrol bu dosyayı metin olarak okur |
| 1 | `sahne-gorunumu` | Arka plan, zemin gölgesi, yükleme kutusunun yeri |
| 2 | `hizli-acilis` | Model yükleme süresi. 1'den sonra (`scene.tsx` ortak) |
| 3 | `olcum-sadelestirme` | Ölçüm sayfasının düğme sıraları |
| 4 | `gunluk-test-sinav` | Ölçüm soruları günlük teste, süreli sınav |
| 5 | `ogren-gorselleri` | Öğren kartlarına görsel |
| 6 | `yeni-icerik` | Berg, postür, solunum. 4'ten sonra |
