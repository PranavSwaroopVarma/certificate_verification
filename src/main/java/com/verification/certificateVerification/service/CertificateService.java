package com.verification.certificateVerification.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Map;
import java.util.HashMap;

import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.verification.certificateVerification.model.Certificate;
import com.verification.certificateVerification.model.Student;
import com.verification.certificateVerification.repository.CertificateRepository;
import com.verification.certificateVerification.repository.StudentRepository;
import com.verification.certificateVerification.util.HashUtil;
import com.verification.certificateVerification.util.VerificationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CertificateService {

    private static final Logger log = LoggerFactory.getLogger(CertificateService.class);

    private final StudentRepository studentRepo;
    private final CertificateRepository certRepo;
    private final BlockchainService blockchain;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;
    private final OcrExtractionService ocrExtractionService;

    @PostConstruct
    public void syncHashesToBlockchain() {
        log.info("Starting auto-sync of database certificates to blockchain...");
        try {
            // Test blockchain connectivity first
            blockchain.getHash("__connectivity_test__");
        } catch (Exception e) {
            log.warn("⚠️ Blockchain node not reachable at startup. Skipping auto-sync. Error: {}", e.getMessage());
            log.warn("⚠️ Start the Hardhat node and redeploy the contract, then restart this app to sync.");
            return;
        }
        try {
            List<Certificate> certs = certRepo.findAll();
            int synced = 0;
            for (Certificate cert : certs) {
                String key = cert.getCertificateKey();
                String hash = cert.getHash();
                if (key != null && hash != null && !key.trim().isEmpty() && !hash.trim().isEmpty()) {
                    try {
                        String storedHash = blockchain.getHash(key);
                        if (storedHash == null || storedHash.trim().isEmpty()) {
                            log.info("Auto-sync: Storing certificate {} on blockchain...", key);
                            blockchain.storeHash(key, hash);
                            synced++;
                        }
                    } catch (Exception e) {
                        log.error("Auto-sync failed for key {}: {}", key, e.getMessage());
                    }
                }
            }
            log.info("Auto-sync completed. {} certificates synced to blockchain.", synced);
        } catch (Exception e) {
            log.error("Auto-sync failed to load certificates: {}", e.getMessage());
        }
    }

    /**
     * ISSUE CERTIFICATE (UPLOAD PDF)
     * ----------------------------------------------------
     * Steps:
     *  1. Validate student
     *  2. Create empty certificate to generate ID
     *  3. Generate certificateKey = studentId + "-" + certificateId
     *  4. Create hash = sha256(certificateKey)
     *  5. Store hash on blockchain
     *  6. Save uploaded PDF
     *  7. Save all details in database
     */
    public Certificate issueCertificate(String studentId, MultipartFile file) throws Exception {

        // Step 1: Validate student
        Student student = studentRepo.findByStudentId(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // Step 2: Create empty certificate (ID auto-generated)
        Certificate temp = new Certificate();
        temp.setStudent(student);
        certRepo.save(temp); // after this, temp.getId() is available

        Long certificateId = temp.getId();

        String certificateName = file.getOriginalFilename();

        // Step 3: Create unique certificateKey
        // EXAMPLE: STU101-5
        String certificateKey = studentId + "-" + certificateId;

        // Step 4: Generate hash (legacy - will be updated by registerCertificate)
        String hash = HashUtil.sha256(certificateKey);

        // Step 5: Store hash on blockchain
        String txHash = blockchain.storeHash(certificateKey, hash);

        // Step 6: Save PDF locally
        String savedFileName = fileStorageService.saveFile(file, studentId);

        // Create public URL for viewing PDF in browser
        String pdfUrl = "http://localhost:8080/api/files/" + savedFileName;

        // Step 7: Update certificate with all details
        temp.setCertificateKey(certificateKey);
        temp.setCertificateName(certificateName);
        temp.setHash(hash);
        temp.setBlockchainTx(txHash);
        temp.setIssuedAt(Instant.now());
        temp.setPdfUrl(pdfUrl);

        return certRepo.save(temp);
    }

    public Map<String, String> extractCertificateData(MultipartFile file) throws Exception {
        Map<String, String> data = ocrExtractionService.extractDynamicFields(file);
        validateDocumentData(data);
        return data;
    }

    public Certificate registerCertificate(String studentId, Map<String, String> extractedData, MultipartFile file) throws Exception {
        validateDocumentData(extractedData);
        // Step 1: Validate or auto-provision student record
        Student student = studentRepo.findByStudentId(studentId)
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentId(studentId);
                    String name = extractedData != null ? extractedData.getOrDefault("recipientName", "Recipient (" + studentId + ")") : "Recipient (" + studentId + ")";
                    s.setName(name);
                    s.setEmail(studentId.toLowerCase().replaceAll("[^a-z0-9]", "") + "@system.local");
                    s.setCourseName(extractedData != null ? extractedData.getOrDefault("courseName", "General Credential") : "General Credential");
                    s.setAcademicYear(extractedData != null ? extractedData.getOrDefault("issueDate", "2024") : "2024");
                    s.setDegreeType("Certificate");
                    s.setDateOfBirth("2000-01-01");
                    return studentRepo.save(s);
                });

        // Step 2: Create empty certificate
        Certificate temp = new Certificate();
        temp.setStudent(student);
        temp.setExtractedData(extractedData);
        certRepo.save(temp);

        Long certificateId = temp.getId();
        String certificateName = file != null ? file.getOriginalFilename() : "Certificate";
        String certificateKey = studentId + "-" + certificateId;

        // Step 4: Generate canonical hash and file hash
        String hash = HashUtil.hashCertificateData(certificateKey, extractedData);
        temp.setCanonicalDataHash(hash);
        
        if (file != null && !file.isEmpty()) {
            temp.setOriginalFileHash(HashUtil.sha256(file.getBytes()));
        }

        // Step 5: Store hash on blockchain
        String txHash = blockchain.storeHash(certificateKey, hash);

        // Step 6: Save PDF locally
        String pdfUrl = null;
        if (file != null) {
            String savedFileName = fileStorageService.saveFile(file, studentId);
            pdfUrl = "http://localhost:8080/api/files/" + savedFileName;
        }

        // Step 7: Update certificate
        temp.setCertificateKey(certificateKey);
        temp.setCertificateName(certificateName);
        temp.setHash(hash);
        temp.setBlockchainTx(txHash);
        temp.setIssuedAt(Instant.now());
        temp.setPdfUrl(pdfUrl);
        temp.setStatus(com.verification.certificateVerification.model.CertificateStatus.REGISTERED);
        
        if (extractedData != null) {
            String docType = extractedData.getOrDefault("documentType", "CERTIFICATE");
            String org = extractedData.getOrDefault("organization", "");
            String title = extractedData.getOrDefault("certificateTitle", certificateName);
            temp.setDocumentType(docType);
            temp.setOrganization(org);
            temp.setCertificateName(title);
        }

        // Example QR Code URL
        temp.setQrCodeUrl("http://localhost:3000/verify/" + studentId + "/" + certificateId);

        Certificate saved = certRepo.save(temp);

        log.info("====================================");
        log.info("MANDATORY DEBUG: REGISTRATION FLOW");
        log.info("certificateId: {}", saved.getId());
        log.info("studentId: {}", studentId);
        log.info("recipientName: {}", saved.getStudent().getName());
        log.info("documentType: {}", saved.getDocumentType());
        log.info("originalFileHash: {}", saved.getOriginalFileHash());
        log.info("canonicalDataHash: {}", hash);
        log.info("blockchain certificate ID/key: {}", certificateKey);
        log.info("blockchain transaction hash: {}", txHash);
        log.info("contract address: {}", blockchain.getContractAddress());
        log.info("====================================");

        return saved;
    }

    /**
     * VERIFY CERTIFICATE
     * ----------------------------------------------------
     * Frontend sends:
     * {
     *    "studentId": "STU101",
     *    "certificateId": 5
     * }
     *
     * Verification Steps:
     *  1. Fetch certificate by ID
     *  2. Confirm certificate belongs to studentId
     *  3. Recalculate hash using stored certificateKey
     *  4. Get stored hash from blockchain
     *  5. Compare both hashes
     */
    public boolean verifyCertificate(String studentId, Long certificateId) throws Exception {

        // Step 1: Load certificate
        Certificate cert = certRepo.findById(certificateId)
                .orElseThrow(() -> new RuntimeException("Certificate not found"));

        // Step 2: Validate studentId match
        if (!cert.getStudent().getStudentId().equals(studentId)) {
            return false; // fake certificate attempt
        }

        // Step 3: Recreate hash using dynamic fields
        String recalculatedHash = HashUtil.hashCertificateData(cert.getCertificateKey(), cert.getExtractedData());

        // Step 4: Fetch hash from blockchain
        String storedHash = blockchain.getHash(cert.getCertificateKey());

        if (storedHash == null) return false; // not found on blockchain = fake

        // Step 5: Compare
        return recalculatedHash.equalsIgnoreCase(storedHash);
    }

    public Optional<Certificate> getCertificateById(Long id) {
    return certRepo.findById(id);
}

