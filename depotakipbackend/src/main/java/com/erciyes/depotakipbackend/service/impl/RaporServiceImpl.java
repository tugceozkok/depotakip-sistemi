package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.rapor.*;
import com.erciyes.depotakipbackend.entity.CihazDurumu;
import com.erciyes.depotakipbackend.entity.KategoriTipi;
import com.erciyes.depotakipbackend.entity.ServisKaydi;
import com.erciyes.depotakipbackend.entity.ServisKaydiYapilanIslem;
import com.erciyes.depotakipbackend.repository.EnvanterKalemiRepository;
import com.erciyes.depotakipbackend.repository.ServisKaydiRepository;
import com.erciyes.depotakipbackend.repository.UrunKatalogRepository;
import com.erciyes.depotakipbackend.service.RaporService;
import com.erciyes.depotakipbackend.specification.ServisKaydiSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class RaporServiceImpl implements RaporService {

    private final ServisKaydiRepository servisKaydiRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final UrunKatalogRepository urunKatalogRepository;

    private LocalDateTime[] tarihAraligiBelirle(RaporTarihFiltreRequest filtre) {
        LocalDate bas = (filtre != null && filtre.getBaslangicTarihi() != null)
                ? filtre.getBaslangicTarihi()
                : LocalDate.of(2000, 1, 1);
        LocalDate bit = (filtre != null && filtre.getBitisTarihi() != null)
                ? filtre.getBitisTarihi()
                : LocalDate.of(2100, 1, 1);

        LocalDateTime basDt = bas.atStartOfDay();
        LocalDateTime bitDt = bit.plusDays(1).atStartOfDay();
        return new LocalDateTime[]{basDt, bitDt};
    }

    @Override
    public DashboardOzetResponse getDashboardOzet() {
        long toplamCihaz = envanterKalemiRepository.count();
        long zimmetli = envanterKalemiRepository.countByDurum(CihazDurumu.KULLANIMDA);
        long depoda = envanterKalemiRepository.countByDurum(CihazDurumu.DEPODA);
        long bakimda = envanterKalemiRepository.countByDurum(CihazDurumu.BAKIMDA);
        long hurda = envanterKalemiRepository.countByDurum(CihazDurumu.HURDA);
        long toplamServis = servisKaydiRepository.count();

        long kritikStok = urunKatalogRepository.countKritikStokSarfMalzemeleri(KategoriTipi.SARF_MALZEME, 5);

        return new DashboardOzetResponse(
                toplamCihaz, zimmetli, depoda, bakimda, hurda, toplamServis, kritikStok
        );
    }

    @Override
    public ServisIstatistikResponse getServisIstatistikleri(RaporTarihFiltreRequest filtre) {
        LocalDateTime[] aralik = tarihAraligiBelirle(filtre);
        long toplamServis = servisKaydiRepository.countServislerTarihAraliginda(aralik[0], aralik[1]);

        List<Object[]> rawIslemler = servisKaydiRepository.findYapilanIslemIstatistikleri(aralik[0], aralik[1]);
        List<IslemDagilimItem> islemDagilimi = new ArrayList<>();
        long toplamYapilanIslem = 0;

        for (Object[] row : rawIslemler) {
            Long islemId = (Long) row[0];
            String islemAdi = (String) row[1];
            Long adet = (Long) row[2];
            islemDagilimi.add(new IslemDagilimItem(islemId, islemAdi, adet));
            toplamYapilanIslem += adet;
        }

        return new ServisIstatistikResponse(toplamServis, toplamYapilanIslem, islemDagilimi);
    }

    @Override
    public List<FakulteServisDagilimResponse> getFakulteServisDagilimi(RaporTarihFiltreRequest filtre) {
        LocalDateTime[] aralik = tarihAraligiBelirle(filtre);

        List<Object[]> fakulteServisleri = servisKaydiRepository.findFakulteServisDagilimi(aralik[0], aralik[1]);
        List<Object[]> caprazIslemler = servisKaydiRepository.findFakulteVeIslemCaprazDagilimi(aralik[0], aralik[1]);

        // Fakulte ID -> Islem Listesi haritası
        Map<Long, List<IslemDagilimItem>> fakulteIslemMap = new HashMap<>();
        for (Object[] row : caprazIslemler) {
            Long fId = (Long) row[0];
            Long islemId = (Long) row[2];
            String islemAdi = (String) row[3];
            Long adet = (Long) row[4];

            fakulteIslemMap.computeIfAbsent(fId, k -> new ArrayList<>())
                    .add(new IslemDagilimItem(islemId, islemAdi, adet));
        }

        List<FakulteServisDagilimResponse> sonuc = new ArrayList<>();
        for (Object[] row : fakulteServisleri) {
            Long fakulteId = (Long) row[0];
            String fakulteAdi = (String) row[1];
            Long servisSayisi = (Long) row[2];

            List<IslemDagilimItem> islemler = fakulteIslemMap.getOrDefault(fakulteId, List.of());
            sonuc.add(new FakulteServisDagilimResponse(fakulteId, fakulteAdi, servisSayisi, islemler));
        }

        return sonuc;
    }

    @Override
    public List<KategoriServisDagilimResponse> getKategoriServisDagilimi(RaporTarihFiltreRequest filtre) {
        LocalDateTime[] aralik = tarihAraligiBelirle(filtre);
        List<Object[]> rawKategoriler = servisKaydiRepository.findKategoriServisDagilimi(aralik[0], aralik[1]);

        List<KategoriServisDagilimResponse> sonuc = new ArrayList<>();
        for (Object[] row : rawKategoriler) {
            Long katId = (Long) row[0];
            String katAdi = (String) row[1];
            Long sayi = (Long) row[2];
            sonuc.add(new KategoriServisDagilimResponse(katId, katAdi, sayi));
        }
        return sonuc;
    }

    @Override
    public ServisDetayRaporPageResponse getServisDetayRaporu(ServisRaporFiltreRequest filtre, Pageable pageable) {
        Page<ServisKaydi> page = servisKaydiRepository.findAll(ServisKaydiSpecifications.filtrele(filtre), pageable);

        List<Long> ids = page.getContent().stream().map(ServisKaydi::getId).toList();
        if (ids.isEmpty()) {
            return new ServisDetayRaporPageResponse(
                    List.of(), page.getNumber(), page.getSize(),
                    page.getTotalElements(), page.getTotalPages(),
                    page.isFirst(), page.isLast()
            );
        }

        List<ServisKaydi> eagerList = servisKaydiRepository.findByIdInOrderByIslemTarihiDesc(ids);
        List<ServisDetayRaporItemResponse> icerik = eagerList.stream()
                .map(this::mapToDetayResponse)
                .toList();

        return new ServisDetayRaporPageResponse(
                icerik, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(),
                page.isFirst(), page.isLast()
        );
    }

    @Override
    public List<ServisDetayRaporItemResponse> getTumFiltreliServisDetayRaporu(ServisRaporFiltreRequest filtre) {
        List<ServisKaydi> kayitlar = servisKaydiRepository.findAll(
                ServisKaydiSpecifications.filtrele(filtre),
                Sort.by(Sort.Direction.DESC, "islemTarihi")
        );

        List<Long> ids = kayitlar.stream().map(ServisKaydi::getId).toList();
        if (ids.isEmpty()) {
            return List.of();
        }

        List<ServisKaydi> eagerList = servisKaydiRepository.findByIdInOrderByIslemTarihiDesc(ids);
        return eagerList.stream().map(this::mapToDetayResponse).toList();
    }

    @Override
    public List<SikArizalananCihazItem> getSikArizalananCihazlar(long esik) {
        List<Object[]> rawList = servisKaydiRepository.findSikArizalananCihazlar(esik);
        List<SikArizalananCihazItem> sonuc = new ArrayList<>();
        for (Object[] row : rawList) {
            Long cihazId = (Long) row[0];
            String barkod = (String) row[1];
            String urunAdi = (String) row[2];
            CihazDurumu durum = (CihazDurumu) row[3];
            LocalDateTime sonServis = (LocalDateTime) row[4];
            Long sayi = (Long) row[5];
            sonuc.add(new SikArizalananCihazItem(cihazId, barkod, urunAdi, durum, sonServis, sayi));
        }
        return sonuc;
    }

    private ServisDetayRaporItemResponse mapToDetayResponse(ServisKaydi k) {
        String urunAdi = "";
        String seriNo = "";
        String barkod = "";
        if (k.getEnvanterKalemi() != null) {
            barkod = k.getEnvanterKalemi().getBarkod();
            seriNo = k.getEnvanterKalemi().getSeriNo();
            if (k.getEnvanterKalemi().getUrunKatalog() != null) {
                var uk = k.getEnvanterKalemi().getUrunKatalog();
                String marka = uk.getMarka() != null ? uk.getMarka() : "";
                String modelOrAd = uk.getModel() != null ? uk.getModel() : (uk.getAd() != null ? uk.getAd() : "");
                urunAdi = (marka + " " + modelOrAd).trim();
            }
        }

        List<String> islemler = k.getYapilanIslemler() != null
                ? k.getYapilanIslemler().stream()
                .map(ServisKaydiYapilanIslem::getIslemAdiSnapshot)
                .filter(Objects::nonNull)
                .sorted()
                .toList()
                : List.of();

        return ServisDetayRaporItemResponse.builder()
                .servisId(k.getId())
                .islemTarihi(k.getIslemTarihi())
                .barkod(barkod)
                .urunAdi(urunAdi)
                .seriNo(seriNo)
                .kategoriSnapshot(k.getKategoriAdiSnapshot())
                .kategoriId(k.getKategori() != null ? k.getKategori().getId() : null)
                .fakulteSnapshot(k.getAnaBirimAdiSnapshot())
                .fakulteId(k.getAnaBirimLokasyon() != null ? k.getAnaBirimLokasyon().getId() : null)
                .altBirimSnapshot(k.getLokasyonAdiSnapshot())
                .altBirimId(k.getLokasyon() != null ? k.getLokasyon().getId() : null)
                .durum(k.getDurumSonrasi())
                .kondisyon(k.getKondisyonAdiSnapshot() != null ? k.getKondisyonAdiSnapshot() : (k.getKondisyonDegeri() != null ? k.getKondisyonDegeri().getDeger() : (k.getEnvanterKalemi() != null ? k.getEnvanterKalemi().getKondisyon() : "")))
                .personelSnapshot(k.getPersonelAdiSnapshot())
                .personelId(k.getPersonel() != null ? k.getPersonel().getId() : null)
                .yapilanIslemler(islemler)
                .islemYapanKullanici(k.getIslemYapan() != null ? k.getIslemYapan().getUsername() : "")
                .teknisyenAdi(k.getTeknisyenAdi())
                .geldigiYer(k.getGeldigiYer())
                .ebysEvrakNo(k.getEbysEvrakNo())
                .ebysCevapNo(k.getEbysCevapNo())
                .genelNot(k.getGenelNot())
                .build();
    }
}
