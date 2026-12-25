# CFMOTO Azerbaijan

CFMOTO Azerbaijan üçün statik sayt, SEO emalı və Cloudflare Pages build paketi.

## Cloudflare Pages

- Production branch: `main`
- Framework preset: `None`
- Build command: `ruby scripts/build_cloudflare.rb`
- Build output directory: `dist`

### Satış düzəlişləri

`scripts/apply_sales_improvements.mjs` son build mərhələsində yayımlanacaq
HTML və müştəri modullarını birlikdə hazırlayır. Ana səhifə 8 seçilmiş model
göstərir; 50 modelin hamısı kateqoriyalarda və menyuda saxlanır, təsdiqlənmiş
maliyyələşməsi olan 49 model isə kalkulyatorda göstərilir. CFORCE C6 PRO üçün
16.900 AZN ön sifariş qiyməti və əlavə aksesuar hədiyyəsi göstərilir, lakin
təsdiqlənməmiş maliyyə şərti və ya kampaniya bitmə tarixi yaradılmır.
ZEEHO EZ4 üçün 2.890 AZN satış qiyməti, 40%-dən başlayan daxili hissəli ödəniş
və 10%-dən başlayan bank hesablaması ayrıca statik kalkulyatorla təqdim olunur.
Seçim siyahısı həmin skriptdəki `featured` massivində idarə olunur.

AZ/RU kredit məlumatları bank üçün 36 ayadək müddəti, motosikletlər üzrə
bank/daxili ödəniş sənədlərinin fərqini və daxili ödənişin yekun məbləğini
göstərir. 150SC qiyməti 5.490 AZN olaraq saxlanılır. `sales-improvements-v1.css`
əsas satış düymələrini vurğulayır. Yeni modullara məzmuna əsaslanan URL verilir;
köhnə URL-lər açıq qalmış səhifələr üçün qorunur.

`scripts/audit_sales_improvements.mjs` HTML və ilkin React görünüşünün
uyğunluğunu, bütün model kalkulyatorlarını və bank/daxili ödəniş nümunələrini
yayımdan əvvəl yoxlayır. Tam idxal edilmiş kataloq mənbə fayllarında qalır;
son satış görünüşü `dist/` qovluğundan yayımlanır.

Meta Pixel qeydi: sayt/GTM valyuta göndərmir. Pixel 1395135232664282 üçün
Events Manager avtomatik qaydası 2047920172500023 `.site-header` mətnini
valyuta kimi oxuyur. Bu qayda Meta daxilində düzəldilməlidir; sayt build-i
Pixel-i və mövcud hadisələri söndürmür.

### İkinci əl motosikletlər

`/ikinci-el-motosikletler/` və `/ru/motocikly-s-probegom/` səhifələri üçün
`scripts/used_motorcycles.json` faylına hər motosiklet üçün bir qeyd əlavə edin.
`slug` hər motosiklet üçün unikal olmalıdır. `model` marka və modelin tam adıdır.
Təsdiqlənən məlumatları `color`, `year`, `km`, `price` (AZN ilə satış qiyməti),
`photos` (`/gallery/used/` qovluğunda həmin motosikletin fotolarının yolları)
və `notes` (`az`, `ru`) sahələrinə yazın. Qiymət göstərilməyəndə alıcı
WhatsApp vasitəsilə qiyməti soruşa bilir. Satılan motosikletin qeydini silin.
Siyahı boş olanda yalnız model və büdcə üzrə sorğu göstərilir.

Ana səhifələrdə ilk dörd fotolu elan göstərilir. Kart üçün 4:3 formatlı kiçik
foto varsa, yolunu `cardPhoto` sahəsinə yazın. Qalereyada işıq və rəng
düzəlişi olan fotolardan istifadə edildikdə, `originals` siyahısında
orijinal faylların yollarını `photos` ilə eyni ardıcıllıqla saxlayın.
Yürüş göstəricisi olan fotoları dəyişməyin.

Elanın dəyişdiyi səhifələrin yenilənmə tarixini `scripts/sitemap_lastmod.json`
faylında dəyişin. Qiymətlər və stok Prospect və Turbo.az ilə avtomatik sinxronlaşdırılmır.

### Konfiqurator optimallaşdırılması

`scripts/apply_configurator_improvements.mjs` son mərhələdə yerli qiymət və
şəkil düzəlişləri tətbiq edilmiş kataloqu modelə görə bölür. İlkin JavaScript
yalnız 49 modelin əsas məlumatlarını saxlayır; aksesuarlar seçilən model üçün
məzmuna əsaslanan, keşlənən JSON URL-dən yüklənir. 500SR ayrıca modeldir;
VOOM üçün aksesuar uyğunluğu ona avtomatik köçürülmür. ZEEHO EZ4 də ayrıca,
sıfır-aksesuar sorğu modeli kimi göstərilir; təsdiqlənməmiş SKU ona qoşulmur.

Seçimlər bu brauzerdə 90 günə qədər qaralama kimi saxlanır. URL-də verilən
model, aksesuar və texnikanı cəmə daxil etmə parametrləri qaralamadan üstündür.
Paketin paylaşım keçidi yalnız model/seçim parametrlərini daşıyır; qiymətlər
həmişə aktual kataloqdan yenidən hesablanır. Yaddaş və ya şəbəkə xətası olduqda
tətbiq müvafiq olaraq yaddaşsız işləyir və ya yenidən yükləmə imkanı verir.

