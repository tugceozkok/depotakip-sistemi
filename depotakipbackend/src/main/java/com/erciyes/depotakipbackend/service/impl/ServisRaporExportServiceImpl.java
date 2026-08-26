package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.rapor.ServisDetayRaporItemResponse;
import com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportAlan;
import com.erciyes.depotakipbackend.dto.rapor.ServisRaporExportRequest;
import com.erciyes.depotakipbackend.service.ServisRaporExportService;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
public class ServisRaporExportServiceImpl implements ServisRaporExportService {

    @Override
    public byte[] disaAktar(ServisRaporExportRequest request, List<ServisDetayRaporItemResponse> veriler) {
        List<ServisRaporExportAlan> alanlar = (request.getAlanlar() == null || request.getAlanlar().isEmpty())
                ? ServisRaporExportAlan.VARSAYILAN
                : request.getAlanlar();

        return switch (request.getFormat()) {
            case EXCEL -> excelOlustur(veriler, alanlar);
            case PDF -> pdfOlustur(veriler, alanlar);
        };
    }

    private byte[] excelOlustur(List<ServisDetayRaporItemResponse> veriler, List<ServisRaporExportAlan> alanlar) {
        // SXSSFWorkbook(100): Yalnızca 100 satır RAM'de tutulur, geri kalanı temp disk buffer'a yazılır (OOM Koruması)
        try (SXSSFWorkbook workbook = new SXSSFWorkbook(100); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Rapor");

            CellStyle baslikStili = workbook.createCellStyle();
            org.apache.poi.ss.usermodel.Font baslikFontu = workbook.createFont();
            baslikFontu.setBold(true);
            baslikStili.setFont(baslikFontu);

            Row baslikSatiri = sheet.createRow(0);
            for (int i = 0; i < alanlar.size(); i++) {
                Cell hucre = baslikSatiri.createCell(i);
                hucre.setCellValue(alanlar.get(i).getBaslik());
                hucre.setCellStyle(baslikStili);
            }

            int satirNo = 1;
            for (ServisDetayRaporItemResponse item : veriler) {
                Row satir = sheet.createRow(satirNo++);
                for (int i = 0; i < alanlar.size(); i++) {
                    satir.createCell(i).setCellValue(alanlar.get(i).getir(item));
                }
            }

            workbook.write(out);
            workbook.dispose(); // Geçici dosyaları temizle
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Excel oluşturma hatası: " + e.getMessage(), e);
        }
    }

    private byte[] pdfOlustur(List<ServisDetayRaporItemResponse> veriler, List<ServisRaporExportAlan> alanlar) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4.rotate(), 15, 15, 15, 15);
            PdfWriter.getInstance(document, out);
            document.open();

            com.lowagie.text.Font baslikFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 14, com.lowagie.text.Font.BOLD);
            document.add(new Paragraph("Rapor", baslikFontu));
            document.add(new Paragraph("Toplam Kayıt: " + veriler.size()));
            document.add(new Paragraph(" "));

            PdfPTable tablo = new PdfPTable(alanlar.size());
            tablo.setWidthPercentage(100);

            com.lowagie.text.Font tabloBaslikFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 9, com.lowagie.text.Font.BOLD);
            for (ServisRaporExportAlan alan : alanlar) {
                PdfPCell hucre = new PdfPCell(new Paragraph(alan.getBaslik(), tabloBaslikFontu));
                hucre.setHorizontalAlignment(Element.ALIGN_CENTER);
                hucre.setBackgroundColor(new java.awt.Color(240, 243, 246));
                hucre.setPadding(4f);
                tablo.addCell(hucre);
            }

            com.lowagie.text.Font hucreFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 8);
            for (ServisDetayRaporItemResponse item : veriler) {
                for (ServisRaporExportAlan alan : alanlar) {
                    PdfPCell hucre = new PdfPCell(new Paragraph(alan.getir(item), hucreFontu));
                    hucre.setBorder(Rectangle.BOX);
                    hucre.setPadding(3f);
                    tablo.addCell(hucre);
                }
            }

            document.add(tablo);
            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("PDF oluşturma hatası: " + e.getMessage(), e);
        }
    }
}
