package com.verification.certificateVerification.util;

import com.verification.certificateVerification.model.Certificate;

public class VerificationException extends RuntimeException {
    private final String errorCode;
    private final Certificate certificate;

    public VerificationException(String errorCode, String message, Certificate certificate) {
        super(message);
        this.errorCode = errorCode;
        this.certificate = certificate;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public Certificate getCertificate() {
        return certificate;
    }
}
