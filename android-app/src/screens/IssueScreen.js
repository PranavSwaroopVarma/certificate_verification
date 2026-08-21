import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ScrollView, Image, ActivityIndicator, Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api, { API_BASE_URL, getFullFileUrl } from '../config/apiConfig';
import axios from 'axios';

export default function IssueScreen({ navigation }) {
  const [issueStep, setIssueStep] = useState(1);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const [extractedData, setExtractedData] = useState(null);
  const [issueStudentId, setIssueStudentId] = useState('');
  const [issueResult, setIssueResult] = useState(null);

  // Upload Photo (Gallery)
  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permission Denied', 'Gallery permission is required!');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) setImage(result.assets[0]);
  };

  // Upload Photo (Camera)
  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permission Denied', 'Camera permission is required!');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) setImage(result.assets[0]);
  };

  const handleExtract = async () => {
    if (!image) return Alert.alert('Error', 'Please select a document image first.');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', { uri: image.uri, name: 'photo.jpg', type: 'image/jpeg' });
      
      const res = await api.post('/certificates/extract', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (res.data.success) {
        setExtractedData(res.data.data);
        setIssueStep(2);
      } else {
        Alert.alert('Error', res.data.error || 'Failed to extract data');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!issueStudentId) return Alert.alert('Error', 'Please enter a Student ID to link');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('studentId', issueStudentId.trim());
      formData.append('fields', JSON.stringify(extractedData));
      formData.append('file', { uri: image.uri, name: 'photo.jpg', type: 'image/jpeg' });

      const res = await api.post('/certificates/register', formData, {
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
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.card}>
        
        {issueStep === 1 && (
          <View>
            <Text style={styles.label}>Select Document to Issue (OCR)</Text>
            <View style={styles.row}>
              <TouchableOpacity style={styles.btnSecondary} onPress={pickImage}>
                <Text style={styles.btnSecondaryText}>📂 Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSecondary} onPress={takePhoto}>
                <Text style={styles.btnSecondaryText}>📷 Camera</Text>
              </TouchableOpacity>
            </View>
            
            {image && <Image source={{ uri: image.uri }} style={styles.previewImage} />}
            
            <TouchableOpacity style={[styles.btn, { marginTop: 20 }]} onPress={handleExtract} disabled={loading || !image}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Extract Data</Text>}
            </TouchableOpacity>
          </View>
        )}

        {issueStep === 2 && (
          <View>
            <Text style={styles.label}>Review Extracted Data</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Assign to Student ID (e.g. STU001)" 
              value={issueStudentId} 
              onChangeText={setIssueStudentId} 
            />
            
            <View style={styles.dataBox}>
              {extractedData && Object.entries(extractedData).filter(([k]) => k !== 'subjectsJson' && k !== 'resumeJson').map(([k, v]) => (
                <Text key={k} style={styles.dataText}><Text style={{fontWeight:'bold'}}>{k}:</Text> {v}</Text>
              ))}
            </View>

            <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Confirm & Register</Text>}
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.btnSecondary, { marginTop: 15 }]} onPress={() => setIssueStep(1)} disabled={loading}>
              <Text style={styles.btnSecondaryText}>Back</Text>
            </TouchableOpacity>
          </View>
        )}

        {issueStep === 3 && issueResult && (
          <View style={[styles.resultBox, styles.resultSuccess]}>
            <Text style={styles.resultTitle}>✅ Certificate Issued</Text>
            <Text style={styles.resultText}>Certificate ID: {issueResult.certificateId}</Text>
            <Text style={styles.resultText}>Certificate Key: {issueResult.certificateKey}</Text>
            <Text style={styles.resultText}>Transaction Hash: {issueResult.transactionHash}</Text>
            
            {issueResult.pdfUrl && (
              <TouchableOpacity 
                style={[styles.btn, { marginTop: 15, backgroundColor: '#0f172a' }]} 
                onPress={() => Linking.openURL(getFullFileUrl(issueResult.pdfUrl))}
              >
                <Text style={styles.btnText}>📄 View Issued Document</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={[styles.btn, { marginTop: 15 }]} onPress={() => {
              setIssueStep(1); 
              setImage(null); 
              setIssueResult(null); 
              setIssueStudentId('');
            }}>
              <Text style={styles.btnText}>Issue Another Certificate</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.btnSecondary, { marginTop: 10 }]} onPress={() => navigation.pop()}>
              <Text style={styles.btnSecondaryText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </View>
        )}

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9', padding: 20 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, shadowColor: '#000', shadowOffset: { width:0, height:2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  label: { fontSize: 16, color: '#0f172a', marginBottom: 12, fontWeight: 'bold' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 15, fontSize: 16, marginBottom: 15, color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  btn: { backgroundColor: '#2563eb', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  btnSecondary: { flex: 1, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', padding: 15, borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
  btnSecondaryText: { color: '#334155', fontWeight: 'bold', fontSize: 14 },
  previewImage: { width: '100%', height: 250, borderRadius: 10, marginTop: 20, resizeMode: 'contain', backgroundColor: '#f8fafc' },
  dataBox: { backgroundColor: '#f8fafc', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  dataText: { fontSize: 14, color: '#334155', marginBottom: 5 },
  resultBox: { padding: 20, borderRadius: 12, borderWidth: 1 },
  resultSuccess: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  resultTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#166534' },
  resultText: { fontSize: 14, color: '#15803d', marginBottom: 6 },
});
