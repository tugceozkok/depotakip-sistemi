package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.PersonelRequest;
import com.erciyes.depotakipbackend.entity.Location;
import com.erciyes.depotakipbackend.entity.Personel;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.PersonelService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PersonelServiceImpl implements PersonelService {

    private final PersonelRepository personelRepository;
    private final LocationRepository locationRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final ServisKaydiRepository servisKaydiRepository;

    @Override
    @Transactional
    public Personel personelEkle(PersonelRequest request) {
        if (request.getSicilNo() != null && !request.getSicilNo().isBlank() && personelRepository.existsBySicilNo(request.getSicilNo())) {
            throw new RuntimeException("Hata: Bu sicil numarası (" + request.getSicilNo() + ") zaten sisteme kayıtlı!");
        }

        Personel yeniPersonel = new Personel();
        yeniPersonel.setAd(request.getAd());
        yeniPersonel.setSoyad(request.getSoyad());
        yeniPersonel.setSicilNo(request.getSicilNo());
        yeniPersonel.setUnvan(request.getUnvan());
        yeniPersonel.setDepartman(departmanBul(request.getDepartmanId()));
        yeniPersonel.setTelefon(request.getTelefon());
        yeniPersonel.setEposta(request.getEposta());
        yeniPersonel.setAktif(request.getAktif() != null ? request.getAktif() : true);

        return personelRepository.save(yeniPersonel);
    }

    private Location departmanBul(Long departmanId) {
        if (departmanId == null) return null;
        Location loc = locationRepository.findById(departmanId)
                .orElseThrow(() -> new RuntimeException("Hata: " + departmanId + " ID'li departman/lokasyon bulunamadı!"));
        if (!loc.isAktif()) {
            throw new IllegalStateException("Hata: Seçilen departman/lokasyon pasif durumdadır, seçilemez.");
        }
        return loc;
    }

    @Override
    public List<Personel> tumPersonelleriGetir() {
        return tumPersonelleriGetir(false);
    }

    @Override
    public List<Personel> tumPersonelleriGetir(boolean sadeceAktifler) {
        if (sadeceAktifler) {
            return personelRepository.findByAktifTrueOrderByIdAsc();
        }
        return personelRepository.findAll();
    }

    @Override
    @Transactional
    public Personel personelGuncelle(Long id, PersonelRequest request) {
        Personel personel = personelRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li personel bulunamadı!"));

        if (request.getSicilNo() != null && !request.getSicilNo().isBlank()
                && !request.getSicilNo().equals(personel.getSicilNo())
                && personelRepository.existsBySicilNoAndIdNot(request.getSicilNo(), id)) {
            throw new RuntimeException("Hata: Bu sicil numarası (" + request.getSicilNo() + ") zaten sisteme kayıtlı!");
        }

        // Aktiflik değişimi kontrolü: Üzerinde zimmet varken pasife alınamaz
        if (request.getAktif() != null && !request.getAktif() && personel.isAktif()) {
            if (envanterKalemiRepository.existsByZimmetliPersonelId(id)) {
                throw new IllegalStateException("Hata: Bu personele zimmetli demirbaş bulunmaktadır. Önce demirbaşları iade alınız.");
            }
            personel.setAktif(false);
        } else if (request.getAktif() != null) {
            personel.setAktif(request.getAktif());
        }

        personel.setAd(request.getAd());
        personel.setSoyad(request.getSoyad());
        personel.setSicilNo(request.getSicilNo());
        personel.setUnvan(request.getUnvan());
        personel.setDepartman(departmanBul(request.getDepartmanId()));
        personel.setTelefon(request.getTelefon());
        personel.setEposta(request.getEposta());

        return personelRepository.save(personel);
    }

    @Override
    @Transactional
    public void personelSil(Long id, boolean force) {
        Personel personel = personelRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li personel bulunamadı!"));

        if (envanterKalemiRepository.existsByZimmetliPersonelId(id)) {
            throw new IllegalStateException("Hata: Bu personele zimmetli demirbaş bulunmaktadır. Önce demirbaşları iade alınız.");
        }

        boolean hasMovement = envanterHareketiRepository.existsByEskiPersonelIdOrYeniPersonelId(id, id);
        boolean hasService = servisKaydiRepository.existsByPersonelId(id);

        if (hasMovement || hasService) {
            if (!force) {
                throw new IllegalStateException("Hata: Bu personelin geçmiş zimmet veya servis kayıtları bulunmaktadır, silinemez. Pasife alabilirsiniz.");
            }
            // Geçmiş hareketi veya servis kaydı olan personel fiziksel silinmez, audit korunarak pasife alınır
            personel.setAktif(false);
            personelRepository.save(personel);
        } else {
            // Hiçbir kaydı olmayan yeni eklenmiş personel güvenle silinir
            personelRepository.delete(personel);
        }
    }
}