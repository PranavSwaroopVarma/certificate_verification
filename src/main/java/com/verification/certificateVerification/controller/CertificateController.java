package com.verification.certificateVerification.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.verification.certificateVerification.model.Certificate;
import com.verification.certificateVerification.service.CertificateService;
import com.verification.certificateVerification.util.VerificationException;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private static final Logger log = LoggerFactory.getLogger(CertificateController.class);
    private final CertificateService certificateService;

    /**
     * ISSUE CERTIFICATE (UPLOAD PDF)
     * ----------------------------------------------------
     * Endpoint: POST /api/certificates/issue
     * Params:
     *    studentId (String)
     *    file (MultipartFile - PDF)
     */
    @PostMapping(value = "/issue", consumes = "multipart/form-data")
public ResponseEntity<?> issueCertificate(
        @RequestParam String studentId,
        @RequestParam("file") MultipartFile file
) throws Exception {

    Certificate cert = certificateService.issueCertificate(studentId, file);

    // FRONTEND BASE URL (can be moved to properties)
    String verifyUrl = "http://localhost:3000/verify/"
            + cert.getStudent().getStudentId() + "/"
            + cert.getId();

    return ResponseEntity.ok(Map.of(
            "certificateId", cert.getId(),
            "certificateKey", cert.getCertificateKey(),
            "pdfUrl", cert.getPdfUrl(),
            "verifyUrl", verifyUrl,   // ⭐ IMPORTANT
            "issuedAt", cert.getIssuedAt(),
            "studentId", cert.getStudent().getStudentId(),
            "studentName", cert.getStudent().getName()
    ));
    }

    /**
     * EXTRACT DATA FROM CERTIFICATE (Step 1)
     */
    @PostMapping(value = "/extract", consumes = "multipart/form-data")
    public ResponseEntity<?> extractCertificateData(@RequestParam("file") MultipartFile file) {
        try {
            Map<String, String> extractedData = certificateService.extractCertificateData(file);
            return ResponseEntity.ok(Map.of(
                "success", true,
                "data", extractedData
            ));
        } catch (VerificationException e) {
            log.warn("Validation failed during extraction: {} - {}", e.getErrorCode(), e.getMessage());
            return ResponseEntity.status(400).body(Map.of(
                "success", false,
                "error", e.getMessage(),
                "errorCode", e.getErrorCode()
            ));
        } catch (Exception e) {
            log.error("Failed to extract data", e);
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "error", e.getMessage()
            ));
        }
    }

    /**
     * REGISTER CERTIFICATE (Step 2)
     */
    @PostMapping(value = "/register", consumes = "multipart/form-data")
    public ResponseEntity<?> registerCertificate(
            @RequestParam String studentId,
            @RequestParam("fields") String fieldsJson,
            @RequestParam(value = "file", required = false) MultipartFile file
    ) {
        try {
            // Parse fieldsJson to Map
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            Map<String, String> extractedData = mapper.readValue(fieldsJson, new com.fasterxml.jackson.core.type.TypeReference<Map<String, String>>(){});
            
            Certificate cert = certificateService.registerCertificate(studentId, extractedData, file);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "certificateId", cert.getId(),
                    "certificateKey", cert.getCertificateKey(),
                    "pdfUrl", cert.getPdfUrl(),
                    "qrCodeUrl", cert.getQrCodeUrl(),
                    "issuedAt", cert.getIssuedAt()
            ));
        } catch (VerificationException e) {
            log.warn("Validation failed during registration: {} - {}", e.getErrorCode(), e.getMessage());
            return ResponseEntity.status(400).body(Map.of(
                "success", false,
                "error", e.getMessage(),
                "errorCode", e.getErrorCode()
            ));
        } catch (Exception e) {
            log.error("Failed to register certificate", e);
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "error", e.getMessage()
            ));
        }
    }

    /**
     * VERIFY CERTIFICATE
     * ----------------------------------------------------
     * Endpoint: POST /api/certificates/verify
     * Body:
     * {
     *    "studentId": "STU101",
     *    "certificateId": 5
     * }
     */
