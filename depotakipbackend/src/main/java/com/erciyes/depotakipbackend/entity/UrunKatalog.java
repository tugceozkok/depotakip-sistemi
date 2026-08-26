package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.Map;

@Entity
@Table(name = "urun_katalog")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UrunKatalog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String ad; // Örn: "Arduino Uno R3", "8GB DDR3 RAM"

    private String marka;
    private String model;

    // Her ürünün bir kategorisi olmalı (N:1 İlişki)
    // Performans için FetchType.LAZY kullanıyoruz
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kategori_id", nullable = false)
    private Category kategori;

    // Ürüne özel dinamik özellikleri burada JSONB formatında tutuyoruz
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "teknik_ozellikler", columnDefinition = "jsonb")
    private Map<String, Object> teknikOzellikler;

    // Sadece kategorisi SARF_MALZEME olan ürünlerde anlamlı; diğerlerinde null/kullanılmaz.
    // Barkodlu tekil takip yerine merkezi bir stok sayacı olarak tutulur.
    @Column(name = "stok_adedi")
    private Integer stokAdedi;

    // Eş zamanlı stok işlemlerinde lost-update'i önlemek için Optimistic Locking
    @Version
    @Column(name = "version")
    private Long version;
}