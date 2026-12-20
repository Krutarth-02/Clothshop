const DeliveryProvider = require("../../models/DeliveryProvider");

const {
  encryptCredentials,
  decryptCredentials,
} = require("./providerEncryption");

const SUPPORTED_PROVIDERS = ["shadowfax", "shiprocket", "porter", "delhivery"];

const saveProviderConfig = async ({
  provider,
  accountType,
  workspaceId,
  displayName,
  credentials,
  environment = "sandbox",
}) => {
  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new Error("UNSUPPORTED_PROVIDER");
  }

  if (!["platform", "workspace"].includes(accountType)) {
    throw new Error("INVALID_ACCOUNT_TYPE");
  }

  if (accountType === "workspace" && !workspaceId) {
    throw new Error("WORKSPACE_REQUIRED");
  }

  if (!credentials || typeof credentials !== "object") {
    throw new Error("CREDENTIALS_REQUIRED");
  }

  const encryptedData = encryptCredentials(credentials);

  const filter = {
    provider,
    accountType,
    ...(accountType === "workspace" && {
      workspaceId,
    }),
  };

  const config = await DeliveryProvider.findOneAndUpdate(
    filter,
    {
      $set: {
        displayName,
        status: "testing",
        isEnabled: false,
        "configuration.environment": environment,
        "credentials.additionalEncryptedData": encryptedData,
        lastError: undefined,
      },
      $setOnInsert: {
        provider,
        accountType,
        workspaceId: accountType === "workspace" ? workspaceId : null,
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
    },
  );

  return config;
};

const getProviderCredentials = async (config) => {
  const encrypted = config.credentials?.additionalEncryptedData;

  if (!encrypted) {
    throw new Error("PROVIDER_CREDENTIALS_NOT_CONFIGURED");
  }

  return decryptCredentials(encrypted);
};

const getAvailableProviderConfigs = async ({ workspaceId }) => {
  return DeliveryProvider.find({
    isEnabled: true,
    status: "active",
    $or: [
      {
        accountType: "platform",
      },
      {
        accountType: "workspace",
        workspaceId,
      },
    ],
  })
    .select("-credentials")
    .sort({ priority: 1 });
};

module.exports = {
  saveProviderConfig,
  getProviderCredentials,
  getAvailableProviderConfigs,
};
