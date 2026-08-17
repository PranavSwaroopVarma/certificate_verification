package com.verification.certificateVerification.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;

class HashUtilTest {

    @Test
    void testHashCertificateData_DeterministicOrder() throws Exception {
        // Create map with one insertion order
        Map<String, String> map1 = new LinkedHashMap<>();
        map1.put("Student Name", "Alice");
        map1.put("Course", "Blockchain");
        map1.put("Date", "2023");

        // Create map with completely different insertion order
        Map<String, String> map2 = new LinkedHashMap<>();
        map2.put("Course", "Blockchain");
        map2.put("Date", "2023");
        map2.put("Student Name", "Alice");

        String hash1 = HashUtil.hashCertificateData("CERT-001", map1);
        String hash2 = HashUtil.hashCertificateData("CERT-001", map2);

        // Hashes should be identical because HashUtil sorts the keys alphabetically
        assertEquals(hash1, hash2, "Hashes must be identical regardless of map insertion order");
    }

    @Test
    void testHashCertificateData_DifferentData() throws Exception {
        Map<String, String> map1 = new HashMap<>();
        map1.put("Name", "Alice");

        Map<String, String> map2 = new HashMap<>();
        map2.put("Name", "Bob");

        String hash1 = HashUtil.hashCertificateData("CERT-001", map1);
        String hash2 = HashUtil.hashCertificateData("CERT-001", map2);

        assertNotEquals(hash1, hash2, "Different data should produce different hashes");
    }

    @Test
    void testHashCertificateData_DifferentKeys() throws Exception {
        Map<String, String> map1 = new HashMap<>();
        map1.put("Name", "Alice");

        String hash1 = HashUtil.hashCertificateData("CERT-001", map1);
        String hash2 = HashUtil.hashCertificateData("CERT-002", map1);

        assertNotEquals(hash1, hash2, "Different certificate keys must produce different hashes");
    }
}
