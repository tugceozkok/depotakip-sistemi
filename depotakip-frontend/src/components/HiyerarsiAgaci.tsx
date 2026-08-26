import { useState, type ReactNode } from 'react';
import { ChevronRight, ChevronDown, CornerDownRight, Pencil, Plus, Trash2, Check, X as XIcon } from 'lucide-react';
import type { HierarchyItem, TwoLevelNode } from '../utils/hierarchyTree';

interface HiyerarsiAgaciProps<T extends HierarchyItem> {
    koklar: TwoLevelNode<T>[];
    bosMesaj: string;
    onDuzenle: (item: T) => void;
    onAltEkle: (kokId: number) => void;
    onSil: (item: T) => void;
    // Verilirse, silme onayı öncesi bu öğenin silinmesinin muhtemelen başarısız olacağını
    // (örn. bağlı kayıt olduğu için) önceden haber vermek için kullanılır — null dönerse
    // normal "Silinsin mi?" mesajı gösterilir. Backend'in kendisi zaten engelliyor; bu
    // sadece kullanıcıyı "Silinsin mi?" → başarısız deneme döngüsünden önce uyarır.
    silUyariMesaji?: (item: T) => string | null;
}

const buttonClass =
    'flex items-center gap-1.5 border border-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-100 transition-colors bg-white text-gray-700';

function AksiyonButonlari<T extends HierarchyItem>({
    item,
    kokMu,
    onDuzenle,
    onAltEkle,
    onSil,
    silUyariMesaji,
}: {
    item: T;
    kokMu: boolean;
    onDuzenle: (item: T) => void;
    onAltEkle?: (kokId: number) => void;
    onSil: (item: T) => void;
    silUyariMesaji?: (item: T) => string | null;
}) {
    const [silOnayi, setSilOnayi] = useState(false);

    if (silOnayi) {
        const uyari = silUyariMesaji?.(item);
        return (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded px-2 py-1 shrink-0 max-w-xs">
                <span className="text-xs text-red-700 font-medium">{uyari ?? 'Silinsin mi?'}</span>
                <button
                    onClick={() => { onSil(item); setSilOnayi(false); }}
                    className="p-1 text-red-600 hover:bg-red-100 rounded"
                    title="Evet, sil"
                >
                    <Check size={14} />
                </button>
                <button
                    onClick={() => setSilOnayi(false)}
                    className="p-1 text-gray-500 hover:bg-gray-200 rounded"
                    title="Vazgeç"
                >
                    <XIcon size={14} />
                </button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => onDuzenle(item)} className={buttonClass}>
                <Pencil size={14} />
                Düzenle
            </button>
            {kokMu && onAltEkle && (
                <button onClick={() => onAltEkle(item.id)} className={buttonClass}>
                    <Plus size={14} />
                    Alt Ekle
                </button>
            )}
            <button onClick={() => setSilOnayi(true)} className={buttonClass}>
                <Trash2 size={14} />
                Sil
            </button>
        </div>
    );
}

function Satir({
    girintili,
    solIkon,
    isim,
    kalin,
    aktif = true,
    butonlar,
}: {
    girintili: boolean;
    solIkon: ReactNode;
    isim: string;
    kalin: boolean;
    aktif?: boolean;
    butonlar: ReactNode;
}) {
    return (
        <div
            className={`flex items-center justify-between gap-4 py-3 border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                girintili ? 'pl-10 pr-4' : 'px-4'
            } ${!aktif ? 'bg-gray-50/70 opacity-80' : ''}`}
        >
            <div className="flex items-center gap-2 min-w-0">
                {solIkon}
                <span className={`truncate ${kalin ? 'font-semibold text-gray-900' : 'font-normal text-gray-700'} ${!aktif ? 'line-through text-gray-400' : ''}`}>
                    {isim}
                </span>
                {aktif === false && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                        Pasif
                    </span>
                )}
            </div>
            {butonlar}
        </div>
    );
}

export default function HiyerarsiAgaci<T extends HierarchyItem>({
    koklar,
    bosMesaj,
    onDuzenle,
    onAltEkle,
    onSil,
    silUyariMesaji,
}: HiyerarsiAgaciProps<T>) {
    return (
        <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
                <span className="text-xs font-bold text-gray-500 uppercase">İsim</span>
                <span className="text-xs font-bold text-gray-500 uppercase">İşlemler</span>
            </div>

            {koklar.length === 0 ? (
                <div className="px-4 py-8 text-center text-gray-400 text-sm">{bosMesaj}</div>
            ) : (
                koklar.map((kok) => (
                    <KokDugumu key={kok.item.id} kok={kok} onDuzenle={onDuzenle} onAltEkle={onAltEkle} onSil={onSil} silUyariMesaji={silUyariMesaji} />
                ))
            )}
        </div>
    );
}

function KokDugumu<T extends HierarchyItem>({
    kok,
    onDuzenle,
    onAltEkle,
    onSil,
    silUyariMesaji,
}: {
    kok: TwoLevelNode<T>;
    onDuzenle: (item: T) => void;
    onAltEkle: (kokId: number) => void;
    onSil: (item: T) => void;
    silUyariMesaji?: (item: T) => string | null;
}) {
    const [acik, setAcik] = useState(false);
    const altVar = kok.children.length > 0;
    // Alt öğesi olan bir kök için silme her zaman backend tarafından reddedilir — bu,
    // dışarıdan bir veri gerektirmeyen, her zaman bilinen bir durum olduğu için çağıranın
    // silUyariMesaji'sinden önce kontrol edilir.
    const kokSilUyarisi = (item: T) => (altVar ? 'Bu öğenin alt öğeleri var, önce onları silin/taşıyın. Yine de silinsin mi?' : silUyariMesaji?.(item) ?? null);

    return (
        <div>
            <Satir
                girintili={false}
                kalin
                isim={kok.item.name}
                aktif={kok.item.aktif}
                solIkon={
                    <button
                        onClick={() => setAcik((a) => !a)}
                        className={`shrink-0 p-0.5 rounded hover:bg-gray-200 transition-colors ${altVar ? '' : 'invisible'}`}
                        title={acik ? 'Daralt' : 'Genişlet'}
                    >
                        {acik ? <ChevronDown size={16} className="text-gray-500" /> : <ChevronRight size={16} className="text-gray-500" />}
                    </button>
                }
                butonlar={<AksiyonButonlari item={kok.item} kokMu onDuzenle={onDuzenle} onAltEkle={onAltEkle} onSil={onSil} silUyariMesaji={kokSilUyarisi} />}
            />

            {acik && kok.children.length > 0 && (
                <div className="ml-6 border-l-2 border-gray-100">
                    {kok.children.map((cocuk) => (
                        <Satir
                            key={cocuk.id}
                            girintili
                            kalin={false}
                            isim={cocuk.name}
                            aktif={cocuk.aktif}
                            solIkon={<CornerDownRight size={16} className="text-gray-400 shrink-0" />}
                            butonlar={<AksiyonButonlari item={cocuk} kokMu={false} onDuzenle={onDuzenle} onSil={onSil} silUyariMesaji={silUyariMesaji} />}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
