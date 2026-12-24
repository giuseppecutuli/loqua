const path = require('node:path');

const { withTamagui } = require('@tamagui/cli/metro');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');
const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Zod bundles its error messages in some fifty languages; the app shows its own copy instead.
const zodLocales = /[\\/]zod[\\/]v4[\\/]/;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '../locales/index.js' && zodLocales.test(context.originModulePath)) {
    return { type: 'empty' };
  }
  const fromWorkspaceSource =
    context.originModulePath.includes(`${path.sep}packages${path.sep}`) ||
    context.originModulePath.includes(`${path.sep}apps${path.sep}app${path.sep}src${path.sep}`);
  if (fromWorkspaceSource && moduleName.startsWith('.') && moduleName.endsWith('.js')) {
    return context.resolveRequest(context, moduleName.slice(0, -3), platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withTamagui(config, {
  components: ['@tamagui/core'],
  config: './tamagui.config.ts',
  // The compiler emits atomic class names on web but their CSS never reaches the bundle
  // (tamagui.generated.css stays empty), so extracted styles such as screen titles were lost.
  // Runtime styling is correct on web and native.
  disable: true,
});

