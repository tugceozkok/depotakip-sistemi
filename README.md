# Depo ve Demirbaş Takip Sistemi (Full-Stack)

Kurumsal Depo, Demirbaş, Envanter, Sarf Malzeme ve Servis Yönetim Sistemi.  
**Backend:** Spring Boot 3 & PostgreSQL  
**Frontend:** React 19, TypeScript, Vite & Tailwind CSS

---

## 🏛️ Proje Mimarisi

```text
depo-takip-sistemi/
├── depotakipbackend/      # Spring Boot 3 REST API (Java 21, JPA, Spring Security, PostgreSQL)
├── depotakip-frontend/     # React 19 SPA (TypeScript, Vite, Tailwind CSS, Lucide)
├── .gitignore              # Kök dizin gitignore yapılandırması
└── README.md               # Genel sistem dokümantasyonu
```

---

## ✨ Temel Yetenekler

1. **Demirbaş ve Envanter Yönetimi:**
   - Barkod, seri no, kategori, operasyonel durum (Depoda, Zimmetli, Bakımda, Hurda) ve nitelik (Sıfır, 2. El, İyileştirilmiş) takibi.
   - Hiyerarşik birim/lokasyon ve departman ilişkilendirmesi.
   - Dinamik teknik özellikler (JSONB) ve bileşen eşleştirme.

2. **Denetim İzi (Audit Ledger):**
   - Her zimmet, devir, iade, lokasyon ve durum değişikliği `EnvanterHareketi` üzerinde geçmiş ve hedef referanslarıyla (`eskiPersonel`, `yeniPersonel`, `eskiLokasyon`, `yeniLokasyon`) silinmez kayıt altında tutulur.

3. **Servis ve Olay Kayıtları (Event-Time Snapshot):**
   - Servis bakım süreçleri tarihsel anlık snapshot'lar halinde saklanır; sonradan yapılan ana veri değişiklikleri geçmiş raporları bozmaz.

4. **Sarf Malzeme Yönetimi:**
   - Hızlı stok girişi, birimlere malzeme çıkışı ve merkezi sayaçlı stok takibi.

5. **Dinamik Raporlama ve Dışa Aktarma:**
   - Çoklu kriterlere göre arama ve filtreleme, dinamik kolon seçimi, Excel (.xlsx) ve PDF formatında dışa aktarma.

6. **Rol Bazlı Yetkilendirme (RBAC):**
   - `ADMIN` (tüm ana veri yönetimi, kullanıcı yönetimi ve yapılandırma)
   - `DEPO` (yalnızca operasyonel envanter, servis ve sarf malzeme işlemleri)

---

## 🚀 Hızlı Başlangıç (Yerel Geliştirme)

### 1. Backend'i Başlatma
```bash
cd depotakipbackend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```
* **API Portu:** `http://localhost:8082`

### 2. Frontend'i Başlatma
```bash
cd depotakip-frontend
npm install
npm run dev
```
* **Arayüz Portu:** `http://localhost:5173`

---

## 🌐 Canlıya Alma (Production Setup)

### 1. Backend Ortam Değişkenleri
Canlı ortamda şifreler ortam değişkeni üzerinden sağlanır:
```bash
export SPRING_PROFILES_ACTIVE=prod
export DB_URL=jdbc:postgresql://<DB_HOST>:5432/depo_takip
export DB_USERNAME=<DB_USER>
export DB_PASSWORD=<GUCLU_DB_SIFRESI>
export ADMIN_INITIAL_PASSWORD=<GUCLU_ADMIN_SIFRESI>

cd depotakipbackend
./mvnw clean package -DskipTests
java -jar target/depotakipbackend-0.0.1-SNAPSHOT.jar
```

### 2. Frontend Derleme
```bash
cd depotakip-frontend
# .env.production içinde: VITE_API_BASE_URL=https://api.alanadiniz.com/api/v1
npm run build
```
Oluşan `dist/` klasörü Nginx veya web sunucusu üzerinden sunulur.

---

## 🧪 Testler

```bash
cd depotakipbackend
./mvnw clean test
```
* Tüm birim, entegrasyon, regresyon ve kullanıcı kabul testleri (69 test) otomatik olarak koşturulur.
