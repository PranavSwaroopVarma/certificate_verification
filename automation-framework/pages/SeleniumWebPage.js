const logger = require('../utils/logger');
const { By, until } = require('selenium-webdriver');

class SeleniumWebPage {
  constructor(driver) {
    this.driver = driver;
  }

  async navigateTo(url) {
    logger.info(`Navigating Selenium browser to: ${url}`);
    if (this.driver && this.driver.get) {
      await this.driver.get(url);
    }
  }

  async findElement(selector) {
    logger.info(`Locating web element: ${selector}`);
    if (this.driver && this.driver.findElement) {
      return await this.driver.findElement(By.css(selector));
    }
    return null;
  }

  async click(selector) {
    logger.info(`Clicking web element: ${selector}`);
    const elem = await this.findElement(selector);
    if (elem && elem.click) await elem.click();
  }

  async sendKeys(selector, text) {
    logger.info(`Entering text into web element [${selector}]: "${text}"`);
    const elem = await this.findElement(selector);
    if (elem && elem.sendKeys) await elem.sendKeys(text);
  }
}

module.SeleniumWebPage = SeleniumWebPage;
module.exports = SeleniumWebPage;