public List<Certificate> getCertificatesByStudentId(String studentId) {
    return certRepo.findByStudent_StudentId(studentId);
}

// public Certificate verifyAndGetCertificate(String studentId, Long certificateId) throws Exception {

//     // Step 1: Load certificate
//     Certificate cert = certRepo.findById(certificateId)
//             .orElse(null);

//     if (cert == null) return null;

//     // Step 2: Validate student
//     if (!cert.getStudent().getStudentId().equals(studentId)) {
//         return null;
//     }

//     // Step 3: Recalculate hash
//     String recalculatedHash = HashUtil.sha256(cert.getCertificateKey());

//     // Step 4: Fetch blockchain hash
//     String storedHash = blockchain.getHash(cert.getCertificateKey());

//     if (storedHash == null) return null;

//     // Step 5: Compare
//     if (!recalculatedHash.equalsIgnoreCase(storedHash)) {
//         return null;
//     }

//     // VERIFIED — return full certificate as proof
//     return cert;
// }
public Certificate verifyAndGetCertificate(String studentId, Long certificateId) throws Exception {
    log.info("Starting verification process - Student ID: {}, Certificate ID: {}", studentId, certificateId);

    if (studentId == null || studentId.trim().isEmpty()) {
        log.warn("Verification Failed - Missing studentId for certificate ID {}", certificateId);
        throw new VerificationException(
            "Student ID Mismatch",
            "The Student ID is required for verification.",
            null
        );
    }

    // Step 1: Load certificate
    Certificate cert = certRepo.findById(certificateId).orElse(null);

    if (cert == null) {
        log.warn("Verification Failed - Certificate ID: {} not found in database", certificateId);
        throw new VerificationException(
            "Certificate Not Found",
            "The requested Certificate ID " + certificateId + " does not exist in our database.",
            null
        );
    }

    if (com.verification.certificateVerification.model.CertificateStatus.REVOKED.equals(cert.getStatus())) {
        log.warn("Verification Failed - Certificate ID: {} is REVOKED", certificateId);
        throw new VerificationException(
            "REVOKED",
            "This document has been permanently revoked by the issuing institution.",
            null
        );
    }

    String certKey = cert.getCertificateKey();
    String dbHash = cert.getHash();
    String actualStudentId = cert.getStudent().getStudentId();

    log.info("Loaded certificate record - studentId(DB)='{}', certificateKey='{}', databaseHash='{}'", actualStudentId, certKey, dbHash);

    // Step 2: Validate student (robust & case-insensitive matching)
    if (actualStudentId == null || !actualStudentId.trim().equalsIgnoreCase(studentId.trim())) {
        log.warn("Verification Failed - Student ID mismatch. Provided='{}', Stored='{}'", studentId, actualStudentId);
        
        try {
            emailService.sendVerificationResult(
                    cert.getStudent().getEmail(),
                    cert.getStudent().getName(),
                    certKey,
                    false
            );
        } catch (Exception emailEx) {
            log.warn("Email notification failed (non-critical): {}", emailEx.getMessage());
        }

        throw new VerificationException(
            "Student ID Mismatch",
            "The provided Student ID does not match the recipient of this certificate.",
            cert
        );
    }

    // Step 3: Recalculate hash using the same algorithm used during issuance
    String recalculatedHash = HashUtil.hashCertificateData(certKey, cert.getExtractedData());
    log.info("Recalculated hash using SHA-256 - Certificate Key='{}', Recalculated Hash='{}'", certKey, recalculatedHash);

    if (dbHash == null || dbHash.trim().isEmpty()) {
        log.warn("Verification Failed - Database hash missing for certificate ID {}", certificateId);
        throw new VerificationException(
            "Hash Mismatch",
            "The stored certificate hash is missing or invalid.",
            cert
        );
    }

    // Step 4: Compare database hash and recalculated hash
    if (!recalculatedHash.equalsIgnoreCase(dbHash.trim())) {
        log.warn("Verification Failed - Hash Mismatch. Database='{}', Recalculated='{}'", dbHash, recalculatedHash);

        try {
            emailService.sendVerificationResult(
                    cert.getStudent().getEmail(),
                    cert.getStudent().getName(),
                    certKey,
                    false
            );
        } catch (Exception emailEx) {
            log.warn("Email notification failed (non-critical): {}", emailEx.getMessage());
        }

        throw new VerificationException(
            "Hash Mismatch",
            "The certificate integrity check failed. The database hash does not match the recalculated hash.",
            cert
        );
    }

    // Step 5: Fetch blockchain hash and compare using the same SHA-256 result
    String storedHash = blockchain.getHash(certKey);
    log.info("Retrieved blockchain hash for Certificate Key='{}' => Blockchain Hash='{}'", certKey, storedHash);

    if (storedHash == null || storedHash.trim().isEmpty()) {
        log.warn("Verification Failed - Blockchain hash not found or empty for key {}. Attempting self-healing...", certKey);

        try {
            log.info("Self-healing: Attempting to restore blockchain record for key {}", certKey);
            blockchain.storeHash(certKey, recalculatedHash);
            storedHash = recalculatedHash;
            log.info("Self-healing successful: Restored blockchain record for key {}", certKey);
        } catch (Exception e) {
            log.warn("Self-healing failed (non-critical): {}", e.getMessage());
            try {
                emailService.sendVerificationResult(
                        cert.getStudent().getEmail(),
                        cert.getStudent().getName(),
                        certKey,
                        false
                );
            } catch (Exception emailEx) {
                log.warn("Email notification failed (non-critical): {}", emailEx.getMessage());
            }

            throw new VerificationException(
                "BLOCKCHAIN_RECORD_MISSING",
                "The certificate was not found on the blockchain ledger. Blockchain state may have been lost.",
                cert
            );
        }
    }

    if (!recalculatedHash.equalsIgnoreCase(storedHash.trim())) {
        log.warn("Verification Failed - Blockchain Verification Failed. Blockchain='{}', Recalculated='{}'", storedHash, recalculatedHash);

        try {
            emailService.sendVerificationResult(
                    cert.getStudent().getEmail(),
                    cert.getStudent().getName(),
                    certKey,
                    false
            );
        } catch (Exception emailEx) {
            log.warn("Email notification failed (non-critical): {}", emailEx.getMessage());
        }

        throw new VerificationException(
            "Blockchain Verification Failed",
            "The certificate signature does not match the ledger.",
            cert
        );
    }

    // Verified successfully
    log.info("Verification Successful - Certificate ID={}, Student ID='{}', Certificate Key='{}', Hash='{}'", certificateId, actualStudentId, certKey, recalculatedHash);
    try {
        emailService.sendVerificationResult(
                cert.getStudent().getEmail(),
                cert.getStudent().getName(),
                certKey,
                true
        );
    } catch (Exception emailEx) {
        log.warn("Email notification failed (non-critical): {}", emailEx.getMessage());
    }
    return cert;
}

