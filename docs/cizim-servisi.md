# Ortak çizimler: kurulum

Ziyaretçi "Share with everybody" derse çizim önce bekleme listesine girer. Onaylanınca salondaki ikinci bantta herkese görünür.
Kullanılan servis: Google Firebase, **Spark (ücretsiz) plan**. Kart istemez. Günlük sınır dolarsa servis ertesi güne kadar durur, para kesilmez.
Blaze planına geçme: o ücretlidir.

1. https://console.firebase.google.com adresinde yeni proje aç. Google Analytics'i kapat, gerekmiyor.
2. **Firestore Database**: veritabanı oluştur. Standard sürüm, Avrupa'da bir bölge, "production mode". Bölge sonradan değişmez.
3. **Authentication > Sign-in method**: yalnızca "Email/Password" seçeneğini aç.
4. **Authentication > Users**: kendin için bir kullanıcı ekle. Başka yerde kullanmadığın uzun bir şifre seç, kimseye verme.
   Listedeki **User UID** değerini kopyala.
5. **Authentication > Settings > User actions**: yeni hesap açmayı (sign-up) kapat.
6. **Firestore > Rules**: `tools/service/firestore.rules` dosyasını yapıştır, `OWNER_UID` yerine 4. adımdaki değeri yaz, yayınla.
7. **Project settings > General**: bir web uygulaması ekle (Hosting gerekmez). `projectId` ve `apiKey` değerleri
   `src/service.json` dosyasına yazılır. Bu ikisi gizli değildir, her ziyaretçinin tarayıcısı zaten görür; koruyan şey kurallardır.

Onay sayfası: `https://mitrazahiri.github.io/Portfolio/approve.html`

Ne saklanır: çizgiler, renkler ve saat. İsim, e-posta veya yazı saklanmaz. Google, her istekte olduğu gibi IP adresini görür.

Bilinen sınır: birisi kötü niyetle çok sayıda çizim gönderip günlük sınırı doldurabilir. O gün yeni çizim gelmez; oyun çalışmaya devam eder.
