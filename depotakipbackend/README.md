# Depo ve Demirbaş Takip Sistemi - Backend API

Kurumsal Depo, Envanter ve Demirbaş Yönetim Sistemi REST API altyapısı.  
Spring Boot 3, Spring Security, Spring Data JPA ve PostgreSQL ile geliştirilmiştir.

---

## 🚀 Özellikler

* **Demirbaş ve Envanter Yönetimi:** Cihazların barkod, seri no, kategori, operasyonel durum ve teknik özellik takibi.
* **Denetim İzi (Audit Ledger):** Her zimmet, devir, iade, lokasyon ve durum değişikliğinin `EnvanterHareketi` üzerinde geçmiş referanslarıyla (`eskiPersonel`, `yeniPersonel`, `eskiLokasyon`, `yeniLokasyon`) silinmez denetim izi.
* **Servis ve Olay Kayıtları (Event-Time Snapshot):** Cihaz servis süreçlerinin tarihsel verileri anlık snapshot'lar halinde saklanır; sonradan yapılan ana veri değişiklikleri geçmiş kayıtları bozmaz.
* **Sarf Malzeme Stok Yönetimi:** Merkezi sayaçlı tüketim ve birimlere çıkış takibi.
* **Esnek Dinamik Raporlama ve Dışa Aktarma:** Çoklu kriter filtreleme, dinamik kolon seçimi ve Excel/PDF export.
* **Rol Bazlı Yetkilendirme (RBAC):** `ADMIN` (tüm yönetim ve yapılandırma) ve `DEPO` (operasyonel işlemler) rolleri.
* **Güvenli Yaşam Döngüsü:** Kullanılmış ana veriler (kategori, lokasyon, personel, liste değerleri) geçmiş denetim izini korumak için pasife alınır; kullanılmamış veriler güvenle silinebilir.

---

## 🛠️ Teknoloji Yığını

* **Java 21** & **Spring Boot 3.4.x**
* **Spring Security** (HTTP Basic Authentication + Role-Based Access Control)
* **Spring Data JPA & Hibernate**
* **PostgreSQL** (Hiyerarşik lokasyon/kategori yönetimi & JSONB dinamik teknik özellikler)
* **Apache POI** (Excel Raporlama) & **iText/PDF**
* **Maven**

---

## 💻 Yerel Geliştirme Ortamı (Local Development)

### 1. Ön Koşullar
* Java 21+
* PostgreSQL 14+

### 2. Veritabanı Hazırlığı
PostgreSQL üzerinde yerel geliştirme veritabanı oluşturun:
```sql
CREATE DATABASE depo_takip;
```

### 3. Uygulamayı Başlatma (Dev Profili)
Geliştirme profilinde (`dev`), yerel ortam kolaylığı için varsayılan DB şifresi (`123456`) ve varsayılan ilk admin şifresi (`12345`) tanımlıdır.

```bash
# Backend dizininde:
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```
Uygulama varsayılan olarak `http://localhost:8082` portunda ayağa kalkar.

### 4. Testleri Çalıştırma
```bash
./mvnw clean test
```

---

## 🌐 Canlı Ortam Yapılandırması (Production Deployment)

Canlı ortamda güvenlik gereği **tüm şifreler ortam değişkeni (Environment Variable)** üzerinden sağlanmalıdır. Hardcoded şifre bulunmaz.

### 1. Ortam Değişkenleri

| Değişken Adı | Açıklama | Örnek Değer |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Aktif profil (`prod` olmalıdır) | `prod` |
| `DB_URL` | PostgreSQL JDBC bağlantı adresi | `jdbc:postgresql://localhost:5432/depo_takip` |
| `DB_USERNAME` | PostgreSQL kullanıcı adı | `depo_admin` |
| `DB_PASSWORD` | PostgreSQL kullanıcı şifresi | `GucluVeritabaniSifresi_123!` |
| `ADMIN_INITIAL_PASSWORD` | Sistem ilk kurulurken (DB boşken) oluşturulacak kurucu `admin` şifresi | `GucluAdminSifresi_456!` |
| `SERVER_PORT` | Backend portu (Opsiyonel, varsayılan `8082`) | `8082` |
| `JPA_DDL_AUTO` | Hibernate şema yönetimi (Örn: `update` veya `validate`) | `update` |

> [!IMPORTANT]
> **İlk Kurulum Güvenliği:**
> Veritabanı tamamen boşken uygulama ilk kez başlatıldığında `ADMIN_INITIAL_PASSWORD` ortam değişkeni zorunludur. Eğer bu değişken tanımlanmazsa, uygulamanın güvensiz varsayılan şifreyle açılması `DataSeeder` tarafından engellenir ve başlatma durdurulur.

### 2. Canlı Başlatma Komutu
```bash
export SPRING_PROFILES_ACTIVE=prod
export DB_URL=jdbc:postgresql://localhost:5432/depo_takip
export DB_USERNAME=depo_user
export DB_PASSWORD=GucluVeritabaniSifresi_123!
export ADMIN_INITIAL_PASSWORD=GucluAdminSifresi_456!

./mvnw clean package -DskipTests
java -jar target/depotakipbackend-0.0.1-SNAPSHOT.jar
```

---

## 🔒 Güvenlik ve Roller

* **ADMIN:** Kullanıcı yönetimi, lokasyon, kategori, personel ve liste değerleri yönetimi dahil tam yetki.
* **DEPO:** Demirbaş oluşturma, düzenleme, servis kaydı girme, zimmetleme, sarf malzeme hareketi ve raporlama yetkisi. (Kullanıcı ve ana veri silme/oluşturma yetkisi kısıtlıdır).
