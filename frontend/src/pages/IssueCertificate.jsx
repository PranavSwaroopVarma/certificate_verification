import React, { useState } from "react";
import { extractCertificate, registerCertificate } from "../api/certificateApi";

export default function IssueCertificate() {
  const [studentId, setStudentId] = useState("");
  const [file, setFile] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [errorState, setErrorState] = useState(null);

  const handleExtract = async () => {
    if (!file) { alert("Please select a PDF or Image file."); return; }
    setLoading(true);
    setErrorState(null);
    try {
      const res = await extractCertificate(file);
      if (res.data && res.data.success) {
        setExtractedData(res.data.data);
        setStep(2);
      } else {
        setErrorState(res.data?.error || "Failed to extract data");
      }
    } catch (err) {
      setErrorState(err.response?.data?.error || err.message || "Failed to extract certificate data. The document may be invalid.");
    } finally { setLoading(false); }
  };

  const handleRegister = async () => {
    if (!studentId) { alert("Please enter a Student/Recipient ID."); return; }
    setLoading(true);
    setErrorState(null);
    try {
      const res = await registerCertificate(studentId, extractedData, file);
      if (res.data && res.data.success) {
        setResponse(res.data);
        setStep(3);
      } else {
        setErrorState(res.data?.error || "Failed to register certificate");
      }
    } catch (err) {
      setErrorState(err.response?.data?.error || err.message || "Failed to register certificate. Validation failed.");
    } finally { setLoading(false); }
  };

  const handleFieldChange = (key, value) => {
    setExtractedData(prev => ({ ...prev, [key]: value }));
  };

  const handleAddField = () => {
    const key = prompt("Enter new field name:");
    if (key && !extractedData[key]) {
      setExtractedData(prev => ({ ...prev, [key]: "" }));
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        .ic-card { width: 100%; max-width: 500px; background: #fff; padding: 36px 32px; border-radius: 24px; box-shadow: 0 20px 40px rgba(0,0,0,0.08); }
        .ic-input { width: 100%; padding: 13px 16px; border: 1.5px solid #e2e8f0; border-radius: 10px; font-size: 0.95rem; outline: none; transition: border-color 0.2s; box-sizing: border-box; font-family: inherit; margin-bottom: 16px; }
        .ic-input:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79,70,229,0.1); }
        .ic-btn { width: 100%; padding: 14px; background: #4f46e5; color: white; border: none; border-radius: 10px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: background 0.2s; font-family: inherit; margin-bottom: 10px; }
        .ic-btn-secondary { background: #e2e8f0; color: #1e293b; }
        .ic-btn:hover { background: #4338ca; }
        .ic-btn-secondary:hover { background: #cbd5e1; }
        .ic-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .ic-result { margin-top: 20px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; }
        .ic-result p { margin: 6px 0; font-size: 0.88rem; color: #334155; word-break: break-all; }
        .field-row { display: flex; gap: 10px; margin-bottom: 10px; align-items: center; }
        .field-key { flex: 0.4; font-size: 0.85rem; font-weight: 600; color: #64748b; }
        .field-val { flex: 0.6; padding: 8px 12px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 0.9rem; }
      `}</style>

      <div className="ic-card">
        <h2 style={{ margin: "0 0 6px 0", fontSize: "1.5rem", fontWeight: "800", color: "#0f172a", textAlign: "center" }}>
          🎓 Issue Certificate
        </h2>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: "0.88rem", marginBottom: "28px" }}>
          {step === 1 && "Upload a certificate to extract information automatically."}
          {step === 2 && "Review and confirm extracted information before blockchain registration."}
          {step === 3 && "Certificate successfully registered."}
        </p>

        {errorState && (
          <div style={{ backgroundColor: "#fff1f2", border: "1px solid #ffe4e6", padding: "24px", borderRadius: "16px", textAlign: "center", marginBottom: "20px" }}>
            <div style={{ fontSize: "32px", marginBottom: "10px" }}>🚫</div>
            <h3 style={{ color: "#9f1239", margin: "0", fontSize: "1.1rem", fontWeight: "800" }}>Invalid Document</h3>
            <p style={{ color: "#be123c", fontSize: "0.9rem", marginTop: "8px", lineHeight: "1.5" }}>
              {errorState}
            </p>
            <button className="ic-btn" onClick={() => { setErrorState(null); setFile(null); setStep(1); }} style={{ marginTop: "16px", background: "#9f1239" }}>
              Upload Another Document
            </button>
          </div>
        )}

        {step === 1 && !errorState && (
          <>
            <div style={{ border: "2px dashed #cbd5e0", borderRadius: "10px", padding: "20px", textAlign: "center", background: "#f8fafc", marginBottom: "16px" }}>
              <input type="file" accept="application/pdf, image/jpeg, image/png" onChange={(e) => setFile(e.target.files[0])} style={{ maxWidth: "100%" }} />
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "6px" }}>PDF, JPG, PNG files supported</p>
            </div>
            <button className="ic-btn" onClick={handleExtract} disabled={loading || !file}>
              {loading ? "Extracting Data..." : "Extract Certificate Data"}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <input
              className="ic-input"
              type="text"
              placeholder="Recipient ID (e.g. STU-001)"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
            
            <div style={{ marginBottom: "20px", padding: "16px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "0.95rem", margin: 0, color: "#334155" }}>Extracted Information</h3>
                {extractedData && extractedData.documentType && (
                  <span style={{ background: "#e0e7ff", color: "#4338ca", padding: "4px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: "700", textTransform: "uppercase" }}>
                    Type: {extractedData.documentType.replace(/_/g, " ")}
                  </span>
                )}
              </div>
              {Object.entries(extractedData || {}).map(([key, val]) => {
                const isComplex = key.toLowerCase().endsWith('json') || (typeof val === 'string' && val.length > 50);
                return (
                  <div className="field-row" key={key} style={isComplex ? { alignItems: 'flex-start' } : {}}>
                    <div className="field-key" style={isComplex ? { marginTop: '8px' } : {}}>{key}</div>
                    {isComplex ? (
                      <textarea
                        className="field-val"
                        value={val}
                        onChange={(e) => handleFieldChange(key, e.target.value)}
                        style={{ minHeight: '100px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                      />
                    ) : (
                      <input className="field-val" value={val} onChange={(e) => handleFieldChange(key, e.target.value)} />
                    )}
                    <button onClick={() => {
                      const newData = { ...extractedData };
                      delete newData[key];
                      setExtractedData(newData);
                    }} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "1.2rem", marginTop: isComplex ? '4px' : '0' }}>×</button>
                  </div>
                );
              })}
              <button onClick={handleAddField} style={{ background: "none", border: "none", color: "#4f46e5", cursor: "pointer", fontSize: "0.85rem", fontWeight: "600", marginTop: "10px", padding: 0 }}>+ Add Custom Field</button>
            </div>

            <button className="ic-btn" onClick={handleRegister} disabled={loading}>
              {loading ? "Registering on Blockchain..." : "Confirm & Register"}
            </button>
            <button className="ic-btn ic-btn-secondary" onClick={() => setStep(1)} disabled={loading}>
              Back
            </button>
          </>
        )}

        {step === 3 && response && (
          <div className="ic-result">
            <h3 style={{ margin: "0 0 10px 0", color: "#16a34a", fontSize: "1rem", fontWeight: "700" }}>✔ Certificate Issued & Registered</h3>
            <p><strong>Certificate ID:</strong> {response.certificateId}</p>
            <p><strong>Certificate Key:</strong> {response.certificateKey}</p>
            <p><strong>Blockchain Tx:</strong> {response.transactionHash}</p>
            {response.pdfUrl && (
              <p>
                <strong>File:</strong>{" "}
                <a href={response.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#4f46e5", fontWeight: "600" }}>
                  View Document →
                </a>
              </p>
            )}
            <button className="ic-btn" onClick={() => { setStep(1); setFile(null); setStudentId(""); setResponse(null); setExtractedData(null); }} style={{ marginTop: "16px" }}>
              Register Another
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
