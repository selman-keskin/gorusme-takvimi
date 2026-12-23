# Görüşme Takvimi — Web v0.1.4
Bilişim Kalem
## GitHub Pages ile yayınlama
1. GitHub üzerinde `gorusme-takvimi` adlı public depo oluşturun.
2. Arşivi açıp içindeki dosyaları (arşivi değil) deponun köküne yükleyin ve commit edin. `.nojekyll` gizli dosyası dahil.
3. Settings → Pages → Build and deployment → Source: Deploy from a branch.
4. Branch: main, Folder: /(root). Save.
5. Yayının tamamlanmasını bekleyin. Adres: https://KULLANICI-ADI.github.io/gorusme-takvimi/
## Geliştirme
Herhangi bir npm bağımlılığı veya sunucu yoktur. HTML, CSS ve JavaScript dosyaları statiktir. Göreli dosya yolları GitHub Pages alt dizinlerini destekler.
Kayıtlar bu tarayıcının yerel depolamasına yazılır; GitHub'a veya başka bir sunucuya gönderilmez. Tarayıcı verisi temizlenirse silinebilir ve farklı adres/cihazlarda otomatik görünmez. Düzenli olarak JSON yedeği alın.
## Testler
Gün, hafta, ay ve yıl filtreleri; kayıt oluşturma ve sayfa yenileme sonrası kalıcılık, web prototipinde tarayıcıyla kontrol edilmiştir. GitHub hesabında henüz canlı yayın yapılmamıştır.

## v0.1.1
Saat ve dakika ayrı seçim kutularıdır: 00–23 saat ve 00–59 dakika. AM/PM gösterilmez. Veri formatı değişmediği için mevcut yerel kayıtlar korunur. Güncellemek için index.html, app.js ve style.css dosyalarını mevcut GitHub deponuzda değiştirin.

## v0.1.2
Firma / şahıs / belirtilmedi seçimi, isteğe bağlı firma ve kişi adları. Eski kayıtlar ve eski JSON yedekleriyle uyumludur; depolama anahtarı değişmedi. Güncellemede üç dosyayı (index.html, app.js, style.css) birlikte değiştirin.

## v0.1.3
Firma ve şahıs görüşmelerinde birden çok kişi, ayrı ünvan ve ad soyad alanları, ekleme/kaldırma ve kartta katılımcılar. Eski tek kişili kayıtlar ve yedekler yeni biçimde okunabilir. Mevcut depolama anahtarı korunmuştur.

## v0.1.4
Üst başlıkta anlık arama; görüşme başlığı, firma, tüm kişi adları, ünvanlar ve tam not içeriği aranır. Türkçe karakter ve büyük/küçük harf toleransı, çok kelimeli arama, dönem filtresi ve takvim göstergeleriyle birlikte çalışır. Depolama biçimi değişmedi.
