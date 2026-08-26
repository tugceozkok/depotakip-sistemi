package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnTransformer;

@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name; // Örn: "Mikrodenetleyiciler", "Arduino"

    // Hiyerarşik yapı için ltree formatı
    @Column(columnDefinition = "ltree", nullable = false)
    @ColumnTransformer(write = "?::ltree")
    private String path; // Örn: "mikrodenetleyiciler.arduino.uno"

    private String description;

    // Null ise İZLENEBİLİR_CİHAZ muamelesi görür (geriye dönük veri için varsayılan)
    @Enumerated(EnumType.STRING)
    private KategoriTipi tip;

    @Column(name = "aktif", nullable = false)
    private boolean aktif = true;
}