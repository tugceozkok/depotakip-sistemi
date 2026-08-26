package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;

// Bir kategoriye, ürün ekleme formundaki sabit teknik özellik şablonunun (bkz. frontend
// teknikOzellikSemasi.ts) dışında kullanıcı tarafından kalıcı olarak eklenen özel teknik
// özellik alanlarını temsil eder (örn. RAM kategorisine sonradan eklenen "Tip" alanı).
// Alanın SEÇENEK değerleri burada değil, mevcut ListeDegeri mekanizmasında tutulur —
// listeAnahtari = "{kategoriId}:{alanAnahtari}" konvansiyonu bu alan için de geçerlidir.
@Entity
@Table(name = "teknik_ozellik_alanlari", uniqueConstraints = @UniqueConstraint(columnNames = {"kategori_id", "alan_anahtari"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TeknikOzellikAlani {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kategori_id", nullable = false)
    private Category kategori;

    // Makine tarafından okunabilir anahtar (örn. "tip") — teknikOzellikler JSONB'sinde
    // ve ListeDegeri.listeAnahtari'nde kullanılır, kullanıcıya gösterilmez.
    @Column(name = "alan_anahtari", nullable = false)
    private String alanAnahtari;

    // Gösterim etiketi (örn. "Tip") — baş harfi büyük olarak kaydedilir (bkz. ServiceImpl).
    @Column(name = "alan_etiketi", nullable = false)
    private String alanEtiketi;

    @Column(name = "sira_no", nullable = false)
    private Integer siraNo;

    @Column(name = "aktif", nullable = false)
    private boolean aktif = true;
}
