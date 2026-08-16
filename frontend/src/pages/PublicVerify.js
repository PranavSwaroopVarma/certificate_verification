import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function PublicVerify() {
  const [rollNo, setRollNo] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const navigate = useNavigate();

  const handleVerify = (e) => {
    e.preventDefault();
    if (!rollNo || !credentialId) {
      alert("Please enter both Student ID and Credential ID");
      return;
    }
    navigate(`/verify/${rollNo}/${credentialId}`);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", flexDirection: "column" }}>
      <style>{`
        .pv-container { max-width: 480px; width: 100%; margin: 60px auto; padding: 40px 36px; background: #ffffff; border-radius: 24px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04); text-align: center; box-sizing: border-box; }
        .pv-input { width: 100%; padding: 14px 16px; border-radius: 12px; border: 1.5px solid #e2e8f0; font-size: 1rem; outline: none; transition: border-color 0.2s; box-sizing: border-box; font-family: inherit; }
        .pv-input:focus { border-color: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,0.12); }
        .pv-btn { width: 100%; padding: 16px; border-radius: 12px; border: none; background: #10b981; color: white; font-size: 1rem; font-weight: 700; cursor: pointer; margin-top: 10px; transition: background 0.2s, transform 0.15s; font-family: inherit; }
        .pv-btn:hover { background: #059669; transform: translateY(-1px); }
        .pv-btn:active { transform: translateY(0); }
        @media (max-width: 560px) {
          .pv-container { margin: 30px 16px; padding: 32px 22px; border-radius: 18px; }
        }
        @media (max-width: 380px) {
          .pv-container { margin: 20px 10px; padding: 26px 16px; }
        }
      `}</style>

      <Navbar />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
        <div className="pv-container">
          <div style={{ fontSize: "3rem", marginBottom: "10px" }}>🛡️</div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: "800", color: "#0f172a", marginBottom: "10px", letterSpacing: "-0.5px" }}>
            Verify Credential
          </h1>
          <p style={{ color: "#64748b", marginBottom: "28px", lineHeight: "1.6", fontSize: "0.95rem" }}>
            Enter the official details below to validate the authenticity of the issued certificate.
          </p>

          <form onSubmit={handleVerify}>
            <div style={{ textAlign: "left", marginBottom: "18px" }}>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "700", color: "#64748b", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Student Roll Number / ID
              </label>
              <input
                className="pv-input"
                placeholder="e.g. STU12345"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
              />
            </div>

            <div style={{ textAlign: "left", marginBottom: "18px" }}>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "700", color: "#64748b", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Credential ID
              </label>
              <input
                className="pv-input"
                placeholder="Enter unique certificate ID"
                value={credentialId}
                onChange={(e) => setCredentialId(e.target.value)}
              />
            </div>

            <button type="submit" className="pv-btn">Verify Authenticity</button>
          </form>

          <p style={{ marginTop: "22px", fontSize: "0.78rem", color: "#94a3b8" }}>
            Secured by Blockchain Technology
          </p>
        </div>
      </div>
    </div>
  );
}