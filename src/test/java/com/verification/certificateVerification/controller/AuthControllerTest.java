package com.verification.certificateVerification.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.verification.certificateVerification.model.Student;
import com.verification.certificateVerification.model.User;
import com.verification.certificateVerification.repository.StudentRepository;
import com.verification.certificateVerification.repository.UserRepository;
import com.verification.certificateVerification.service.BlockchainService;
import java.util.Map;
import java.util.HashMap;
import java.util.Set;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private BlockchainService blockchainService; // Prevent startup errors

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        studentRepository.deleteAll();
    }

    @Test
    void testAdminSignup() throws Exception {
        Map<String, String> request = new HashMap<>();
        request.put("username", "admin1");
        request.put("email", "admin1@test.com");
        request.put("password", "password123");

        mockMvc.perform(post("/api/auth/admin/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.roles").value("ROLE_ADMIN"));
    }

    @Test
    void testStudentSignupAndLogin() throws Exception {
        // Create student record first (simulate admin adding student)
        Student student = new Student();
        student.setStudentId("STU-LOGIN-1");
        student.setName("Login Test");
        student.setEmail("student@test.com");
        student.setCourseName("B.Tech Blockchain");
        student.setDegreeType("Bachelor's");
        student.setAcademicYear("2023-2027");
        student.setDateOfBirth("2000-01-01");
        studentRepository.save(student);

        // Signup student
        Map<String, String> signupReq = new HashMap<>();
        signupReq.put("username", "student1");
        signupReq.put("email", "student@test.com");
        signupReq.put("password", "password123");

        mockMvc.perform(post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(signupReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists());

        // Login student
        Map<String, String> loginReq = new HashMap<>();
        loginReq.put("input", "student1");
        loginReq.put("password", "password123");

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.studentId").value("STU-LOGIN-1"));
    }

    @Test
    void testLogin_InvalidCredentials() throws Exception {
        User user = new User("wronguser", "wrong@test.com", passwordEncoder.encode("correctpass"));
        userRepository.save(user);

        Map<String, String> loginReq = new HashMap<>();
        loginReq.put("input", "wronguser");
        loginReq.put("password", "wrongpass");

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(loginReq)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").exists());
    }
}
