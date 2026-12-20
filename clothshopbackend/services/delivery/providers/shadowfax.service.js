const BaseProvider = require("./baseProvider");

class ShadowfaxProvider extends BaseProvider {
  async validateCredentials() {
    // Implement using your approved Shadowfax API.
    throw new Error("SHADOWFAX_API_NOT_CONFIGURED");
  }

  async checkServiceability(payload) {
    throw new Error("SHADOWFAX_SERVICEABILITY_NOT_CONFIGURED");
  }

  async getRates(payload) {
    throw new Error("SHADOWFAX_RATES_NOT_CONFIGURED");
  }

  async createShipment(payload) {
    throw new Error("SHADOWFAX_BOOKING_NOT_CONFIGURED");
  }

  async cancelShipment(payload) {
    throw new Error("SHADOWFAX_CANCELLATION_NOT_CONFIGURED");
  }

  async trackShipment(payload) {
    throw new Error("SHADOWFAX_TRACKING_NOT_CONFIGURED");
  }

  verifyWebhook({ rawBody, signature }) {
    throw new Error("SHADOWFAX_WEBHOOK_NOT_CONFIGURED");
  }
}

module.exports = ShadowfaxProvider;
