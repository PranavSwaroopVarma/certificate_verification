package com.verification.certificateVerification.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Map;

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
        return ocrExtractionService.extractDynamicFields(file);
    }

    public Certificate registerCertificate(String studentId, Map<String, String> extractedData, MultipartFile file) throws Exception {
        // Step 1: Validate student
        Student student = studentRepo.findByStudentId(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // Step 2: Create empty certificate
        Certificate temp = new Certificate();
        temp.setStudent(student);
        temp.setExtractedData(extractedData);
        certRepo.save(temp);

        Long certificateId = temp.getId();
        String certificateName = file != null ? file.getOriginalFilename() : "Certificate";
        String certificateKey = studentId + "-" + certificateId;

        // Step 4: Generate canonical hash
        String hash = HashUtil.hashCertificateData(certificateKey, extractedData);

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
        
        // Example QR Code URL (Will be implemented later if needed)
        temp.setQrCodeUrl("http://localhost:3000/verify/" + studentId + "/" + certificateId);

        return certRepo.save(temp);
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
        log.warn("Verification Failed - Blockchain hash not found or empty for key {}", certKey);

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
            "The certificate was not registered on the blockchain ledger.",
            cert
        );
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


}
