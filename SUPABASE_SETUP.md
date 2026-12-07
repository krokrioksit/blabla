# Supabase kurulumu — Neler Oluyor Hayatta

Bu depo artık ön kayıt formu ve `subscribe-to-launch` Edge Function dosyalarını içerir. GitHub'a dosya eklemek Supabase projesine otomatik deploy yapmaz; aşağıdaki adımları Supabase projesinde tamamla.

## 1. Veritabanı

Supabase Dashboard > SQL Editor bölümünde şu dosyanın tamamını çalıştır:

`supabase/migrations/20261207000100_create_early_access_subscribers.sql`

Tablo: `public.early_access_subscribers`

Kolonlar: `email`, `city`, `created_at`, `marketing_consent`, `consent_at`.

Anon ve authenticated kullanıcılar için doğrudan tablo okuma/yazma politikası açılmaz. Kayıtlar Edge Function üzerinden eklenir.

## 2. Edge Function

Supabase CLI ile proje klasöründe:

```bash
supabase functions deploy subscribe-to-launch --no-verify-jwt
```

Supabase Dashboard > Edge Functions bölümünden de aynı fonksiyonu deploy edebilirsin. Kaynak dosya:
`supabase/functions/subscribe-to-launch/index.ts`

## 3. Function secrets

Supabase Dashboard > Edge Functions > Secrets alanına şunları ekle:

- `SUPABASE_URL`: Supabase Project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Project Settings > API bölümündeki service_role secret

**Önemli:** `SUPABASE_SERVICE_ROLE_KEY` yalnızca Edge Function secret olarak kalmalı. HTML veya `script.js` içine kesinlikle koyma.

## 4. Web sitesi ayarları

`script.js` içindeki `SITE_CONFIG.supabase` alanına:

- `url`: Supabase Project URL
- `anonKey`: publishable key veya eski anon public key

değerlerini gir. Buraya service_role key yazma.

## 5. Kontrol

Formdan geçerli bir e-posta ve şehir seçerek test kaydı oluştur. Supabase Table Editor > `early_access_subscribers` tablosunda kaydı kontrol et. Aynı e-posta ikinci kez gönderildiğinde 409/tekrar kayıt mesajı beklenir.

## 6. KVKK yayına alma kontrolü

Formdaki aydınlatma metni başlangıç taslağıdır. Veri sorumlusunun gerçek kimlik/unvanı, iletişim ve başvuru kanalı, veri barındırma/yurt dışı aktarım durumu ve saklama süresi netleştirilmeden nihai metin olarak yayımlama. E-posta duyurusu için açık rıza kutusu boş gelir ve kullanıcı tarafından işaretlenmelidir.
