package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.LocationRequest;
import com.erciyes.depotakipbackend.entity.Location;
import com.erciyes.depotakipbackend.repository.*;
import com.erciyes.depotakipbackend.service.LocationService;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class LocationServiceImpl implements LocationService {

    private final LocationRepository locationRepository;
    private final EnvanterKalemiRepository envanterKalemiRepository;
    private final EnvanterHareketiRepository envanterHareketiRepository;
    private final PersonelRepository personelRepository;
    private final ServisKaydiRepository servisKaydiRepository;

    @Override
    @Transactional
    public Location lokasyonEkle(LocationRequest request) {
        if (locationRepository.existsByName(request.getName())) {
            throw new IllegalStateException("Hata: Bu isimde bir lokasyon zaten mevcut!");
        }

        Optional<Location> mevcutPath = locationRepository.findByPath(request.getPath());
        if (mevcutPath.isPresent()) {
            Location loc = mevcutPath.get();
            if (loc.isAktif()) {
                throw new IllegalStateException("Hata: Bu yolda bir lokasyon zaten mevcut!");
            }
            // Pasif lokasyon varsa yeniden aktifleştir
            loc.setName(request.getName());
            loc.setDescription(request.getDescription());
            loc.setAktif(true);
            return locationRepository.save(loc);
        }

        // Üst lokasyon pasif mi kontrolü
        if (request.getPath() != null && request.getPath().contains(".")) {
            String parentPath = request.getPath().substring(0, request.getPath().lastIndexOf('.'));
            Optional<Location> parent = locationRepository.findByPath(parentPath);
            if (parent.isPresent() && !parent.get().isAktif()) {
                throw new IllegalStateException("Hata: Bağlı olunacak üst birim (\"" + parent.get().getName() + "\") pasif durumdadır. Önce üst birimi aktifleştiriniz.");
            }
        }

        Location yeniLokasyon = new Location();
        yeniLokasyon.setName(request.getName());
        yeniLokasyon.setPath(request.getPath());
        yeniLokasyon.setDescription(request.getDescription());
        yeniLokasyon.setAktif(request.getAktif() != null ? request.getAktif() : true);

        return locationRepository.save(yeniLokasyon);
    }

    @Override
    public List<Location> tumLokasyonlariGetir() {
        return tumLokasyonlariGetir(false);
    }

    @Override
    public List<Location> tumLokasyonlariGetir(boolean sadeceAktifler) {
        if (sadeceAktifler) {
            return locationRepository.findByAktifTrue();
        }
        return locationRepository.findAll();
    }

    @Override
    @Transactional
    public Location lokasyonGuncelle(Long id, LocationRequest request) {
        Location lokasyon = locationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li lokasyon bulunamadı!"));

        String name = request.getName() != null ? request.getName() : lokasyon.getName();
        String path = request.getPath() != null ? request.getPath() : lokasyon.getPath();
        String description = request.getDescription() != null ? request.getDescription() : lokasyon.getDescription();

        // Aktiflik kontrolü
        if (request.getAktif() != null) {
            boolean yeniAktif = request.getAktif();
            if (!yeniAktif && lokasyon.isAktif()) {
                // Pasife alma kuralı: Aktif çocuk varsa engelle
                if (locationRepository.hasActiveChildren(lokasyon.getPath())) {
                    throw new IllegalStateException("Hata: Bu lokasyonun altında aktif alt birimler bulunmaktadır. Önce alt birimleri pasife alınız veya taşıyınız.");
                }
                // Lokasyonda kayıtlı cihaz varsa engelle
                if (envanterKalemiRepository.existsByLokasyonId(id)) {
                    throw new IllegalStateException("Hata: Bu lokasyonda kayıtlı demirbaşlar bulunmaktadır. Önce demirbaşları başka bir lokasyona transfer ediniz.");
                }
            } else if (yeniAktif && !lokasyon.isAktif()) {
                // Yeniden aktifleştirme kuralı: Üst birim pasifse engelle
                if (path != null && path.contains(".")) {
                    String parentPath = path.substring(0, path.lastIndexOf('.'));
                    Optional<Location> parent = locationRepository.findByPath(parentPath);
                    if (parent.isPresent() && !parent.get().isAktif()) {
                        throw new IllegalStateException("Hata: Bu alt birimin bağlı olduğu üst birim (\"" + parent.get().getName() + "\") pasif durumdadır. Önce üst birimi aktifleştiriniz.");
                    }
                }
            }
            lokasyon.setAktif(yeniAktif);
        }

        String eskiPath = lokasyon.getPath();

        if (!lokasyon.getName().equals(name) && locationRepository.existsByName(name)) {
            throw new IllegalStateException("Hata: Bu isimde bir lokasyon zaten mevcut!");
        }
        if (!eskiPath.equals(path) && locationRepository.existsByPath(path)) {
            throw new IllegalStateException("Hata: Bu yolda bir lokasyon zaten mevcut!");
        }

        List<Location> altLokasyonlar = eskiPath.equals(path)
                ? List.of()
                : locationRepository.findDescendants(eskiPath, id);

        lokasyon.setName(name);
        lokasyon.setPath(path);
        lokasyon.setDescription(description);
        locationRepository.save(lokasyon);

        // ltree hiyerarşisini korumak için alt lokasyonların yollarındaki eski öneki yenisiyle değiştir
        for (Location alt : altLokasyonlar) {
            String yeniAltPath = path + alt.getPath().substring(eskiPath.length());
            alt.setPath(yeniAltPath);
            locationRepository.save(alt);
        }

        return lokasyon;
    }

    @Override
    @Transactional
    public Location lokasyonGuncelle(Long id, String name, String path, String description) {
        LocationRequest request = new LocationRequest();
        request.setName(name);
        request.setPath(path);
        request.setDescription(description);
        return lokasyonGuncelle(id, request);
    }

    @Override
    @Transactional
    public void lokasyonSil(Long id, boolean force) {
        Location lokasyon = locationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Hata: " + id + " ID'li lokasyon bulunamadı!"));

        if (locationRepository.hasChildren(lokasyon.getPath())) {
            throw new IllegalStateException("Hata: Alt lokasyonları olan bir lokasyon silinemez. Önce alt lokasyonları silin veya pasife alın.");
        }

        boolean hasDevice = envanterKalemiRepository.existsByLokasyonId(id);
        boolean hasMovement = envanterHareketiRepository.existsByEskiLokasyonIdOrYeniLokasyonId(id, id)
                || envanterHareketiRepository.existsByTeslimEdenBolumuId(id);
        boolean hasPersonnel = personelRepository.existsByDepartmanId(id);
        boolean hasService = servisKaydiRepository.existsByLokasyonIdOrAnaBirimLokasyonId(id, id);

        if (hasDevice || hasMovement || hasPersonnel || hasService) {
            if (!force) {
                throw new IllegalStateException("Hata: Bu lokasyona bağlı cihazlar, personel veya hareket geçmişi bulunmaktadır, silinemez. Pasife alabilirsiniz.");
            }
            // Asla audit FK'lerini NULL yapma! Güvenli şekilde pasife al
            lokasyon.setAktif(false);
            locationRepository.save(lokasyon);
        } else {
            // Sıfır referansı olan lokasyonu fiziksel olarak sil
            locationRepository.delete(lokasyon);
        }
    }

    @Override
    @Transactional
    public void importLocationsFromExcel(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream()) {
            Workbook workbook = WorkbookFactory.create(inputStream);
            Sheet sheet = workbook.getSheetAt(0);

            String currentParentCode = null;

            // Satır 0 başlık olduğu için okumaya 1'den başlıyoruz
            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;

                // 1. Sütun: Ana Birim (Birim No)
                Cell birimNoCell = row.getCell(1);
                if (birimNoCell != null && birimNoCell.getCellType() != CellType.BLANK) {
                    // ltree yapısına uygun hale getiriyoruz (sadece harf, rakam, alt çizgi)
                    String birimNo = getCellValue(birimNoCell).replaceAll("[^a-zA-Z0-9_]", "");
                    String birimAdi = getCellValue(row.getCell(2));

                    if (!birimNo.isEmpty()) {
                        Location parentLocation = locationRepository.findByDescription(birimNo)
                                .orElseGet(() -> {
                                    Location newLoc = new Location();
                                    newLoc.setDescription(birimNo);
                                    newLoc.setName(birimAdi);
                                    newLoc.setPath(birimNo); // ltree root path (Örn: 38004)
                                    return locationRepository.save(newLoc);
                                });

                        currentParentCode = parentLocation.getDescription();
                    }
                }

                // 3. Sütun: Alt Birim (Alt Birim No)
                Cell altBirimNoCell = row.getCell(3);
                if (altBirimNoCell != null && altBirimNoCell.getCellType() != CellType.BLANK && currentParentCode != null) {
                    String altBirimNo = getCellValue(altBirimNoCell).replaceAll("[^a-zA-Z0-9_]", "");
                    String altBirimAdi = getCellValue(row.getCell(4));

                    if (!altBirimNo.isEmpty()) {
                        // ÇÖZÜM BURADA: currentParentCode'u lambda içinde kullanabilmek için final değişkene atıyoruz
                        final String finalParentCode = currentParentCode;

                        locationRepository.findByDescription(altBirimNo)
                                .orElseGet(() -> {
                                    Location childLoc = new Location();
                                    childLoc.setDescription(altBirimNo);
                                    childLoc.setName(altBirimAdi);
                                    // ltree child path: parent.child (Örn: 38004.3800402)
                                    childLoc.setPath(finalParentCode + "." + altBirimNo);
                                    return locationRepository.save(childLoc);
                                });
                    }
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Excel okuma hatası: " + e.getMessage());
        }
    }

    private String getCellValue(Cell cell) {
        if (cell == null) return "";
        if (cell.getCellType() == CellType.NUMERIC) {
            return String.valueOf((long) cell.getNumericCellValue());
        }
        return cell.getStringCellValue().trim();
    }
}