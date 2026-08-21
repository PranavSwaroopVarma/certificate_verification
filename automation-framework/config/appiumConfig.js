const path = require('path');

const appiumConfig = {
  hostname: process.env.APPIUM_HOST || '127.0.0.1',
  port: parseInt(process.env.APPIUM_PORT || '4723', 10),
  path: '/',
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
    'appium:app': process.env.APK_PATH || path.resolve(__dirname, '../../android-app/android/app/build/outputs/apk/release/app-release.apk'),
    'appium:appPackage': process.env.APP_PACKAGE || 'com.certiverify.app',
    'appium:appActivity': process.env.APP_ACTIVITY || 'com.certiverify.app.MainActivity',
    'appium:autoGrantPermissions': true,
    'appium:noReset': false,
    'appium:fullReset': false,
    'appium:newCommandTimeout': 300,
    'appium:adbExecTimeout': 60000
  }
};

module.exports = appiumConfig;
