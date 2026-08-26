// Kategoriler ve Lokasyonlar sayfalarının ikisi de aynı şekle sahip:
// {id, name, path} ve en fazla 2 seviyeli bir hiyerarşi (Ana / Alt).
// Bu yardımcılar her iki entity için de ortak kullanılır.

export interface HierarchyItem {
    id: number;
    name: string;
    path: string;
    aktif?: boolean;
}

// path'in son "." öncesindeki kısmı üst öğenin yolu olur.
// Ana (kök) öğelerde (path'te "." yoksa) üst yol bulunmaz.
export function getParentPath(path: string): string | null {
    const sonNoktaIndex = path.lastIndexOf('.');
    return sonNoktaIndex === -1 ? null : path.slice(0, sonNoktaIndex);
}

export interface TwoLevelNode<T extends HierarchyItem> {
    item: T;
    children: T[];
}

// Düz (flat) listeyi en fazla 2 seviyeli (Ana + Alt) bir yapıya çevirir.
// Üst yolu listede bulunamayan öğeler Ana kategori/lokasyon sayılır.
// (Veride yanlışlıkla 3. seviye oluşmuşsa, o öğe en yakın Ana öğenin altına
// düz bir şekilde eklenir; arayüz zaten 2 seviyeden fazlasını oluşturmaya izin vermez.)
export function buildTwoLevelTree<T extends HierarchyItem>(items: T[]): TwoLevelNode<T>[] {
    const pathToItem = new Map(items.map((i) => [i.path, i] as const));

    const koklar: TwoLevelNode<T>[] = [];
    const kokDugumuByPath = new Map<string, TwoLevelNode<T>>();

    items.forEach((item) => {
        const ustPath = getParentPath(item.path);
        const kokMu = !ustPath || !pathToItem.has(ustPath);
        if (kokMu) {
            const dugum: TwoLevelNode<T> = { item, children: [] };
            koklar.push(dugum);
            kokDugumuByPath.set(item.path, dugum);
        }
    });

    const kokPathSeti = new Set(koklar.map((k) => k.item.path));

    items.forEach((item) => {
        if (kokPathSeti.has(item.path)) return; // zaten kök olarak eklendi

        // En yakın kök atayı bul (aradaki seviyeler veri hatasıyla oluşmuş olabilir)
        let aranan: string | null = getParentPath(item.path);
        while (aranan && !kokDugumuByPath.has(aranan)) {
            aranan = getParentPath(aranan);
        }
        if (aranan) {
            kokDugumuByPath.get(aranan)!.children.push(item);
        }
    });

    koklar.sort((a, b) => a.item.name.localeCompare(b.item.name, 'tr'));
    koklar.forEach((k) => k.children.sort((a, b) => a.name.localeCompare(b.name, 'tr')));

    return koklar;
}

// <select><option> listeleri düz bir dizi bekler; bu, buildTwoLevelTree'nin ürettiği
// {item, children} ağacını, her alt öğenin hemen üst öğesinin altında ve bir "depth"
// bilgisiyle birlikte geldiği tek boyutlu bir listeye çevirir — böylece dropdown'da
// üst/alt kategori görsel olarak (girintiyle) ayırt edilebilir.
export function flattenTwoLevelTree<T extends HierarchyItem>(nodes: TwoLevelNode<T>[]): Array<{ item: T; depth: 0 | 1 }> {
    const sonuc: Array<{ item: T; depth: 0 | 1 }> = [];
    nodes.forEach((kok) => {
        sonuc.push({ item: kok.item, depth: 0 });
        kok.children.forEach((c) => sonuc.push({ item: c, depth: 1 }));
    });
    return sonuc;
}

// Dropdown'da alt öğenin adının önüne eklenecek girinti — normal boşluk <option>
// içinde tarayıcı tarafından kırpılabildiği için boşluksuz karakter (NBSP) kullanılır.
export const DROPDOWN_ALT_KATEGORI_ONEKI = '    ↳ ';

const TR_KARAKTER_HARITASI: Record<string, string> = {
    ç: 'c', Ç: 'c',
    ğ: 'g', Ğ: 'g',
    ı: 'i', İ: 'i',
    ö: 'o', Ö: 'o',
    ş: 's', Ş: 's',
    ü: 'u', Ü: 'u',
};

// İsmi, ltree formatına uygun bir path segmentine (küçük harf, yalnızca
// a-z0-9 ve alt çizgi) dönüştürür. Örn: "Ağ Kartları" -> "ag_kartlari"
export function sanitizeForPath(ad: string): string {
    const cevrilmis = ad.split('').map((karakter) => TR_KARAKTER_HARITASI[karakter] ?? karakter).join('');

    const temizlenmis = cevrilmis
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

    return temizlenmis || 'kayit';
}

// Üst öğenin path'i (varsa) ile sanitize edilmiş isimden yeni path'i üretir.
export function buildPath(ustPath: string | null, ad: string): string {
    const segment = sanitizeForPath(ad);
    return ustPath ? `${ustPath}.${segment}` : segment;
}
