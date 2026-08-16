import React, { useState } from "react";
import { loginUser } from "../api/authApi";
import { useNavigate } from "react-router-dom";
import Lottie from "lottie-react";
import loginAnimation from "../assets/login-animation.json";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ input: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async () => {
    if (!form.input || !form.password) { setMessage("Please fill all fields"); return; }
    setLoading(true);
    try {
      const res = await loginUser(form);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("username", res.data.username);
      localStorage.setItem("email", res.data.email);
      localStorage.setItem("roles", JSON.stringify(res.data.roles));
      if (res.data.studentId) {
        localStorage.setItem("studentId", res.data.studentId);
        localStorage.setItem("studentName", res.data.studentName);
      }
      setMessage("Identity confirmed. Accessing Vault...");
      setTimeout(() => {
        if (res.data.roles.includes("ROLE_ADMIN")) navigate("/admin");
        else navigate("/student");
      }, 800);
    } catch (err) {
      setMessage(err.response?.data?.error || "Invalid credentials provided");
    } finally { setLoading(false); }
  };

  const handleKey = (e) => { if (e.key === "Enter") handleLogin(); };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", padding: "20px", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .login-card { display:flex; border-radius:28px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5); background:#fff; overflow:hidden; width:980px; max-width:95%; min-height:580px; animation:fadeIn 0.8s cubic-bezier(0.16,1,0.3,1); }
        .login-image-pane { flex:1.2; display:flex; flex-direction:column; justify-content:center; align-items:center; background:linear-gradient(180deg,#f8fafc 0%,#eef2ff 100%); padding:40px; border-right:1px solid #f1f5f9; }
        .login-form-pane { flex:1; padding:56px 48px; display:flex; flex-direction:column; justify-content:center; }
        .login-input { width:100%; padding:14px 18px; background:#f1f5f9; border:2px solid transparent; border-radius:14px; font-size:15px; color:#1e293b; outline:none; transition:all 0.2s; box-sizing:border-box; }
        .login-input:focus { border-color:#4f46e5 !important; background:#fff !important; box-shadow:0 0 0 4px rgba(79,70,229,0.1); }
        .login-btn { width:100%; background:#4f46e5; color:white; padding:17px; margin-top:10px; border:none; border-radius:14px; font-size:16px; font-weight:700; cursor:pointer; transition:all 0.3s; box-shadow:0 10px 15px -3px rgba(79,70,229,0.4); }
        .login-btn:hover { background:#4338ca !important; transform:translateY(-2px); box-shadow:0 20px 25px -5px rgba(79,70,229,0.4); }
        .login-btn:active { transform:translateY(0); }
        @media (max-width: 680px) {
          .login-image-pane { display:none !important; }
          .login-form-pane { padding:40px 28px; }
          .login-card { width:100%; max-width:100%; border-radius:20px; min-height:auto; }
        }
        @media (max-width: 400px) {
          .login-form-pane { padding:30px 18px; }
        }
      `}</style>

      <div className="login-card">
        {/* Left animation pane */}
        <div className="login-image-pane">
          <div style={{ width: "100%", maxWidth: "380px" }}>
            <Lottie animationData={loginAnimation} loop />
          </div>
          <h3 style={{ color: "#0f172a", marginTop: "28px", fontWeight: "800", textAlign: "center" }}>Secured by CertiChain</h3>
          <p style={{ color: "#64748b", textAlign: "center", fontSize: "14px", lineHeight: "1.6" }}>
            Your academic achievements,<br />permanently safe on the ledger.
          </p>
        </div>

        {/* Right form pane */}
        <div className="login-form-pane">
          <div style={{ display: "inline-block", padding: "6px 14px", background: "#eef2ff", color: "#4f46e5", borderRadius: "100px", fontSize: "12px", fontWeight: "800", letterSpacing: "0.5px", marginBottom: "20px", width: "fit-content" }}>
            SECURE ACCESS
          </div>
          <h2 style={{ color: "#0f172a", fontSize: "30px", fontWeight: "900", margin: "0 0 10px 0", letterSpacing: "-1px" }}>Welcome Back</h2>
          <p style={{ color: "#64748b", marginBottom: "32px", fontSize: "15px" }}>Sign in to manage your credentials.</p>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#475569", marginBottom: "8px", paddingLeft: "4px" }}>Institutional Email</label>
            <input className="login-input" type="text" name="input" placeholder="Email or Username" value={form.input} onChange={handleChange} onKeyDown={handleKey} />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#475569", marginBottom: "8px", paddingLeft: "4px" }}>Security Password</label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input className="login-input" type={showPassword ? "text" : "password"} name="password" placeholder="Enter your password" value={form.password} onChange={handleChange} onKeyDown={handleKey} style={{ paddingRight: "50px" }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "14px", background: "none", border: "none", cursor: "pointer", color: "#94a3b8", fontSize: "18px", padding: "0" }}>
                {showPassword ? "👁️‍🗨️" : "👁️"}
              </button>
            </div>
          </div>

          <button className="login-btn" onClick={handleLogin} disabled={loading}>
            {loading ? "Decrypting..." : "Sign In to Vault"}
          </button>

          <p style={{ marginTop: "24px", color: "#64748b", fontSize: "14px", textAlign: "center" }}>
            New to CertiChain?{" "}
            <span style={{ color: "#4f46e5", cursor: "pointer", fontWeight: "700", marginLeft: "4px" }} onClick={() => navigate("/register")}>
              Create Identity
            </span>
          </p>

          {message && (
            <div style={{ marginTop: "16px", padding: "12px", borderRadius: "10px", textAlign: "center", fontSize: "14px", fontWeight: "600", backgroundColor: message.includes("confirmed") ? "#f0fdf4" : "#fef2f2", color: message.includes("confirmed") ? "#16a34a" : "#dc2626", border: `1px solid ${message.includes("confirmed") ? "#bbf7d0" : "#fecaca"}` }}>
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}