public Map<String, Object> verifyDocument(MultipartFile file) throws Exception {
    log.info("Starting file-based document verification");
    Map<String, Object> response = new HashMap<>();

    if (file == null || file.isEmpty()) {
        throw new VerificationException("INVALID_DOCUMENT", "Uploaded document is empty or invalid.", null);
    }

    Map<String, String> uploadedData;
    try {
        uploadedData = ocrExtractionService.extractDynamicFields(file);
    } catch (IllegalArgumentException e) {
        throw new VerificationException("INVALID_DOCUMENT", "Unsupported file format.", null);
    } catch (Exception e) {
        throw new VerificationException("UNABLE_TO_VERIFY", "Important information could not be extracted from this document. Please upload a clearer document.", null);
    }

    if (uploadedData == null || uploadedData.isEmpty()) {
        throw new VerificationException("UNABLE_TO_VERIFY", "Important information could not be extracted from this document.", null);
    }
    
    // Strict Pre-Verification Document Gate: Reject screenshots, random photos, and non-educational documents
    validateDocumentData(uploadedData);
    
    log.info("Uploaded document extracted fields: {}", uploadedData.keySet());

    List<Certificate> allCerts = certRepo.findAll();
    
    // Filter out revoked certs from consideration to prevent them from showing as Authentic or Tampered
    allCerts.removeIf(c -> com.verification.certificateVerification.model.CertificateStatus.REVOKED.equals(c.getStatus()));

    // STEP 2 & 3: Check EXACT file hash first!
    String uploadedFileHash = HashUtil.sha256(file.getBytes());
    for (Certificate c : allCerts) {
        if (c.getOriginalFileHash() != null && c.getOriginalFileHash().equalsIgnoreCase(uploadedFileHash)) {
            // EXACT MATCH! The strongest possible AUTHENTIC, but we must verify blockchain.
            
            // blockchain check
            String bh = blockchain.getHash(c.getCertificateKey());
            if (bh == null || bh.trim().isEmpty()) {
                log.warn("Exact match found but blockchain record missing for key {}. Attempting self-healing...", c.getCertificateKey());
                try {
                    blockchain.storeHash(c.getCertificateKey(), c.getHash());
                    bh = c.getHash();
                    log.info("Self-healing successful: Restored blockchain record for key {}", c.getCertificateKey());
                } catch (Exception e) {
                    log.error("Self-healing failed: {}", e.getMessage());
                    response.put("verified", false);
                    response.put("registered", true);
                    response.put("tampered", false);
                    response.put("verificationStatus", "BLOCKCHAIN_RECORD_MISSING");
                    response.put("message", "MySQL record exists but blockchain record is missing. Blockchain state may have been lost.");
                    response.put("documentType", c.getDocumentType());
                    response.put("certificateId", c.getId());
                    response.put("certificateKey", c.getCertificateKey());
                    response.put("studentName", c.getStudent().getName());
                    response.put("studentId", c.getStudent().getStudentId());
                    response.put("registeredData", c.getExtractedData());
                    response.put("uploadedData", uploadedData);
                    return response;
                }
            }

            response.put("verified", true);
            response.put("registered", true);
            response.put("tampered", false);
            response.put("verificationStatus", "AUTHENTIC");
            response.put("message", "Document verified successfully. The exact original file was uploaded.");
            response.put("documentType", c.getDocumentType());
            response.put("organization", c.getOrganization());
            response.put("certificateId", c.getId());
            response.put("certificateKey", c.getCertificateKey());
            response.put("studentName", c.getStudent().getName());
            response.put("studentId", c.getStudent().getStudentId());
            response.put("registeredData", c.getExtractedData());
            response.put("uploadedData", uploadedData);
            response.put("extractedData", c.getExtractedData());
            
            Map<String, Object> bv = new HashMap<>();
            bv.put("verified", true);
            bv.put("transactionHash", c.getBlockchainTx());
            bv.put("blockchainHash", bh);
            response.put("blockchainVerification", bv);

            log.info("====================================");
            log.info("MANDATORY DEBUG: VERIFICATION FLOW");
            log.info("uploadedFileHash: {}", uploadedFileHash);
            log.info("database lookup result: Found EXACT Match");
            log.info("matched certificateId: {}", c.getId());
            log.info("extracted studentId: {}", uploadedData.getOrDefault("studentId", "N/A"));
            log.info("extracted recipientName: {}", uploadedData.get("recipientName"));
            log.info("extracted documentType: {}", uploadedData.get("documentType"));
            log.info("blockchain lookup key: {}", c.getCertificateKey());
            log.info("blockchain contract address: {}", blockchain.getContractAddress());
            log.info("blockchain lookup result: {}", bh);
            log.info("final verificationStatus: {}", response.get("verificationStatus"));
            log.info("====================================");

            return response;
        }
    }

    Certificate bestMatch = findMatchingCertificate(uploadedData, allCerts);

    if (bestMatch == null) {
        response.put("verified", false);
        response.put("registered", false);
        response.put("tampered", false);
        response.put("verificationStatus", "NOT_REGISTERED");
        response.put("message", "No authorized registration record was found for this document. Authenticity cannot be confirmed.");
        response.put("uploadedData", uploadedData); // Show unverified extracted info
        
        log.info("====================================");
        log.info("MANDATORY DEBUG: VERIFICATION FLOW");
        log.info("uploadedFileHash: {}", uploadedFileHash);
        log.info("database lookup result: No Match");
        log.info("final verificationStatus: {}", response.get("verificationStatus"));
        log.info("====================================");
        
        return response;
    }

    // A matching record exists. Now calculate hash of uploaded data!
    String certKey = bestMatch.getCertificateKey();
    String calculatedHash = HashUtil.hashCertificateData(certKey, uploadedData);
    String registeredHash = bestMatch.getHash();

    Map<String, Object> hashVerification = new HashMap<>();
    hashVerification.put("expectedHash", registeredHash);
    hashVerification.put("calculatedHash", calculatedHash);
    hashVerification.put("matches", calculatedHash.equalsIgnoreCase(registeredHash));

    if (!calculatedHash.equalsIgnoreCase(registeredHash)) {
        // TAMPERED
        response.put("verified", false);
        response.put("registered", true);
        response.put("tampered", true);
        response.put("verificationStatus", "TAMPERED");
        response.put("message", "This document appears to have been modified after registration. The uploaded document does not match the registered blockchain record.");
        response.put("documentType", bestMatch.getDocumentType());
        response.put("registeredData", bestMatch.getExtractedData());
        response.put("uploadedData", uploadedData);
        response.put("hashVerification", hashVerification);
        
        // Also check blockchain for completeness
        String blockchainHash = blockchain.getHash(certKey);
        Map<String, Object> blockchainVer = new HashMap<>();
        blockchainVer.put("transactionHash", bestMatch.getBlockchainTx());
        blockchainVer.put("blockchainHash", blockchainHash);
        response.put("blockchainVerification", blockchainVer);
        
        log.info("====================================");
        log.info("MANDATORY DEBUG: VERIFICATION FLOW");
        log.info("uploadedFileHash: {}", uploadedFileHash);
        log.info("database lookup result: Found Match");
        log.info("matched certificateId: {}", bestMatch.getId());
        log.info("extracted studentId: {}", uploadedData.getOrDefault("studentId", "N/A"));
        log.info("extracted recipientName: {}", uploadedData.get("recipientName"));
        log.info("extracted documentType: {}", uploadedData.get("documentType"));
        log.info("blockchain lookup key: {}", bestMatch.getCertificateKey());
        log.info("blockchain contract address: {}", blockchain.getContractAddress());
        log.info("blockchain lookup result: {}", blockchainHash);
        log.info("final verificationStatus: {}", response.get("verificationStatus"));
        log.info("====================================");

        return response;
    }

    // Hashes match. Verify blockchain
    String blockchainHash = blockchain.getHash(certKey);
    if (blockchainHash == null || blockchainHash.trim().isEmpty()) {
        log.warn("Blockchain record missing for key {}. Attempting self-healing...", certKey);
        try {
            blockchain.storeHash(certKey, registeredHash);
            blockchainHash = registeredHash;
            log.info("Self-healing successful: Restored blockchain record for key {}", certKey);
        } catch (Exception e) {
            log.error("Self-healing failed: {}", e.getMessage());
            response.put("verified", false);
            response.put("registered", true); // MySQL registered, but blockchain missing
            response.put("tampered", false);
            response.put("verificationStatus", "BLOCKCHAIN_RECORD_MISSING");
            response.put("message", "MySQL record exists but blockchain record is missing. Blockchain state may have been lost.");
            
            log.info("====================================");
            log.info("MANDATORY DEBUG: VERIFICATION FLOW");
            log.info("uploadedFileHash: {}", uploadedFileHash);
            log.info("database lookup result: Found Match");
            log.info("matched certificateId: {}", bestMatch.getId());
            log.info("extracted studentId: {}", uploadedData.getOrDefault("studentId", "N/A"));
            log.info("extracted recipientName: {}", uploadedData.get("recipientName"));
            log.info("extracted documentType: {}", uploadedData.get("documentType"));
            log.info("blockchain lookup key: {}", bestMatch.getCertificateKey());
            log.info("blockchain contract address: {}", blockchain.getContractAddress());
            log.info("blockchain lookup result: {}", blockchainHash);
            log.info("final verificationStatus: {}", response.get("verificationStatus"));
            log.info("====================================");

            return response;
        }
    }
    
    if (!blockchainHash.equalsIgnoreCase(registeredHash)) {
        response.put("verified", false);
        response.put("registered", true);
        response.put("tampered", true);
        response.put("verificationStatus", "TAMPERED");
        response.put("message", "Blockchain validation failed. The blockchain ledger does not match the document.");
        
        log.info("====================================");
        log.info("MANDATORY DEBUG: VERIFICATION FLOW");
        log.info("uploadedFileHash: {}", uploadedFileHash);
        log.info("database lookup result: Found Match");
        log.info("matched certificateId: {}", bestMatch.getId());
        log.info("extracted studentId: {}", uploadedData.getOrDefault("studentId", "N/A"));
        log.info("extracted recipientName: {}", uploadedData.get("recipientName"));
        log.info("extracted documentType: {}", uploadedData.get("documentType"));
        log.info("blockchain lookup key: {}", bestMatch.getCertificateKey());
        log.info("blockchain contract address: {}", blockchain.getContractAddress());
        log.info("blockchain lookup result: {}", blockchainHash);
        log.info("final verificationStatus: {}", response.get("verificationStatus"));
        log.info("====================================");

        return response;
    }

    // AUTHENTIC
    response.put("verified", true);
    response.put("registered", true);
    response.put("tampered", false);
    response.put("verificationStatus", "AUTHENTIC");
    response.put("message", "Document verified successfully. The uploaded document matches the registered record and blockchain hash.");
    response.put("documentType", bestMatch.getDocumentType());
    response.put("organization", bestMatch.getOrganization());
    response.put("certificateId", bestMatch.getId());
    response.put("certificateKey", bestMatch.getCertificateKey());
    response.put("studentName", bestMatch.getStudent().getName());
    response.put("studentId", bestMatch.getStudent().getStudentId());
    
    // Extracted details are the registered details
    response.put("registeredData", bestMatch.getExtractedData());
    response.put("uploadedData", uploadedData);
    response.put("extractedData", bestMatch.getExtractedData()); // for backwards compatibility in UI
    
    response.put("hashVerification", hashVerification);
    Map<String, Object> blockchainVer = new HashMap<>();
    blockchainVer.put("verified", true);
    blockchainVer.put("transactionHash", bestMatch.getBlockchainTx());
    blockchainVer.put("blockchainHash", blockchainHash);
    response.put("blockchainVerification", blockchainVer);

    log.info("====================================");
    log.info("MANDATORY DEBUG: VERIFICATION FLOW");
    log.info("uploadedFileHash: {}", uploadedFileHash);
    log.info("database lookup result: Found Match");
    log.info("matched certificateId: {}", bestMatch.getId());
    log.info("extracted studentId: {}", uploadedData.getOrDefault("studentId", "N/A"));
    log.info("extracted recipientName: {}", uploadedData.get("recipientName"));
    log.info("extracted documentType: {}", uploadedData.get("documentType"));
    log.info("blockchain lookup key: {}", bestMatch.getCertificateKey());
    log.info("blockchain contract address: {}", blockchain.getContractAddress());
    log.info("blockchain lookup result: {}", blockchainHash);
    log.info("final verificationStatus: {}", response.get("verificationStatus"));
    log.info("====================================");

    return response;
}

