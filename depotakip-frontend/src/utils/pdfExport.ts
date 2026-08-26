import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { OPEN_SANS_REGULAR_BASE64 } from '../assets/fonts/openSansRegularBase64';

const FONT_DOSYA_ADI = 'OpenSans-Regular.ttf';
const FONT_ADI = 'OpenSans';

// jsPDF'in gömülü fontu (VFS) her doc örneğine özgüdür — her yeni jsPDF() için yeniden kaydedilmeli.
function fontuKaydet(doc: jsPDF) {
    doc.addFileToVFS(FONT_DOSYA_ADI, OPEN_SANS_REGULAR_BASE64);
    doc.addFont(FONT_DOSYA_ADI, FONT_ADI, 'normal');
    doc.setFont(FONT_ADI);
}

// Gömülü Open Sans fontunda glyph'i olmayan (bu yüzden boş/görünmez basılan) karakterler —
// "eski değer → yeni değer" gibi metinlerde kullanılan ok işareti bu fontta yok, PDF'e
// basılmadan önce ASCII karşılığıyla değiştiriliyor. Ekrandaki/CSV'deki metinler etkilenmez,
// bu değişim sadece PDF çıktısına özgüdür.
const FONT_DESTEKLEMEYEN_KARAKTERLER: [RegExp, string][] = [
    [/→/g, '->'],
    [/←/g, '<-'],
];

function pdfIcinTemizle(metin: string): string {
    return FONT_DESTEKLEMEYEN_KARAKTERLER.reduce((sonuc, [desen, yerine]) => sonuc.replace(desen, yerine), metin);
}

// Filtrelenmiş/seçili sütunlu tablo verisini bir PDF dosyası olarak indirir.
// Türkçe karakterlerin doğru görünmesi için gömülü Open Sans fontu kullanılır
// (jsPDF'in varsayılan fontları ç/ğ/ı/ö/ş/ü karakterlerini desteklemez).
export function disaAktarPdf(dosyaAdi: string, baslik: string, basliklarGirdi: string[], satirlarGirdi: string[][]) {
    const basliklar = basliklarGirdi.map(pdfIcinTemizle);
    const satirlar = satirlarGirdi.map((satir) => satir.map(pdfIcinTemizle));

    const doc = new jsPDF({ orientation: basliklar.length > 5 ? 'landscape' : 'portrait', unit: 'pt' });
    fontuKaydet(doc);

    doc.setFontSize(14);
    doc.text(baslik, 24, 28);
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Oluşturulma: ${new Date().toLocaleString('tr-TR')}`, 24, 42);

    autoTable(doc, {
        head: [basliklar],
        body: satirlar,
        startY: 54,
        margin: { left: 24, right: 24 },
        styles: { font: FONT_ADI, fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
        headStyles: { font: FONT_ADI, fillColor: [30, 41, 59], textColor: 255, fontStyle: 'normal' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        didDrawPage: () => {
            // Her sayfada font ayarını koru (autoTable sayfa geçişlerinde bazen sıfırlayabiliyor)
            doc.setFont(FONT_ADI);
        },
    });

    doc.save(dosyaAdi);
}
