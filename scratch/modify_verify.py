import os
import re

file_path = "d:/Documents/certificate-verification-blockchain-main/certificate-verification-blockchain-main/frontend/src/pages/VerifyCertificate.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Replace the verifyCertificate import to include verifyDocumentUpload
content = content.replace(
    'import { verifyCertificate } from "../api/certificateApi";',
    'import { verifyCertificate, verifyDocumentUpload } from "../api/certificateApi";'
)

# Add state for file and mode
state_block = """  const [studentId, setStudentId] = useState(params.studentId || "");
  const [certificateId, setCertificateId] = useState(params.certificateId || "");
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState(params.studentId ? 'id' : 'upload'); // 'id' or 'upload'"""
content = re.sub(r'  const \[studentId.*?\n.*?certificateId.*?\n', state_block + '\n', content)

# Add handleVerifyUpload
handle_upload = """  const handleVerifyUpload = async () => {
    if (!file) {
      setResult({ verified: false, error: "Invalid Input", message: "Please select a document to verify." });
      setStage(4); return;
    }
    setLoading(true); setResult(null); setStage(1);
    try {
      const res = await verifyDocumentUpload(file);
      await new Promise(r => setTimeout(r, 1200)); setStage(2);
      await new Promise(r => setTimeout(r, 1200)); setStage(3);
      await new Promise(r => setTimeout(r, 800));
      setResult(res.data); setStage(4);
    } catch (err) {
      setResult({ verified: false, error: "Server Connection Error", message: err.response?.data?.message || "Could not connect to the verification server." });
      setStage(4);
    } finally { setLoading(false); }
  };
"""
content = content.replace('  const handleVerify = useCallback(async () => {', handle_upload + '\n  const handleVerify = useCallback(async () => {')

# Modify the initial input UI
input_ui = """        {/* Tabs */}
        {!params.studentId && stage === 0 && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', justifyContent: 'center' }}>
            <button onClick={() => setMode('upload')} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #2563eb', background: mode === 'upload' ? '#2563eb' : '#fff', color: mode === 'upload' ? '#fff' : '#2563eb', cursor: 'pointer', fontWeight: 'bold' }}>Verify by Upload</button>
            <button onClick={() => setMode('id')} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #2563eb', background: mode === 'id' ? '#2563eb' : '#fff', color: mode === 'id' ? '#fff' : '#2563eb', cursor: 'pointer', fontWeight: 'bold' }}>Verify by ID</button>
          </div>
        )}

        {/* Input form */}
        {!params.studentId && stage === 0 && mode === 'id' && (
          <div style={{ animation: "fadeIn 0.5s ease" }}>
            <div className="vc-input-grid">
              <div>
                <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "6px", letterSpacing: "0.05em" }}>Identification</span>
                <input className="vc-input" type="text" placeholder="Roll Number" value={studentId} onChange={(e) => setStudentId(e.target.value)} />
              </div>
              <div>
                <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "6px", letterSpacing: "0.05em" }}>Key Index</span>
                <input className="vc-input" type="text" placeholder="Credential ID" value={certificateId} onChange={(e) => setCertificateId(e.target.value)} />
              </div>
            </div>
            <button className="vc-verify-btn" onClick={handleVerify}>Initialize Verification</button>
          </div>
        )}
        
        {!params.studentId && stage === 0 && mode === 'upload' && (
          <div style={{ animation: "fadeIn 0.5s ease" }}>
            <div style={{ marginBottom: "14px" }}>
              <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "6px", letterSpacing: "0.05em" }}>Upload Document (PDF/Image)</span>
              <input type="file" className="vc-input" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files[0])} style={{ padding: '10px' }} />
            </div>
            <button className="vc-verify-btn" onClick={handleVerifyUpload}>Upload & Verify Document</button>
          </div>
        )}"""
        
content = re.sub(r'\{\/\* Input form \*\/\}.*?<\/div>\n        \)}', input_ui, content, flags=re.DOTALL)


