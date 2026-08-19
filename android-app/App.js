import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ActivityIndicator, ScrollView, Image, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';

// Replace with your local machine's IP address (e.g., 192.168.1.x)
const API_BASE_URL = 'http://192.168.1.100:8080/api/certificates';

export default function App() {
  const [activeTab, setActiveTab] = useState('verify');
  
  // Verify State
  const [verifyMode, setVerifyMode] = useState('upload');
  const [verifyImage, setVerifyImage] = useState(null);
  const [verifyStudentId, setVerifyStudentId] = useState('');
  const [verifyCertId, setVerifyCertId] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  
  // Issue State
  const [issueStudentId, setIssueStudentId] = useState('');
  const [image, setImage] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [issueStep, setIssueStep] = useState(1);
  const [issueResult, setIssueResult] = useState(null);

  const [loading, setLoading] = useState(false);

  // === VERIFY FLOW ===
  const handleVerify = async () => {
    if (!verifyStudentId || !verifyCertId) return Alert.alert('Error', 'Please enter Student ID and Certificate ID');
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/verify`, {
        studentId: verifyStudentId.trim(),
        certificateId: Number(verifyCertId)
      });
      setVerifyResult(res.data);
    } catch (err) {
      setVerifyResult(err.response?.data || { error: 'Verification failed' });
    } finally {
      setLoading(false);
    }
  };

  const pickVerifyImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
    if (!result.canceled) setVerifyImage(result.assets[0]);
  };

  const takeVerifyPhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) return alert("Camera permission required!");
    const result = await ImagePicker.launchCameraAsync();
    if (!result.canceled) setVerifyImage(result.assets[0]);
  };

  const handleVerifyUpload = async () => {
    if (!verifyImage) return Alert.alert('Error', 'Please select a document image first.');
    setLoading(true); setVerifyResult(null);
    try {
      const formData = new FormData();
      formData.append('file', { uri: verifyImage.uri, name: 'verify_doc.jpg', type: 'image/jpeg' });
      const res = await axios.post(`${API_BASE_URL}/verify-document`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setVerifyResult(res.data);
    } catch (err) {
      setVerifyResult(err.response?.data || { verified: false, verificationStatus: "UNABLE_TO_VERIFY", message: 'Verification failed' });
    } finally {
      setLoading(false);
    }
  };

  // === ISSUE FLOW ===
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      setImage(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      alert("You've refused to allow this app to access your camera!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync();
    if (!result.canceled) {
      setImage(result.assets[0]);
    }
  };

  const handleExtract = async () => {
    if (!image) return Alert.alert('Error', 'Please select an image first.');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: image.uri,
        name: 'photo.jpg',
        type: 'image/jpeg'
      });
      const res = await axios.post(`${API_BASE_URL}/extract`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setExtractedData(res.data.data);
        setIssueStep(2);
      } else {
        Alert.alert('Error', res.data.error || 'Failed to extract');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!issueStudentId) return Alert.alert('Error', 'Please enter a Student ID');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('studentId', issueStudentId);
      formData.append('fields', JSON.stringify(extractedData));
      formData.append('file', {
        uri: image.uri,
        name: 'photo.jpg',
        type: 'image/jpeg'
      });

      const res = await axios.post(`${API_BASE_URL}/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setIssueResult(res.data);
        setIssueStep(3);
      } else {
        Alert.alert('Error', res.data.error || 'Registration failed');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Credential Vault</Text>
      </View>

      {/* TABS */}
      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tab, activeTab === 'verify' && styles.activeTab]} onPress={() => setActiveTab('verify')}>
          <Text style={[styles.tabText, activeTab === 'verify' && styles.activeTabText]}>Verify</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'issue' && styles.activeTab]} onPress={() => setActiveTab('issue')}>
          <Text style={[styles.tabText, activeTab === 'issue' && styles.activeTabText]}>Issue</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        
                {/* === VERIFY TAB === */}
        {activeTab === 'verify' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Verify Document</Text>
            
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 15 }}>
              <TouchableOpacity onPress={() => setVerifyMode('upload')} style={[styles.btnSecondary, verifyMode === 'upload' && {backgroundColor: '#2563eb'}]}>
                <Text style={[styles.btnTextSecondary, verifyMode === 'upload' && {color: '#fff'}]}>By Upload</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setVerifyMode('id')} style={[styles.btnSecondary, verifyMode === 'id' && {backgroundColor: '#2563eb'}]}>
                <Text style={[styles.btnTextSecondary, verifyMode === 'id' && {color: '#fff'}]}>By ID</Text>
              </TouchableOpacity>
            </View>

            {verifyMode === 'id' && (
              <>
                <TextInput style={styles.input} placeholder="Student ID" value={verifyStudentId} onChangeText={setVerifyStudentId} />
                <TextInput style={styles.input} placeholder="Certificate ID" value={verifyCertId} onChangeText={setVerifyCertId} keyboardType="numeric" />
                <TouchableOpacity style={styles.btn} onPress={handleVerify} disabled={loading}>
                  <Text style={styles.btnText}>{loading ? 'Verifying...' : 'Verify Now'}</Text>
                </TouchableOpacity>
              </>
            )}

            {verifyMode === 'upload' && (
              <>
                <Text style={styles.subtitle}>Upload Document to Verify</Text>
                <View style={styles.imagePickerRow}>
                  <TouchableOpacity style={styles.btnSecondary} onPress={pickVerifyImage}><Text style={styles.btnTextSecondary}>Gallery</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.btnSecondary} onPress={takeVerifyPhoto}><Text style={styles.btnTextSecondary}>Camera</Text></TouchableOpacity>
                </View>
                {verifyImage && <Image source={{ uri: verifyImage.uri }} style={styles.previewImage} />}
                <TouchableOpacity style={[styles.btn, { marginTop: 20 }]} onPress={handleVerifyUpload} disabled={loading || !verifyImage}>
                  <Text style={styles.btnText}>{loading ? 'Uploading & Verifying...' : 'Upload & Verify'}</Text>
                </TouchableOpacity>
              </>
            )}

            {verifyResult && (
              <View style={[styles.resultBox, verifyResult.verified ? styles.resultSuccess : (verifyResult.verificationStatus === 'NOT_REGISTERED' ? styles.resultNeutral : styles.resultError)]}>
                <Text style={styles.resultTitle}>
                  {verifyResult.verificationStatus === 'AUTHENTIC' ? '✅ AUTHENTIC / VERIFIED' 
                    : (verifyResult.verificationStatus === 'TAMPERED' ? '⚠️ TAMPERED / MODIFIED' 
                    : (verifyResult.verificationStatus === 'NOT_REGISTERED' ? '❌ NOT REGISTERED' : '⚠️ UNABLE TO VERIFY'))}
                </Text>
                
                <Text style={[styles.resultText, { fontWeight: 'bold' }]}>{verifyResult.message}</Text>

                {verifyResult.verificationStatus === 'AUTHENTIC' && (
                  <>
                    <Text style={styles.resultText}>Document Type: {verifyResult.documentType?.replace(/_/g, ' ')}</Text>
                    {verifyResult.registeredData && Object.entries(verifyResult.registeredData).filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson').map(([k, v]) => (
                       <Text key={k} style={styles.resultText}><Text style={{ fontWeight: 'bold' }}>{k}:</Text> {v}</Text>
                    ))}
                    <Text style={[styles.resultText, { fontSize: 11, color: '#64748b', marginTop: 8 }]}>SHA-256: {verifyResult.hashVerification?.calculatedHash || verifyResult.certificateHash?.substring(0,20)}...</Text>
                  </>
                )}
                
                {verifyResult.verificationStatus === 'TAMPERED' && (
                  <>
                    <Text style={[styles.resultText, { color: '#991b1b', fontWeight: 'bold', marginTop: 10 }]}>Uploaded Extracted Details:</Text>
                    {verifyResult.uploadedData && Object.entries(verifyResult.uploadedData).filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson').map(([k, v]) => (
                       <Text key={`up_${k}`} style={styles.resultText}>{k}: {v}</Text>
                    ))}
                    <Text style={[styles.resultText, { color: '#334155', fontWeight: 'bold', marginTop: 10 }]}>Registered Details:</Text>
                    {verifyResult.registeredData && Object.entries(verifyResult.registeredData).filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson').map(([k, v]) => (
                       <Text key={`reg_${k}`} style={styles.resultText}>{k}: {v}</Text>
                    ))}
                  </>
                )}

                {verifyResult.verificationStatus === 'NOT_REGISTERED' && verifyResult.uploadedData && (
                  <>
                    <Text style={[styles.resultText, { color: '#991b1b', fontWeight: 'bold', marginTop: 10 }]}>Extracted Information — UNVERIFIED:</Text>
                    {Object.entries(verifyResult.uploadedData).filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson').map(([k, v]) => (
                       <Text key={`unv_${k}`} style={styles.resultText}>{k}: {v}</Text>
                    ))}
                  </>
                )}
              </View>
            )}
          </View>
        )}

        {/* === ISSUE TAB === */}
        {activeTab === 'issue' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Issue Certificate</Text>

            {issueStep === 1 && (
              <>
                <Text style={styles.subtitle}>Upload Certificate Image for OCR</Text>
                <View style={styles.imagePickerRow}>
                  <TouchableOpacity style={styles.btnSecondary} onPress={pickImage}><Text style={styles.btnTextSecondary}>Gallery</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.btnSecondary} onPress={takePhoto}><Text style={styles.btnTextSecondary}>Camera</Text></TouchableOpacity>
                </View>
                
                {image && <Image source={{ uri: image.uri }} style={styles.previewImage} />}

                <TouchableOpacity style={[styles.btn, { marginTop: 20 }]} onPress={handleExtract} disabled={loading || !image}>
                  <Text style={styles.btnText}>{loading ? 'Extracting...' : 'Extract Data'}</Text>
                </TouchableOpacity>
              </>
            )}

            {issueStep === 2 && (
              <>
                <Text style={styles.subtitle}>Review Extracted Data</Text>
                <TextInput style={styles.input} placeholder="Student ID to Link" value={issueStudentId} onChangeText={setIssueStudentId} />
                
                <View style={styles.dataBox}>
                  {extractedData && Object.entries(extractedData).map(([k, v]) => (
                    <Text key={k} style={styles.dataText}><Text style={{fontWeight:'bold'}}>{k}:</Text> {v}</Text>
                  ))}
                </View>

                <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
                  <Text style={styles.btnText}>{loading ? 'Registering...' : 'Confirm & Register'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btnSecondary, {marginTop: 10}]} onPress={() => setIssueStep(1)}>
                  <Text style={styles.btnTextSecondary}>Back</Text>
                </TouchableOpacity>
              </>
            )}

            {issueStep === 3 && issueResult && (
              <View style={[styles.resultBox, styles.resultSuccess]}>
                <Text style={styles.resultTitle}>✅ Certificate Issued</Text>
                <Text style={styles.resultText}>Cert ID: {issueResult.certificateId}</Text>
                <Text style={styles.resultText}>Cert Key: {issueResult.certificateKey}</Text>
                
                <TouchableOpacity style={[styles.btn, { marginTop: 20 }]} onPress={() => {setIssueStep(1); setImage(null); setIssueResult(null);}}>
                  <Text style={styles.btnText}>Issue Another</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: { paddingTop: 60, paddingBottom: 20, backgroundColor: '#0f172a', alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', elevation: 2 },
  tab: { flex: 1, paddingVertical: 15, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#2563eb' },
  tabText: { color: '#64748b', fontWeight: 'bold', fontSize: 16 },
  activeTabText: { color: '#2563eb' },
  scrollContent: { padding: 20 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', marginBottom: 20, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 15, textAlign: 'center' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 15, fontSize: 16, marginBottom: 15, color: '#1e293b' },
  btn: { backgroundColor: '#2563eb', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  btnSecondary: { flex: 1, backgroundColor: '#e2e8f0', padding: 15, borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
  btnTextSecondary: { color: '#1e293b', fontWeight: 'bold', fontSize: 16 },
  imagePickerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, marginHorizontal: -5 },
  previewImage: { width: '100%', height: 200, borderRadius: 10, resizeMode: 'cover' },
  resultBox: { marginTop: 20, padding: 15, borderRadius: 10, borderWidth: 1 },
  resultSuccess: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  resultError: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  resultNeutral: { backgroundColor: '#fff', borderColor: '#cbd5e1' },
  resultTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, color: '#1e293b' },
  resultText: { fontSize: 14, color: '#334155', marginBottom: 5 },
  dataBox: { backgroundColor: '#f8fafc', padding: 15, borderRadius: 10, marginBottom: 15 },
  dataText: { fontSize: 14, color: '#1e293b', marginBottom: 5 }
});
