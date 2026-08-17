package com.verification.certificateVerification.repository;

import com.verification.certificateVerification.model.VerificationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VerificationRecordRepository extends JpaRepository<VerificationRecord, Long> {
    List<VerificationRecord> findByCertificateIdOrderByTimestampDesc(Long certificateId);
    List<VerificationRecord> findByCertificateKeyOrderByTimestampDesc(String certificateKey);
}
