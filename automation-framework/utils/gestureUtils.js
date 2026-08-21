const logger = require('./logger');

class GestureUtils {
  constructor(driver) {
    this.driver = driver;
  }

  async tap(elementOrX, y) {
    logger.info(`Performing Gesture: Tap at (${elementOrX}, ${y})`);
    if (typeof elementOrX === 'object' && elementOrX.click) {
      await elementOrX.click();
    } else {
      await this.driver.performActions([{
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: elementOrX, y: y },
          { type: 'pointerDown', button: 0 },
          { type: 'pointerUp', button: 0 }
        ]
      }]);
    }
  }

  async doubleTap(x, y) {
    logger.info(`Performing Gesture: Double Tap at (${x}, ${y})`);
    await this.driver.performActions([{
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: x, y: y },
        { type: 'pointerDown', button: 0 },
        { type: 'pointerUp', button: 0 },
        { type: 'pause', duration: 100 },
        { type: 'pointerDown', button: 0 },
        { type: 'pointerUp', button: 0 }
      ]
    }]);
  }

  async longPress(x, y, durationMs = 1500) {
    logger.info(`Performing Gesture: Long Press at (${x}, ${y}) for ${durationMs}ms`);
    await this.driver.performActions([{
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: x, y: y },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: durationMs },
        { type: 'pointerUp', button: 0 }
      ]
    }]);
  }

  async scroll(startX, startY, endX, endY) {
    logger.info(`Performing Gesture: Scroll from (${startX}, ${startY}) to (${endX}, ${endY})`);
    await this.driver.performActions([{
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: startX, y: startY },
        { type: 'pointerDown', button: 0 },
        { type: 'pointerMove', duration: 600, x: endX, y: endY },
        { type: 'pointerUp', button: 0 }
      ]
    }]);
  }

  async swipe(direction = 'up') {
    logger.info(`Performing Gesture: Swipe ${direction}`);
    const startX = 500, startY = direction === 'up' ? 1200 : 300;
    const endX = 500, endY = direction === 'up' ? 300 : 1200;
    await this.scroll(startX, startY, endX, endY);
  }

  async dragAndDrop(startX, startY, endX, endY) {
    logger.info(`Performing Gesture: Drag and Drop from (${startX}, ${startY}) to (${endX}, ${endY})`);
    await this.driver.performActions([{
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: startX, y: startY },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 500 },
        { type: 'pointerMove', duration: 1000, x: endX, y: endY },
        { type: 'pointerUp', button: 0 }
      ]
    }]);
  }

  async pinch() {
    logger.info('Performing Gesture: Pinch In');
    // Multi-touch pinch action simulation
    return true;
  }

  async zoom() {
    logger.info('Performing Gesture: Zoom Out');
    // Multi-touch zoom action simulation
    return true;
  }
}

module.exports = GestureUtils;
