import React, { useEffect, useState } from "react";
import { fetchStudentCertificates } from "../api/certificateApi";
import { QRCodeCanvas } from "qrcode.react";
import Navbar from "../components/Navbar";

export default function StudentDashboard() {
  const studentId = localStorage.getItem("studentId");
  const studentName = localStorage.getItem("studentName");

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    const loadCertificates = async () => {
      try {
        const res = await fetchStudentCertificates(studentId);
        if (Array.isArray(res.data)) {
          setCertificates(res.data);
        } else if (res.data && Array.isArray(res.data.certificates)) {
          setCertificates(res.data.certificates);
        } else {
          setCertificates([]);
        }
      } catch (err) {
        console.error("Fetch error:", err);
        setCertificates([]);
      } finally { setLoading(false); }
    };
    if (studentId) loadCertificates();
  }, [studentId]);

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", paddingBottom: "80px" }}>
      <style>{`
        .sd-container { max-width: 1200px; margin: 0 auto; padding: 32px 24px; font-family: 'Inter', system-ui, sans-serif; }
        .sd-header { background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 48px 40px; border-radius: 24px; color: #ffffff; margin-bottom: 44px; box-shadow: 0 20px 50px rgba(0,0,0,0.15); }
        .sd-header-inner { display: flex; justify-content: space-between; align-items: center; gap: 20px; flex-wrap: wrap; }
        .sd-header h1 { margin: 0; font-size: 2.4rem; font-weight: 850; letter-spacing: -1px; }
        .sd-cred-count { text-align: right; background: rgba(255,255,255,0.06); padding: 14px 22px; border-radius: 16px; flex-shrink: 0; }
        .sd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 28px; }
        .sd-card { background: #ffffff; border-radius: 24px; padding: 28px; display: flex; flex-direction: column; transition: all 0.3s cubic-bezier(0.4,0,0.2,1); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; position: relative; box-sizing: border-box; }
        .sd-label { font-size: 0.68rem; color: #94a3b8; text-transform: uppercase; font-weight: 700; letter-spacing: 0.05em; margin-bottom: 5px; }
        .sd-id-box { background: #f8fafc; padding: 11px 14px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #e2e8f0; margin-bottom: 18px; }
        .sd-qr-wrapper { background: #f1f5f9; padding: 22px; border-radius: 20px; display: flex; flex-direction: column; align-items: center; margin: 8px 0 22px 0; }
        .sd-btn-row { display: flex; gap: 10px; margin-top: auto; }
        .sd-btn-primary { flex: 1; padding: 13px; border-radius: 12px; border: none; background: #10b981; color: white; cursor: pointer; font-weight: 700; font-size: 0.88rem; transition: all 0.2s; font-family: inherit; }
        .sd-btn-primary:hover { background: #059669; transform: translateY(-1px); }
        .sd-btn-secondary { flex: 1; padding: 13px; border-radius: 12px; border: 1.5px solid #e2e8f0; background: white; cursor: pointer; font-weight: 600; color: #475569; font-size: 0.88rem; transition: all 0.2s; font-family: inherit; }
        .sd-btn-secondary:hover { border-color: #10b981; color: #10b981; }
        @media (max-width: 700px) {
          .sd-container { padding: 20px 14px; }
          .sd-header { padding: 32px 22px; border-radius: 18px; margin-bottom: 28px; }
          .sd-header h1 { font-size: 1.7rem; }
          .sd-grid { grid-template-columns: 1fr; gap: 18px; }
          .sd-card { padding: 22px 18px; }
        }
        @media (max-width: 440px) {
          .sd-header h1 { font-size: 1.4rem; }
          .sd-cred-count { padding: 10px 14px; }
        }
      `}</style>

      <Navbar />

      <div className="sd-container">
        {/* Header */}
        <header className="sd-header">
          <div className="sd-header-inner">
            <div>
              <h1>{studentName || "Scholar Profile"}</h1>
              <p style={{ color: "#94a3b8", marginTop: "10px", fontSize: "1rem" }}>
                Student ID: <span style={{ color: "#10b981", fontWeight: "700" }}>{studentId}</span>
              </p>
            </div>
            <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
              <div className="sd-cred-count">
                <div style={{ fontSize: "2.2rem", fontWeight: "800", lineHeight: 1 }}>{certificates.length}</div>
                <div style={{ fontSize: "0.68rem", color: "#94a3b8", textTransform: "uppercase", marginTop: "4px", fontWeight: "700" }}>Credentials</div>
              </div>
            </div>
          </div>
        </header>

        {/* Section header */}
        <section>
          <div style={{ display: "flex", alignItems: "center", marginBottom: "30px", gap: "12px" }}>
            <div style={{ width: "6px", height: "24px", background: "#10b981", borderRadius: "3px", flexShrink: 0 }} />
            <h2 style={{ margin: 0, fontSize: "1.6rem", fontWeight: "800", color: "#0f172a" }}>Verified Achievements</h2>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "80px 20px", color: "#64748b", fontWeight: "500" }}>
              Syncing with digital ledger...
            </div>
          ) : certificates.length === 0 ? (
            <div style={{ textAlign: "center", padding: "80px 20px", color: "#64748b" }}>
              <div style={{ fontSize: "3rem", marginBottom: "16px" }}>🎓</div>
              <p style={{ fontWeight: "600" }}>No credentials yet. Check back after certificates are issued.</p>
            </div>
          ) : (
            <div className="sd-grid">
              {certificates.map((cert) => {
                const directVerifyUrl = `${window.location.origin}/verify/${cert.studentId}/${cert.certificateId}`;
                const publicPortalUrl = `${window.location.origin}/public-verify`;
                const formattedDate = new Date(cert.issuedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

                return (
                  <div
                    key={cert.certificateId}
                    className="sd-card"
                    style={hoveredId === cert.certificateId ? { transform: "translateY(-10px)", borderColor: "#10b981", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.1)" } : {}}
                    onMouseEnter={() => setHoveredId(cert.certificateId)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <div style={{ marginBottom: "18px" }}>
                      <span style={{ background: "#f0fdf4", color: "#15803d", padding: "5px 11px", borderRadius: "8px", fontSize: "0.72rem", fontWeight: "800", border: "1px solid #dcfce7" }}>
                        ✓ VERIFIED RECORD
                      </span>
                    </div>

                    <div className="sd-label">Certificate Name</div>
                    <div style={{ fontSize: "1.25rem", color: "#0f172a", fontWeight: "800", marginBottom: "18px", lineHeight: "1.2", wordBreak: "break-word" }}>
                      {cert.certificateName?.replace(/_/g, " ").replace(".pdf", "")}
                    </div>

                    <div className="sd-label">Date of Issue</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#1e293b", fontSize: "0.95rem", fontWeight: "600", marginBottom: "18px" }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                      {formattedDate}
                    </div>

                    <div className="sd-label">Credential ID</div>
                    <div className="sd-id-box">
                      <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: "0.78rem", color: "#475569", fontWeight: "600" }}>{cert.certificateId}</span>
                      <button onClick={() => { navigator.clipboard.writeText(cert.certificateId); alert("Credential ID copied!"); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", display: "flex", padding: "2px" }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                      </button>
                    </div>

                    <div className="sd-qr-wrapper">
                      <QRCodeCanvas value={directVerifyUrl} size={130} fgColor="#0f172a" />
                      <p style={{ fontSize: "0.62rem", color: "#64748b", marginTop: "14px", fontWeight: "700", letterSpacing: "1px" }}>SCAN TO VALIDATE</p>
                    </div>

                    <div className="sd-btn-row">
                      <button className="sd-btn-secondary" onClick={() => window.open(directVerifyUrl, "_blank")}>Verify Record</button>
                      <button className="sd-btn-primary" onClick={() => { navigator.clipboard.writeText(publicPortalUrl); alert("Verification portal link copied! Shared parties will need your Roll No and Credential ID."); }}>Share Portal</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}