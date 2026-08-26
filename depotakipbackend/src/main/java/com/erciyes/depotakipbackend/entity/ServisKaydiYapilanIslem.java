package com.erciyes.depotakipbackend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "servis_kaydi_yapilan_islemler")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ServisKaydiYapilanIslem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "servis_kaydi_id", nullable = false)
    @JsonIgnore
    private ServisKaydi servisKaydi;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "liste_degeri_id", nullable = false)
    private ListeDegeri listeDegeri;

    @Column(name = "islem_adi_snapshot", nullable = false)
    private String islemAdiSnapshot;

    public ServisKaydiYapilanIslem(ServisKaydi servisKaydi, ListeDegeri listeDegeri, String islemAdiSnapshot) {
        this.servisKaydi = servisKaydi;
        this.listeDegeri = listeDegeri;
        this.islemAdiSnapshot = islemAdiSnapshot;
    }
}
