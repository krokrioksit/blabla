// Supabase Edge Function: subscribe-to-launch
// Secrets required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const cities = new Set(["Adana","Adıyaman","Afyonkarahisar","Ağrı","Aksaray","Amasya","Ankara","Antalya","Ardahan","Artvin","Aydın","Balıkesir","Bartın","Batman","Bayburt","Bilecik","Bingöl","Bitlis","Bolu","Burdur","Bursa","Çanakkale","Çankırı","Çorum","Denizli","Diyarbakır","Düzce","Edirne","Elazığ","Erzincan","Erzurum","Eskişehir","Gaziantep","Giresun","Gümüşhane","Hakkâri","Hatay","Iğdır","Isparta","İstanbul","İzmir","Kahramanmaraş","Karabük","Karaman","Kars","Kastamonu","Kayseri","Kırıkkale","Kırklareli","Kırşehir","Kilis","Kocaeli","Konya","Kütahya","Malatya","Manisa","Mardin","Mersin","Muğla","Muş","Nevşehir","Niğde","Ordu","Osmaniye","Rize","Sakarya","Samsun","Siirt","Sinop","Sivas","Şanlıurfa","Şırnak","Tekirdağ","Tokat","Trabzon","Tunceli","Uşak","Van","Yalova","Yozgat","Zonguldak"]);

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, message: "Bu istek yöntemi desteklenmiyor." });

  try {
    const payload = await req.json();
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const city = typeof payload.city === "string" ? payload.city.trim() : "";
    const marketingConsent = payload.marketing_consent === true;

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email || email.length > 254 || !emailPattern.test(email)) {
      return json(400, { success: false, message: "Geçerli bir e-posta adresi gir." });
    }
    if (!cities.has(city)) {
      return json(400, { success: false, message: "Listeden geçerli bir şehir seç." });
    }
    if (!marketingConsent) {
      return json(400, { success: false, message: "E-posta duyurusu için açık rıza gereklidir." });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Supabase environment secrets are missing.");
      return json(500, { success: false, message: "Kayıt sistemi şu anda kullanılamıyor." });
    }

    const insertResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/early_access_subscribers`,
      {
        method: "POST",
        headers: {
          "apikey": serviceRoleKey,
          "Authorization": `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          "Prefer": "return=minimal",
        },
        body: JSON.stringify({
          email,
          city,
          marketing_consent: true,
          consent_at: new Date().toISOString(),
        }),
      },
    );

    if (insertResponse.status === 409) {
      return json(409, { success: false, message: "Bu e-posta adresiyle daha önce ön kayıt oluşturulmuş." });
    }
    if (!insertResponse.ok) {
      const errorBody = await insertResponse.text();
      console.error("Subscriber insert failed:", insertResponse.status, errorBody);
      if (errorBody.includes("23505") || errorBody.toLowerCase().includes("duplicate key")) {
        return json(409, { success: false, message: "Bu e-posta adresiyle daha önce ön kayıt oluşturulmuş." });
      }
      return json(500, { success: false, message: "Kayıt sırasında bir hata oluştu. Lütfen tekrar dene." });
    }

    return json(200, { success: true, message: "Ön kayıt başarıyla oluşturuldu." });
  } catch (error) {
    console.error("subscribe-to-launch error:", error);
    return json(400, { success: false, message: "İstek okunamadı. Bilgilerini kontrol edip tekrar dene." });
  }
});
