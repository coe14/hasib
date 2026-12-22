const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../../packages/shared/src");

// The shared package uses NodeNext .js specifiers for TypeScript sources.
config.resolver.resolveRequest = (context, name, platform) => {
  const local = path.dirname(context.originModulePath) === shared && name === "./i18n.js";
  return context.resolveRequest(context, local ? "./i18n.ts" : name, platform);
};

module.exports = config;
