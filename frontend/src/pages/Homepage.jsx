import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchStudentCertificates } from "../api/certificateApi";

const primaryColor = "#4a90e2";
const secondaryColor = "#002d72";
const lightGray = "#f9f9fb";

export default function Homepage() {
  const navigate = useNavigate();
  const username = localStorage.getItem("username");
  const studentId = localStorage.getItem("studentId");

  const [activeTab, setActiveTab] = useState("myCertificates");
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    const load = async () => {
      try {
        const res = await fetchStudentCertificates(studentId);
        setCertificates(res.data);
      } catch (err) {
        console.error("Failed to load certificates:", err);
      } finally { setLoading(false); }
    };
    load();
  }, [studentId]);

  const handleLogout = () => { localStorage.clear(); navigate("/login"); };
  const handleVerifyPage = () => navigate("/verify");

  const renderCertificates = () => {
    if (loading) return <p style={{ color: secondaryColor }}>Loading certificates...</p>;
    if (certificates.length === 0) return <p style={{ color: secondaryColor }}>No certificates issued yet. Time to earn some!</p>;
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px" }}>
        {certificates.map((cert) => (
          <div
            key={cert.certificateId}
            style={{
              backgroundColor: "white", padding: "22px", borderRadius: "12px",
              boxShadow: hoveredCard === cert.certificateId ? "0 12px 25px rgba(0,0,0,0.15)" : "0 8px 20px rgba(0,0,0,0.08)",
              borderLeft: `5px solid ${primaryColor}`,
              transform: hoveredCard === cert.certificateId ? "translateY(-4px)" : "none",
              transition: "transform 0.2s, box-shadow 0.2s", cursor: "default",
            }}
            onMouseEnter={() => setHoveredCard(cert.certificateId)}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <h3 style={{ fontSize: "1.1rem", color: primaryColor, marginBottom: "10px", fontWeight: "600" }}>
              🏆 {cert.studentName} Certificate
            </h3>
            <p style={{ fontSize: "0.9rem", color: "#555", lineHeight: 1.6, margin: "5px 0" }}>
              <strong>ID:</strong> {cert.certificateId}
            </p>
            <p style={{ fontSize: "0.9rem", color: "#555", lineHeight: 1.6, margin: "5px 0" }}>
              <strong>Key:</strong>{" "}
              <code style={{ backgroundColor: lightGray, padding: "2px 4px", borderRadius: "4px", fontSize: "0.8rem" }}>
                {cert.certificateKey?.substring(0, 15)}...
              </code>
            </p>
            <p style={{ fontSize: "0.9rem", color: "#555", lineHeight: 1.6, margin: "5px 0" }}>
              <strong>Issued:</strong> {cert.issuedAt}
            </p>
            <button
              onClick={() => window.open(`http://localhost:8080${cert.pdfUrl}`, "_blank")}
              style={{ backgroundColor: "#2ecc71", color: "white", marginTop: "16px", padding: "11px 16px", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", fontSize: "0.88rem", width: "100%", transition: "background 0.2s" }}
            >
              ⬇️ Download PDF
            </button>
          </div>
        ))}
      </div>
    );
  };

  const renderVerifyPrompt = () => (
    <div style={{ backgroundColor: "white", padding: "36px", borderRadius: "12px", boxShadow: "0 8px 20px rgba(0,0,0,0.08)", borderLeft: "5px solid #f39c12", maxWidth: "560px" }}>
      <h3 style={{ fontSize: "1.2rem", color: "#f39c12", marginBottom: "10px", fontWeight: "600" }}>🔎 Verify External Certificate</h3>
      <p style={{ fontSize: "0.95rem", color: "#555", lineHeight: 1.6 }}>
        Use this tool to check the authenticity and validity of any certificate issued by the college.
      </p>
      <button onClick={handleVerifyPage} style={{ backgroundColor: "#f39c12", color: "white", marginTop: "22px", padding: "12px 20px", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", fontSize: "0.9rem", transition: "background 0.2s" }}>
        Go to Verification Page
      </button>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: lightGray, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        /* Sidebar overlay on mobile */
        .hp-sidebar { width:240px; background:${secondaryColor}; color:white; padding:20px; display:flex; flex-direction:column; flex-shrink:0; box-shadow:4px 0 10px rgba(0,0,0,0.1); z-index:200; transition:transform 0.3s ease; }
        .hp-overlay { display:none; }
        .hp-hamburger { display:none; }
        .hp-main { flex:1; padding:28px 36px; background:#ffffff; overflow-x:hidden; }

        @media (max-width: 768px) {
          .hp-sidebar { position:fixed; top:0; left:0; height:100%; transform:translateX(-100%); }
          .hp-sidebar.open { transform:translateX(0); }
          .hp-overlay { display:block; position:fixed; inset:0; background:rgba(0,0,0,0.4); z-index:199; }
          .hp-hamburger { display:flex !important; align-items:center; justify-content:center; position:fixed; top:14px; left:14px; z-index:300; background:${secondaryColor}; border:none; color:white; border-radius:8px; width:40px; height:40px; cursor:pointer; font-size:20px; box-shadow:0 4px 12px rgba(0,0,0,0.2); }
          .hp-main { padding:20px 16px; padding-top:68px; }
        }
        @media (max-width: 480px) {
          .hp-main { padding:16px 12px; padding-top:68px; }
        }
        .hp-nav-item { padding:13px 10px; cursor:pointer; font-size:0.95rem; margin-bottom:6px; transition:all 0.3s; border-radius:8px; display:flex; align-items:center; font-weight:500; opacity:0.75; }
        .hp-nav-item:hover { background:${primaryColor}; opacity:1; }
        .hp-nav-item.active { background:${primaryColor}; opacity:1; box-shadow:0 4px 8px rgba(74,144,226,0.3); }
        .hp-content-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:32px; padding-bottom:10px; border-bottom:1px solid #e0e0e0; flex-wrap:wrap; gap:12px; }
        @media (max-width: 480px) {
          .hp-content-header h1 { font-size:1.5rem !important; }
        }
      `}</style>

      {/* Mobile hamburger button */}
      <button className="hp-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>

      {/* Sidebar overlay */}
      {sidebarOpen && <div className="hp-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <div className={`hp-sidebar${sidebarOpen ? " open" : ""}`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px", paddingBottom: "15px", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <h2 style={{ fontSize: "1.5rem", fontWeight: "700", margin: 0 }}>CertiHub</h2>
          <button onClick={() => setSidebarOpen(false)} style={{ background: "none", border: "none", color: "white", cursor: "pointer", fontSize: "20px", opacity: 0.7, padding: "2px 6px", display: "none" }} className="hp-close-btn">✕</button>
        </div>

        <div className={`hp-nav-item${activeTab === "myCertificates" ? " active" : ""}`} onClick={() => { setActiveTab("myCertificates"); setSidebarOpen(false); }}>
          📜 <span style={{ marginLeft: "10px" }}>My Certificates</span>
        </div>
        <div className={`hp-nav-item${activeTab === "verifyExternal" ? " active" : ""}`} onClick={() => { setActiveTab("verifyExternal"); setSidebarOpen(false); }}>
          ✅ <span style={{ marginLeft: "10px" }}>Verify Certificate</span>
        </div>

        <div style={{ marginTop: "auto", paddingTop: "20px" }}>
          <button onClick={handleLogout} style={{ width: "100%", backgroundColor: "#ff6b6b", color: "white", border: "none", padding: "11px", borderRadius: "8px", fontWeight: "600", fontSize: "0.9rem", cursor: "pointer", transition: "background 0.2s" }}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="hp-main">
        <div className="hp-content-header">
          <h1 style={{ fontSize: "2rem", color: secondaryColor, fontWeight: "700", margin: 0 }}>Student Dashboard</h1>
          <div style={{ fontSize: "0.95rem", color: "#555", fontWeight: "500" }}>
            Welcome, <strong style={{ color: secondaryColor }}>{username}</strong>
          </div>
        </div>
        {activeTab === "myCertificates" ? renderCertificates() : renderVerifyPrompt()}
      </div>
    </div>
  );
}