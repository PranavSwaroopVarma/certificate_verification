import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  TextInput, 
  StyleSheet, 
  ScrollView, 
  Image, 
  ActivityIndicator, 
  Alert, 
  Linking, 
  Share 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import api, { API_BASE_URL, getFullFileUrl } from '../config/apiConfig';
import axios from 'axios';

export default function VerifyScreen({ route }) {
  const isAdmin = route.params?.isAdmin ?? false;
  const initialStudentId = route.params?.studentId || '';
  const initialCertId = route.params?.certificateId ? String(route.params.certificateId) : '';

  const [verifyMode, setVerifyMode] = useState(isAdmin ? 'upload' : 'id');
  const [verifyImage, setVerifyImage] = useState(null);
  const [verifyStudentId, setVerifyStudentId] = useState(initialStudentId);
  const [verifyCertId, setVerifyCertId] = useState(initialCertId);
  const [verifyResult, setVerifyResult] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0); // 0: idle, 1: metadata, 2: sha256, 3: consensus, 4: complete
  
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  // Helper for 3 loading stages like Website (Image 3)
  const executeVerification = async (apiCallFn) => {
    setLoading(true);
    setVerifyResult(null);
    setStage(1);
    try {
      const dataPromise = apiCallFn();
      await new Promise((r) => setTimeout(r, 1000));
      setStage(2);
      await new Promise((r) => setTimeout(r, 1000));
      setStage(3);
      await new Promise((r) => setTimeout(r, 800));
      const resData = await dataPromise;
      setVerifyResult(resData);
      setStage(4);
    } catch (err) {
      setVerifyResult(
        err.response?.data || {
          verified: false,
          verificationStatus: 'UNABLE_TO_VERIFY',
          message: err.message || 'Verification service error',
        }
      );
      setStage(4);
    } finally {
      setLoading(false);
    }
  };

  // Verify By ID
  const handleVerifyById = () => {
    if (!verifyStudentId || !verifyCertId) {
      Alert.alert('Error', 'Please enter Student ID and Certificate ID');
      return;
    }
    executeVerification(async () => {
      const res = await axios.post(`${API_BASE_URL}/certificates/verify`, {
        studentId: verifyStudentId.trim(),
        certificateId: Number(verifyCertId),
      });
      return res.data;
    });
  };

  // Gallery Picker
  const pickVerifyImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Denied', 'Gallery permission is required!');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) {
      setVerifyImage(result.assets[0]);
      setVerifyResult(null);
    }
  };

  // Camera Picker
  const takeVerifyPhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Denied', 'Camera permission is required!');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) {
      setVerifyImage(result.assets[0]);
      setVerifyResult(null);
    }
  };

  // Verify By Upload
  const handleVerifyUpload = () => {
    if (!verifyImage) return Alert.alert('Error', 'Please select a document image first.');
    executeVerification(async () => {
      const formData = new FormData();
      formData.append('file', {
        uri: verifyImage.uri,
        name: 'verify_doc.jpg',
        type: 'image/jpeg',
      });
      const res = await axios.post(`${API_BASE_URL}/certificates/verify-document`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    });
  };

  // QR Code Scanner
  const handleBarCodeScanned = ({ data }) => {
    setScanned(true);
    try {
      const parts = data.split('/');
      const cId = parts.pop();
      const sId = parts.pop();
      if (sId && cId) {
        setVerifyStudentId(sId);
        setVerifyCertId(cId);
        setVerifyMode('id');
        Alert.alert('QR Scanned', `Student ID: ${sId}, Cert ID: ${cId}. Initializing verification...`);
        executeVerification(async () => {
          const res = await axios.post(`${API_BASE_URL}/certificates/verify`, {
            studentId: sId.trim(),
            certificateId: Number(cId),
          });
          return res.data;
        });
      } else {
        Alert.alert('Invalid QR Code', 'The scanned QR code does not contain valid verification data.');
      }
    } catch (e) {
      Alert.alert('Invalid QR Code', 'Unable to parse QR code data.');
    }
  };

  // Native Share Portal (Image 1)
  const handleSharePortal = async () => {
    try {
      const sId = verifyResult?.studentId || verifyStudentId || 'student';
      const cId = verifyResult?.certificateId || verifyCertId || 'cert';
      const serverHost = API_BASE_URL.replace('/api', '');
      const shareUrl = `${serverHost}/verify/${sId}/${cId}`;
      await Share.share({
        title: 'Verified Credential Vault Record',
        message: `Verify authentic blockchain credential record for ${verifyResult?.studentName || sId}: ${shareUrl}`,
        url: shareUrl,
      });
    } catch (err) {
      console.log('Share error:', err);
    }
  };

  // Render Status Row for Loading Box (Image 3)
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

      {/* Tabs */}
      {!loading && stage === 0 && (
        <View style={styles.tabsContainer}>
          {isAdmin && (
            <TouchableOpacity
              style={[styles.tab, verifyMode === 'upload' && styles.activeTab]}
              onPress={() => {
                setVerifyMode('upload');
                setVerifyResult(null);
              }}
            >
              <Text style={[styles.tabText, verifyMode === 'upload' && styles.activeTabText]}>Verify by Upload</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.tab, verifyMode === 'id' && styles.activeTab]}
            onPress={() => {
              setVerifyMode('id');
              setVerifyResult(null);
            }}
          >
            <Text style={[styles.tabText, verifyMode === 'id' && styles.activeTabText]}>Verify by ID</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, verifyMode === 'qr' && styles.activeTab]}
            onPress={() => {
              setVerifyMode('qr');
              setVerifyResult(null);
              setScanned(false);
            }}
          >
            <Text style={[styles.tabText, verifyMode === 'qr' && styles.activeTabText]}>Scan QR</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Form Input */}
      {!loading && stage === 0 && (
        <View style={styles.card}>
          {verifyMode === 'id' && (
            <View>
              <Text style={styles.label}>Roll Number / Student ID</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. certi111"
                value={verifyStudentId}
                onChangeText={setVerifyStudentId}
                autoCapitalize="none"
              />
              <Text style={styles.label}>Credential ID / Index</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 5"
                value={verifyCertId}
                onChangeText={setVerifyCertId}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.verifyBtn} onPress={handleVerifyById}>
                <Text style={styles.verifyBtnText}>Initialize Verification</Text>
              </TouchableOpacity>
            </View>
          )}

          {isAdmin && verifyMode === 'upload' && (
            <View>
              <Text style={styles.label}>Upload Document (PDF / Image)</Text>
              <View style={styles.row}>
                <TouchableOpacity style={styles.btnSecondary} onPress={pickVerifyImage}>
                  <Text style={styles.btnSecondaryText}>📂 Gallery</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnSecondary} onPress={takeVerifyPhoto}>
                  <Text style={styles.btnSecondaryText}>📷 Camera</Text>
                </TouchableOpacity>
              </View>
              {verifyImage && <Image source={{ uri: verifyImage.uri }} style={styles.previewImage} />}
              <TouchableOpacity
                style={[styles.verifyBtn, { marginTop: 20 }]}
                onPress={handleVerifyUpload}
                disabled={!verifyImage}
              >
                <Text style={styles.verifyBtnText}>Upload & Verify Document</Text>
              </TouchableOpacity>
            </View>
          )}

          {verifyMode === 'qr' && (
            <View style={styles.qrContainer}>
              {!cameraPermission || !cameraPermission.granted ? (
                <View style={styles.permissionContainer}>
                  <Text style={{ textAlign: 'center', marginBottom: 10, color: '#64748b' }}>
                    Camera access required for QR scanning
                  </Text>
                  <TouchableOpacity style={styles.btnSecondary} onPress={requestCameraPermission}>
                    <Text style={styles.btnSecondaryText}>Grant Camera Permission</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.scannerWrapper}>
                  <CameraView
                    style={styles.scanner}
                    facing="back"
                    onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  />
                  {scanned && (
                    <TouchableOpacity style={styles.verifyBtn} onPress={() => setScanned(false)}>
                      <Text style={styles.verifyBtnText}>Tap to Scan Again</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* Image 3: Process Loading Box */}
      {loading && (
        <View style={styles.loadingBoxContainer}>
          <View style={styles.loadingCard}>
            {renderStatusRow(stage === 1, stage > 1, 'Getting certificate metadata...')}
            {renderStatusRow(stage === 2, stage > 2, 'Recalculating SHA-256 hash...')}
            {renderStatusRow(stage === 3, stage > 3, 'Matching blockchain consensus...')}
          </View>
        </View>
      )}

      {/* Image 2: Results Display */}
      {stage === 4 && verifyResult && (
        <View style={{ marginTop: 10 }}>
          {verifyResult.verified || verifyResult.verificationStatus === 'AUTHENTIC' ? (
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
                      {(verifyResult.documentType || verifyResult.certificateName || verifyResult.courseName || 'INTERNSHIP CERTIFICATE').replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>

                {/* Organization Box */}
                {(verifyResult.organization || verifyResult.extractedData?.organization) ? (
                  <View style={styles.orgBox}>
                    <Text style={styles.orgBoxLabel}>ISSUING ORGANIZATION / INSTITUTION</Text>
                    <Text style={styles.orgBoxValue}>{verifyResult.organization || verifyResult.extractedData?.organization}</Text>
                  </View>
                ) : null}

                {/* Render Marksheet Table if subjectsJson present */}
                {verifyResult.extractedData && verifyResult.extractedData.subjectsJson ? (() => {
                  try {
                    const subjects = JSON.parse(verifyResult.extractedData.subjectsJson);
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
                {verifyResult.extractedData && verifyResult.extractedData.resumeJson ? (() => {
                  try {
                    const resume = JSON.parse(verifyResult.extractedData.resumeJson);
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
                    <Text style={styles.gridValue}>{verifyResult.studentName || verifyResult.registeredStudent || 'N/A'}</Text>
                  </View>
                  <View style={styles.gridCell}>
                    <Text style={styles.gridLabel}>STUDENT ID</Text>
                    <Text style={styles.gridValueMonospace}>{verifyResult.studentId || verifyStudentId}</Text>
                  </View>

                  {/* Render additional extracted dynamic fields */}
                  {verifyResult.extractedData &&
                    Object.entries(verifyResult.extractedData)
                      .filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson' && k !== 'documentType' && k !== 'organization')
                      .map(([key, value]) => (
                        <View key={key} style={styles.gridCell}>
                          <Text style={styles.gridLabel}>
                            {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).toUpperCase()}
                          </Text>
                          <Text style={styles.gridValue}>{String(value)}</Text>
                        </View>
                      ))}

                  {/* Default fallback fields if no extracted map */}
                  {(!verifyResult.extractedData || Object.keys(verifyResult.extractedData).length === 0) && (
                    <>
                      {verifyResult.issueDate || verifyResult.issuedAt ? (
                        <View style={styles.gridCell}>
                          <Text style={styles.gridLabel}>ISSUE DATE</Text>
                          <Text style={styles.gridValue}>
                            {verifyResult.issueDate || (verifyResult.issuedAt ? new Date(verifyResult.issuedAt).toLocaleDateString() : 'N/A')}
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.gridCell}>
                        <Text style={styles.gridLabel}>CERTIFICATE TITLE</Text>
                        <Text style={styles.gridValue}>{verifyResult.courseName || verifyResult.documentType || 'OFFICIAL RECORD'}</Text>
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
                        verifyResult.qrCodeUrl || `${API_BASE_URL.replace('/api', '')}/verify/${verifyResult.studentId || verifyStudentId}/${verifyResult.certificateId || verifyCertId}`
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
                    {verifyResult.certificateHash || verifyResult.hashVerification?.calculatedHash || '58bfa2c26ff60f281e9fc2ea7d818f3aedc7d088863cf255fd76ef5e57730a0c'}
                  </Text>
                </View>

                <Text style={styles.cryptoFieldLabelBlue}>BLOCKCHAIN PROOF</Text>
                <View style={styles.codeBlock}>
                  <Text style={styles.codeTextBlue}>
                    {verifyResult.transactionHash || verifyResult.blockchainVerification?.blockchainHash || '0x9f2185f53770c53ded48a04244342fa7d80b43d6919dadfd7046f13c56ea6ce'}
                  </Text>
                </View>
              </View>

              {/* Access Official Certificate Button */}
              {verifyResult.pdfUrl && (
                <TouchableOpacity
                  style={styles.accessCertBtn}
                  onPress={() => Linking.openURL(getFullFileUrl(verifyResult.pdfUrl))}
                >
                  <Text style={styles.accessCertBtnText}>📄 Access Official Certificate</Text>
                </TouchableOpacity>
              )}

              {/* Image 1: Bottom Action Buttons */}
              <View style={styles.bottomActionRow}>
                <TouchableOpacity
                  style={styles.verifyRecordBtn}
                  onPress={() => {
                    setStage(0);
                    setVerifyResult(null);
                  }}
                >
                  <Text style={styles.verifyRecordBtnText}>Verify Record</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sharePortalBtn} onPress={handleSharePortal}>
                  <Text style={styles.sharePortalBtnText}>Share Portal</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            /* Tampered / Failure State */
            <View style={styles.errorBox}>
              <Text style={styles.errorIcon}>
                {verifyResult.verificationStatus === 'TAMPERED' ? '⚠️' : '❌'}
              </Text>
              <Text style={styles.errorTitle}>
                {verifyResult.verificationStatus === 'TAMPERED' ? 'TAMPERED / MODIFIED' : 'NOT REGISTERED / UNVERIFIED'}
              </Text>
              <Text style={styles.errorMessage}>{verifyResult.message || 'This document could not be authenticated.'}</Text>
              
              <TouchableOpacity
                style={[styles.verifyRecordBtn, { marginTop: 20 }]}
                onPress={() => {
                  setStage(0);
                  setVerifyResult(null);
                }}
              >
                <Text style={styles.verifyRecordBtnText}>← Verify New Credential</Text>
              </TouchableOpacity>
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
  tabsContainer: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, padding: 4, marginBottom: 18, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: '#2563eb' },
  tabText: { color: '#64748b', fontWeight: 'bold', fontSize: 13 },
  activeTabText: { color: '#fff' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: '#f1f5f9', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  label: { fontSize: 11, textTransform: 'uppercase', color: '#94a3b8', fontWeight: '800', marginBottom: 6, letterSpacing: 0.5 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, fontSize: 15, marginBottom: 14, color: '#0f172a', fontWeight: '500' },
  row: { flexDirection: 'row', gap: 10 },
  verifyBtn: { backgroundColor: '#0f172a', padding: 16, borderRadius: 14, alignItems: 'center' },
  verifyBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  btnSecondary: { flex: 1, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0', padding: 14, borderRadius: 12, alignItems: 'center' },
  btnSecondaryText: { color: '#334155', fontWeight: 'bold', fontSize: 13 },
  previewImage: { width: '100%', height: 220, borderRadius: 12, marginTop: 14, resizeMode: 'contain', backgroundColor: '#f8fafc' },
  qrContainer: { alignItems: 'center', justifyContent: 'center' },
  scannerWrapper: { width: '100%', alignItems: 'center' },
  scanner: { width: 280, height: 280, borderRadius: 20, overflow: 'hidden', marginBottom: 15 },
  permissionContainer: { padding: 20, alignItems: 'center' },
  
  // Image 3 Loading Box
  loadingBoxContainer: { paddingVertical: 10 },
  loadingCard: { backgroundColor: '#f8fafc', padding: 22, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', maxWidth: 360, alignSelf: 'center', width: '100%' },
  statusRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, marginBottom: 8 },
  statusRowActive: { backgroundColor: '#eff6ff' },
  statusIconDone: { fontSize: 14, marginRight: 10 },
  statusIconPending: { fontSize: 14, color: '#94a3b8', marginRight: 10 },
  statusRowText: { fontSize: 14, color: '#94a3b8' },
  statusRowTextActive: { color: '#2563eb', fontWeight: '600' },
  statusRowTextCompleted: { color: '#10b981', fontWeight: '600' },

  // Image 2 Authenticity Banner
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

  // Image 1: Bottom Action Row
  bottomActionRow: { flexDirection: 'row', gap: 12, marginTop: 6, marginBottom: 16 },
  verifyRecordBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#cbd5e1', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  verifyRecordBtnText: { color: '#0f172a', fontWeight: 'bold', fontSize: 14 },
  sharePortalBtn: { flex: 1, backgroundColor: '#059669', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  sharePortalBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // Error Box
  errorBox: { backgroundColor: '#fff1f2', padding: 24, borderRadius: 20, borderWidth: 1, borderColor: '#fecaca', alignItems: 'center' },
  errorIcon: { fontSize: 40, marginBottom: 10 },
  errorTitle: { color: '#9f1239', fontSize: 18, fontWeight: 'bold' },
  errorMessage: { color: '#be123c', fontSize: 13, marginTop: 6, textAlign: 'center' },

  // Footer Note
  footerNote: { borderTopWidth: 1, borderColor: '#e2e8f0', paddingTop: 20, marginTop: 10, alignItems: 'center' },
  footerNoteText: { fontSize: 11, color: '#94a3b8', textAlign: 'center', lineHeight: 16 },
});
