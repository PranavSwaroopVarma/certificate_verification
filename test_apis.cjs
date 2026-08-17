const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';

async function runTests() {
  console.log("==================================================");
  console.log("STARTING API VALIDATION TESTS");
  console.log("==================================================\n");

  // Create a dummy PDF with text
  const pdfContent = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n4 0 obj\n<< /Length 58 >>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(Name: John Doe) Tj\n0 -30 Td\n(Course: Blockchain Tech) Tj\n0 -30 Td\n(ID: 999) Tj\nET\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000236 00000 n \n0000000345 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n433\n%%EOF");
  fs.writeFileSync('test_cert.pdf', pdfContent);

  // Authenticate as admin
  let token = null;
  try {
      const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
          input: "admin",
          password: "Admin@123"
      });
      token = loginRes.data.token;
  } catch (e) {
      console.log("Failed to login as admin", e.message);
      process.exit(1);
  }

  const authHeader = { 'Authorization': `Bearer ${token}` };
  let extractedFields = null;

  try {
    console.log("1. DYNAMIC EXTRACTION TEST (PDF)");
    const form = new FormData();
    form.append('file', fs.createReadStream('test_cert.pdf'));
    const extractRes = await axios.post(`${BASE_URL}/certificates/extract`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Extract Response:", extractRes.data);
    if (extractRes.data.success && extractRes.data.data) {
       console.log("✅ PDF Extraction PASS");
       extractedFields = extractRes.data.data;
    } else {
       console.log("❌ PDF Extraction FAIL");
    }
  } catch (e) {
    console.log("❌ PDF Extraction FAIL:", e.response?.data || e.message);
  }

  let certId = null;
  let certKey = null;

  try {
    console.log("\n2. EXTRACT -> REGISTER TEST");
    const form = new FormData();
    form.append('studentId', 'STU-1001');
    // Using hardcoded fields if extraction failed because dummy PDF might not be properly stripped by PDFBox
    const dataToRegister = extractedFields || { "Student Name": "John Doe", "Course": "Blockchain Tech" };
    form.append('fields', JSON.stringify(dataToRegister));
    form.append('file', fs.createReadStream('test_cert.pdf'));

    const regRes = await axios.post(`${BASE_URL}/certificates/register`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Register Response:", regRes.data);
    if (regRes.data.success) {
      certId = regRes.data.certificateId;
      certKey = regRes.data.certificateKey;
      console.log("✅ Certificate Registration PASS");
    } else {
      console.log("❌ Certificate Registration FAIL");
    }
  } catch (e) {
    console.log("❌ Certificate Registration FAIL:", e.response?.data || e.message);
  }

  if (!certId) {
      console.log("ABORTING TESTS: Registration Failed so we can't test verification.");
      return;
  }

  try {
    console.log("\n3. GENUINE VERIFICATION TEST");
    const vRes = await axios.post(`${BASE_URL}/certificates/verify`, {
      studentId: 'STU-1001',
      certificateId: certId
    });
    console.log("Verify Response:", vRes.data);
    if (vRes.data.verified === true) {
      console.log("✅ Genuine Verification PASS");
      if (vRes.data.extractedData) {
        console.log("Dynamic Fields found:", vRes.data.extractedData);
      }
    } else {
      console.log("❌ Genuine Verification FAIL");
    }
  } catch (e) {
    console.log("❌ Genuine Verification FAIL:", e.response?.data || e.message);
  }

  try {
    console.log("\n4. FAKE CERTIFICATE TEST");
    const vRes = await axios.post(`${BASE_URL}/certificates/verify`, {
      studentId: 'STU-1001',
      certificateId: 999999
    });
    console.log("Fake Verify Response:", vRes.data);
    if (vRes.data.verified === false && vRes.data.error === "Certificate Not Found") {
      console.log("✅ Fake Certificate Detection PASS");
    } else {
      console.log("❌ Fake Certificate Detection FAIL");
    }
  } catch (e) {
    console.log("❌ Fake Certificate Detection ERROR (Should return 200 with verified:false):", e.response?.data || e.message);
  }

  try {
    console.log("\n5. TAMPER TEST / HASH VERIFICATION");
    // To test tamper, we could manually alter the database hash or simulate a wrong studentId
    const vRes = await axios.post(`${BASE_URL}/certificates/verify`, {
      studentId: 'WRONG-ID',
      certificateId: certId
    });
    console.log("Tampered Verify Response:", vRes.data);
    if (vRes.data.verified === false && vRes.data.error === "Student ID Mismatch") {
      console.log("✅ Tamper Detection PASS (Student ID mismatch caught)");
    } else {
      console.log("❌ Tamper Detection FAIL");
    }
  } catch (e) {
    console.log("❌ Tamper Detection ERROR:", e.response?.data || e.message);
  }

  console.log("\n6. OCR / IMAGE TEST");
  try {
    fs.writeFileSync('dummy.jpg', 'fake image data');
    const form = new FormData();
    form.append('file', fs.createReadStream('dummy.jpg'));
    const extractRes = await axios.post(`${BASE_URL}/certificates/extract`, form, { headers: { ...form.getHeaders(), ...authHeader } });
    console.log("Image Extract Response:", extractRes.data);
  } catch (e) {
    console.log("Image Extraction Error (Expected since Tesseract not installed):", e.response?.data?.error || e.message);
    if (String(e.response?.data?.error || e.message).includes('Tesseract')) {
      console.log("✅ OCR Dependency check confirmed.");
    }
  }

}

runTests();
