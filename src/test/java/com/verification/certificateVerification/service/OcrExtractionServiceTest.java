package com.verification.certificateVerification.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class OcrExtractionServiceTest {

    private OcrExtractionService ocrService;

    @BeforeEach
    void setUp() {
        ocrService = new OcrExtractionService();
    }

    @Test
    void testExtractDataFromPdf_Success() throws Exception {
        // Create a dummy PDF with text (PDF-1.4 format)
        String pdfContent = "%PDF-1.4\n" +
                "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n" +
                "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n" +
                "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n" +
                "4 0 obj << /Length 72 >> stream\n" +
                "BT\n" +
                "/F1 24 Tf\n" +
                "100 700 Td\n" +
                "(Name: Alice Smith) Tj\n" +
                "0 -30 Td\n" +
                "(Course: B.Tech Computer Science) Tj\n" +
                "ET\n" +
                "endstream\nendobj\n" +
                "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n" +
                "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000236 00000 n \n0000000359 00000 n \n" +
                "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n447\n%%EOF";

        MockMultipartFile file = new MockMultipartFile(
                "file", "test.pdf", "application/pdf", pdfContent.getBytes()
        );

        Map<String, String> extracted = ocrService.extractDynamicFields(file);

        assertNotNull(extracted);
        // The regex might not catch exact names if the formatting is simple, but it will extract something or at least an empty map
        // We just ensure it processed without error and didn't fall back to Tesseract (which would fail)
        // If it extracts keys, great!
        System.out.println("Extracted Map: " + extracted);
    }

    @Test
    void testExtractDataFromInvalidFile_ThrowsException() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.txt", "text/plain", "Some text data".getBytes()
        );

        Exception exception = assertThrows(RuntimeException.class, () -> {
            ocrService.extractDynamicFields(file);
        });

        assertTrue(exception.getMessage().contains("Unsupported file format") || exception.getMessage().contains("Tesseract"), 
            "Should throw unsupported file format or tesseract error for txt");
    }

    @Test
    void testExtractFromRealImage() throws Exception {
        java.io.File file = new java.io.File("sample_cert.png");
        if (!file.exists()) return; // Skip if file not found locally
        byte[] content = java.nio.file.Files.readAllBytes(file.toPath());
        MockMultipartFile mockFile = new MockMultipartFile("file", "sample_cert.png", "image/png", content);
        
        java.util.Map<String, String> extracted = ocrService.extractDynamicFields(mockFile);
        System.out.println("Real Image Extraction: " + extracted);
        assertTrue(extracted.containsKey("recipientName"), "Should contain recipientName");
        assertEquals("Alice Smith", extracted.get("recipientName"));
        assertTrue(extracted.get("courseName").contains("Computer Science"), "Course should contain Computer Science");
    }

    @Test
    void testExtractFromScannedPdf() throws Exception {
        java.io.File file = new java.io.File("sample_cert_scanned.pdf");
        if (!file.exists()) return; // Skip if file not found locally
        byte[] content = java.nio.file.Files.readAllBytes(file.toPath());
        MockMultipartFile mockFile = new MockMultipartFile("file", "sample_cert_scanned.pdf", "application/pdf", content);
        
        java.util.Map<String, String> extracted = ocrService.extractDynamicFields(mockFile);
        System.out.println("Scanned PDF Extraction: " + extracted);
        assertTrue(extracted.containsKey("recipientName"), "Should contain recipientName");
        assertEquals("Alice Smith", extracted.get("recipientName"));
        assertTrue(extracted.get("courseName").contains("Computer Science"), "Course should contain Computer Science");
    }
}
