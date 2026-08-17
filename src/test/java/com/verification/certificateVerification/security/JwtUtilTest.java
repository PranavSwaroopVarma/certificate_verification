package com.verification.certificateVerification.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class JwtUtilTest {

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        // Inject the @Value property manually for the unit test
        ReflectionTestUtils.setField(jwtUtil, "SECRET_KEY", "testsecret123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890");
    }

    @Test
    void testGenerateAndValidateToken() {
        String token = jwtUtil.generateToken("admin");
        
        assertTrue(jwtUtil.validateToken(token), "Token should be valid immediately after generation");
        assertEquals("admin", jwtUtil.extractUsername(token), "Extracted username should match");
    }

    @Test
    void testValidateToken_InvalidToken() {
        assertFalse(jwtUtil.validateToken("invalid.token.string"), "Invalid token should fail validation");
    }

    @Test
    void testValidateToken_TamperedToken() {
        String token = jwtUtil.generateToken("admin");
        String tamperedToken = token.substring(0, token.length() - 5) + "abcde";
        assertFalse(jwtUtil.validateToken(tamperedToken), "Tampered signature should fail validation");
    }
}
