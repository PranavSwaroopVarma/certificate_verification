import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyCertificate } from "../api/certificateApi";
import { QRCodeSVG } from "qrcode.react";

export default function VerifyCertificate() {
  const params = useParams();
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState(params.studentId || "");
  const [certificateId, setCertificateId] = useState(params.certificateId || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const hasAutoVerified = useRef(false);

  const handleVerify = useCallback(async () => {
    const trimmedStudentId = studentId?.trim();
    const certIdNumber = Number(certificateId);
    if (!trimmedStudentId || !certificateId || isNaN(certIdNumber)) {
      setResult({ verified: false, error: "Invalid Input", message: "Student ID and Certificate ID are required. Certificate ID must be a valid numeric identifier." });
      setStage(4); return;
    }
    setLoading(true); setResult(null); setStage(1);
    try {
      const res = await verifyCertificate(trimmedStudentId, certIdNumber);
      await new Promise(r => setTimeout(r, 1200)); setStage(2);
      await new Promise(r => setTimeout(r, 1200)); setStage(3);
      await new Promise(r => setTimeout(r, 800));
      setResult(res.data); setStage(4);
    } catch (err) {
      setResult({ verified: false, error: "Server Connection Error", message: err.response?.data?.message || "Could not connect to the verification server. Please verify your connection and try again." });
      setStage(4);
    } finally { setLoading(false); }
  }, [studentId, certificateId]);

  useEffect(() => {
    if (params.studentId && params.certificateId && !hasAutoVerified.current) {
      hasAutoVerified.current = true;
      handleVerify();
    }
  }, [params.studentId, params.certificateId, handleVerify]);

  const statusRow = (active, completed, text) => (
    <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px", color: active ? "#2563eb" : completed ? "#10b981" : "#94a3b8", fontWeight: active || completed ? "600" : "400", padding: "11px 18px", borderRadius: "12px", background: active ? "#eff6ff" : "transparent", transition: "all 0.4s cubic-bezier(0.4,0,0.2,1)", fontSize: "0.95rem" }}>
      {completed ? "✨" : active
        ? <div style={{ border: "2px solid #2563eb", borderTop: "2px solid transparent", borderRadius: "50%", width: "16px", height: "16px", animation: "spin 0.8s linear infinite", flexShrink: 0 }} />
        : "○"}
      {text}
    </div>
  );

  return (
    <div style={{ padding: "40px 16px", maxWidth: "720px", margin: "0 auto", fontFamily: "'Inter', system-ui, sans-serif", color: "#0f172a", minHeight: "100vh", background: "radial-gradient(at top left, #f8fafc, #f1f5f9)" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(15px); } to { opacity:1; transform:translateY(0); } }
        @keyframes subtleScale { from { transform:scale(0.98); } to { transform:scale(1); } }
        .vc-card { background:#fff; padding:22px; border-radius:20px; border:1px solid #f1f5f9; margin-bottom:18px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05); }
        .vc-input { width:100%; padding:15px 16px; border-radius:14px; border:1.5px solid #e2e8f0; font-size:15px; outline:none; transition:all 0.2s; box-sizing:border-box; font-family:inherit; }
        .vc-input:focus { border-color:#2563eb !important; box-shadow:0 0 0 4px rgba(37,99,235,0.1); }
        .vc-verify-btn { width:100%; padding:17px; background:#0f172a; color:#fff; border:none; border-radius:14px; font-weight:700; cursor:pointer; font-size:16px; transition:all 0.2s; font-family:inherit; margin-top:4px; }
        .vc-verify-btn:hover { background:#1e293b; transform:translateY(-1px); }
        .vc-input-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px; }
        @media (max-width: 540px) {
          .vc-input-grid { grid-template-columns:1fr; gap:10px; }
          .vc-outer { padding:32px 20px !important; }
          .vc-title { font-size:24px !important; }
          .vc-hash-grid { grid-template-columns:1fr !important; }
          .vc-detail-grid { grid-template-columns:1fr !important; }
        }
        @media (max-width: 380px) {
          .vc-outer { padding:24px 14px !important; }
        }
      `}</style>

      <div className="vc-outer" style={{ backgroundColor: "#fff", borderRadius: "28px", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.08)", padding: "44px 40px", border: "1px solid rgba(255,255,255,0.7)", animation: "fadeIn 0.6s ease-out" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{ fontSize: "52px", marginBottom: "14px", display: "inline-block", filter: "drop-shadow(0 8px 8px rgba(0,0,0,0.1))" }}>🛡️</div>
          <h2 className="vc-title" style={{ fontSize: "28px", fontWeight: "900", margin: 0, color: "#0f172a", letterSpacing: "-0.025em" }}>Credential Vault</h2>
          <p style={{ color: "#64748b", marginTop: "8px", fontSize: "15px", fontWeight: "500" }}>
            Decentralized Validation Protocol <span style={{ color: "#2563eb" }}>v2.0</span>
          </p>
        </div>

        {/* Input form */}
        {!params.studentId && stage === 0 && (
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

        {/* Loading */}
        {loading && (
          <div style={{ padding: "8px 0", animation: "fadeIn 0.3s ease" }}>
            <div style={{ maxWidth: "380px", margin: "0 auto", background: "#f8fafc", padding: "22px", borderRadius: "22px", border: "1px solid #f1f5f9" }}>
              {statusRow(stage === 1, stage > 1, "Getting certificate metadata...")}
              {statusRow(stage === 2, stage > 2, "Recalculating SHA-256 hash...")}
              {statusRow(stage === 3, stage > 3, "Matching blockchain consensus...")}
            </div>
          </div>
        )}

        {/* Result */}
        {stage === 4 && result && (
          <div style={{ animation: "fadeIn 0.6s cubic-bezier(0.16,1,0.3,1)" }}>
            {result.verified ? (
              <>
                {/* Success banner */}
                <div style={{ background: "linear-gradient(135deg,#10b981 0%,#059669 100%)", padding: "22px", borderRadius: "20px", textAlign: "center", marginBottom: "28px", color: "#fff", boxShadow: "0 10px 20px -5px rgba(16,185,129,0.3)" }}>
                  <h3 style={{ margin: 0, fontWeight: "900", fontSize: "19px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                    <span style={{ background: "rgba(255,255,255,0.2)", borderRadius: "50%", width: "28px", height: "28px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px" }}>✓</span>
                    Authenticity Confirmed
                  </h3>
                  <p style={{ margin: "7px 0 0 0", fontSize: "13px", opacity: 0.9, fontWeight: "500" }}>Immutable Record Matched Successfully</p>
                </div>

                {/* Recipient / Dynamic Data */}
                <div className="vc-card">
                  <h4 style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", marginBottom: "16px", letterSpacing: "0.05em" }}>🎓 Authenticated Data</h4>
                  <div className="vc-detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                    {result.extractedData && Object.keys(result.extractedData).length > 0 ? (
                      Object.entries(result.extractedData).map(([key, value]) => (
                        <div key={key}>
                          <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "4px" }}>{key}</span>
                          <b style={{ fontSize: "16px", color: "#1e293b", wordBreak: "break-word" }}>{value}</b>
                        </div>
                      ))
                    ) : (
                      <>
                        <div><span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "4px" }}>Full Name</span><b style={{ fontSize: "16px", color: "#1e293b" }}>{result.studentName}</b></div>
                        <div><span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "4px" }}>Roll Number</span><b style={{ fontSize: "16px", color: "#1e293b" }}>{studentId}</b></div>
                        <div style={{ gridColumn: "span 2" }}><span style={{ fontSize: "11px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "4px" }}>Course of Study</span><b style={{ fontSize: "16px", color: "#1e293b" }}>{result.courseName}</b></div>
                      </>
                    )}
                  </div>
                </div>

                {/* QR Code */}
                {result.qrCodeUrl && (
                  <div style={{ background: "#fff", padding: "22px", borderRadius: "20px", marginBottom: "16px", textAlign: "center", border: "1px solid #f1f5f9" }}>
                    <h4 style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: "800", marginBottom: "16px", letterSpacing: "0.05em" }}>Verify Anywhere</h4>
                    <QRCodeSVG value={result.qrCodeUrl} size={140} level="H" includeMargin={true} />
                    <p style={{ fontSize: "12px", color: "#64748b", marginTop: "12px" }}>Scan this QR code to view the official record.</p>
                  </div>
                )}

                {/* Crypto evidence */}
                <div style={{ background: "#1e293b", padding: "22px", borderRadius: "20px", marginBottom: "16px" }}>
                  <h4 style={{ fontSize: "11px", textTransform: "uppercase", color: "#64748b", fontWeight: "800", marginBottom: "16px", letterSpacing: "0.05em" }}>🔐 Cryptographic Evidence</h4>
                  <div style={{ marginBottom: "18px" }}>
                    <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#10b981", fontWeight: "800", display: "block", marginBottom: "6px" }}>Recalculated SHA-256</span>
                    <code style={{ fontSize: "11px", wordBreak: "break-all", color: "#d1d5db", background: "rgba(255,255,255,0.05)", padding: "10px", borderRadius: "10px", display: "block", border: "1px solid rgba(255,255,255,0.1)", fontFamily: "'Roboto Mono', monospace" }}>{result.certificateHash}</code>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", textTransform: "uppercase", color: "#2563eb", fontWeight: "800", display: "block", marginBottom: "6px" }}>Blockchain Proof</span>
                    <code style={{ fontSize: "11px", wordBreak: "break-all", color: "#94a3b8", display: "block", marginTop: "4px", fontFamily: "'Roboto Mono', monospace" }}>{result.transactionHash}</code>
                  </div>
                </div>

                <a href={result.pdfUrl} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", padding: "17px", backgroundColor: "#0f172a", color: "#fff", textDecoration: "none", borderRadius: "16px", fontWeight: "700", fontSize: "15px", transition: "all 0.2s" }}>
                  📄 Access Official Certificate
                </a>
              </>
            ) : (
              /* Failure */
              <div style={{ backgroundColor: "#fff1f2", border: "1px solid #ffe4e6", padding: "36px 28px", borderRadius: "24px", textAlign: "center", animation: "subtleScale 0.3s ease" }}>
                <div style={{ fontSize: "48px", marginBottom: "14px" }}>🚫</div>
                <h3 style={{ color: "#9f1239", margin: "0", fontSize: "20px", fontWeight: "800" }}>{result.error || "Validation Failed"}</h3>
                <p style={{ color: "#be123c", fontSize: "14px", marginTop: "10px", lineHeight: "1.5", fontWeight: "500" }}>
                  {result.message || "The provided cryptographic keys do not match our secure ledger."}
                </p>
                {result.error && result.error !== "Validation Failed" && (
                  <p style={{ color: "#991b1b", fontSize: "12px", marginTop: "6px", fontWeight: "600" }}>Error code: {result.error}</p>
                )}

                {result.certificateHash && result.transactionHash && (
                  <div style={{ marginTop: "14px", textAlign: "left", background: "#fff", padding: "16px", borderRadius: "14px", border: "1px solid #ffe4e6" }}>
                    <div style={{ marginBottom: "8px", color: "#475569", fontSize: "12px", fontWeight: "700" }}>Verification details</div>
                    <div className="vc-hash-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px", color: "#334155" }}>
                      <div><strong>Certificate Hash</strong><div style={{ wordBreak: "break-all", marginTop: "3px" }}>{result.certificateHash}</div></div>
                      <div><strong>Blockchain Tx</strong><div style={{ wordBreak: "break-all", marginTop: "3px" }}>{result.transactionHash}</div></div>
                    </div>
                  </div>
                )}

                {result.studentName && (
                  <div style={{ marginTop: "26px", textAlign: "left", background: "#ffffff", padding: "18px", borderRadius: "14px", border: "1px solid #ffe4e6", animation: "fadeIn 0.5s ease" }}>
                    <span style={{ fontSize: "10px", textTransform: "uppercase", color: "#94a3b8", fontWeight: "800", display: "block", marginBottom: "10px", letterSpacing: "0.05em" }}>📋 Database Record Found</span>
                    <div className="vc-detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", fontSize: "13px", marginBottom: "10px" }}>
                      <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Recipient Name</span><strong style={{ color: "#1e293b" }}>{result.studentName}</strong></div>
                      <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Roll Number</span><strong style={{ color: "#1e293b" }}>{result.studentId}</strong></div>
                      <div style={{ gridColumn: "span 2" }}><span style={{ color: "#94a3b8", display: "block", fontSize: "11px" }}>Course Name</span><strong style={{ color: "#1e293b" }}>{result.courseName}</strong></div>
                    </div>
                    {result.certificateHash && (
                      <div style={{ paddingTop: "10px", borderTop: "1px solid #f1f5f9" }}>
                        <span style={{ color: "#94a3b8", display: "block", fontSize: "11px", marginBottom: "4px" }}>Database Hash</span>
                        <code style={{ fontSize: "10px", wordBreak: "break-all", color: "#64748b", background: "#f8fafc", padding: "6px 10px", borderRadius: "6px", display: "block", border: "1px solid #e2e8f0", fontFamily: "monospace" }}>{result.certificateHash}</code>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <button onClick={() => { setStage(0); setStudentId(""); setCertificateId(""); navigate("/public-verify"); }} style={{ width: "100%", background: "none", border: "none", color: "#64748b", marginTop: "28px", cursor: "pointer", fontSize: "14px", fontWeight: "600", padding: "8px", fontFamily: "inherit" }}>
              ← Verify New Credential
            </button>
          </div>
        )}

        <div style={{ marginTop: "44px", paddingTop: "26px", borderTop: "1.5px solid #f1f5f9", fontSize: "11px", color: "#94a3b8", textAlign: "center", lineHeight: "1.8" }}>
          Powered by <b>Distributed Ledger Technology</b>. Cryptographic verification ensures digital assets remain exactly as issued.
        </div>
      </div>
    </div>
  );
}