const ShadowfaxProvider = require("./shadowfax.service");
const ShiprocketProvider = require("./shiprocket.service");
const PorterProvider = require("./porter.service");

const providers = {
  shadowfax: ShadowfaxProvider,
  shiprocket: ShiprocketProvider,
  porter: PorterProvider,
};

const createProvider = ({ provider, config }) => {
  const ProviderClass = providers[provider];

  if (!ProviderClass) {
    throw new Error("PROVIDER_NOT_SUPPORTED");
  }

  return new ProviderClass(config);
};

module.exports = {
  createProvider,
};
