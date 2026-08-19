package com.verification.certificateVerification.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.util.Map;
import java.util.HashMap;

@Entity
public class Certificate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String certificateName;

    private String hash;            // SHA-256 hash
    private String blockchainTx;    // TX Hash stored on blockchain

    private Instant issuedAt;

    private String originalFileHash; // SHA-256 of exact uploaded file bytes
    private String canonicalDataHash; // SHA-256 of extracted dynamic data

    private String pdfUrl;  
    
    private String certificateKey;   // UNIQUE

    private String qrCodeUrl;

    @Enumerated(EnumType.STRING)
    private CertificateStatus status = CertificateStatus.REGISTERED;

    private String documentType;

    private String organization;

    @ElementCollection(fetch = jakarta.persistence.FetchType.EAGER)
    @CollectionTable(name = "certificate_extracted_data", joinColumns = @JoinColumn(name = "certificate_id"))
    @MapKeyColumn(name = "field_key")
    @Column(name = "field_value", columnDefinition = "TEXT")
    private Map<String, String> extractedData = new HashMap<>();

    @ManyToOne
    @JoinColumn(name = "institution_id")
    private Institution institution;

    @ManyToOne
    @JoinColumn(name = "student_id")
    private Student student;

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCertificateName() { return certificateName; }
    public void setCertificateName(String certificateName) { this.certificateName = certificateName; }

    public String getHash() { return hash; }
    public void setHash(String hash) { this.hash = hash; }

    public String getBlockchainTx() { return blockchainTx; }
    public void setBlockchainTx(String blockchainTx) { this.blockchainTx = blockchainTx; }

    public Instant getIssuedAt() { return issuedAt; }
    public void setIssuedAt(Instant issuedAt) { this.issuedAt = issuedAt; }

    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }

    // Getter & Setter for pdfUrl
    public String getPdfUrl() { return pdfUrl; }
    public void setPdfUrl(String pdfUrl) { this.pdfUrl = pdfUrl; }

    public String getCertificateKey() { return certificateKey; }
    public void setCertificateKey(String certificateKey) { this.certificateKey = certificateKey;}

    public String getQrCodeUrl() { return qrCodeUrl; }
    public void setQrCodeUrl(String qrCodeUrl) { this.qrCodeUrl = qrCodeUrl; }

    public CertificateStatus getStatus() { return status; }
    public void setStatus(CertificateStatus status) { this.status = status; }

    public Map<String, String> getExtractedData() { return extractedData; }
    public void setExtractedData(Map<String, String> extractedData) { this.extractedData = extractedData; }

    public Institution getInstitution() { return institution; }
    public void setInstitution(Institution institution) { this.institution = institution; }

    public String getDocumentType() { return documentType; }
    public void setDocumentType(String documentType) { this.documentType = documentType; }

    public String getOrganization() { return organization; }
    public void setOrganization(String organization) { this.organization = organization; }

    public String getOriginalFileHash() { return originalFileHash; }
    public void setOriginalFileHash(String originalFileHash) { this.originalFileHash = originalFileHash; }

    public String getCanonicalDataHash() { return canonicalDataHash; }
    public void setCanonicalDataHash(String canonicalDataHash) { this.canonicalDataHash = canonicalDataHash; }
}
