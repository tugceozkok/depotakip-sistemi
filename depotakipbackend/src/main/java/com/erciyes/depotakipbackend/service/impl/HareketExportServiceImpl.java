package com.erciyes.depotakipbackend.service.impl;

import com.erciyes.depotakipbackend.dto.HareketExportAlan;
import com.erciyes.depotakipbackend.dto.HareketExportRequest;
import com.erciyes.depotakipbackend.entity.EnvanterHareketi;
import com.erciyes.depotakipbackend.service.EnvanterHareketiService;
import com.erciyes.depotakipbackend.service.HareketExportService;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
@RequiredArgsConstructor
public class HareketExportServiceImpl implements HareketExportService {

    private final EnvanterHareketiService envanterHareketiService;

    @Override
    public byte[] disaAktar(HareketExportRequest request) {
        List<HareketExportAlan> alanlar = (request.getAlanlar() == null || request.getAlanlar().isEmpty())
                ? HareketExportAlan.VARSAYILAN
                : request.getAlanlar();

        List<EnvanterHareketi> hareketler = envanterHareketiService.hareketleriFiltrele(request);

        return switch (request.getFormat()) {
            case EXCEL -> excelOlustur(hareketler, alanlar);
            case PDF -> pdfOlustur(hareketler, alanlar);
        };
    }

    private byte[] excelOlustur(List<EnvanterHareketi> hareketler, List<HareketExportAlan> alanlar) {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Hareket Geçmişi");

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
            for (EnvanterHareketi hareket : hareketler) {
                Row satir = sheet.createRow(satirNo++);
                for (int i = 0; i < alanlar.size(); i++) {
                    satir.createCell(i).setCellValue(alanlar.get(i).getir(hareket));
                }
            }

            for (int i = 0; i < alanlar.size(); i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Excel oluşturma hatası: " + e.getMessage(), e);
        }
    }

    private byte[] pdfOlustur(List<EnvanterHareketi> hareketler, List<HareketExportAlan> alanlar) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4.rotate(), 20, 20, 20, 20);
            PdfWriter.getInstance(document, out);
            document.open();

            com.lowagie.text.Font baslikFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 14, com.lowagie.text.Font.BOLD);
            document.add(new Paragraph("Hareket Geçmişi", baslikFontu));
            document.add(new Paragraph(" "));

            PdfPTable tablo = new PdfPTable(alanlar.size());
            tablo.setWidthPercentage(100);

            com.lowagie.text.Font tabloBaslikFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 9, com.lowagie.text.Font.BOLD);
            for (HareketExportAlan alan : alanlar) {
                PdfPCell hucre = new PdfPCell(new Paragraph(alan.getBaslik(), tabloBaslikFontu));
                hucre.setHorizontalAlignment(Element.ALIGN_CENTER);
                hucre.setBackgroundColor(new java.awt.Color(230, 230, 230));
                tablo.addCell(hucre);
            }

            com.lowagie.text.Font hucreFontu = new com.lowagie.text.Font(com.lowagie.text.Font.HELVETICA, 8);
            for (EnvanterHareketi hareket : hareketler) {
                for (HareketExportAlan alan : alanlar) {
                    PdfPCell hucre = new PdfPCell(new Paragraph(alan.getir(hareket), hucreFontu));
                    hucre.setBorder(Rectangle.BOX);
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
