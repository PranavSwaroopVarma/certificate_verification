import requests
import json
import time
import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

BASE_URL = "http://localhost:8080/api/certificates"
AUTH_URL = "http://localhost:8080/api/auth/login"
student_counter = 1

def login():
    res = requests.post(AUTH_URL, json={"input": "admin", "password": "Admin@123"})
    if res.status_code == 200:
        return res.json().get("token")
    return None

token = login()
if not token:
    print("FAILED TO LOGIN")
    exit(1)

headers = {"Authorization": f"Bearer {token}"}

def create_pdf(filename, text_lines):
    c = canvas.Canvas(filename, pagesize=letter)
    y = 750
    for line in text_lines:
        c.drawString(50, y, line)
        y -= 20
    c.save()
    return filename

def test_document(doc_type, original_lines, tampered_lines, new_unregistered_lines):
    global student_counter
    student_id = f"TEST{student_counter:03d}"
    student_counter += 1
    
    print(f"\n====================================")
    print(f"TESTING: {doc_type}")
    print(f"====================================")

    # 1. Create original PDF
    orig_file = create_pdf("original.pdf", original_lines)
    
    # 2. Extract Data (Admin Upload Step 1)
    with open(orig_file, "rb") as f:
        res = requests.post(f"{BASE_URL}/extract", files={"file": f}, headers=headers)
        if res.status_code != 200:
            print(f"❌ EXTRACT FAILED: {res.text}")
            return False
        extracted_data = res.json().get("data", {})
        
    print(f"✓ EXTRACT SUCCESS: {extracted_data.get('documentType')}")

    # 3. Register Data (Admin Upload Step 2)
    with open(orig_file, "rb") as f:
        data = {
            "studentId": student_id,
            "fields": json.dumps(extracted_data)
        }
        res = requests.post(f"{BASE_URL}/register", data=data, files={"file": f}, headers=headers)
        if res.status_code != 200:
            print(f"❌ REGISTER FAILED: {res.text}")
            return False
        reg_res = res.json()
        cert_id = reg_res.get("certificateId")
        cert_key = reg_res.get("certificateKey")

    print(f"✓ REGISTER SUCCESS (ID: {cert_id})")
    time.sleep(1) # wait for blockchain tx

    # 4. Upload Exact Original
    with open(orig_file, "rb") as f:
        res = requests.post(f"{BASE_URL}/verify-document", files={"file": f})
        ver_res = res.json()
        if ver_res.get("verificationStatus") == "AUTHENTIC":
            print("✓ EXACT ORIGINAL -> AUTHENTIC")
        else:
            print(f"❌ EXACT ORIGINAL -> FAILED ({ver_res.get('verificationStatus')})")
            print(json.dumps(ver_res, indent=2))
            return False

    # 5. Tampered File (same identity, different content)
    tamp_file = create_pdf("tampered.pdf", tampered_lines)
    with open(tamp_file, "rb") as f:
        res = requests.post(f"{BASE_URL}/verify-document", files={"file": f})
        ver_res = res.json()
        if ver_res.get("verificationStatus") == "TAMPERED":
            print("✓ TAMPERED -> TAMPERED")
        else:
            print(f"❌ TAMPERED -> FAILED ({ver_res.get('verificationStatus')})")
            print(json.dumps(ver_res, indent=2))
            return False

    # 6. Unregistered File
    unreg_file = create_pdf("unreg.pdf", new_unregistered_lines)
    with open(unreg_file, "rb") as f:
        res = requests.post(f"{BASE_URL}/verify-document", files={"file": f})
        ver_res = res.json()
        if ver_res.get("verificationStatus") == "NOT_REGISTERED":
            print("✓ UNREGISTERED -> NOT_REGISTERED")
        else:
            print(f"❌ UNREGISTERED -> FAILED ({ver_res.get('verificationStatus')})")
            print(json.dumps(ver_res, indent=2))
            return False

    return True

# Test cases
success = True

# A: 10th Marksheet
success &= test_document(
    "10th Marksheet",
    ["10th Secondary School Mark Sheet", "Student Name: Alice", "Roll Number: 1001", "Date of Issue: 10/05/2020", "Total Marks: 450", "Percentage: 90%"],
    ["10th Secondary School Mark Sheet", "Student Name: Alice", "Roll Number: 1001", "Date of Issue: 10/05/2020", "Total Marks: 480", "Percentage: 96%"],
    ["10th Secondary School Mark Sheet", "Student Name: Bob", "Roll Number: 9999", "Date of Issue: 10/05/2020", "Total Marks: 300"]
)

# E: Internship Certificate
success &= test_document(
    "Internship Certificate",
    ["Certificate of Internship", "This is to certify that", "Alice", "has successfully completed internship at", "Tech Corp", "Role: Software Intern", "Issue Date: 15/06/2023"],
    ["Certificate of Internship", "This is to certify that", "Alice", "has successfully completed internship at", "Tech Corp", "Role: Senior Software Intern", "Issue Date: 15/06/2023"],
    ["Certificate of Internship", "This is to certify that", "Eve", "has successfully completed internship at", "Tech Corp", "Role: Software Intern", "Issue Date: 15/06/2023"]
)

# H: Oracle Professional Certificate
success &= test_document(
    "Oracle Certificate",
    ["Oracle Certified Professional", "Awarded to:", "Alice", "Candidate ID: ORC123", "Date: August 12, 2024", "Course: Java SE 11 Developer"],
    ["Oracle Certified Professional", "Awarded to:", "Alice", "Candidate ID: ORC123", "Date: August 12, 2024", "Course: Java SE 17 Developer"],
    ["Oracle Certified Professional", "Awarded to:", "Mallory", "Candidate ID: ORC999", "Date: August 12, 2024", "Course: Java SE 11 Developer"]
)

# I: Resume
success &= test_document(
    "Resume",
    ["Resume", "Name: Alice", "Email: alice@email.com", "Phone: 555-1234", "Experience", "Software Engineer at Tech Corp", "Skills: Java, Spring Boot"],
    ["Resume", "Name: Alice", "Email: alice@email.com", "Phone: 555-1234", "Experience", "CTO at Tech Corp", "Skills: Java, Spring Boot"],
    ["Resume", "Name: Charlie", "Email: charlie@email.com", "Phone: 555-0000", "Experience", "Developer", "Skills: HTML"]
)

print("\n\n####################################")
if success:
    print("ALL TESTS PASSED SUCCESSFULLY! ✅")
else:
    print("SOME TESTS FAILED! ❌")
print("####################################")

# Test corrupted file (UNABLE_TO_VERIFY)
with open("corrupt.pdf", "w") as f:
    f.write("This is not a valid PDF file at all.")

with open("corrupt.pdf", "rb") as f:
    res = requests.post(f"{BASE_URL}/verify-document", files={"file": f})
    ver_res = res.json()
    if ver_res.get("verificationStatus") == "UNABLE_TO_VERIFY":
        print("✓ CORRUPTED FILE -> UNABLE_TO_VERIFY")
    else:
        print(f"❌ CORRUPTED FILE -> FAILED ({ver_res.get('verificationStatus')})")