GA4 üçün model seçimi, aksesuar baxışı/əlavəsi/silinməsi, paket xülasəsi,
WhatsApp sorğusu və paylaşım hadisələri əlavə edilib. Parametrlərdə model,
SKU və məlum AZN məbləğləri var; şəxsi məlumat və mesaj mətni yoxdur.
`scripts/audit_configurator_improvements.mjs` kataloq, URL/yaddaş və hadisə
qaydalarını yayımdan əvvəl yoxlayır. Bu testlər Google-a hadisə göndərmir.

Build skripti SEO auditini işə salır və yalnız ictimai sayt fayllarını `dist/` qovluğuna köçürür. GitHub Actions əsas saytdan yeni versiyanı idxal edərkən SEO düzəlişlərini yenidən tətbiq edir və Cloudflare paketini yoxlayır.

Build zamanı altı yüngül SEO məlumat səhifəsi də yaradılır:

- `/kredit`
- `/servis`
- `/zemanet`
- `/ehtiyat-hisseleri`
- `/model-muqayisesi`
- `/asqi-kalkulyatoru/` — rəsmi təlimat cədvəllərinə əsaslanan asqı sazlama kalkulyatoru

Məhsulları, qiymətləri, izahlı mətni və FAQ bölməsini ehtiva edən ayrıca kateqoriya səhifələri yaradılır:

- `/motosiklet/` — 31 motosiklet və skuter
- `/kvadrosikl/` — 10 ATV
- `/buggy/` — 9 buggy/UTV

Xəbərlər bölməsi ayrıca statik marşrutlarla yayımlanır:

- `/xeberler/` — xəbər siyahısı
- `/xeberler/cfmoto-450mt-red-bull-romaniacs-2026/` — 450MT və Red Bull Romaniacs 2026 xəbəri
- `/xeberler/z10-z10-4-turbo-performans-azerbaycanda/` — Z10 və Z10-4 turbo SSV xəbəri
- `/xeberler/cforce-c4-c5-artiq-azerbaycanda/` — CFORCE C4 və C5 gəliş xəbəri

Köhnə `/motosi%CC%87klet` yolu `301` statusu ilə `/motosiklet/` səhifəsinə yönləndirilir. Kateqoriya URL-ləri ana səhifəyə yönləndirilmir.

Saytın tam rus dili versiyası `/ru/` altında yaradılır. Buraya 50 model, altı məlumat səhifəsi və üç kateqoriya daxildir. Hər AZ/RU cütü öz canonical URL-inə, qarşılıqlı `hreflang="az"`, `hreflang="ru"` və `x-default` işarələrinə malikdir. Sitemap 129 canonical URL saxlayır.

Sayt `404.html` daxil olmaqla 130 HTML faylı yayımlayır. Ana səhifənin model kartları və model mega-menyusu üçün `models/cards/` daxilində 680 px WebP variantları istifadə olunur; model səhifələrinin və xəbər məqalələrinin şəkilləri isə üçüncü tərəf hostu əvəzinə yerli `models/` və `gallery/` fayllarından yüklənir. Dəyişən JavaScript və CSS assetləri keşlənmiş köhnə kodla qarışmaması üçün versiyalı URL-lərlə yayımlanır; rus səhifələri hidratasiya uyğunluğu üçün ayrı rus dili asset paketlərindən istifadə edir.

Əsas domen `https://cfmoto.az` olaraq build mənbəyində sabitlənib. Build zamanı
köhnə `cfmoto.com.az`, `www` və preview originləri canonical, Open Graph,
Twitter, sitemap, robots və JSON-LD məlumatlarından təmizlənir. Köhnə səhifə
yolları üçün 301 qaydaları `_redirects` faylına yaradılır; domen səviyyəli
Cloudflare qaydaları [cloudflare/README.md](cloudflare/README.md) faylında verilib.

## Lokal yoxlama

### 9 September 2026 SEO repair

- The traffic-bearing former price/installment URL (including its combining-dot
  spelling and trailing-slash variants) redirects to `/kredit/`.
- AZ/RU ATV and buggy hero links open full category pages. The initial homepage
  stays at eight featured models; choosing a category shows every matching model.
- Republished Product offers declare a stable `validFrom` of `2026-09-09` unless
  an existing start date is already supplied. This is the effective date of the
  republished offer metadata, not a claim about historical price availability.
  CFORCE C6 PRO is the explicit exception: its offer remains `PreOrder` and does
  not invent `validFrom` or `priceValidUntil` while no campaign dates are confirmed.
- `audit_published_seo.mjs` runs after all output transformations and checks the
  final canonical pages, reciprocal language links, sitemap, local dependencies,
  Product offers, redirects and complete category coverage.
- GA4 `generate_lead` retains its existing event name for reporting continuity,
  with `lead_stage=contact_click` and `value_basis=quoted_package`. It indicates
  opening a WhatsApp enquiry; its value is a quoted package amount, not revenue
  or confirmation that a message was sent. Annotate reporting at this release.

The external Meta automatic rule `2047920172500023` for Pixel `1395135232664282`
still needs correction in Events Manager: remove its `.site-header` currency
extraction and use the currency of the actual tracked offer (AZN for local
offers). Do not disable the Pixel or unrelated events to hide the warning.

```sh
ruby scripts/build_cloudflare.rb
python3 -m http.server 4173 --directory dist
```

Model şəkilləri yenilənəndə Pillow quraşdırılmış Python mühitində kart variantlarını yenidən yaratmaq olar:

```sh
python3 scripts/generate_card_images.py
```
