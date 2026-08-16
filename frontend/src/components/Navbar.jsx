import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const username = localStorage.getItem("username");
  const roles = JSON.parse(localStorage.getItem("roles") || "[]");
  const roleLabel = roles.includes("ROLE_ADMIN") ? "Administrator" : "Student";

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <nav style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "12px 24px",
      backgroundColor: "#1e293b",
      color: "#f8fafc",
      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
      position: "sticky",
      top: 0,
      zIndex: 1000,
      borderBottom: "1px solid rgba(255,255,255,0.05)",
    }}>
      <style>{`
        @media (max-width: 600px) {
          .nav-right { display: none !important; }
          .nav-menu-open { display: flex !important; flex-direction: column; align-items: flex-start; gap: 12px; position: absolute; top: 60px; left: 0; right: 0; background: #1e293b; padding: 20px 24px; border-top: 1px solid rgba(255,255,255,0.08); z-index: 999; }
          .hamburger { display: flex !important; }
        }
        @media (min-width: 601px) {
          .hamburger { display: none !important; }
          .nav-mobile-menu { display: none !important; }
        }
        .nav-logo { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; background: linear-gradient(to right, #ffffff, #94a3b8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; cursor: pointer; }
        .nav-logout-btn { background: transparent; color: #94a3b8; border: 1px solid #334155; padding: 8px 18px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.2s ease; }
        .nav-logout-btn:hover { background: #ef4444 !important; border-color: #ef4444 !important; color: white !important; }
      `}</style>

      {/* Logo */}
      <div className="nav-logo" onClick={() => navigate("/")}>
        CertiChain<span style={{ color: "#10b981" }}>.</span>
      </div>

      {/* Desktop right */}
      <div className="nav-right" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <div style={{ textAlign: "right", paddingRight: "15px", borderRight: "1px solid rgba(255,255,255,0.1)" }}>
          <span style={{ display: "block", fontSize: "15px", fontWeight: "600", color: "#ffffff" }}>{username}</span>
          <div style={{ fontSize: "11px", textTransform: "uppercase", fontWeight: "700", letterSpacing: "1px", color: "#10b981", marginTop: "2px" }}>{roleLabel}</div>
        </div>
        <button
          className="nav-logout-btn"
          onClick={logout}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={isHovered ? { background: "#ef4444", borderColor: "#ef4444", color: "white" } : {}}
        >
          Logout
        </button>
      </div>

      {/* Hamburger icon (mobile) */}
      <button
        className="hamburger"
        onClick={() => setMenuOpen(!menuOpen)}
        style={{ display: "none", background: "none", border: "none", cursor: "pointer", padding: "4px", flexDirection: "column", gap: "5px" }}
        aria-label="Toggle menu"
      >
        <span style={{ display: "block", width: "22px", height: "2px", background: "#f8fafc", borderRadius: "2px", transition: "all 0.3s", transform: menuOpen ? "rotate(45deg) translate(5px,5px)" : "none" }} />
        <span style={{ display: "block", width: "22px", height: "2px", background: "#f8fafc", borderRadius: "2px", opacity: menuOpen ? 0 : 1, transition: "all 0.3s" }} />
        <span style={{ display: "block", width: "22px", height: "2px", background: "#f8fafc", borderRadius: "2px", transition: "all 0.3s", transform: menuOpen ? "rotate(-45deg) translate(5px,-5px)" : "none" }} />
      </button>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="nav-menu-open">
          <div>
            <span style={{ display: "block", fontSize: "15px", fontWeight: "600", color: "#ffffff" }}>{username}</span>
            <div style={{ fontSize: "11px", textTransform: "uppercase", fontWeight: "700", letterSpacing: "1px", color: "#10b981", marginTop: "2px" }}>{roleLabel}</div>
          </div>
          <button className="nav-logout-btn" onClick={logout}>Logout</button>
        </div>
      )}
    </nav>
  );
}