package com.verification.certificateVerification.service;

import net.sourceforge.tess4j.ITesseract;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class OcrExtractionService {

    private static final Logger log = LoggerFactory.getLogger(OcrExtractionService.class);

    // Common Tesseract paths on Windows
    private static final String[] TESSERACT_PATHS = {
            "C:\\Program Files\\Tesseract-OCR\\tessdata",
            "C:\\Program Files (x86)\\Tesseract-OCR\\tessdata"
    };

    /**
     * Extracts text and maps it to dynamic fields.
     */
    public Map<String, String> extractDynamicFields(MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String text = "";

        if (filename.endsWith(".pdf")) {
            text = extractFromPdf(file);
        } else if (filename.endsWith(".png") || filename.endsWith(".jpg") || filename.endsWith(".jpeg")) {
            text = extractFromImage(file);
        } else {
            throw new IllegalArgumentException("Unsupported file format for extraction.");
        }

        if (text == null || text.trim().isEmpty()) {
            throw new RuntimeException("Certificate information could not be extracted completely. Please upload a clearer document.");
        }

        return parseDynamicFields(text);
    }

    private String extractFromPdf(MultipartFile file) throws IOException {
        File tempFile = createTempFile(file);
        try (PDDocument document = Loader.loadPDF(tempFile)) {
            PDFTextStripper pdfStripper = new PDFTextStripper();
            String text = pdfStripper.getText(document);

            // If the PDF is a scanned image, the extracted text will be very short or empty
            if (text == null || text.trim().length() < 20) {
                log.info("PDF text extraction resulted in too little text. Falling back to OCR...");
                org.apache.pdfbox.rendering.PDFRenderer pdfRenderer = new org.apache.pdfbox.rendering.PDFRenderer(document);
                if (document.getNumberOfPages() > 0) {
                    java.awt.image.BufferedImage bim = pdfRenderer.renderImageWithDPI(0, 300, org.apache.pdfbox.rendering.ImageType.RGB);
                    ITesseract tesseract = getTesseractInstance();
                    try {
                        return tesseract.doOCR(bim);
                    } catch (TesseractException e) {
                        log.error("OCR Extraction on PDF failed", e);
                        throw new RuntimeException("Certificate information could not be extracted completely from PDF. OCR Failed.");
                    }
                }
            }
            return text;
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }

    private String extractFromImage(MultipartFile file) throws IOException {
        File tempFile = createTempFile(file);
        try {
            ITesseract tesseract = getTesseractInstance();
            return tesseract.doOCR(tempFile);
        } catch (TesseractException e) {
            log.error("OCR Extraction failed", e);
            throw new RuntimeException("Certificate information could not be extracted completely. OCR Failed.");
        } finally {
            Files.deleteIfExists(tempFile.toPath());
        }
    }

    private ITesseract getTesseractInstance() {
        ITesseract tesseract = new Tesseract();
        boolean found = false;
        
        // Check environment variable first
        String tessDataEnv = System.getenv("TESSDATA_PREFIX");
        if (tessDataEnv != null && new File(tessDataEnv).exists()) {
            tesseract.setDatapath(tessDataEnv);
            found = true;
        } else {
            // Check default paths
            for (String path : TESSERACT_PATHS) {
                if (new File(path).exists()) {
                    tesseract.setDatapath(path);
                    found = true;
                    break;
                }
            }
        }

        if (!found) {
            throw new RuntimeException("Tesseract OCR is not installed or configured correctly. " +
                    "Please install Tesseract OCR on Windows and ensure the tessdata path is correct.");
        }

        tesseract.setLanguage("eng");
        return tesseract;
    }

    private File createTempFile(MultipartFile file) throws IOException {
        File tempFile = File.createTempFile("cert-", "-" + file.getOriginalFilename());
        file.transferTo(tempFile);
        return tempFile;
    }

    /**
     * Parses the raw OCR text using regex/heuristics to identify common certificate fields dynamically.
     */
    private Map<String, String> parseDynamicFields(String rawText) {
        System.out.println("RAW EXTRACTED TEXT:\n" + rawText);
        Map<String, String> fields = new HashMap<>();
        String[] lines = rawText.split("\\r?\\n");

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;

            String lowerLine = line.toLowerCase();

            // Name Extraction
            if ((lowerLine.contains("name:") || lowerLine.contains("student name:") || lowerLine.contains("candidate name:")) && (!fields.containsKey("Student Name") || fields.get("Student Name").isEmpty())) {
                fields.put("Student Name", extractValueAfterColon(line));
            } else if (lowerLine.startsWith("this is to certify that")) {
                // Find next non-empty line
                for (int j = i + 1; j < lines.length; j++) {
                    if (!lines[j].trim().isEmpty()) {
                        if (!lines[j].contains(":")) {
                            if (!fields.containsKey("Student Name") || fields.get("Student Name").isEmpty()) {
                                fields.put("Student Name", lines[j].trim());
                            }
                        }
                        break;
                    }
                }
            }

            // Course / Program
            if ((lowerLine.contains("course") || lowerLine.contains("program")) && (!fields.containsKey("Course") || fields.get("Course").isEmpty())) {
                String val = extractValueAfterColon(line);
                if (val.isEmpty()) {
                    val = line.replaceFirst("(?i)(course|program)\\s*", "").trim();
                }
                fields.put("Course", val);
            }

            // Date Extraction
            if ((lowerLine.contains("date:") || lowerLine.contains("issue date:")) && !fields.containsKey("Issue Date")) {
                fields.put("Issue Date", extractValueAfterColon(line));
            }

            // ID Extraction
            if ((lowerLine.contains("id:") || lowerLine.contains("certificate no") || lowerLine.contains("registration no")) && !fields.containsKey("Certificate ID")) {
                fields.put("Certificate ID", extractValueAfterColon(line));
            }

            // Grade / Percentage
            if ((lowerLine.contains("grade:") || lowerLine.contains("cgpa:")) && !fields.containsKey("Grade")) {
                fields.put("Grade", extractValueAfterColon(line));
            }
            if (lowerLine.contains("percentage:") && !fields.containsKey("Percentage")) {
                fields.put("Percentage", extractValueAfterColon(line));
            }
        }

        // Just add everything else we don't know as raw text? No, user said only what is confidently detected.
        return fields;
    }

    private String extractValueAfterColon(String line) {
        int index = line.indexOf(':');
        if (index != -1 && index < line.length() - 1) {
            return line.substring(index + 1).trim();
        }
        return "";
    }
}
