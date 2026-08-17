package com.verification.certificateVerification.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class VerificationRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long certificateId;
    
    private String certificateKey;

    private Instant timestamp;

    private String result; // VERIFIED, INVALID, TAMPERED, NOT_FOUND

    private String verificationMethod; // UPLOAD, QR_CODE, MANUAL_ID

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getCertificateId() { return certificateId; }
    public void setCertificateId(Long certificateId) { this.certificateId = certificateId; }

    public String getCertificateKey() { return certificateKey; }
    public void setCertificateKey(String certificateKey) { this.certificateKey = certificateKey; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    public String getResult() { return result; }
    public void setResult(String result) { this.result = result; }

    public String getVerificationMethod() { return verificationMethod; }
    public void setVerificationMethod(String verificationMethod) { this.verificationMethod = verificationMethod; }
}
