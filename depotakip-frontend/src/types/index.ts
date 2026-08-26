// Backend (depotakipbackend) entity ve DTO'larıyla birebir eşleşen tipler

export type CihazDurumu = 'DEPODA' | 'KULLANIMDA' | 'BAKIMDA' | 'HURDA';

// Cihazın fiziksel kondisyonu — "durum"dan (nerede/kimde) bağımsız bir boyut.
// Arayüzde "Durum" olarak gösterilir. Serbest metin: "DURUM" anahtarlı liste
// değerlerinden (Sıfır Alınmış/2. El/Hurda vb.) seçilir, "+" ile genişletilebilir
// (bkz. components/SecimVeEkleAlani.tsx, hooks/useListeDegerleri.ts).
export type CihazKondisyonu = string;

// TAMIRE_GONDERME hareketinin alt türü (Servis Kaydı) — "BAKIM_TURU" anahtarlı
// liste değerlerinden seçilir, "+" ile genişletilebilir.
export type BakimTuru = string;

export interface ListeDegeri {
    id: number;
    listeAnahtari: string;
    deger: string;
    siraNo: number;
    aktif?: boolean;
}

// Bir kategoriye kullanıcı tarafından ürün ekleme formundan kalıcı olarak eklenen özel
// teknik özellik alanı (bkz. hooks/useOzelTeknikOzellikAlanlari.ts). Seçenek değerleri
// ayrıca ListeDegeri üzerinden "{kategoriId}:{alanAnahtari}" anahtarıyla tutulur.
export interface TeknikOzellikAlani {
    id: number;
    kategoriId: number;
    alanAnahtari: string;
    alanEtiketi: string;
    siraNo: number;
    aktif?: boolean;
}

export type IslemTipi =
    | 'ZIMMETLEME'
    | 'IADE'
    | 'YER_DEGISIMI'
    | 'TAMIRE_GONDERME'
    | 'HURDAYA_AYIRMA'
    | 'HURDADAN_GERI_ALMA'
    | 'SARF_MALZEME_GONDERIMI'
    | 'STOK_GIRISI'
    | 'SARF_MALZEME_KULLANIMI'
    | 'BILGI_GUNCELLEME'
    | 'KAYIT_OLUSTURULDU'
    // Servis Kaydı formunda kullanıcı işlem türü seçmez; kaydedince sistem hangi alanın
    // değiştiğini kendi tespit edip bu tipte, alanAdi/eskiDegerMetin/yeniDegerMetin dolu
    // bir satır üretir. Yukarıdaki ZIMMETLEME/IADE/YER_DEGISIMI/TAMIRE_GONDERME/
    // HURDAYA_AYIRMA/HURDADAN_GERI_ALMA/BILGI_GUNCELLEME artık yeni kayıt üretmez.
    | 'ALAN_DEGISTI';

// Kategorideki ürünlerin envanterde nasıl takip edileceğini belirler.
// null/eksikse İZLENEBİLİR_CİHAZ muamelesi görür (geriye dönük veri için varsayılan).
export type KategoriTipi = 'IZLENEBILIR_CIHAZ' | 'BILESEN' | 'SARF_MALZEME';

export interface Category {
    id: number;
    name: string;
    path: string;
    description: string | null;
    tip: KategoriTipi | null;
    aktif?: boolean;
}

export interface Location {
    id: number;
    name: string;
    path: string;
    description: string | null;
    aktif?: boolean;
}

export interface Personel {
    id: number;
    ad: string;
    soyad: string;
    sicilNo: string;
    unvan: string | null;
    // Serbest metin değil: Lokasyon hiyerarşisine (fakülte.bölüm.lab) referans
    departman: Location | null;
    telefon: string | null;
    eposta: string | null;
    aktif?: boolean;
}

export interface UrunKatalog {
    id: number;
    ad: string;
    marka: string | null;
    model: string | null;
    kategori: Category;
    teknikOzellikler: Record<string, unknown> | null;
    // Sadece kategorisi SARF_MALZEME olan ürünlerde anlamlı; barkodlu tekil takip yerine
    // merkezi bir stok sayacı olarak tutulur.
    stokAdedi: number | null;
}

