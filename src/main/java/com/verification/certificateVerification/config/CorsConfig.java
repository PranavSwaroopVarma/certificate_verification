package com.verification.certificateVerification.config;

// CORS is now configured in SecurityConfig via CorsConfigurationSource bean.
// This class is intentionally empty to avoid conflicts.

import org.springframework.context.annotation.Configuration;

@Configuration
public class CorsConfig {
    // CORS configuration moved to SecurityConfig.corsConfigurationSource()
}
