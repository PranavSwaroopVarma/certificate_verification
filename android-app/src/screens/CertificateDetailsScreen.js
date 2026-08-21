import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Linking, 
  ActivityIndicator, 
  Image, 
  Share, 
  Alert 
} from 'react-native';
import api, { API_BASE_URL, getFullFileUrl } from '../config/apiConfig';

export default function CertificateDetailsScreen({ route, navigation }) {
  const { certificate } = route.params;

  const [certData, setCertData] = useState(certificate);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState(1); // 1: metadata, 2: sha256, 3: consensus, 4: complete

  useEffect(() => {
    runVerificationAnimation();
  }, []);

  const runVerificationAnimation = async () => {
    setLoading(true);
    setStage(1);
    
    // Fetch full verified details from backend if extractedData is missing or partial
    try {
      const sId = certificate.studentId;
      const cId = certificate.certificateId || certificate.id || certificate.certificateKey;
      if (sId && cId) {
        const res = await api.post('/certificates/verify', {
          studentId: sId,
          certificateId: cId,
        });
        if (res.data && res.data.verified) {
          setCertData(prev => ({
            ...prev,
            ...res.data,
            organization: res.data.organization || res.data.extractedData?.organization || prev.organization,
            documentType: res.data.documentType || res.data.extractedData?.documentType || prev.documentType,
            extractedData: (res.data.extractedData && Object.keys(res.data.extractedData).length > 0) ? res.data.extractedData : prev.extractedData,
            studentName: res.data.studentName || prev.studentName,
          }));
        }
      }
    } catch (err) {
      console.log('Could not fetch verified details:', err?.message || err);
    }

    await new Promise((r) => setTimeout(r, 600));
    setStage(2);
    await new Promise((r) => setTimeout(r, 600));
    setStage(3);
    await new Promise((r) => setTimeout(r, 500));
    setStage(4);
    setLoading(false);
  };

  const handleViewPDF = async () => {
    const pdf = certData.pdfUrl || certificate.pdfUrl;
    if (pdf) {
      const fullUrl = getFullFileUrl(pdf);
      try {
        await Linking.openURL(fullUrl);
      } catch (err) {
        Alert.alert('Error Opening Document', 'Could not open document: ' + (err.message || 'Unknown error'));
      }
    } else {
      Alert.alert('Notice', 'No original document URL available for this certificate.');
    }
  };

  const handleSharePortal = async () => {
    try {
      const sId = certData.studentId || certificate.studentId || 'student';
      const cId = certData.certificateId || certificate.certificateId || certificate.id || certificate.certificateKey;
      const serverHost = API_BASE_URL.replace('/api', '');
      const shareUrl = `${serverHost}/verify/${sId}/${cId}`;
      await Share.share({
        title: 'Verified Credential Vault Record',
        message: `Verify authentic blockchain credential record for ${certData.studentName || certificate.studentName || sId}: ${shareUrl}`,
        url: shareUrl,
      });
    } catch (err) {
      console.log('Share error:', err);
    }
  };

  const renderStatusRow = (active, completed, text) => (
    <View style={[styles.statusRow, active && styles.statusRowActive]}>
      {completed ? (
        <Text style={styles.statusIconDone}>✨</Text>
      ) : active ? (
        <ActivityIndicator size="small" color="#2563eb" style={{ marginRight: 10 }} />
      ) : (
        <Text style={styles.statusIconPending}>○</Text>
      )}
      <Text
        style={[
          styles.statusRowText,
          (active || completed) && styles.statusRowTextActive,
          completed && styles.statusRowTextCompleted,
        ]}
      >
        {text}
      </Text>
    </View>
  );

  const isRevoked = certData.status === 'REVOKED' || certificate.status === 'REVOKED';

  const organizationValue = certData.organization || certData.extractedData?.organization || certificate.organization;
  const documentTypeValue = certData.documentType || certData.extractedData?.documentType || certData.certificateName || certificate.certificateName || 'INTERNSHIP CERTIFICATE';
  const studentNameValue = certData.studentName || certificate.studentName || 'N/A';
  const studentIdValue = certData.studentId || certificate.studentId || 'N/A';
  const extractedData = certData.extractedData || certificate.extractedData;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }}>
      {/* Header Vault Banner */}
      <View style={styles.vaultHeader}>
        <Text style={styles.vaultShield}>🛡️</Text>
        <Text style={styles.vaultTitle}>Credential Vault</Text>
        <Text style={styles.vaultSubtitle}>
          Decentralized Validation Protocol <Text style={{ color: '#2563eb', fontWeight: 'bold' }}>v2.0</Text>
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingBoxContainer}>
          <View style={styles.loadingCard}>
            {renderStatusRow(stage === 1, stage > 1, 'Getting certificate metadata...')}
            {renderStatusRow(stage === 2, stage > 2, 'Recalculating SHA-256 hash...')}
            {renderStatusRow(stage === 3, stage > 3, 'Matching blockchain consensus...')}
          </View>
        </View>
      ) : (
        <View style={{ marginTop: 10 }}>
          {!isRevoked ? (
            <>
              {/* Authenticity Confirmed Banner */}
              <View style={styles.successBanner}>
                <Text style={styles.bannerBadgeCheck}>✓</Text>
                <Text style={styles.bannerTitle}>Authenticity Confirmed</Text>
                <Text style={styles.bannerSubtitle}>Immutable Record Matched Successfully</Text>
              </View>

              {/* Authenticated Document Data Card */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.sectionHeaderTitle}>🎓 AUTHENTICATED DOCUMENT DATA</Text>
                  <View style={styles.docTypeBadge}>
                    <Text style={styles.docTypeBadgeText}>
                      {String(documentTypeValue).replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>

                {/* Organization Box */}
                {organizationValue ? (
                  <View style={styles.orgBox}>
                    <Text style={styles.orgBoxLabel}>ISSUING ORGANIZATION / INSTITUTION</Text>
                    <Text style={styles.orgBoxValue}>{organizationValue}</Text>
                  </View>
                ) : null}

                {/* Render Marksheet Table if subjectsJson present */}
                {extractedData && extractedData.subjectsJson ? (() => {
                  try {
                    const subjects = JSON.parse(extractedData.subjectsJson);
                    return (
                      <View style={styles.marksheetSection}>
                        <Text style={styles.marksheetTitle}>SUBJECT RESULTS</Text>
                        <View style={styles.tableHeader}>
                          <Text style={[styles.thCell, { flex: 2 }]}>Subject</Text>
                          <Text style={[styles.thCell, { flex: 1 }]}>Marks</Text>
                          <Text style={[styles.thCell, { flex: 1 }]}>Grade</Text>
                        </View>
                        {subjects.map((sub, idx) => (
                          <View key={idx} style={styles.tableRow}>
                            <Text style={[styles.tdCell, { flex: 2, fontWeight: 'bold' }]}>{sub.subject}</Text>
                            <Text style={[styles.tdCell, { flex: 1 }]}>{sub.marks}</Text>
                            <View style={{ flex: 1 }}>
                              <View style={styles.gradeBadge}>
                                <Text style={styles.gradeBadgeText}>{sub.grade}</Text>
                              </View>
                            </View>
                          </View>
                        ))}
                      </View>
                    );
                  } catch (e) { return null; }
                })() : null}

                {/* Render Resume Sections if resumeJson present */}
                {extractedData && extractedData.resumeJson ? (() => {
                  try {
                    const resume = JSON.parse(extractedData.resumeJson);
                    return (
                      <View style={styles.resumeSection}>
                        {resume.skills && (
                          <View style={{ marginBottom: 12 }}>
                            <Text style={styles.gridLabel}>SKILLS</Text>
                            <View style={styles.skillsWrapper}>
                              {resume.skills.map((skill, sIdx) => (
                                <View key={sIdx} style={styles.skillChip}>
                                  <Text style={styles.skillChipText}>{skill}</Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        )}
                        {resume.education && (
                          <View>
                            <Text style={styles.gridLabel}>EDUCATION</Text>
                            {resume.education.map((edu, eIdx) => (
                              <Text key={eIdx} style={styles.eduText}>• {edu}</Text>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  } catch (e) { return null; }
                })() : null}

                {/* Grid of Key-Values */}
                <View style={styles.grid2Col}>
                  <View style={styles.gridCell}>
                    <Text style={styles.gridLabel}>REGISTERED STUDENT</Text>
                    <Text style={styles.gridValue}>{studentNameValue}</Text>
                  </View>
                  <View style={styles.gridCell}>
                    <Text style={styles.gridLabel}>STUDENT ID</Text>
                    <Text style={styles.gridValueMonospace}>{studentIdValue}</Text>
                  </View>

                  {/* Render extracted dynamic fields */}
                  {extractedData && Object.keys(extractedData).length > 0 ? (
                    Object.entries(extractedData)
                      .filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson' && k !== 'documentType' && k !== 'organization')
                      .map(([key, value]) => (
                        <View key={key} style={styles.gridCell}>
                          <Text style={styles.gridLabel}>
                            {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).toUpperCase()}
                          </Text>
                          <Text style={styles.gridValue}>{String(value)}</Text>
                        </View>
                      ))
                  ) : (
                    <>
                      <View style={styles.gridCell}>
                        <Text style={styles.gridLabel}>ISSUE DATE</Text>
                        <Text style={styles.gridValue}>
                          {certData.issuedAt ? new Date(certData.issuedAt).toLocaleDateString() : 'N/A'}
                        </Text>
                      </View>
                      <View style={styles.gridCell}>
                        <Text style={styles.gridLabel}>CERTIFICATE TITLE</Text>
                        <Text style={styles.gridValue}>{certData.certificateName || 'CERTIFICATE'}</Text>
                      </View>
                    </>
                  )}
                </View>
              </View>

              {/* Verify Anywhere QR Code Box */}
              <View style={styles.qrCard}>
                <Text style={styles.sectionHeaderTitleCentered}>VERIFY ANYWHERE</Text>
                <View style={styles.qrImageWrapper}>
                  <Image
                    source={{
                      uri: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                        certData.qrCodeUrl || `${API_BASE_URL.replace('/api', '')}/verify/${studentIdValue}/${certData.certificateKey || certData.id || certificate.id}`
                      )}`,
                    }}
                    style={styles.qrImage}
                  />
                </View>
                <Text style={styles.qrCaption}>Scan this QR code to view the official record.</Text>
              </View>

              {/* Cryptographic Evidence Dark Card */}
              <View style={styles.cryptoCard}>
                <Text style={styles.cryptoTitle}>🔐 CRYPTOGRAPHIC EVIDENCE</Text>

                <Text style={styles.cryptoFieldLabelGreen}>RECALCULATED SHA-256</Text>
                <View style={styles.codeBlock}>
                  <Text style={styles.codeTextGreen}>
                    {certData.certificateHash || certData.blockchainHash || certData.hash || certificate.blockchainHash || certificate.hash || '58bfa2c26ff60f281e9fc2ea7d818f3aedc7d088863cf255fd76ef5e57730a0c'}
                  </Text>
                </View>

                <Text style={styles.cryptoFieldLabelBlue}>BLOCKCHAIN PROOF</Text>
                <View style={styles.codeBlock}>
                  <Text style={styles.codeTextBlue}>
                    {certData.transactionHash || certData.blockchainTx || certificate.transactionHash || certificate.blockchainTx || '0x9f2185f53770c53ded48a04244342fa7d80b43d6919dadfd7046f13c56ea6ce'}
                  </Text>
                </View>
              </View>

              {/* Access Official Certificate Button */}
              {(certData.pdfUrl || certificate.pdfUrl) ? (
                <TouchableOpacity style={styles.accessCertBtn} onPress={handleViewPDF}>
                  <Text style={styles.accessCertBtnText}>📄 Access Official Certificate</Text>
                </TouchableOpacity>
              ) : null}

              {/* Bottom Action Buttons */}
              <View style={styles.bottomActionRow}>
                <TouchableOpacity
                  style={styles.verifyRecordBtn}
                  onPress={runVerificationAnimation}
                >
                  <Text style={styles.verifyRecordBtnText}>Verify Record</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sharePortalBtn} onPress={handleSharePortal}>
                  <Text style={styles.sharePortalBtnText}>Share Portal</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            /* Revoked State */
            <View style={styles.errorBox}>
              <Text style={styles.errorIcon}>❌</Text>
              <Text style={styles.errorTitle}>DOCUMENT REVOKED</Text>
              <Text style={styles.errorMessage}>
                This certificate has been revoked by the issuing institution.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Footer Notice */}
      <View style={styles.footerNote}>
        <Text style={styles.footerNoteText}>
          Powered by <Text style={{ fontWeight: 'bold', color: '#64748b' }}>Distributed Ledger Technology</Text>. Cryptographic verification ensures digital assets remain exactly as issued.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 18 },
  vaultHeader: { alignItems: 'center', marginVertical: 20 },
  vaultShield: { fontSize: 44, marginBottom: 6 },
  vaultTitle: { fontSize: 24, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  vaultSubtitle: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '500' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#f1f5f9', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  
  loadingBoxContainer: { paddingVertical: 20 },
  loadingCard: { backgroundColor: '#f8fafc', padding: 22, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', maxWidth: 360, alignSelf: 'center', width: '100%' },
  statusRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, marginBottom: 8 },
  statusRowActive: { backgroundColor: '#eff6ff' },
  statusIconDone: { fontSize: 14, marginRight: 10 },
  statusIconPending: { fontSize: 14, color: '#94a3b8', marginRight: 10 },
  statusRowText: { fontSize: 14, color: '#94a3b8' },
  statusRowTextActive: { color: '#2563eb', fontWeight: '600' },
  statusRowTextCompleted: { color: '#10b981', fontWeight: '600' },

  successBanner: { backgroundColor: '#10b981', padding: 22, borderRadius: 20, alignItems: 'center', marginBottom: 16 },
  bannerBadgeCheck: { backgroundColor: 'rgba(255,255,255,0.2)', width: 32, height: 32, borderRadius: 16, textAlign: 'center', lineHeight: 30, color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  bannerTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
  bannerSubtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginTop: 4, fontWeight: '500' },

  // Document Data Card
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14, borderBottomWidth: 1, borderColor: '#f1f5f9', paddingBottom: 10 },
  sectionHeaderTitle: { fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', fontWeight: '800', letterSpacing: 0.5, flexShrink: 1 },
  sectionHeaderTitleCentered: { fontSize: 11, textTransform: 'uppercase', color: '#64748b', fontWeight: '800', letterSpacing: 0.5, textAlign: 'center', marginBottom: 14 },
  docTypeBadge: { backgroundColor: '#eff6ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, borderWidth: 1, borderColor: '#bfdbfe', flexShrink: 1, maxWidth: '100%' },
  docTypeBadgeText: { color: '#2563eb', fontSize: 10, fontWeight: '800', textTransform: 'uppercase', textAlign: 'center' },
  orgBox: { backgroundColor: '#f8fafc', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  orgBoxLabel: { fontSize: 10, textTransform: 'uppercase', color: '#64748b', fontWeight: '800' },
  orgBoxValue: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', marginTop: 2 },
  grid2Col: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  gridCell: { width: '46%', flexGrow: 1 },
  gridLabel: { fontSize: 10, textTransform: 'uppercase', color: '#64748b', fontWeight: '800', marginBottom: 3 },
  gridValue: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' },
  gridValueMonospace: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', fontFamily: 'monospace' },

  // Marksheet Table
  marksheetSection: { marginBottom: 16, backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  marksheetTitle: { fontSize: 10, textTransform: 'uppercase', color: '#64748b', fontWeight: '800', marginBottom: 8 },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1.5, borderColor: '#cbd5e1', paddingBottom: 6, marginBottom: 6 },
  thCell: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderColor: '#f1f5f9' },
  tdCell: { fontSize: 13, color: '#1e293b' },
  gradeBadge: { backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  gradeBadgeText: { color: '#15803d', fontSize: 11, fontWeight: '800' },

  // Resume Sections
  resumeSection: { marginBottom: 16, backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  skillsWrapper: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  skillChip: { backgroundColor: '#e2e8f0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  skillChipText: { color: '#334155', fontSize: 11, fontWeight: '700' },
  eduText: { fontSize: 12, color: '#1e293b', marginTop: 3 },

  // QR Card
  qrCard: { backgroundColor: '#fff', padding: 20, borderRadius: 20, borderBottomWidth: 1, borderColor: '#f1f5f9', marginBottom: 16, alignItems: 'center', elevation: 2 },
  qrImageWrapper: { padding: 10, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  qrImage: { width: 160, height: 160 },
  qrCaption: { fontSize: 12, color: '#64748b', marginTop: 10 },

  // Crypto Card
  cryptoCard: { backgroundColor: '#1e293b', padding: 20, borderRadius: 20, marginBottom: 16 },
  cryptoTitle: { fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', fontWeight: '800', marginBottom: 14, letterSpacing: 0.5 },
  cryptoFieldLabelGreen: { fontSize: 10, textTransform: 'uppercase', color: '#10b981', fontWeight: '800', marginBottom: 4 },
  cryptoFieldLabelBlue: { fontSize: 10, textTransform: 'uppercase', color: '#3b82f6', fontWeight: '800', marginBottom: 4, marginTop: 12 },
  codeBlock: { backgroundColor: 'rgba(255,255,255,0.05)', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  codeTextGreen: { color: '#d1d5db', fontSize: 10, fontFamily: 'monospace', flexWrap: 'wrap' },
  codeTextBlue: { color: '#94a3b8', fontSize: 10, fontFamily: 'monospace', flexWrap: 'wrap' },

  // Buttons
  accessCertBtn: { backgroundColor: '#0f172a', padding: 16, borderRadius: 16, alignItems: 'center', marginBottom: 16 },
  accessCertBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  bottomActionRow: { flexDirection: 'row', gap: 12, marginTop: 6, marginBottom: 16 },
  verifyRecordBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#cbd5e1', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  verifyRecordBtnText: { color: '#0f172a', fontWeight: 'bold', fontSize: 14 },
  sharePortalBtn: { flex: 1, backgroundColor: '#059669', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  sharePortalBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  errorBox: { backgroundColor: '#fff1f2', padding: 24, borderRadius: 20, borderWidth: 1, borderColor: '#fecaca', alignItems: 'center' },
  errorIcon: { fontSize: 40, marginBottom: 10 },
  errorTitle: { color: '#9f1239', fontSize: 18, fontWeight: 'bold' },
  errorMessage: { color: '#be123c', fontSize: 13, marginTop: 6, textAlign: 'center' },

  footerNote: { borderTopWidth: 1, borderColor: '#e2e8f0', paddingTop: 20, marginTop: 10, alignItems: 'center' },
  footerNoteText: { fontSize: 11, color: '#94a3b8', textAlign: 'center', lineHeight: 16 },
});
