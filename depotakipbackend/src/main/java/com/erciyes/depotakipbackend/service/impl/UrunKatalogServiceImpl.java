package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.UrunKatalogRequest;
import com.erciyes.depotakipbackend.entity.Category;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.entity.EnvanterKalemi;
import com.erciyes.depotakipbackend.entity.IslemTipi;
import com.erciyes.depotakipbackend.entity.KategoriTipi;
import com.erciyes.depotakipbackend.entity.Location;
import com.erciyes.depotakipbackend.entity.SystemUser;
import com.erciyes.depotakipbackend.entity.UrunKatalog;
import com.erciyes.depotakipbackend.repository.CategoryRepository;
import com.erciyes.depotakipbackend.repository.EnvanterHareketiRepository;
import com.erciyes.depotakipbackend.repository.EnvanterKalemiRepository;
import com.erciyes.depotakipbackend.repository.LocationRepository;
import com.erciyes.depotakipbackend.repository.SystemUserRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import com.erciyes.depotakipbackend.service.EnvanterKalemiService;
import com.erciyes.depotakipbackend.service.UrunKatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UrunKatalogServiceImpl implements UrunKatalogService {

    private final UrunKatalogRepository urunKatalogRepository;
    private final CategoryRepository categoryRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final SystemUserRepository systemUserRepository;
    private final LocationRepository locationRepository;
    private final EnvanterKalemiService envanterKalemiService;

    @Override
    @Transactional
    public UrunKatalog katalogEkle(UrunKatalogRequest request) {

        // Önce ürünün ekleneceği kategorinin gerçekten var olup olmadığını kontrol ediyoruz
        Category kategori = categoryRepository.findById(request.getKategoriId())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getKategoriId() + " ID'li kategori bulunamadı!"));

        if (!kategori.isAktif()) {
            throw new IllegalStateException("Hata: Seçilen kategori pasif durumdadır, yeni ürün eklenemez.");
        }

        // Dedup güvencesi: sarf malzemede ad artık frontend'de kategori+teknik özelliklerden
        // deterministik üretiliyor. Aynı kategori+ad'a sahip bir satır zaten varsa, yeni bir
        // satır AÇMAK yerine mevcut satırın stoğunu artırıp bir STOK_GIRISI hareketi kaydediyoruz —
        // böylece aynı ürün serbest metin farklarıyla birden fazla satıra bölünmüyor.
        if (kategori.getTip() == KategoriTipi.SARF_MALZEME) {
            UrunKatalog varOlan = urunKatalogRepository.findByKategoriIdAndAd(kategori.getId(), request.getAd()).orElse(null);
            if (varOlan != null) {
                int mevcutStok = varOlan.getStokAdedi() != null ? varOlan.getStokAdedi() : 0;
                int eklenecek = request.getStokAdedi() != null ? request.getStokAdedi() : 0;
                varOlan.setStokAdedi(mevcutStok + eklenecek);
                UrunKatalog guncellenen = urunKatalogRepository.save(varOlan);

                EnvanterHareketi stokGirisi = new EnvanterHareketi();
                stokGirisi.setUrunKatalog(guncellenen);
                stokGirisi.setAdet(eklenecek);
                stokGirisi.setIslemTipi(IslemTipi.STOK_GIRISI);
                stokGirisi.setIslemTarihi(LocalDateTime.now());
                stokGirisi.setIslemYapan(aktifKullaniciyiGetir());
                if (request.getBaslangicLokasyonId() != null) {
                    Location lokasyon = locationRepository.findById(request.getBaslangicLokasyonId())
                            .orElseThrow(() -> new RuntimeException("Hata: Başlangıç lokasyonu bulunamadı!"));
                    stokGirisi.setYeniLokasyon(lokasyon);
                }
                envanterHareketiRepository.save(stokGirisi);

                return guncellenen;
            }
        }

        // Ürün modelini oluştur ve verileri DTO'dan aktar
        UrunKatalog yeniKatalog = new UrunKatalog();
        yeniKatalog.setAd(request.getAd());
        yeniKatalog.setMarka(request.getMarka());
        yeniKatalog.setModel(request.getModel());
        yeniKatalog.setKategori(kategori);
        yeniKatalog.setTeknikOzellikler(request.getTeknikOzellikler());
        yeniKatalog.setStokAdedi(request.getStokAdedi());

        UrunKatalog kaydedilenKatalog = urunKatalogRepository.save(yeniKatalog);

        // Sarf malzeme kategorisindeki ürünler barkodlu bir EnvanterKalemi'ye hiç dönüşmediği
        // için (cihazEkle() üzerinden geçmez), ilk kayıt burada ayrıca loglanır.
        if (kategori.getTip() == KategoriTipi.SARF_MALZEME) {
            EnvanterHareketi ilkKayit = new EnvanterHareketi();
            ilkKayit.setUrunKatalog(kaydedilenKatalog);
            ilkKayit.setAdet(kaydedilenKatalog.getStokAdedi());
            ilkKayit.setIslemTipi(IslemTipi.KAYIT_OLUSTURULDU);
            ilkKayit.setIslemTarihi(LocalDateTime.now());
            ilkKayit.setIslemYapan(aktifKullaniciyiGetir());
            // Lokasyon bazlı ayrı stok TUTULMUYOR — bu sadece "ilk nereye girdi" notu
            if (request.getBaslangicLokasyonId() != null) {
                Location baslangicLokasyonu = locationRepository.findById(request.getBaslangicLokasyonId())
                        .orElseThrow(() -> new RuntimeException("Hata: Başlangıç lokasyonu bulunamadı!"));
                ilkKayit.setYeniLokasyon(baslangicLokasyonu);
            }
            envanterHareketiRepository.save(ilkKayit);
        }

        return kaydedilenKatalog;
    }

    private SystemUser aktifKullaniciyiGetir() {
        String aktifKullaniciAdi = SecurityContextHolder.getContext().getAuthentication().getName();
        return systemUserRepository.findByUsername(aktifKullaniciAdi)
                .orElseThrow(() -> new RuntimeException("Hata: İşlemi yapan aktif kullanıcı bulunamadı!"));
    }

    @Override
    public List<UrunKatalog> tumKataloglariGetir() {
        return urunKatalogRepository.findAll();
    }

    @Override
    @Transactional
    public UrunKatalog katalogGuncelle(Long id, UrunKatalogRequest request) {
        UrunKatalog katalog = urunKatalogRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li ürün kataloğu bulunamadı!"));

        Category kategori = categoryRepository.findById(request.getKategoriId())
                .orElseThrow(() -> new RuntimeException("Hata: " + request.getKategoriId() + " ID'li kategori bulunamadı!"));

        if (!kategori.isAktif()) {
            throw new IllegalStateException("Hata: Seçilen kategori pasif durumdadır, ürün güncellenemez.");
        }

        katalog.setAd(request.getAd());
        katalog.setMarka(request.getMarka());
        katalog.setModel(request.getModel());
        katalog.setKategori(kategori);
        katalog.setTeknikOzellikler(request.getTeknikOzellikler());
        // Stok adedi generic katalog güncellemesiyle doğrudan değiştirilemez —
        // stok hareketleri (giriş/gönderim/kullanım) üzerinden güncellenmelidir.

        return urunKatalogRepository.save(katalog);
    }

    @Override
    @Transactional
    public void katalogSil(Long id, boolean force) {
        UrunKatalog katalog = urunKatalogRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li ürün kataloğu bulunamadı!"));

        if (envanterKalemiRepository.existsByUrunKatalogId(id)) {
            throw new IllegalStateException("Hata: Bu modelden kayıtlı cihazlar bulunmaktadır, silinemez.");
        }
        if (envanterHareketiRepository.existsByUrunKatalogIdAndIslemTipiNot(id, IslemTipi.KAYIT_OLUSTURULDU)) {
            throw new IllegalStateException("Hata: Bu ürünün geçmiş stok hareketleri bulunmaktadır, silinemez.");
        }

        envanterHareketiRepository.deleteByUrunKatalogId(id);
        urunKatalogRepository.delete(katalog);
    }
}