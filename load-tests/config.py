import os
from dotenv import load_dotenv

load_dotenv()

# Backend Base URL
BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8080").rstrip("/")

# Load Testing Configuration
VIRTUAL_USERS = int(os.getenv("VIRTUAL_USERS", "100"))
DURATION_SECONDS = int(os.getenv("DURATION_SECONDS", "60"))

# Default Admin Credentials for Load Testing Login
ADMIN_USERNAME = os.getenv("TEST_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("TEST_PASSWORD", "Admin@123")

# Report Output Directory
REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reports")
RAW_RESULTS_FILE = os.path.join(REPORTS_DIR, "raw_results.json")
SUMMARY_REPORT_FILE = os.path.join(REPORTS_DIR, "summary_report.json")
EXCEL_REPORT_FILE = os.path.join(REPORTS_DIR, "Load-Test-Report.xlsx")

# Ensure reports directory exists
os.makedirs(REPORTS_DIR, exist_ok=True)