# Modify the result area
result_failure = """              /* Failure / Fake / Tampered */
              <div style={{ backgroundColor: result.verificationStatus === "NOT_REGISTERED" ? "#fef2f2" : "#fff1f2", border: "1px solid #ffe4e6", padding: "36px 28px", borderRadius: "24px", textAlign: "center", animation: "subtleScale 0.3s ease" }}>
                <div style={{ fontSize: "48px", marginBottom: "14px" }}>
                  {result.verificationStatus === "TAMPERED" || result.verificationStatus === "TAMPER_DETECTED" ? "⚠️" : (result.verificationStatus === "UNABLE_TO_VERIFY" || result.verificationStatus === "INVALID_DOCUMENT" ? "⚠️" : "❌")}
                </div>
                <h3 style={{ color: "#9f1239", margin: "0", fontSize: "20px", fontWeight: "800" }}>
                  {result.verificationStatus === "TAMPERED" || result.verificationStatus === "TAMPER_DETECTED" ? "TAMPERED / MODIFIED" : (result.verificationStatus === "NOT_REGISTERED" ? "NOT REGISTERED / UNVERIFIED" : (result.verificationStatus === "UNABLE_TO_VERIFY" ? "UNABLE TO VERIFY" : (result.verificationStatus === "INVALID_DOCUMENT" ? "INVALID DOCUMENT" : "VALIDATION FAILED")))}
                </h3>
                <p style={{ color: "#be123c", fontSize: "14px", marginTop: "10px", lineHeight: "1.6", fontWeight: "500" }}>
                  {result.message || "This document could not be authenticated."}
                </p>
                
                {result.verificationStatus === "TAMPERED" && result.uploadedData && result.registeredData && (
                  <div style={{ marginTop: "20px", display: "flex", gap: "10px", textAlign: "left", fontSize: "12px" }}>
                    <div style={{ flex: 1, background: "#fff", padding: "12px", borderRadius: "8px", border: "1px solid #fecaca" }}>
                      <strong style={{ color: "#991b1b" }}>Uploaded Document Details</strong>
                      {Object.entries(result.uploadedData).filter(([k]) => k!=='subjectsJson' && k!=='resumeJson').map(([k, v]) => (
                        <div key={k} style={{ marginTop: "4px" }}><b>{k}:</b> {v}</div>
                      ))}
                    </div>
                    <div style={{ flex: 1, background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                      <strong style={{ color: "#334155" }}>Registered Details</strong>
                      {Object.entries(result.registeredData).filter(([k]) => k!=='subjectsJson' && k!=='resumeJson').map(([k, v]) => (
                        <div key={k} style={{ marginTop: "4px" }}><b>{k}:</b> {v}</div>
                      ))}
                    </div>
                  </div>
                )}
                
                {result.verificationStatus === "NOT_REGISTERED" && result.uploadedData && (
                  <div style={{ marginTop: "20px", background: "#fff", padding: "16px", borderRadius: "8px", border: "1px solid #fecaca", textAlign: "left", fontSize: "12px" }}>
                     <strong style={{ color: "#991b1b" }}>Extracted Information — UNVERIFIED</strong>
                     <div style={{ marginTop: "8px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      {Object.entries(result.uploadedData).filter(([k]) => k!=='subjectsJson' && k!=='resumeJson').map(([k, v]) => (
                        <div key={k}><b>{k}:</b> {v}</div>
                      ))}
                     </div>
                  </div>
                )}

                <div style={{ marginTop: "16px", background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #fecaca", textAlign: "left", fontSize: "12px", color: "#991b1b" }}>
                  <strong>Security Note:</strong> The backend authoritative system determined the document verification result.
                </div>
              </div>"""

content = re.sub(r'\/\* Failure \/ Fake \/ Tampered \*\/.*?<\/div>\n            \)}', result_failure + '\n            )}', content, flags=re.DOTALL)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("success")