export interface SystemUser {
    id: number;
    username: string;
    role: string;
    aktif?: boolean;
}

export interface EnvanterKalemi {
    id: number;
    barkod: string;
    seriNo: string | null;
    tasinirKayitNo: string | null;
    bilesenSeriNolari: Record<string, unknown> | null;
    urunKatalog: UrunKatalog;
    lokasyon: Location | null;
    zimmetliPersonel: Personel | null;
    durum: CihazDurumu;
    kondisyon: CihazKondisyonu | null;
    // Bu cihaz kendisi barkodlu/seri nolu bir bileşense (RAM, SSD vb.), şu an
    // hangi cihazın (kasanın) içine takılı olduğu. Kasa gibi "ana" cihazlarda null.
    takildigiCihaz: EnvanterKalemi | null;
    // ---- Servis Kaydı formunun "meta veri" alanları ----
    // Değişince loglanmaz (ALAN_DEGISTI satırı üretmez), her zaman güncel değeri taşır.
    teknisyenAdi: string | null;
    yapilanIslemlerNotu: string | null;
    genelNot: string | null;
    ebysEvrakNo: string | null;
    ebysCevapNo: string | null;
    geldigiYer: string | null;
    bildirimTarihi: string | null; // LocalDate -> ISO string (yyyy-MM-dd)
    baslamaTarihi: string | null;
    bitisTarihi: string | null;
}

export interface EnvanterHareketi {
    id: number;
    // Sarf malzeme gönderim hareketlerinde null olur (bkz. urunKatalog/adet)
    envanterKalemi: EnvanterKalemi | null;
    islemTipi: IslemTipi;
    eskiLokasyon: Location | null;
    yeniLokasyon: Location | null;
    eskiPersonel: Personel | null;
    yeniPersonel: Personel | null;
    islemYapan: SystemUser;
    islemTarihi: string; // LocalDateTime -> ISO string
    ebysNo: string | null;
    ebysCevapNo: string | null;
    islemAciklamasi: string | null; // Arayüzde "Yapılan İşlemler"
    aciklama: string | null;
    geldigiYer: string | null;
    // Bu cihaz + bu işlem türü kombinasyonunun kaçıncı tekrarı olduğu; elle girilmez,
    // backend hareket kaydedilirken otomatik hesaplar.
    tekrarSayisi: number | null;
    // Cihazı fiilen teslim eden kişi zimmet sahibinden farklı olabilir (ör. adına başkası getirebilir);
    // sadece kayıt/not amaçlıdır, zimmet durumunu (eskiPersonel/yeniPersonel) etkilemez.
    teslimEdenAdSoyad: string | null;
    teslimEdenTelefon: string | null;
    teslimEdenBolumu: Location | null;
    // Sarf malzeme gönderim/stok girişi hareketlerinde dolu olur (envanterKalemi null kalır)
    urunKatalog: UrunKatalog | null;
    adet: number | null;
    // Sadece TAMIRE_GONDERME işleminde dolu (Servis Kaydı alt türü)
    bakimTuru: BakimTuru | null;
    // Sadece HURDAYA_AYIRMA işleminde dolu
    hurdaSebebi: string | null;
    // Bu serviste yapılan spesifik işlemler ("YAPILAN_ISLEM" listesinden çoklu seçim)
    yapilanIslemler: string[];
    // ---- ALAN_DEGISTI satırları için ----
    // Servis Kaydı formunda kullanıcı işlem türü seçmez; sistem hangi alanın değiştiğini
    // kendi tespit edip HER değişen alan için bu üçlüyle ayrı bir satır üretir.
    alanAdi: string | null;
    eskiDegerMetin: string | null;
    yeniDegerMetin: string | null;
}

// ---- Request DTO'ları ----

