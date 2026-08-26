package com.erciyes.depotakipbackend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnTransformer;

@Entity
@Table(name = "locations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Location {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "ltree", nullable = false)
    @ColumnTransformer(write = "?::ltree")
    private String path;

    private String description;

    @Column(name = "aktif", nullable = false)
    private boolean aktif = true;
}