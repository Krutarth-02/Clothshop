const { getAvailableProviderConfigs } = require("./providerConfigService");

const { getProviderInstance } = require("./providerService");

const getDeliveryQuotes = async ({
  workspaceId,
  pickupAddress,
  deliveryAddress,
  parcel,
}) => {
  const configs = await getAvailableProviderConfigs({
    workspaceId,
  });

  const results = await Promise.allSettled(
    configs.map(async (config) => {
      const { instance } = await getProviderInstance({
        provider: config.provider,
        workspaceId,
      });

      const serviceability = await instance.checkServiceability({
        pickupAddress,
        deliveryAddress,
        parcel,
      });

      if (!serviceability.available) {
        return null;
      }

      const quote = await instance.getRates({
        pickupAddress,
        deliveryAddress,
        parcel,
      });

      return {
        provider: config.provider,
        providerId: config._id,
        ...quote,
      };
    }),
  );

  return results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value)
    .filter(Boolean);
};

module.exports = {
  getDeliveryQuotes,
};
