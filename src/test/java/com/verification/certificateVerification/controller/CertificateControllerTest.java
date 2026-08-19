package com.verification.certificateVerification.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.verification.certificateVerification.model.Certificate;
import com.verification.certificateVerification.model.Student;
import com.verification.certificateVerification.model.User;
import com.verification.certificateVerification.repository.CertificateRepository;
import com.verification.certificateVerification.repository.StudentRepository;
import com.verification.certificateVerification.repository.UserRepository;
import com.verification.certificateVerification.security.JwtUtil;
import com.verification.certificateVerification.service.BlockchainService;
import com.verification.certificateVerification.service.EmailService;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CertificateControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private StudentRepository studentRepo;

    @Autowired
    private CertificateRepository certRepo;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private BlockchainService blockchainService;

    @MockBean
    private EmailService emailService;

    private String adminToken;

    @BeforeEach
    void setUp() {
        certRepo.deleteAll();
        studentRepo.deleteAll();
        userRepository.deleteAll();

        // Create Admin user and get token
        User admin = new User("admin", "admin@test.com", passwordEncoder.encode("password123"));
        admin.setRoles(Set.of("ROLE_ADMIN"));
        userRepository.save(admin);
        adminToken = jwtUtil.generateToken("admin");
    }

    @Test
    void testExtract_Unauthorized() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "test.txt", "text/plain", "dummy".getBytes());
        
        mockMvc.perform(multipart("/api/certificates/extract")
                .file(file))
                .andExpect(status().isForbidden()); // JWT required
    }

    @Test
    void testExtract_ValidAdmin() throws Exception {
        String pdfContent = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n4 0 obj\n<< /Length 80 >>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(Certificate of Completion) Tj\n0 -30 Td\n(Test University) Tj\n0 -30 Td\n(Name: John Doe) Tj\n0 -30 Td\n(Course: Blockchain Tech) Tj\n0 -30 Td\n(ID: 999) Tj\nET\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000236 00000 n \n0000000345 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n455\n%%EOF";
        MockMultipartFile file = new MockMultipartFile("file", "test.pdf", "application/pdf", pdfContent.getBytes());

        mockMvc.perform(multipart("/api/certificates/extract")
                .file(file)
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").exists());
    }

    @Test
    void testVerify_PublicAccess() throws Exception {
        // Create student and cert
        Student student = new Student();
        student.setStudentId("STU-VERIFY");
        student.setName("Verify Test");
        student.setEmail("verify@test.com");
        student.setCourseName("B.Tech Blockchain");
        student.setDegreeType("Bachelor's");
        student.setAcademicYear("2023-2027");
        student.setDateOfBirth("2000-01-01");
        student = studentRepo.save(student);

        Certificate cert = new Certificate();
        cert.setCertificateKey("CERT-VERIFY-1");
        cert.setStudent(student);
        cert.setHash(com.verification.certificateVerification.util.HashUtil.hashCertificateData(cert.getCertificateKey(), cert.getExtractedData()));
        certRepo.save(cert);

        when(blockchainService.getHash(anyString())).thenReturn(cert.getHash());

        Map<String, Object> req = new HashMap<>();
        req.put("studentId", "STU-VERIFY");
        req.put("certificateId", cert.getId());

        mockMvc.perform(post("/api/certificates/verify")
                .contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true));
    }
}