private String normalizeForMatch(String s) {
    if (s == null) return null;
    return s.replaceAll("\\s+", "").toLowerCase();
}

private Certificate findMatchingCertificate(Map<String, String> uploadedData, List<Certificate> allCerts) {
    // 1. Exact document/certificate ID if one exists.
    String uCertId = normalizeForMatch(uploadedData.get("certificateId"));
    if (uCertId == null) uCertId = normalizeForMatch(uploadedData.get("credentialId"));
    if (uCertId == null) uCertId = normalizeForMatch(uploadedData.get("candidateId"));
    String uRollNo = normalizeForMatch(uploadedData.get("rollNo") != null ? uploadedData.get("rollNo") : uploadedData.get("rollNumber"));
    String uRegNo = normalizeForMatch(uploadedData.get("registrationNo") != null ? uploadedData.get("registrationNo") : uploadedData.get("registrationNumber"));
    
    if (uCertId != null && !uCertId.isEmpty() && uCertId.length() > 2) {
        for (Certificate c : allCerts) {
            Map<String, String> reg = c.getExtractedData();
            if (reg != null) {
                String rCertId = normalizeForMatch(reg.get("certificateId"));
                String rCredId = normalizeForMatch(reg.get("credentialId"));
                String rCandId = normalizeForMatch(reg.get("candidateId"));
                if (uCertId.equals(rCertId) || uCertId.equals(rCredId) || uCertId.equals(rCandId)) {
                    return c; // Strong match
                }
            }
        }
    }
    
    if (uRollNo != null && !uRollNo.isEmpty() && uRollNo.length() > 2) {
        for (Certificate c : allCerts) {
            Map<String, String> reg = c.getExtractedData();
            if (reg != null) {
                String rRollNo1 = normalizeForMatch(reg.get("rollNo"));
                String rRollNo2 = normalizeForMatch(reg.get("rollNumber"));
                if (uRollNo.equals(rRollNo1) || uRollNo.equals(rRollNo2)) {
                    return c; // Strong match
                }
            }
        }
    }

    if (uRegNo != null && !uRegNo.isEmpty() && uRegNo.length() > 2) {
        for (Certificate c : allCerts) {
            Map<String, String> reg = c.getExtractedData();
            if (reg != null) {
                String rRegNo1 = normalizeForMatch(reg.get("registrationNo"));
                String rRegNo2 = normalizeForMatch(reg.get("registrationNumber"));
                if (uRegNo.equals(rRegNo1) || uRegNo.equals(rRegNo2)) {
                    return c; // Strong match
                }
            }
        }
    }

    // 2. Document type + strong identifying fields (ONLY if they are highly specific)
    String uDocType = normalizeForMatch(uploadedData.get("documentType"));
    String uName = normalizeForMatch(uploadedData.get("recipientName") != null ? uploadedData.get("recipientName") : uploadedData.get("studentName"));
    if (uName == null) uName = normalizeForMatch(uploadedData.get("name"));
    
    String uOrg = normalizeForMatch(uploadedData.get("organization"));
    String uCourse = normalizeForMatch(uploadedData.get("courseName"));
    String uEmail = normalizeForMatch(uploadedData.get("email"));
    String uPhone = normalizeForMatch(uploadedData.get("phone"));
    String uDate = normalizeForMatch(uploadedData.get("issueDate"));
    
    for (Certificate c : allCerts) {
        Map<String, String> reg = c.getExtractedData();
        if (reg == null) continue;
        
        String rDocType = normalizeForMatch(c.getDocumentType() != null ? c.getDocumentType() : reg.get("documentType"));
        
        if (uDocType != null && uDocType.equals(rDocType)) {
            // For Resumes: Must match Name AND (Email OR Phone)
            if ("resume".equals(rDocType) || "cv".equals(rDocType)) {
                String rName = normalizeForMatch(reg.get("name"));
                String rEmail = normalizeForMatch(reg.get("email"));
                String rPhone = normalizeForMatch(reg.get("phone"));
                
                if (uName != null && uName.equals(rName)) {
                    if (uEmail != null && rEmail != null && uEmail.equals(rEmail)) return c;
                    if (uPhone != null && rPhone != null && uPhone.equals(rPhone)) return c;
                }
            }
            
            // For Marksheets: Must match Name AND (Board/Exam) AND Year/Date
            else if (rDocType != null && (rDocType.contains("marksheet") || rDocType.contains("transcript"))) {
                String rName = normalizeForMatch(reg.get("studentName") != null ? reg.get("studentName") : reg.get("recipientName"));
                if (uName != null && rName != null && uName.equals(rName)) {
                    String rDate = normalizeForMatch(reg.get("issueDate"));
                    if (uDate != null && rDate != null && uDate.equals(rDate)) {
                        return c; // Name + Date is strong enough for a marksheet without roll number
                    }
                }
            }
            
            // For Course/Internship: Must match Name AND Org AND Date
            else {
                if (uName != null) {
                    String rName = normalizeForMatch(reg.get("recipientName") != null ? reg.get("recipientName") : reg.get("studentName"));
                    if (uName.equals(rName)) {
                        String rOrg = normalizeForMatch(reg.get("organization"));
                        String rDate = normalizeForMatch(reg.get("issueDate"));
                        
                        if (uOrg != null && uOrg.equals(rOrg) && uDate != null && uDate.equals(rDate)) {
                            return c; // Name + Org + Date is strong enough
                        }
                    }
                }
            }
        }
    }

    return null; // No reliable match found
}

    public void validateDocumentData(Map<String, String> data) throws VerificationException {
        if (data == null || data.isEmpty()) {
            throw new VerificationException("INVALID_DOCUMENT", "We could not extract the required certificate information. Please upload a clear original document.", null);
        }

        String docType = data.getOrDefault("documentType", "INVALID_NON_DOCUMENT");
        if ("INVALID_NON_DOCUMENT".equalsIgnoreCase(docType) || "OTHER_DOCUMENT".equalsIgnoreCase(docType) || "OTHER".equalsIgnoreCase(docType)) {
            throw new VerificationException(
                "INVALID_DOCUMENT_TYPE",
                "Invalid document type. Screenshots, random photos, and non-educational documents are strictly rejected. Only official Degree, Internship, Course, School, Intermediate certificates or Resumes are accepted.",
                null
            );
        }
    }

    public void revokeCertificate(Long id) throws VerificationException {
        Certificate cert = certRepo.findById(id).orElseThrow(() -> new VerificationException("Not Found", "Certificate not found", null));
        cert.setStatus(com.verification.certificateVerification.model.CertificateStatus.REVOKED);
        certRepo.save(cert);
    }
}
