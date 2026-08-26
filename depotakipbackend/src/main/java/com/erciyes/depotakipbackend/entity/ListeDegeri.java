package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;

// Uygulama genelinde "sabit seçenekli" alanların (Durum, Bakım Türü, Yapılan İşlemler,
// kategorilerin teknik özellik seçenekleri vb.) kullanıcı tarafından arayüzden
// genişletilebilmesini sağlayan genel liste/lookup tablosu. Her satır, bir listeAnahtarı
// altındaki tek bir seçilebilir değeri temsil eder — örn. listeAnahtari="DURUM",
// deger="Sıfır Alınmış"; ya da kategoriye özel teknik özellik seçenekleri için
// listeAnahtari="{kategoriId}:{alanAnahtari}", örn. "29:kapasite".
@Entity
@Table(name = "liste_degerleri", uniqueConstraints = @UniqueConstraint(columnNames = {"liste_anahtari", "deger"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ListeDegeri {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "liste_anahtari", nullable = false)
    private String listeAnahtari;

    @Column(nullable = false)
    private String deger;

    @Column(name = "sira_no", nullable = false)
    private Integer siraNo;

    @Column(name = "aktif", nullable = false)
    private boolean aktif = true;
}
