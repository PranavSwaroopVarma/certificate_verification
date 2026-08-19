import api from "./axios";

/* ============================
   ADMIN – ISSUE CERTIFICATE
============================ */
export const issueCertificate = (studentId, file) => {
  const formData = new FormData();
  formData.append("studentId", studentId);
  formData.append("file", file);

  return api.post("/certificates/issue", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const extractCertificate = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/certificates/extract", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const registerCertificate = (studentId, fields, file) => {
  const formData = new FormData();
  formData.append("studentId", studentId);
  formData.append("fields", JSON.stringify(fields));
  if (file) formData.append("file", file);

  return api.post("/certificates/register", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

/* ============================
   PUBLIC / STUDENT – VERIFY
============================ */
export const verifyCertificate = (studentId, certificateId) => {
  return api.post("/certificates/verify", {
    studentId: studentId?.trim(),
    certificateId: Number(certificateId),
  });
};

export const verifyDocumentUpload = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/certificates/verify-document", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

/* ============================
   STUDENT – FETCH CERTIFICATES
============================ */
export const fetchStudentCertificates = (studentId) => {
  return api.get(`/certificates/student/${studentId}`);
};

/* ============================
   OPTIONAL – CERTIFICATE DETAILS
============================ */
export const getCertificate = (certificateId) => {
  return api.get(`/certificates/${certificateId}`);
};
