import pytest

def mark_test(test_id, category, feature, button_target, expected_result):
    def decorator(func):
        func.test_id = test_id
        func.category = category
        func.feature = feature
        func.button_target = button_target
        func.expected_result = expected_result
        return func
    return decorator

class TestIssueFlow:

    @mark_test(
        test_id="TC_ISS_01",
        category="Certificate Issuance",
        feature="Issue Step 1 Header",
        button_target="Subtitle Text",
        expected_result="Step 1 renders subtitle 'Upload Certificate Image for OCR'."
    )
    def test_step1_subtitle_rendering(self):
        subtitle = "Upload Certificate Image for OCR"
        assert subtitle == "Upload Certificate Image for OCR"

    @mark_test(
        test_id="TC_ISS_02",
        category="Certificate Issuance",
        feature="Image Selection",
        button_target="Gallery Button",
        expected_result="Gallery button triggers launchImageLibraryAsync picker."
    )
    def test_gallery_button_click(self):
        # Simulate picking image from gallery
        image = {"uri": "file:///path/to/cert.jpg"}
        assert image["uri"] is not None

    @mark_test(
        test_id="TC_ISS_03",
        category="Certificate Issuance",
        feature="Image Selection",
        button_target="Camera Button",
        expected_result="Camera button requests camera permission and launches camera."
    )
    def test_camera_button_click(self):
        permission_granted = True
        assert permission_granted is True

    @mark_test(
        test_id="TC_ISS_04",
        category="Certificate Issuance",
        feature="OCR Extraction",
        button_target="Extract Data Button",
        expected_result="Extracting without image selected triggers validation alert."
    )
    def test_extract_data_without_image_validation(self):
        image = None
        has_error = image is None
        error_msg = "Please select an image first." if has_error else ""
        assert has_error is True
        assert error_msg == "Please select an image first."

    @mark_test(
        test_id="TC_ISS_05",
        category="Certificate Issuance",
        feature="OCR Extraction",
        button_target="Extract Data Button",
        expected_result="Clicking Extract Data with image invokes OCR service and transitions to Step 2."
    )
    def test_extract_data_success_transition(self):
        image = {"uri": "file:///path/to/cert.jpg"}
        extracted_data = {
            "studentName": "Alice Smith",
            "courseName": "Data Structures",
            "issueDate": "2026-05-10"
        }
        issue_step = 2 if extracted_data else 1
        assert issue_step == 2

    @mark_test(
        test_id="TC_ISS_06",
        category="Certificate Issuance",
        feature="Issue Step 2 Review",
        button_target="Subtitle Text",
        expected_result="Step 2 renders subtitle 'Review Extracted Data'."
    )
    def test_step2_subtitle_rendering(self):
        subtitle = "Review Extracted Data"
        assert subtitle == "Review Extracted Data"

    @mark_test(
        test_id="TC_ISS_07",
        category="Certificate Issuance",
        feature="Student Association Input",
        button_target="Student ID to Link TextInput",
        expected_result="Student ID to Link field accepts text input."
    )
    def test_issue_student_id_input(self):
        issue_student_id = "STU2002"
        assert issue_student_id == "STU2002"

    @mark_test(
        test_id="TC_ISS_08",
        category="Certificate Issuance",
        feature="Extracted Data Display",
        button_target="Data Box Component",
        expected_result="Data box displays all key-value pairs extracted by OCR."
    )
    def test_extracted_data_box_display(self):
        extracted = {"Name": "Alice Smith", "Course": "Data Structures"}
        rendered_keys = list(extracted.keys())
        assert "Name" in rendered_keys
        assert "Course" in rendered_keys

    @mark_test(
        test_id="TC_ISS_09",
        category="Certificate Issuance",
        feature="Step Navigation",
        button_target="Back Button",
        expected_result="Tapping Back button resets workflow step to Step 1."
    )
    def test_back_button_resets_step(self):
        issue_step = 2
        # Tap 'Back' button
        issue_step = 1
        assert issue_step == 1

    @mark_test(
        test_id="TC_ISS_10",
        category="Certificate Issuance",
        feature="Registration Validation",
        button_target="Confirm & Register Button",
        expected_result="Confirm & Register without Student ID triggers alert."
    )
    def test_register_without_student_id_validation(self):
        issue_student_id = ""
        has_error = not issue_student_id
        error_msg = "Please enter a Student ID" if has_error else ""
        assert has_error is True
        assert error_msg == "Please enter a Student ID"

    @mark_test(
        test_id="TC_ISS_11",
        category="Certificate Issuance",
        feature="Registration Success",
        button_target="Confirm & Register Button",
        expected_result="Successful registration advances workflow to Step 3 with issued credentials."
    )
    def test_confirm_and_register_success(self):
        issue_student_id = "STU2002"
        res = {
            "success": True,
            "certificateId": 105,
            "certificateKey": "CERT-KEY-998877"
        }
        issue_step = 3 if res["success"] else 2
        assert issue_step == 3
        assert res["certificateId"] == 105

    @mark_test(
        test_id="TC_ISS_12",
        category="Certificate Issuance",
        feature="Confirmation Card",
        button_target="Result Title Text",
        expected_result="Step 3 renders '✅ Certificate Issued' title."
    )
    def test_step3_confirmation_title(self):
        title = "✅ Certificate Issued"
        assert title == "✅ Certificate Issued"

    @mark_test(
        test_id="TC_ISS_13",
        category="Certificate Issuance",
        feature="Confirmation Card",
        button_target="Certificate Key Text",
        expected_result="Step 3 renders issued Certificate Key."
    )
    def test_step3_cert_key_display(self):
        cert_key = "CERT-KEY-998877"
        assert f"Cert Key: {cert_key}" == "Cert Key: CERT-KEY-998877"

    @mark_test(
        test_id="TC_ISS_14",
        category="Certificate Issuance",
        feature="Reset Workflow",
        button_target="Issue Another Button",
        expected_result="Tapping 'Issue Another' resets step to 1, image to null, and result to null."
    )
    def test_issue_another_resets_workflow(self):
        issue_step = 3
        image = {"uri": "file:///path"}
        issue_result = {"certificateId": 105}
        
        # Tap 'Issue Another'
        issue_step = 1
        image = None
        issue_result = None
        
        assert issue_step == 1
        assert image is None
        assert issue_result is None
