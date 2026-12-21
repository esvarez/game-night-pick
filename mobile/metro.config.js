const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Expo sets up npm workspaces itself; NativeWind compiles the Tailwind classes in global.css.
const config = getDefaultConfig(__dirname);

// Drizzle's migrations are .sql files bundled into the app.
config.resolver.sourceExts.push('sql');

module.exports = withNativeWind(config, { input: './src/global.css' });
