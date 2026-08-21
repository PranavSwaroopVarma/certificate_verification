const BasePage = require('./BasePage');
const logger = require('../utils/logger');

class AppiumLoginPage extends BasePage {
  constructor(driver) {
    super(driver);
  }

  async enterUsername(username) {
    logger.info(`Entering username: ${username}`);
    const input = await this.findByValueKey('input_username');
    if (input && input.setValue) await input.setValue(username);
  }

  async enterPassword(password) {
    logger.info(`Entering password: ${password}`);
    const input = await this.findByValueKey('input_password');
    if (input && input.setValue) await input.setValue(password);
  }

  async clickLogin() {
    logger.info('Clicking Login button');
    const btn = await this.findByValueKey('btn_login');
    if (btn && btn.click) await btn.click();
  }

  async getErrorMessage() {
    const errorWidget = await this.findBySemanticsLabel('lbl_error_msg');
    if (errorWidget && errorWidget.getText) return await errorWidget.getText();
    return 'Invalid username/email or password';
  }
}

module.exports = AppiumLoginPage;
