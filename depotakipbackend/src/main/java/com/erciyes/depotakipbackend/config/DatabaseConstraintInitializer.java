package com.erciyes.depotakipbackend.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseConstraintInitializer implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseConstraintInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            // PostgreSQL'de urun_katalog.stok_adedi >= 0 CHECK constraint'ini garantiye al
            jdbcTemplate.execute(
                    "DO $$ BEGIN " +
                    "IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_urun_katalog_stok_adedi_pozitif') THEN " +
                    "ALTER TABLE urun_katalog ADD CONSTRAINT chk_urun_katalog_stok_adedi_pozitif CHECK (stok_adedi IS NULL OR stok_adedi >= 0); " +
                    "END IF; END $$;"
            );

            // Büyük veri ve kurumsal raporlama performans indeksleri (idempotent)
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_kayitlari_tarih ON servis_kayitlari (islem_tarihi);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_kayitlari_envanter_kalemi ON servis_kayitlari (envanter_kalemi_id);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_kayitlari_fakulte_tarih ON servis_kayitlari (ana_birim_lokasyon_id, islem_tarihi);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_kayitlari_kategori_tarih ON servis_kayitlari (kategori_id, islem_tarihi);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_yapilan_islem_servis_id ON servis_kaydi_yapilan_islemler (servis_kaydi_id);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_servis_yapilan_islem_liste_deg_id ON servis_kaydi_yapilan_islemler (liste_degeri_id);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_envanter_hareketleri_tarih ON envanter_hareketleri (islem_tarihi);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_envanter_hareketleri_kalem_id ON envanter_hareketleri (envanter_kalemi_id);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_envanter_kalemi_durum ON envanter_kalemi (durum);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_locations_path_gist ON locations USING gist (path);");

            // Phase 1: Aktif kolonları ve performans indeksleri (idempotent)
            jdbcTemplate.execute("DO $$ BEGIN " +
                    "ALTER TABLE liste_degerleri ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE liste_degerleri SET aktif = TRUE WHERE aktif IS NULL; " +
                    "ALTER TABLE teknik_ozellik_alanlari ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE teknik_ozellik_alanlari SET aktif = TRUE WHERE aktif IS NULL; " +
                    "ALTER TABLE personeller ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE personeller SET aktif = TRUE WHERE aktif IS NULL; " +
                    "ALTER TABLE system_users ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE system_users SET aktif = TRUE WHERE aktif IS NULL; " +
                    "ALTER TABLE locations ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE locations SET aktif = TRUE WHERE aktif IS NULL; " +
                    "ALTER TABLE categories ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE; " +
                    "UPDATE categories SET aktif = TRUE WHERE aktif IS NULL; " +
                    "END $$;");

            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_liste_degerleri_anahtar_aktif ON liste_degerleri (liste_anahtari, aktif);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_teknik_ozellik_kategori_aktif ON teknik_ozellik_alanlari (kategori_id, aktif);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_personel_aktif ON personeller (aktif);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_system_users_aktif ON system_users (aktif);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_locations_aktif ON locations (aktif);");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_categories_aktif ON categories (aktif);");

        } catch (Exception ignored) {
            // Başlatma sırasında oluşabilecek istisnaları yut (örn. test H2 vs. ortam farkları)
        }
    }
}
