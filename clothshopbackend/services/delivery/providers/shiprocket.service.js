const BaseProvider = require("./baseProvider");

class ShiprocketProvider extends BaseProvider {
  async validateCredentials() {
    throw new Error("SHIPROCKET_API_NOT_CONFIGURED");
  }

  async checkServiceability(payload) {
    throw new Error("SHIPROCKET_SERVICEABILITY_NOT_CONFIGURED");
  }

  async getRates(payload) {
    throw new Error("SHIPROCKET_RATES_NOT_CONFIGURED");
  }

  async createShipment(payload) {
    throw new Error("SHIPROCKET_BOOKING_NOT_CONFIGURED");
  }

  async cancelShipment(payload) {
    throw new Error("SHIPROCKET_CANCELLATION_NOT_CONFIGURED");
  }

  async trackShipment(payload) {
    throw new Error("SHIPROCKET_TRACKING_NOT_CONFIGURED");
  }

  verifyWebhook({ rawBody, signature }) {
    throw new Error("SHIPROCKET_WEBHOOK_NOT_CONFIGURED");
  }
}

module.exports = ShiprocketProvider;
