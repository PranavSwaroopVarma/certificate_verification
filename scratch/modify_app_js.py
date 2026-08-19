import os
import re

file_path = "d:/Documents/certificate-verification-blockchain-main/certificate-verification-blockchain-main/android-app/App.js"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Add verifyFile state
state_block = """  // Verify State
  const [verifyStudentId, setVerifyStudentId] = useState('');
  const [verifyCertId, setVerifyCertId] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyMode, setVerifyMode] = useState('id'); // 'id' or 'upload'
  const [verifyImage, setVerifyImage] = useState(null);"""

content = re.sub(r'  \/\/ Verify State\n.*?setVerifyResult\(null\);', state_block, content, flags=re.DOTALL)


# Add handleVerifyUpload to App.js
handle_upload = """  const pickVerifyImage = async () => {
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
"""

content = content.replace('  // === ISSUE FLOW ===', handle_upload + '\n  // === ISSUE FLOW ===')

# Update Verify Tab UI
verify_tab = """        {/* === VERIFY TAB === */}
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
        )}"""

content = re.sub(r'\{\/\* === VERIFY TAB === \*\/}.*?\{\/\* === ISSUE TAB === \*\/\}', verify_tab + '\n\n        {/* === ISSUE TAB === */}', content, flags=re.DOTALL)

# Add resultNeutral style
content = content.replace("resultError: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },", "resultError: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },\n  resultNeutral: { backgroundColor: '#fff', borderColor: '#cbd5e1' },")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("success")
