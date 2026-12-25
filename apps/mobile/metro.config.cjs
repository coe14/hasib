const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../../packages/shared/src");

// The shared package uses NodeNext .js specifiers for TypeScript sources.
config.resolver.resolveRequest = (context, name, platform) => {
  const local = path.dirname(context.originModulePath) === shared && ["./i18n.js", "./locale.js"].includes(name);
  return context.resolveRequest(context, local ? name.slice(0, -3) + ".ts" : name, platform);
};

module.exports = config;
