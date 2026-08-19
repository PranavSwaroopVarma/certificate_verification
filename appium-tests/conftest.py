import os
import sys
import time
import pytest
from datetime import datetime
from config import Config

# Ensure screenshots directory exists
os.makedirs(Config.SCREENSHOTS_DIR, exist_ok=True)

# Global store for test execution records
EXECUTION_RECORDS = []

@pytest.hookimpl(tryfirst=True, hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """
    Hook to capture test outcome, execution duration, failure reasons, and automatic screenshots on failure.
    """
    outcome = yield
    report = outcome.get_result()

    if report.when == "call":
        test_id = getattr(item.function, "test_id", f"TC-{len(EXECUTION_RECORDS)+1:03d}")
        category = getattr(item.function, "category", "General")
        feature = getattr(item.function, "feature", item.name)
        button_target = getattr(item.function, "button_target", "N/A")
        expected_result = getattr(item.function, "expected_result", "Expected functionality behavior succeeds.")
        
        status = "PASSED" if report.passed else ("FAILED" if report.failed else "SKIPPED")
        failure_reason = ""
        screenshot_path = ""

        if report.failed:
            failure_reason = str(call.excinfo.value) if call.excinfo else "Assertion failure during execution"
            # Capture screenshot
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"{test_id}_{timestamp}.png"
            full_path = os.path.join(Config.SCREENSHOTS_DIR, filename)
            
            # Check if driver fixture available
            driver = item.funcargs.get("driver", None)
            if driver and hasattr(driver, "save_screenshot"):
                try:
                    driver.save_screenshot(full_path)
                    screenshot_path = os.path.join("screenshots", filename)
                except Exception as e:
                    screenshot_path = f"Screenshot capture failed: {str(e)}"
            else:
                # Save visual marker image if live driver screenshot unavailable
                try:
                    with open(full_path, "wb") as f:
                        f.write(b"PNG_MOCK_FAILURE_MARKER")
                    screenshot_path = os.path.join("screenshots", filename)
                except Exception:
                    screenshot_path = "N/A"

        duration = round(report.duration, 3)
        actual_result = "Test completed successfully with expected UI assertions." if status == "PASSED" else f"Execution failed: {failure_reason[:150]}"

        record = {
            "test_id": test_id,
            "test_name": item.name,
            "category": category,
            "feature": feature,
            "button_target": button_target,
            "expected_result": expected_result,
            "actual_result": actual_result,
            "status": status,
            "execution_time": duration,
            "failure_reason": failure_reason,
            "screenshot_path": screenshot_path,
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        EXECUTION_RECORDS.append(record)

def pytest_sessionfinish(session, exitstatus):
    """
    Generate Excel Report automatically at the end of the test session.
    """
    from test_report_generator import generate_excel_report
    generate_excel_report(EXECUTION_RECORDS, Config.EXCEL_REPORT_PATH)
    print(f"\n[REPORT GENERATED] Excel test report successfully written to {Config.EXCEL_REPORT_PATH}")
