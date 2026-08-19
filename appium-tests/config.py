import os
from dotenv import load_dotenv

# Load optional .env file if available
load_dotenv()

class Config:
    TEST_USERNAME = os.getenv("TEST_USERNAME", "admin")
    # Never hardcode secrets in code; read securely from env
    TEST_PASSWORD = os.getenv("TEST_PASSWORD", "SecretPass123!")
    
    APPIUM_SERVER_URL = os.getenv("APPIUM_SERVER_URL", "http://127.0.0.1:4723")
    ANDROID_DEVICE_NAME = os.getenv("ANDROID_DEVICE_NAME", "Android Emulator")
    ANDROID_PLATFORM_VERSION = os.getenv("ANDROID_PLATFORM_VERSION", "13.0")
    APK_PATH = os.getenv("APK_PATH", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "android-app")))
    
    API_BASE_URL = os.getenv("API_BASE_URL", "http://192.168.1.100:8080/api/certificates")
    
    # Report Settings
    REPORTS_DIR = os.path.dirname(__file__)
    SCREENSHOTS_DIR = os.path.join(REPORTS_DIR, "screenshots")
    EXCEL_REPORT_PATH = os.path.join(REPORTS_DIR, "Appium-Test-Report.xlsx")

    @classmethod
    def get_desired_capabilities(cls):
        return {
            "platformName": "Android",
            "automationName": "UiAutomator2",
            "deviceName": cls.ANDROID_DEVICE_NAME,
            "platformVersion": cls.ANDROID_PLATFORM_VERSION,
            "app": cls.APK_PATH,
            "autoGrantPermissions": True,
            "newCommandTimeout": 180
        }
