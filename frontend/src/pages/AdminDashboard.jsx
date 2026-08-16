import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { issueCertificate } from "../api/certificateApi";
import { getAllStudents, updateStudent } from "../api/studentApi";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("add");
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState([]);
  const [isEditing, setIsEditing] = useState(false);

  const [student, setStudent] = useState({
    studentId: "", name: "", email: "", courseName: "CSE",
    degreeType: "B.Tech", academicYear: "", dateOfBirth: ""
  });
  const [studentMsg, setStudentMsg] = useState({ text: "", isError: false });
  const [certForm, setCertForm] = useState({ studentId: "", file: null });
  const [certMsg, setCertMsg] = useState({ text: "", isError: false });

  useEffect(() => {
    if (activeTab === "records") loadStudents();
  }, [activeTab]);

  const loadStudents = async () => {
    try { const res = await getAllStudents(); setStudents(res.data); }
    catch (err) { console.error("Failed to load students", err); }
  };

  const handleAddStudent = async () => {
    setLoading(true);
    try {
      if (isEditing) {
        await updateStudent(student.id || student._id, student);
        setStudentMsg({ text: "Student record updated successfully!", isError: false });
        setIsEditing(false);
      } else {
        await api.post("/admin/students", student);
        setStudentMsg({ text: "Student registered successfully!", isError: false });
      }
      setStudent({ studentId: "", name: "", email: "", courseName: "CSE", degreeType: "B.Tech", academicYear: "", dateOfBirth: "" });
    } catch (err) {
      setStudentMsg({ text: "Error saving student record", isError: true });
    } finally { setLoading(false); }
  };

  const handleEditClick = (s) => { setStudent(s); setIsEditing(true); setActiveTab("add"); setStudentMsg({ text: "", isError: false }); };

  const handleIssueCert = async () => {
    if (!certForm.file) return setCertMsg({ text: "Please upload a PDF", isError: true });
    setLoading(true);
    try {
      await issueCertificate(certForm.studentId, certForm.file);
      setCertMsg({ text: "Certificate issued successfully!", isError: false });
    } catch (err) { setCertMsg({ text: "Issuance failed", isError: true }); }
    finally { setLoading(false); }
  };

  const inputStyle = { width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #dfe6e9", fontSize: "1rem", boxSizing: "border-box", fontFamily: "inherit" };
  const labelStyle = { display: "block", marginBottom: "8px", fontSize: "0.88rem", fontWeight: "600", color: "#34495e" };
  const statusStyle = (isError) => ({ padding: "12px", borderRadius: "6px", marginTop: "14px", fontSize: "0.9rem", backgroundColor: isError ? "#fff5f5" : "#f0fff4", color: isError ? "#c53030" : "#2f855a", border: `1px solid ${isError ? "#feb2b2" : "#9ae6b4"}` });

  return (
    <div style={{ background: "#f4f7f6", minHeight: "100vh" }}>
      <style>{`
        .adm-container { max-width: 960px; margin: 0 auto; padding: 32px 20px; font-family: 'Inter', sans-serif; }
        .adm-tabs { display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid #eee; padding-bottom: 10px; flex-wrap: wrap; }
        .adm-tab-btn { padding: 9px 18px; cursor: pointer; border: none; border-radius: 6px; font-weight: 600; font-size: 0.9rem; transition: all 0.2s; }
        .adm-tab-btn.active { background: #3498db; color: white; }
        .adm-tab-btn.inactive { background: transparent; color: #7f8c8d; }
        .adm-tab-btn:hover { opacity: 0.85; }
        .adm-card { background: #fff; padding: 28px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #f0f0f0; }
        .adm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
        .adm-btn { width: 100%; background: #3498db; color: white; border: none; padding: 14px; border-radius: 8px; font-size: 1rem; font-weight: bold; cursor: pointer; margin-top: 10px; transition: background 0.2s; font-family: inherit; }
        .adm-btn:hover { background: #2980b9; }
        .adm-btn:disabled { opacity: 0.65; cursor: not-allowed; }
        .adm-radio-group { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 6px; }
        .adm-radio-opt { display: flex; align-items: center; gap: 5px; cursor: pointer; font-size: 0.9rem; }
        /* Responsive table */
        .adm-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; margin-top: 10px; border-radius: 8px; }
        .adm-table { width: 100%; border-collapse: collapse; min-width: 420px; }
        .adm-th { text-align: left; padding: 12px; border-bottom: 2px solid #eee; color: #7f8c8d; font-size: 0.85rem; white-space: nowrap; }
        .adm-td { padding: 12px; border-bottom: 1px solid #eee; font-size: 0.9rem; }
        .adm-action-btn { padding: 7px 14px; border-radius: 6px; border: none; cursor: pointer; font-size: 0.82rem; font-weight: 600; color: white; background: #f39c12; white-space: nowrap; }
        @media (max-width: 600px) {
          .adm-grid { grid-template-columns: 1fr; gap: 0; }
          .adm-card { padding: 20px 16px; }
          .adm-container { padding: 20px 12px; }
          .adm-tabs { gap: 6px; }
          .adm-tab-btn { padding: 8px 12px; font-size: 0.82rem; }
        }
      `}</style>

      <Navbar />
      <div className="adm-container">
        <h2 style={{ textAlign: "center", marginBottom: "28px", color: "#2c3e50", fontFamily: "'Inter', sans-serif", fontWeight: "700" }}>Admin Management</h2>

        {/* Tabs */}
        <div className="adm-tabs">
          <button className={`adm-tab-btn ${activeTab === "add" ? "active" : "inactive"}`} onClick={() => { setActiveTab("add"); setIsEditing(false); }}>
            {isEditing ? "✏️ Edit Record" : "➕ Add Student"}
          </button>
          <button className={`adm-tab-btn ${activeTab === "records" ? "active" : "inactive"}`} onClick={() => setActiveTab("records")}>
            📋 Student Records
          </button>
          <button className={`adm-tab-btn ${activeTab === "issue" ? "active" : "inactive"}`} onClick={() => setActiveTab("issue")}>
            🎓 Issue Certificate
          </button>
        </div>

        <div className="adm-card">
          {/* ADD / EDIT STUDENT */}
          {activeTab === "add" && (
            <section>
              <div className="adm-grid">
                <div style={{ marginBottom: "18px" }}>
                  <label style={labelStyle}>Student ID</label>
                  <input style={inputStyle} placeholder="STU-001" value={student.studentId} onChange={(e) => setStudent({ ...student, studentId: e.target.value })} />
                </div>
                <div style={{ marginBottom: "18px" }}>
                  <label style={labelStyle}>Full Name</label>
                  <input style={inputStyle} placeholder="John Doe" value={student.name} onChange={(e) => setStudent({ ...student, name: e.target.value })} />
                </div>
              </div>

              <div className="adm-grid">
                <div style={{ marginBottom: "18px" }}>
                  <label style={labelStyle}>Email Address</label>
                  <input style={inputStyle} type="email" placeholder="john@uni.edu" value={student.email} onChange={(e) => setStudent({ ...student, email: e.target.value })} />
                </div>
                <div style={{ marginBottom: "18px" }}>
                  <label style={labelStyle}>Date of Birth</label>
                  <input style={inputStyle} type="date" value={student.dateOfBirth} onChange={(e) => setStudent({ ...student, dateOfBirth: e.target.value })} />
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>Degree Type</label>
                <div className="adm-radio-group">
                  {["B.Tech", "M.Tech", "PhD"].map((type) => (
                    <label key={type} className="adm-radio-opt">
                      <input type="radio" name="degree" value={type} checked={student.degreeType === type} onChange={(e) => setStudent({ ...student, degreeType: e.target.value })} />
                      {type}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>Course Department</label>
                <div className="adm-radio-group">
                  {["CSE", "ECE", "Mechanical", "Civil", "IT"].map((dept) => (
                    <label key={dept} className="adm-radio-opt">
                      <input type="radio" name="course" value={dept} checked={student.courseName === dept} onChange={(e) => setStudent({ ...student, courseName: e.target.value })} />
                      {dept}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>Academic Year</label>
                <input style={inputStyle} placeholder="2021 - 2025" value={student.academicYear} onChange={(e) => setStudent({ ...student, academicYear: e.target.value })} />
              </div>

              <button className="adm-btn" onClick={handleAddStudent} disabled={loading}>
                {loading ? "Processing..." : isEditing ? "Save Changes" : "Register Student"}
              </button>
              {studentMsg.text && <div style={statusStyle(studentMsg.isError)}>{studentMsg.text}</div>}
            </section>
          )}

          {/* RECORDS */}
          {activeTab === "records" && (
            <section>
              <p style={{ fontSize: "0.83rem", color: "#666", marginBottom: "14px" }}>
                * Records cannot be deleted to ensure certificate integrity. Use 'Edit' to correct errors.
              </p>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th className="adm-th">ID</th>
                      <th className="adm-th">Name</th>
                      <th className="adm-th">Course</th>
                      <th className="adm-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id || s._id}>
                        <td className="adm-td">{s.studentId}</td>
                        <td className="adm-td">{s.name}</td>
                        <td className="adm-td">{s.courseName}</td>
                        <td className="adm-td">
                          <button className="adm-action-btn" onClick={() => handleEditClick(s)}>Edit Profile</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ISSUE CERTIFICATE */}
          {activeTab === "issue" && (
            <section>
              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>Student ID</label>
                <input style={inputStyle} placeholder="Enter ID to link certificate" value={certForm.studentId} onChange={(e) => setCertForm({ ...certForm, studentId: e.target.value })} />
              </div>
              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>Certificate PDF</label>
                <div style={{ border: "2px dashed #cbd5e0", padding: "24px", textAlign: "center", borderRadius: "8px", background: "#f8fafc" }}>
                  <input type="file" accept="application/pdf" onChange={(e) => setCertForm({ ...certForm, file: e.target.files[0] })} style={{ maxWidth: "100%" }} />
                  <p style={{ fontSize: "0.78rem", color: "#718096", marginTop: "8px" }}>Upload the official signed PDF certificate</p>
                </div>
              </div>
              <button className="adm-btn" onClick={handleIssueCert} disabled={loading}>
                {loading ? "Issuing..." : "Verify & Issue Certificate"}
              </button>
              {certMsg.text && <div style={statusStyle(certMsg.isError)}>{certMsg.text}</div>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}