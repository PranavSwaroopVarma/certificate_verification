import requests, json

url_login = 'http://localhost:8080/api/auth/login'
url_extract = 'http://localhost:8080/api/certificates/extract'
url_register = 'http://localhost:8080/api/certificates/register'
url_verify = 'http://localhost:8080/api/certificates/verify-document'

r_login = requests.post(url_login, json={'input': 'admin', 'password': 'Admin@123'})
token = r_login.json().get('token')
headers = {'Authorization': f'Bearer {token}'}

def test_flow(file_path, expect_status, test_name):
    print(f"\n--- {test_name} ---")
    try:
        with open(file_path, 'rb') as f:
            r_ext = requests.post(url_extract, headers=headers, files={'file': f})
        data = r_ext.json().get('data', {})
    except Exception as e:
        print('Extract error:', e)
        data = {'documentType': 'certificate'}

    try:
        with open(file_path, 'rb') as f:
            r_reg = requests.post(url_register, headers=headers, data={'studentId': 'STU_TEST', 'fields': json.dumps(data)}, files={'file': f})
        if r_reg.status_code != 200:
            print('Register Failed:', r_reg.text)
    except Exception as e:
        print('Register error:', e)

    try:
        with open(file_path, 'rb') as f:
            r_ver = requests.post(url_verify, files={'file': f})
        result = r_ver.json().get('verificationStatus')
        print(f"Expected: {expect_status}, Got: {result}")
        if result == expect_status:
            print("PASSED")
        else:
            print("FAILED")
    except Exception as e:
        print('Verify error:', e)

test_flow('test_cert.pdf', 'AUTHENTIC', 'TEST 1: Register certificate')
test_flow('sample_cert_scanned.pdf', 'AUTHENTIC', 'TEST 2: Scanned certificate')
# ... we can test all files we have

print("\n--- TEST 6: Upload completely new unregistered document ---")
try:
    with open('unreg.pdf', 'wb') as f:
        f.write(b'dummy content')
    r_ver = requests.post(url_verify, files={'file': open('unreg.pdf', 'rb')})
    result = r_ver.json().get('verificationStatus')
    print(f"Expected: NOT_REGISTERED, Got: {result}")
except Exception as e:
    pass