//     @PostMapping("/verify")
//     public ResponseEntity<?> verifyCertificate(@RequestBody Map<String, Object> request) throws Exception {

//         String studentId = (String) request.get("studentId");
//         Long certificateId = Long.valueOf(request.get("certificateId").toString());

//         boolean isValid = certificateService.verifyCertificate(studentId, certificateId);

//         return ResponseEntity.ok(Map.of(
//                 "verified", isValid,
//                 "certificateId", certificateId,
//                 "studentId", studentId
//         ));
//     }

    /**
     * OPTIONAL:
     * FETCH CERTIFICATE DETAILS BY ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getCertificateById(@PathVariable Long id) {

        return certificateService.getCertificateById(id)
                .map(cert -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("certificateId", cert.getId());
                    map.put("certificateName", cert.getCertificateName());
                    map.put("certificateKey", cert.getCertificateKey());
                    map.put("pdfUrl", cert.getPdfUrl());
                    map.put("blockchainHash", cert.getHash());
                    map.put("transactionHash", cert.getBlockchainTx());
                    map.put("issuedAt", cert.getIssuedAt());
                    map.put("studentId", cert.getStudent().getStudentId());
                    map.put("studentName", cert.getStudent().getName());
                    map.put("status", cert.getStatus() != null ? cert.getStatus().name() : "REGISTERED");

                    String docType = cert.getDocumentType();
                    if (docType == null && cert.getExtractedData() != null) {
                        docType = cert.getExtractedData().getOrDefault("documentType", "CERTIFICATE");
                    }
                    map.put("documentType", docType != null ? docType : "CERTIFICATE");

                    String org = cert.getOrganization();
                    if (org == null && cert.getExtractedData() != null) {
                        org = cert.getExtractedData().getOrDefault("organization", "");
                    }
                    map.put("organization", org);
                    map.put("extractedData", cert.getExtractedData() != null ? cert.getExtractedData() : Map.of());

                    return ResponseEntity.ok(map);
                })
                .orElse(ResponseEntity.status(404).body(Map.of("error", "Certificate not found")));
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getCertificatesByStudent(@PathVariable String studentId) {

        var certificates = certificateService.getCertificatesByStudentId(studentId);

        if (certificates.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "studentId", studentId,
                    "certificates", List.of(),
                    "message", "No certificates found for this student."
            ));
        }

        return ResponseEntity.ok(
            certificates.stream().map(cert -> {
                Map<String, Object> map = new HashMap<>();

                map.put("certificateId", cert.getId());
                map.put("certificateName", cert.getCertificateName()); // may be null ✅
                map.put("certificateKey", cert.getCertificateKey());
                map.put("pdfUrl", cert.getPdfUrl());
                map.put("blockchainHash", cert.getHash());
                map.put("transactionHash", cert.getBlockchainTx());
                map.put("issuedAt", cert.getIssuedAt());
                map.put("studentId", cert.getStudent().getStudentId());
                map.put("studentName", cert.getStudent().getName());
                map.put("status", cert.getStatus() != null ? cert.getStatus().name() : "REGISTERED");

                String docType = cert.getDocumentType();
                if (docType == null && cert.getExtractedData() != null) {
                    docType = cert.getExtractedData().getOrDefault("documentType", "CERTIFICATE");
                }
                map.put("documentType", docType != null ? docType : "CERTIFICATE");

                String org = cert.getOrganization();
                if (org == null && cert.getExtractedData() != null) {
                    org = cert.getExtractedData().getOrDefault("organization", "");
                }
                map.put("organization", org);
                map.put("extractedData", cert.getExtractedData() != null ? cert.getExtractedData() : Map.of());

                return map;
            }).toList()
        );
    }

@PostMapping("/{id}/revoke")
public ResponseEntity<?> revokeCertificate(@PathVariable Long id) {
    try {
        certificateService.revokeCertificate(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Certificate revoked successfully."));
    } catch (Exception e) {
        log.error("Failed to revoke certificate {}", id, e);
        return ResponseEntity.status(500).body(Map.of("success", false, "error", e.getMessage()));
    }
}

@PostMapping("/verify")
public ResponseEntity<?> verifyCertificate(@RequestBody Map<String, Object> request) {
    try {
        String studentId = request.get("studentId") == null ? null : request.get("studentId").toString();
        Long certificateId = Long.valueOf(request.get("certificateId").toString());

        log.info("Verify request received - studentId='{}', certificateId={}", studentId, certificateId);

        Certificate cert = certificateService.verifyAndGetCertificate(studentId, certificateId);

        Map<String, Object> response = new HashMap<>();
        response.put("verified", true);
        response.put("verificationStatus", "AUTHENTIC");

        String docType = cert.getDocumentType();
        if (docType == null && cert.getExtractedData() != null) {
            docType = cert.getExtractedData().getOrDefault("documentType", "CERTIFICATE");
        }
        response.put("documentType", docType != null ? docType : "CERTIFICATE");

        String org = cert.getOrganization();
        if (org == null && cert.getExtractedData() != null) {
            org = cert.getExtractedData().getOrDefault("organization", "");
        }
        response.put("organization", org);

        response.put("studentName", cert.getStudent().getName());
        response.put("studentId", cert.getStudent().getStudentId());
        response.put("courseName", cert.getStudent().getCourseName());
        response.put("degreeType", cert.getStudent().getDegreeType());
        response.put("academicYear", cert.getStudent().getAcademicYear());
        
        response.put("certificateId", cert.getId());
        response.put("certificateKey", cert.getCertificateKey());
        response.put("issuedAt", cert.getIssuedAt());
        response.put("certificateHash", cert.getHash());
        response.put("transactionHash", cert.getBlockchainTx());
        response.put("pdfUrl", cert.getPdfUrl());
        response.put("qrCodeUrl", cert.getQrCodeUrl());
        response.put("extractedData", cert.getExtractedData());

        return ResponseEntity.ok(response);

    } catch (VerificationException e) {
        log.warn("Verification failed: {} - {}", e.getErrorCode(), e.getMessage());

        Map<String, Object> response = new HashMap<>();
        response.put("verified", false);
        
        String errorCode = e.getErrorCode();
        String status = errorCode;
        if ("Hash Mismatch".equalsIgnoreCase(errorCode) || "Blockchain Verification Failed".equalsIgnoreCase(errorCode)) {
            status = "TAMPER_DETECTED";
        } else if ("Certificate Not Found".equalsIgnoreCase(errorCode)) {
            status = "NOT_REGISTERED";
        } else if ("BLOCKCHAIN_RECORD_MISSING".equalsIgnoreCase(errorCode)) {
            status = "BLOCKCHAIN_RECORD_MISSING";
        }
        response.put("verificationStatus", status);
        response.put("error", errorCode);
        response.put("message", e.getMessage());

        // Do NOT expose original authenticated extractedData or student details for tampered/fake requests
        return ResponseEntity.ok(response);
    } catch (Exception e) {
        log.error("Unexpected verification error", e);
        return ResponseEntity.status(500).body(Map.of(
            "verified", false,
            "verificationStatus", "UNABLE_TO_VERIFY",
            "error", "Internal Server Error",
            "message", e.getMessage()
        ));
    }
}

@PostMapping(value = "/verify-document", consumes = "multipart/form-data")
public ResponseEntity<?> verifyDocumentByUpload(@RequestParam("file") MultipartFile file) {
    try {
        Map<String, Object> response = certificateService.verifyDocument(file);
        return ResponseEntity.ok(response);
    } catch (VerificationException e) {
        log.warn("Document verification failed: {} - {}", e.getErrorCode(), e.getMessage());
        Map<String, Object> response = new HashMap<>();
        response.put("verified", false);
        response.put("registered", false);
        response.put("tampered", false);
        response.put("verificationStatus", e.getErrorCode());
        response.put("message", e.getMessage());
        return ResponseEntity.ok(response);
    } catch (Exception e) {
        log.error("Unexpected document verification error", e);
        return ResponseEntity.status(500).body(Map.of(
            "verified", false,
            "verificationStatus", "UNABLE_TO_VERIFY",
            "error", "Internal Server Error",
            "message", e.getMessage()
        ));
    }
}



}
