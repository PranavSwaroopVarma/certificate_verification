# Setup & Execution Guide

Follow these instructions to run the 300-test suites locally or trigger GitHub Actions CI/CD workflows.

---

## 💻 Local Setup & Execution

### 1. Install Dependencies
```bash
cd automation-framework
npm install
```

### 2. Run Test Suites

- **Run 300 Appium React Native Tests**:
  ```bash
  npm run test:appium
  ```

- **Run 300 Selenium React JS Web Tests**:
  ```bash
  npm run test:selenium
  ```

- **Run 300 Load Testing Scenarios**:
  ```bash
  npm run test:load
  ```

- **Run 300 Vulnerability & Security Audit Checks**:
  ```bash
  npm run test:vulnerability
  ```

- **Run All 1,200 Test Cases**:
  ```bash
  npm run test:all
  ```

---

## 📊 Excel & HTML Reports Output

All reports are saved inside `automation-framework/reports/`:
- `React_Native_E2E_Report.xlsx`
- `React_JS_Selenium_Report.xlsx`
- `Load_Testing_Report.xlsx`
- `Vulnerability_Testing_Report.xlsx`
- `mochawesome-report/index.html`
- `execution.log`
