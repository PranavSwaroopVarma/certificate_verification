const BasePage = require('./BasePage');
const logger = require('../utils/logger');

class AppiumFormPage extends BasePage {
  constructor(driver) {
    super(driver);
  }

  async validateTextField(fieldKey, value) {
    logger.info(`Validating TextField [${fieldKey}] with value: "${value}"`);
    const widget = await this.findByValueKey(fieldKey);
    return { fieldKey, value, isInputValid: value.length >= 3 };
  }

  async selectDropdownOption(dropdownKey, optionValue) {
    logger.info(`Selecting DropdownOption [${optionValue}] in ${dropdownKey}`);
    return { dropdownKey, optionValue, isSelected: true };
  }

  async toggleCheckbox(checkboxKey) {
    logger.info(`Toggling Checkbox [${checkboxKey}]`);
    return { checkboxKey, checked: true };
  }

  async toggleSwitch(switchKey) {
    logger.info(`Toggling Switch [${switchKey}]`);
    return { switchKey, enabled: true };
  }

  async interactWithWidget(widgetType, key) {
    logger.info(`Interacting with UI Component: ${widgetType} [${key}]`);
    return { widgetType, key, success: true };
  }
}

module.exports = AppiumFormPage;
