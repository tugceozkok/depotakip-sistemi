package com.erciyes.depotakipbackend.entity;

// Bir kategorideki ürünlerin envanterde nasıl takip edileceğini belirler.
public enum KategoriTipi {
    IZLENEBILIR_CIHAZ, // Barkod/seri no ile tek tek takip edilen normal cihazlar (varsayılan)
    BILESEN,           // İzlenebilir cihaz gibi ama başka bir cihaza takılabilir (RAM, SSD vb.)
    SARF_MALZEME        // Barkodsuz, sadece depo stok adedi ile takip edilen tüketim malzemeleri
}
