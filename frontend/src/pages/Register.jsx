import React, { useState } from "react";
import { registerUser } from "../api/authApi";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async () => {
    if (!form.username || !form.email || !form.password) {
      setMessage("Please fill in all security fields");
      return;
    }
    setLoading(true);
    try {
      await registerUser(form);
      setMessage("Account secured! Redirecting to CertiChain Vault...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setMessage(err.response?.data?.error || "Registration failed. Try again.");
    } finally { setLoading(false); }
  };

  const handleKey = (e) => { if (e.key === "Enter") handleRegister(); };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", fontFamily: "'Inter', sans-serif", padding: "20px" }}>
      <style>{`
        @keyframes slideUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
        .reg-input { width:100%; padding:14px 18px; padding-right:50px; background:#f1f5f9; border:2px solid transparent; border-radius:14px; font-size:15px; color:#1e293b; outline:none; transition:all 0.2s; box-sizing:border-box; }
        .reg-input:focus { border-color:#4f46e5 !important; background:#fff !important; box-shadow:0 0 0 4px rgba(79,70,229,0.1); }
        .reg-btn { width:100%; padding:16px; background:#4f46e5; color:#fff; border:none; border-radius:14px; font-size:16px; font-weight:700; margin-top:10px; cursor:pointer; transition:all 0.3s; box-shadow:0 10px 15px -3px rgba(79,70,229,0.4); }
        .reg-btn:hover { background:#4338ca !important; transform:translateY(-2px); box-shadow:0 20px 25px -5px rgba(79,70,229,0.4); }
        .reg-btn:disabled { opacity:0.7; cursor:not-allowed; transform:none; }
        .reg-box { width:100%; max-width:440px; padding:44px 40px; background:#ffffff; border-radius:28px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5); text-align:center; animation:slideUp 0.6s cubic-bezier(0.16,1,0.3,1); }
        @media (max-width: 520px) { .reg-box { padding:32px 20px; border-radius:20px; } }
        @media (max-width: 360px) { .reg-box { padding:24px 14px; } }
      `}</style>

      <div className="reg-box">
        <div style={{ display: "inline-block", padding: "8px 16px", background: "#eef2ff", color: "#4f46e5", borderRadius: "100px", fontSize: "12px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
          CertiChain v1.0
        </div>
        <h2 style={{ fontSize: "28px", fontWeight: "900", color: "#0f172a", margin: "0 0 8px 0", letterSpacing: "-0.8px" }}>Create Identity</h2>
        <p style={{ color: "#64748b", fontSize: "15px", marginBottom: "30px", lineHeight: "1.5" }}>
          Secure your academic credentials on the blockchain.
        </p>

        {/* Full Name */}
        <div style={{ textAlign: "left", marginBottom: "18px" }}>
          <label style={{ fontSize: "13px", fontWeight: "700", color: "#334155", marginBottom: "8px", display: "block", paddingLeft: "4px" }}>Full Name</label>
          <input className="reg-input" name="username" placeholder="John Doe" value={form.username} onChange={handleChange} onKeyDown={handleKey} style={{ paddingRight: "18px" }} />
        </div>

        {/* Email */}
        <div style={{ textAlign: "left", marginBottom: "18px" }}>
          <label style={{ fontSize: "13px", fontWeight: "700", color: "#334155", marginBottom: "8px", display: "block", paddingLeft: "4px" }}>Institutional Email</label>
          <input className="reg-input" name="email" type="email" placeholder="name@university.edu" value={form.email} onChange={handleChange} onKeyDown={handleKey} style={{ paddingRight: "18px" }} />
        </div>

        {/* Password */}
        <div style={{ textAlign: "left", marginBottom: "18px" }}>
          <label style={{ fontSize: "13px", fontWeight: "700", color: "#334155", marginBottom: "8px", display: "block", paddingLeft: "4px" }}>Security Password</label>
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <input className="reg-input" name="password" type={showPassword ? "text" : "password"} placeholder="Min. 8 characters" value={form.password} onChange={handleChange} onKeyDown={handleKey} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "14px", background: "none", border: "none", cursor: "pointer", fontSize: "18px", color: "#64748b", padding: "0", display: "flex", alignItems: "center" }}>
              {showPassword ? "👁️‍🗨️" : "👁️"}
            </button>
          </div>
        </div>

        <button className="reg-btn" onClick={handleRegister} disabled={loading}>
          {loading ? "Securing Data..." : "Register Account"}
        </button>

        <div style={{ marginTop: "22px", fontSize: "14px", color: "#64748b" }}>
          Already have an account?{" "}
          <span style={{ color: "#4f46e5", cursor: "pointer", fontWeight: "700", marginLeft: "4px" }} onClick={() => navigate("/login")}>Sign In</span>
        </div>

        {message && (
          <p style={{ marginTop: "18px", fontSize: "14px", fontWeight: "600", color: message.includes("secured") ? "#059669" : "#e11d48", padding: "10px", borderRadius: "8px", backgroundColor: message.includes("secured") ? "#ecfdf5" : "#fff1f2" }}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}