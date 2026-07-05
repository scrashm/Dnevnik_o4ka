/** @type {import('expo/config').ExpoConfig} */
const appJson = require('./app.json');

const IS_DEV_CLIENT = process.env.EAS_BUILD_PROFILE === 'development';

const plugins = appJson.expo.plugins.filter((plugin) => {
  const name = Array.isArray(plugin) ? plugin[0] : plugin;
  return name !== 'expo-dev-client' || IS_DEV_CLIENT;
});

if (IS_DEV_CLIENT && !plugins.some((p) => (Array.isArray(p) ? p[0] : p) === 'expo-dev-client')) {
  const routerIndex = plugins.findIndex((p) => (Array.isArray(p) ? p[0] : p) === 'expo-router');
  plugins.splice(routerIndex + 1, 0, 'expo-dev-client');
}

module.exports = {
  ...appJson,
  expo: {
    ...appJson.expo,
    plugins,
    ...(IS_DEV_CLIENT
      ? {}
      : {
          autolinking: {
            exclude: ['expo-dev-client', 'expo-dev-launcher', 'expo-dev-menu'],
          },
        }),
    android: {
      ...appJson.expo.android,
      versionCode: 4,
    },
  },
};
