import React, { useState } from "react";
import { issueCertificate } from "../api/certificateApi";

export default function IssueCertificate() {
  const [studentId, setStudentId] = useState("");
  const [file, setFile] = useState(null);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleIssue = async () => {
    if (!file) { alert("Please select a PDF file."); return; }
    setLoading(true);
    try {
      const res = await issueCertificate(studentId, file);
      setResponse(res.data);
    } catch (err) {
      alert("Failed to issue certificate");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        .ic-card { width: 100%; max-width: 440px; background: #fff; padding: 36px 32px; border-radius: 24px; box-shadow: 0 20px 40px rgba(0,0,0,0.08); }
        .ic-input { width: 100%; padding: 13px 16px; border: 1.5px solid #e2e8f0; border-radius: 10px; font-size: 0.95rem; outline: none; transition: border-color 0.2s; box-sizing: border-box; font-family: inherit; margin-bottom: 16px; }
        .ic-input:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79,70,229,0.1); }
        .ic-btn { width: 100%; padding: 14px; background: #4f46e5; color: white; border: none; border-radius: 10px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: background 0.2s; font-family: inherit; }
        .ic-btn:hover { background: #4338ca; }
        .ic-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .ic-result { margin-top: 20px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; }
        .ic-result p { margin: 6px 0; font-size: 0.88rem; color: #334155; word-break: break-all; }
        @media (max-width: 480px) {
          .ic-card { padding: 28px 18px; border-radius: 18px; }
        }
      `}</style>

      <div className="ic-card">
        <h2 style={{ margin: "0 0 6px 0", fontSize: "1.5rem", fontWeight: "800", color: "#0f172a", textAlign: "center" }}>
          🎓 Issue Certificate
        </h2>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: "0.88rem", marginBottom: "28px" }}>
          Upload a signed PDF to register on the blockchain.
        </p>

        <input
          className="ic-input"
          type="text"
          placeholder="Student ID (e.g. STU-001)"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
        />

        <div style={{ border: "2px dashed #cbd5e0", borderRadius: "10px", padding: "20px", textAlign: "center", background: "#f8fafc", marginBottom: "16px" }}>
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} style={{ maxWidth: "100%" }} />
          <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "6px" }}>PDF files only</p>
        </div>

        <button className="ic-btn" onClick={handleIssue} disabled={loading}>
          {loading ? "Processing..." : "Upload Certificate"}
        </button>

        {response && (
          <div className="ic-result">
            <h3 style={{ margin: "0 0 10px 0", color: "#16a34a", fontSize: "1rem", fontWeight: "700" }}>✔ Certificate Issued</h3>
            <p><strong>Certificate ID:</strong> {response.certificateId}</p>
            <p><strong>Certificate Key:</strong> {response.certificateKey}</p>
            <p><strong>Blockchain Hash:</strong> {response.blockchainHash}</p>
            <p><strong>Transaction Hash:</strong> {response.transactionHash}</p>
            <p>
              <strong>PDF:</strong>{" "}
              <a href={response.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#4f46e5", fontWeight: "600" }}>
                View PDF →
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
