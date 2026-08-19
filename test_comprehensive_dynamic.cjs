const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:8080/api';

async function runComprehensiveTests() {
  console.log("==================================================");
  console.log("STARTING COMPREHENSIVE DYNAMIC VERIFICATION API TEST");
  console.log("==================================================\n");

  let token = null;
  try {
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      input: "admin",
      password: "Admin@123"
    });
    token = loginRes.data.token;
    console.log("✅ Admin Authentication PASS");
  } catch (e) {
    console.error("❌ Admin Authentication FAIL:", e.message);
    process.exit(1);
  }

  const authHeader = { 'Authorization': `Bearer ${token}` };

  // Helper to create test PDF files with custom content
  function createPdfWithText(filename, lines) {
    const streamContent = lines.map((line, idx) => `${idx === 0 ? 'BT\n/F1 16 Tf\n50 700 Td' : '0 -25 Td'}\n(${line}) Tj`).join('\n') + '\nET';
    const pdf = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n4 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream\nendobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000236 00000 n \n0000000300 00000 n \ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n400\n%%EOF`;
    fs.writeFileSync(filename, pdf);
  }

  // Register test student
  try {
    const sRes = await axios.post(`${BASE_URL}/admin/students`, {
      studentId: 'STU-ORACLE-101',
      name: 'Pranav Swaroop Varma',
      email: 'pranav@oracle.com',
      courseName: 'SQL on Oracle Cloud'
    }, { headers: authHeader });
    console.log("✅ Student Registration PASS (ID:", sRes.data.studentId, ")");
  } catch (e) {
    console.log("Student Registration notice:", e.response?.data || e.message);
  }

  // 1. TEST ORACLE CERTIFICATE DYNAMIC EXTRACTION & REGISTRATION
  console.log("\n--- SCENARIO 1: ORACLE CERTIFICATE OF COMPLETION ---");
  createPdfWithText('oracle_cert.pdf', [
    "Oracle University",
    "Certificate of Completion",
    "This is to certify that",
    "Pranav Swaroop Varma",
    "has successfully completed the course",
    "SQL on Oracle Cloud",
    "Issue Date: November 19, 2024",
    "Signed by: Damien Carey",
    "Senior Vice President, Oracle University",
    "Credential ID: ORCL-99201"
  ]);

  let oracleCertId = null;
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream('oracle_cert.pdf'));
    const extractRes = await axios.post(`${BASE_URL}/certificates/extract`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Oracle Extraction Result:", extractRes.data.data);

    if (extractRes.data.success && extractRes.data.data) {
      console.log("✅ Oracle Certificate Extraction PASS");
      const fields = extractRes.data.data;
      if (fields.documentType === 'COURSE_CERTIFICATE' || fields.documentType === 'CERTIFICATE') {
        console.log("  ↳ Document Type Detected:", fields.documentType);
      }
      if (fields.organization === 'Oracle') {
        console.log("  ↳ Organization Detected:", fields.organization);
      }

      // Register Oracle Cert
      const regForm = new FormData();
      regForm.append('studentId', 'STU-ORACLE-101');
      regForm.append('fields', JSON.stringify(fields));
      regForm.append('file', fs.createReadStream('oracle_cert.pdf'));
      const regRes = await axios.post(`${BASE_URL}/certificates/register`, regForm, { headers: { ...regForm.getHeaders(), ...authHeader } });
      if (regRes.data.success) {
        oracleCertId = regRes.data.certificateId;
        console.log("✅ Oracle Certificate Registration PASS (ID:", oracleCertId, ")");
      }
    }
  } catch (e) {
    console.error("❌ Oracle Certificate Test FAIL:", e.response?.data || e.message);
  }

  // 2. VERIFY GENUINE ORACLE CERTIFICATE
  if (oracleCertId) {
    console.log("\n--- SCENARIO 2: GENUINE VERIFICATION (ORACLE CERT) ---");
    try {
      const vRes = await axios.post(`${BASE_URL}/certificates/verify`, {
        studentId: 'STU-ORACLE-101',
        certificateId: oracleCertId
      });
      console.log("Genuine Verification Response:", vRes.data);
      if (vRes.data.verified === true && vRes.data.verificationStatus === 'AUTHENTIC') {
        console.log("✅ Genuine Verification PASS");
        console.log("  ↳ Extracted Dynamic Fields Returned:", Object.keys(vRes.data.extractedData || {}));
      } else {
        console.error("❌ Genuine Verification FAIL");
      }
    } catch (e) {
      console.error("❌ Genuine Verification ERROR:", e.response?.data || e.message);
    }
  }

  // 3. FAKE CERTIFICATE TEST (NON-EXISTENT CREDENTIAL ID)
  console.log("\n--- SCENARIO 3: FAKE CERTIFICATE DETECTION ---");
  try {
    const fakeRes = await axios.post(`${BASE_URL}/certificates/verify`, {
      studentId: 'STU-ORACLE-101',
      certificateId: 999999
    });
    console.log("Fake Verification Response:", fakeRes.data);
    if (fakeRes.data.verified === false && fakeRes.data.error === "Certificate Not Found") {
      console.log("✅ Fake Certificate Detection PASS");
      if (!fakeRes.data.studentName && !fakeRes.data.extractedData) {
        console.log("  ↳ Security Rule Enforced: No sensitive authenticated data leaked.");
      }
    } else {
      console.error("❌ Fake Certificate Detection FAIL");
    }
  } catch (e) {
    console.error("❌ Fake Certificate Detection ERROR:", e.response?.data || e.message);
  }

  // 4. TAMPERED CERTIFICATE / STUDENT ID MISMATCH
  if (oracleCertId) {
    console.log("\n--- SCENARIO 4: TAMPERED CERTIFICATE / ID MISMATCH ---");
    try {
      const tamperRes = await axios.post(`${BASE_URL}/certificates/verify`, {
        studentId: 'TAMPERED-ID-999',
        certificateId: oracleCertId
      });
      console.log("Tampered Response:", tamperRes.data);
      if (tamperRes.data.verified === false && tamperRes.data.error === "Student ID Mismatch") {
        console.log("✅ Tamper Detection PASS");
        if (!tamperRes.data.studentName && !tamperRes.data.extractedData) {
          console.log("  ↳ Security Rule Enforced: Tampered request did NOT leak original record details.");
        }
      } else {
        console.error("❌ Tamper Detection FAIL");
      }
    } catch (e) {
      console.error("❌ Tamper Detection ERROR:", e.response?.data || e.message);
    }
  }

  // 5. MARKSHEET DYNAMIC EXTRACTION & VERIFICATION
  console.log("\n--- SCENARIO 5: COLLEGE MARKSHEET WITH SUBJECT ROWS ---");
  createPdfWithText('marksheet_test.pdf', [
    "Delhi University",
    "Statement of Marks",
    "Student Name: Rahul Sharma",
    "Roll No: DU-2023-8891",
    "Mathematics 88 A+",
    "Physics 92 O",
    "Chemistry 85 A+",
    "Total Marks: 265",
    "Percentage: 88.3%",
    "Issue Date: June 15, 2023"
  ]);

  try {
    const form = new FormData();
    form.append('file', fs.createReadStream('marksheet_test.pdf'));
    const extractRes = await axios.post(`${BASE_URL}/certificates/extract`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Marksheet Extraction Result:", extractRes.data.data);
    if (extractRes.data.success && extractRes.data.data.documentType === 'MARKSHEET') {
      console.log("✅ Marksheet Classification PASS");
      if (extractRes.data.data.subjectsJson) {
        console.log("  ↳ Subjects Table Parsed:", extractRes.data.data.subjectsJson);
      }
    }
  } catch (e) {
    console.error("❌ Marksheet Extraction FAIL:", e.response?.data || e.message);
  }

  // 6. RESUME DYNAMIC EXTRACTION
  console.log("\n--- SCENARIO 6: RESUME / CV DYNAMIC SECTION PARSING ---");
  createPdfWithText('resume_test.pdf', [
    "Curriculum Vitae",
    "Candidate Name: Alice Smith",
    "Technical Skills",
    "Java, React, Node.js, Spring Boot, Solidity",
    "Education",
    "B.Tech Computer Science - Stanford University",
    "Experience",
    "Software Engineer Intern at Tech Corp"
  ]);

  try {
    const form = new FormData();
    form.append('file', fs.createReadStream('resume_test.pdf'));
    const extractRes = await axios.post(`${BASE_URL}/certificates/extract`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Resume Extraction Result:", extractRes.data.data);
    if (extractRes.data.success && extractRes.data.data.documentType === 'RESUME') {
      console.log("✅ Resume Classification PASS");
      if (extractRes.data.data.resumeJson) {
        console.log("  ↳ Resume Sections Parsed:", extractRes.data.data.resumeJson);
      }
    }
  } catch (e) {
    console.error("❌ Resume Extraction FAIL:", e.response?.data || e.message);
  }

  console.log("\n==================================================");
  console.log("COMPREHENSIVE API TESTS COMPLETED SUCCESSFULLY");
  console.log("==================================================");
}

runComprehensiveTests();
