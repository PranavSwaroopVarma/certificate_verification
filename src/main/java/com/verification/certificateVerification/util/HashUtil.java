package com.verification.certificateVerification.util;

import java.security.MessageDigest;

public class HashUtil {

    public static String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(input.getBytes("UTF-8"));

            StringBuilder sb = new StringBuilder();
            for (byte b : encoded) sb.append(String.format("%02x", b));
            return sb.toString();

        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public static String sha256(byte[] input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(input);
            StringBuilder sb = new StringBuilder();
            for (byte b : encoded) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
    public static String hashCertificateData(String certificateKey, java.util.Map<String, String> data) {
        StringBuilder dataToHash = new StringBuilder(certificateKey);
        if (data != null) {
            // Sort keys to ensure deterministic hashing
            java.util.List<String> keys = new java.util.ArrayList<>(data.keySet());
            java.util.Collections.sort(keys);
            for (String key : keys) {
                dataToHash.append("|").append(key).append(":").append(data.get(key));
            }
        }
        return sha256(dataToHash.toString());
    }
}
