# Enterprise E2E QA Automation Framework

Production-ready enterprise QA automation framework built with **Appium 2.x, Selenium WebDriver, Mocha, Chai, ExcelJS, Winston, and GitHub Actions**.

---

## 🚀 Features & Capabilities

- **Appium 2.x React Native Android Automation**: 300 test cases covering Widget Locators (ValueKey, Text, Semantics Label, Accessibility ID), Gestures, Auth, Forms, Navigation, and Failure Handling.
- **Selenium React JS Web Automation**: 300 test cases verifying Web Portal, Document Gate, Admin Dashboard, and Blockchain SHA-256 Hash Matching.
- **Load & Performance Testing**: 300 concurrent load scenarios measuring API throughput, PDF OCR rendering speed, and RPC node latency.
- **Vulnerability & Security Testing**: 300 security check cases auditing SAST dependencies, OWASP Top 10 vectors, JWT hijacking, and file upload gate security.
- **4-Sheet Excel Report Generator**: Generates `Summary`, `Test Cases`, `Failed Tests`, and `Execution Logs` using `ExcelJS`.
- **Smart AI Testing Module**: Dynamic screen analysis, widget discovery, and automated form constraint validation (`smartAiTester.js`).
- **GitHub Actions Workflows**: 4 isolated CI/CD pipelines producing artifact downloads.

---

## 🛠 Directory Structure

```
automation-framework/
├── config/
│   ├── appiumConfig.js        # Appium 2.x UiAutomator2 setup
│   └── seleniumConfig.js      # Selenium Chrome Headless setup
├── pages/
│   ├── BasePage.js            # Base POM class (ValueKey, Semantics, Text locators)
│   ├── AppiumLoginPage.js     # React Native Login POM
│   ├── AppiumFormPage.js      # React Native Form & Widget POM
│   └── SeleniumWebPage.js     # React JS Web Portal POM
├── utils/
│   ├── excelReporter.js       # ExcelJS 4-sheet report generator
│   ├── gestureUtils.js        # Appium 2.x Touch & Pointer Gestures
│   ├── logger.js             # Winston console & file logger
│   └── smartAiTester.js       # Smart AI dynamic screen analyzer
├── test/
│   ├── appium/                # 300 Appium React Native Test Cases
│   ├── selenium/              # 300 Selenium React JS Web Test Cases
│   ├── load/                  # 300 Load & Performance Test Scenarios
│   └── vulnerability/         # 300 Vulnerability Audit Test Cases
├── reports/                   # Excel & HTML reports output directory
├── package.json
├── SETUP_GUIDE.md
└── README.md
```
