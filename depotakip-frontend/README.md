# Depo ve Demirbaş Takip Sistemi - Frontend

Kurumsal Depo, Envanter ve Demirbaş Yönetim Sistemi kullanıcı arayüzü.  
React, TypeScript, Vite ve Tailwind CSS ile geliştirilmiştir.

---

## 🚀 Özellikler

* **Envanter ve Cihaz Takibi:** Detaylı filtreleme, arama, durum ve nitelik yönetimi, etiket ve parça ilişkilendirme.
* **Servis ve İşlem Kayıtları:** Çoklu işlem etiketleri, servis geçmişi, hızlı birim/personel seçimi.
* **Sarf Malzeme Yönetimi:** Hızlı stok girişi, birimlere malzeme çıkışı ve stok sayaçları.
* **Dinamik Raporlama & Dışa Aktarma:** Çoklu kriterlere göre filtreleme, özelleştirilebilir kolon seçimi, Excel ve PDF export.
* **Ana Veri ve Kullanıcı Yönetimi:** Kategori, lokasyon, personel, liste değerleri ve kullanıcı yönetimi (Rol bazlı yetkilendirme ile korunan arayüzler).
* **Rol Bazlı Menü & Sayfa Koruması:** `ADMIN` ve `DEPO` rollerine göre dinamik menü ve rota koruma (Route Guards).

---

## 🛠️ Teknoloji Yığını

* **React 19** & **TypeScript**
* **Vite**
* **Tailwind CSS**
* **Lucide React** (İkon seti)
* **Recharts** (Dashboard istatistikleri ve grafikler)

---

## 💻 Yerel Geliştirme Ortamı (Local Development)

### 1. Bağımlılıkları Yükleme
```bash
npm install
```

### 2. Geliştirme Sunucusunu Başlatma
Varsayılan olarak backend API adresi `http://localhost:8082/api/v1` olarak yapılandırılmıştır.

```bash
npm run dev
```
Uygulama varsayılan olarak `http://localhost:5173` portunda açılır.

### 3. Derleme (Production Build)
```bash
npm run build
```
Oluşturulan optimize edilmiş statik dosyalar `dist/` klasörüne aktarılır.

---

## 🌐 Canlı Ortam Yapılandırması (Production Deployment)

Canlı ortamda frontend uygulamasının bağlanacağı backend API adresi `VITE_API_BASE_URL` ortam değişkeni veya `.env.production` dosyası ile belirlenir.

### 1. `.env.production` Dosyası Oluşturma
Proje kök dizininde `.env.production` dosyası oluşturun:

```properties
VITE_API_BASE_URL=https://api.alanadiniz.com/api/v1
```

### 2. Derleme ve Dağıtım
```bash
npm run build
```
Derleme sonucunda çıkan `dist/` klasörü Nginx, Apache veya herhangi bir statik dosya sunucusu üzerinden yayınlanabilir.
