const DeliveryProvider = require("../../models/DeliveryProvider");

const { getProviderCredentials } = require("./providerConfigService");

const { createProvider } = require("./providers/providerFactory");

const getProviderInstance = async ({ provider, workspaceId }) => {
  // Workspace-specific configuration has priority.
  let config = await DeliveryProvider.findOne({
    provider,
    accountType: "workspace",
    workspaceId,
    isEnabled: true,
    status: "active",
  }).select("+credentials.additionalEncryptedData");

  // Fallback to platform configuration.
  if (!config) {
    config = await DeliveryProvider.findOne({
      provider,
      accountType: "platform",
      isEnabled: true,
      status: "active",
    }).select("+credentials.additionalEncryptedData");
  }

  if (!config) {
    throw new Error("PROVIDER_NOT_AVAILABLE");
  }

  const credentials = await getProviderCredentials(config);

  const instance = createProvider({
    provider,
    config: {
      ...config.configuration.toObject(),
      credentials,
    },
  });

  return {
    instance,
    config,
  };
};

module.exports = {
  getProviderInstance,
};