export interface YeniCihazRequest {
    barkod: string;
    seriNo: string;
    urunKatalogId: number;
    lokasyonId: number;
    tasinirKayitNo: string;
    bilesenSeriNolari?: Record<string, unknown>;
    // Barkodu/seri no'su olduğu için kendi başına bir EnvanterKalemi olan
    // bileşenlerin (RAM, SSD vb.) id'leri — bu cihaza takılı olarak işaretlenirler.
    bilesenCihazIdleri?: number[];
    // Boş bırakılırsa YENI varsayılır
    kondisyon?: CihazKondisyonu;
}

// Cihaz düzenlemede lokasyonId YOK: lokasyon/durum/zimmetli personel
// yalnızca hareket (Zimmet & İşlem) akışı üzerinden değişebilir.
export interface CihazGuncelleRequest {
    barkod: string;
    seriNo: string;
    urunKatalogId: number;
    tasinirKayitNo: string;
    bilesenSeriNolari?: Record<string, unknown>;
    bilesenCihazIdleri?: number[];
    kondisyon?: CihazKondisyonu;
}

// Servis Kaydı'nın tek-ekran formu: kullanıcı işlem türü seçmez, backend kaydı
// mevcut değerlerle kıyaslayıp değişen alanlar için otomatik ALAN_DEGISTI log satırları üretir.
export interface ServisKaydiRequest {
    barkod: string;
    birimId?: number;
    // CihazDurumu: DEPODA/KULLANIMDA/BAKIMDA/HURDA — arayüzde "Mevcut Durum"
    mevcutDurum?: CihazDurumu;
    personelId?: number;
    geldigiYer?: string;
    teknisyenAdi?: string;
    // Dropdown'dan (gerekirse "+" ile yeni seçenek eklenerek) çoklu seçilen "YAPILAN_ISLEM"
    // değerleri — serbest metin değil (bkz. CokluSecimVeEkleAlani). cihaz.yapilanIslemlerNotu
    // (özet metni) backend'de bu seçimden otomatik türetilir.
    yapilanIslemler?: string[];
    genelNot?: string;
    ebysEvrakNo?: string;
    ebysCevapNo?: string;
    bildirimTarihi?: string; // yyyy-MM-dd
    baslamaTarihi?: string;
    bitisTarihi?: string;
    kullanilanParcalar?: { urunKatalogId: number; adet: number }[];
}

export interface CategoryRequest {
    name: string;
    path: string;
    description?: string;
    tip?: KategoriTipi;
    aktif?: boolean;
}

export interface LocationRequest {
    name: string;
    path: string;
    description?: string;
    aktif?: boolean;
}

export interface PersonelRequest {
    ad: string;
    soyad: string;
    sicilNo: string;
    unvan?: string;
    departmanId?: number;
    telefon?: string;
    eposta?: string;
    aktif?: boolean;
}

export interface UrunKatalogRequest {
    ad: string;
    marka?: string;
    model?: string;
    kategoriId: number;
    teknikOzellikler?: Record<string, unknown>;
    stokAdedi?: number;
    // Opsiyonel: ilk kayıt sırasında "nereye girdi" notu — lokasyon bazlı ayrı stok tutulmaz
    baslangicLokasyonId?: number;
}

export interface SystemUserRequest {
    username: string;
    password: string;
    role: string;
    aktif?: boolean;
}

// Rol, şifre ve/veya aktiflik güncelleme
export interface SystemUserGuncelleRequest {
    role?: string;
    password?: string;
    aktif?: boolean;
}

export interface SarfMalzemeGonderRequest {
    urunKatalogId: number;
    hedefLokasyonId: number;
    adet: number;
    aciklama?: string;
}

export interface StokGirisiRequest {
    urunKatalogId: number;
    adet: number;
    aciklama?: string;
}

export interface SarfMalzemeKullanRequest {
    urunKatalogId: number;
    adet: number;
    aciklama?: string;
}

// ---- Kurumsal Raporlama & İstatistik DTO'ları ----

export interface DashboardOzetResponse {
    toplamCihazSayisi: number;
    depodakiCihazSayisi: number;
    zimmetliCihazSayisi: number;
    bakimdakiCihazSayisi: number;
    hurdaCihazSayisi: number;
    toplamServisSayisi: number;
    sarfMalzemeKritikStokSayisi: number;
}

export interface IslemDagilimItem {
    islemId: number;
    islemAdi: string;
    adet: number;
}

