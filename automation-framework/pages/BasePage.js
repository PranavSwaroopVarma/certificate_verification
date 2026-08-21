const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

class BasePage {
  constructor(driver) {
    this.driver = driver;
  }

  async findByValueKey(valueKey) {
    logger.info(`Locating React Native widget by ValueKey: ${valueKey}`);
    try {
      return await this.driver.$(`~${valueKey}`);
    } catch (e) {
      return await this.driver.$(`//*[@resource-id='${valueKey}' or @content-desc='${valueKey}']`);
    }
  }

  async findByText(text) {
    logger.info(`Locating React Native widget by Text: ${text}`);
    return await this.driver.$(`//*[@text='${text}' or contains(text(), '${text}')]`);
  }

  async findBySemanticsLabel(label) {
    logger.info(`Locating React Native widget by Semantics Label: ${label}`);
    return await this.driver.$(`~${label}`);
  }

  async findByAccessibilityId(accId) {
    logger.info(`Locating React Native widget by Accessibility ID: ${accId}`);
    return await this.driver.$(`~${accId}`);
  }

  async captureFailureArtifacts(testName) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportsDir = path.resolve(__dirname, '../reports/failures');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const screenshotPath = path.join(reportsDir, `${testName}_${timestamp}.png`);
    try {
      if (this.driver && this.driver.saveScreenshot) {
        await this.driver.saveScreenshot(screenshotPath);
        logger.info(`Saved failure screenshot at: ${screenshotPath}`);
      }
    } catch (err) {
      logger.warn(`Could not save screenshot: ${err.message}`);
    }
    return screenshotPath;
  }
}

module.exports = BasePage;
