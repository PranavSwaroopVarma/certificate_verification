package com.verification.certificateVerification.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;

import com.verification.certificateVerification.model.Certificate;
import com.verification.certificateVerification.model.Student;
import com.verification.certificateVerification.repository.CertificateRepository;
import com.verification.certificateVerification.repository.StudentRepository;
import com.verification.certificateVerification.util.HashUtil;

@SpringBootTest
@ActiveProfiles("test")
class CertificateServiceTest {

    @Autowired
    private CertificateService certificateService;

    @Autowired
    private StudentRepository studentRepo;

    @Autowired
    private CertificateRepository certRepo;

    @MockBean
    private BlockchainService blockchainService;

    @MockBean
    private EmailService emailService;

    @Test
    void testRegisterAndVerifyCertificate() throws Exception {
        // Prepare database
        Student student = new Student();
        student.setStudentId("STU-TEST-1");
        student.setName("Test User");
        student.setEmail("testuser@example.com");
        student.setCourseName("B.Tech Blockchain");
        student.setDegreeType("Bachelor's");
        student.setAcademicYear("2023-2027");
        student.setDateOfBirth("2000-01-01");
        student = studentRepo.save(student);

        // Mock blockchain behavior (tx hash returned)
        when(blockchainService.storeHash(anyString(), anyString())).thenReturn("0xmockedtxhash123");

        // Input data
        Map<String, String> fields = new HashMap<>();
        fields.put("documentType", "CERTIFICATE");
        fields.put("certificateTitle", "Degree");
        fields.put("organization", "Test University");
        fields.put("studentName", "John Doe");
        fields.put("Course", "Blockchain");
        fields.put("Grade", "A+");

        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", "dummy pdf content".getBytes());

        // Register
        Certificate savedCert = certificateService.registerCertificate("STU-TEST-1", fields, file);

        assertNotNull(savedCert.getId());
        String certKey = savedCert.getCertificateKey();
        assertNotNull(certKey);

        // Calculate expected hash to mock getHash
        String expectedHash = savedCert.getHash();

        // Mock verification on blockchain
        when(blockchainService.getHash(certKey)).thenReturn(expectedHash);

        // Genuine Verification
        Certificate verifyResponse = certificateService.verifyAndGetCertificate("STU-TEST-1", savedCert.getId());
        assertEquals("0xmockedtxhash123", verifyResponse.getBlockchainTx());

        // Fake Verification (Unknown ID)
        com.verification.certificateVerification.util.VerificationException fakeException = assertThrows(com.verification.certificateVerification.util.VerificationException.class, () -> {
            certificateService.verifyAndGetCertificate("STU-TEST-1", 999999L);
        });
        assertEquals("Certificate Not Found", fakeException.getErrorCode());

        // Tamper Verification (Wrong Student)
        Exception tamperException = assertThrows(com.verification.certificateVerification.util.VerificationException.class, () -> {
            certificateService.verifyAndGetCertificate("WRONG-ID", savedCert.getId());
        });
        assertEquals("Student ID Mismatch", ((com.verification.certificateVerification.util.VerificationException) tamperException).getErrorCode());

        // Hash Mismatch (Blockchain data altered)
        when(blockchainService.getHash(certKey)).thenReturn("0xtamperedhash");
        Exception mismatchException = assertThrows(com.verification.certificateVerification.util.VerificationException.class, () -> {
            certificateService.verifyAndGetCertificate("STU-TEST-1", savedCert.getId());
        });
        assertEquals("Blockchain Verification Failed", ((com.verification.certificateVerification.util.VerificationException) mismatchException).getErrorCode());
    }

    @Test
    void testRegister_InvalidDocument() {
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", "dummy".getBytes());
        Exception exception = assertThrows(com.verification.certificateVerification.util.VerificationException.class, () -> {
            certificateService.registerCertificate("UNKNOWN", new HashMap<>(), file);
        });
        assertEquals("We could not extract the required certificate information. Please upload a clear original document.", exception.getMessage());
    }
}