export interface ServisIstatistikResponse {
    toplamServisSayisi: number;
    toplamYapilanIslemSayisi: number;
    islemDagilimi: IslemDagilimItem[];
}

export interface FakulteServisDagilimResponse {
    fakulteId: number;
    fakulteAdi: string;
    servisSayisi: number;
    islemDagilimi: IslemDagilimItem[];
}

export interface KategoriServisDagilimResponse {
    kategoriId: number;
    kategoriAdi: string;
    servisSayisi: number;
}

export interface ServisKaydiResponse {
    id: number;
    envanterKalemi?: EnvanterKalemi;
    envanterKalemiBarkod?: string;
    islemTarihi: string; // ISO string
    kategoriAdiSnapshot: string;
    lokasyonAdiSnapshot: string;
    anaBirimAdiSnapshot: string;
    durumSonrasi: CihazDurumu;
    personelAdiSnapshot: string | null;
    geldigiYer: string | null;
    teknisyenAdi: string | null;
    genelNot: string | null;
    ebysEvrakNo: string | null;
    ebysCevapNo: string | null;
    bildirimTarihi: string | null;
    baslamaTarihi: string | null;
    bitisTarihi: string | null;
    yapilanIslemAdlari?: string[];
    yapilanIslemler?: string[];
    islemYapan?: SystemUser;
    islemYapanKullanici?: string;
}

export interface RaporTarihFiltreParams {
    baslangicTarihi?: string;
    bitisTarihi?: string;
}

// ---- Dinamik Rapor Oluşturucu & Export DTO'ları ----

export interface ServisRaporFiltreRequest {
    baslangicTarihi?: string;
    bitisTarihi?: string;
    anaBirimLokasyonId?: number;
    lokasyonId?: number;
    yapilanIslemId?: number;
    kategoriId?: number;
    durum?: CihazDurumu;
    kondisyonId?: number;
    kondisyon?: string;
    personelId?: number;
    islemYapanId?: number;
    barkod?: string;
    urunAdi?: string;
}

export interface ServisDetayRaporItemResponse {
    servisId: number;
    islemTarihi: string;
    barkod: string;
    urunAdi: string;
    seriNo: string;
    kategoriSnapshot: string;
    kategoriId?: number;
    fakulteSnapshot: string;
    fakulteId?: number;
    altBirimSnapshot: string;
    altBirimId?: number;
    durum: CihazDurumu;
    kondisyon?: string;
    personelSnapshot?: string;
    personelId?: number;
    yapilanIslemler: string[];
    islemYapanKullanici?: string;
    teknisyenAdi?: string;
    geldigiYer?: string;
    ebysEvrakNo?: string;
    ebysCevapNo?: string;
    genelNot?: string;
}

export interface ServisDetayRaporPageResponse {
    icerik: ServisDetayRaporItemResponse[];
    sayfaNo: number;
    sayfaBoyutu: number;
    toplamKayitSayisi: number;
    toplamSayfaSayisi: number;
    ilkSayfa: boolean;
    sonSayfa: boolean;
}

export type ServisRaporExportAlan =
    | 'TARIH'
    | 'BARKOD'
    | 'URUN_ADI'
    | 'KATEGORI'
    | 'FAKULTE'
    | 'ALT_BIRIM'
    | 'YAPILAN_ISLEMLER'
    | 'KONDISYON'
    | 'DURUM'
    | 'PERSONEL'
    | 'ISLEM_YAPAN'
    | 'TEKNISYEN'
    | 'GELDIGI_YER'
    | 'EBYS_EVRAK_NO'
    | 'EBYS_CEVAP_NO'
    | 'GENEL_NOT';

export interface ServisRaporExportRequest {
    filtre?: ServisRaporFiltreRequest;
    alanlar?: ServisRaporExportAlan[];
    format: 'EXCEL' | 'PDF';
}

export interface SikArizalananCihazItem {
    cihazId: number;
    barkod: string;
    urunAdi: string;
    durum: CihazDurumu;
    sonServisTarihi: string;
    servisSayisi: number;
}


