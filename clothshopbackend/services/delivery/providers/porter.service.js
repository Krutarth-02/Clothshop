const BaseProvider = require("./baseProvider");

class PorterProvider extends BaseProvider {
  async validateCredentials() {
    throw new Error("PORTER_API_NOT_CONFIGURED");
  }

  async checkServiceability(payload) {
    throw new Error("PORTER_SERVICEABILITY_NOT_CONFIGURED");
  }

  async getRates(payload) {
    throw new Error("PORTER_RATES_NOT_CONFIGURED");
  }

  async createShipment(payload) {
    throw new Error("PORTER_BOOKING_NOT_CONFIGURED");
  }

  async cancelShipment(payload) {
    throw new Error("PORTER_CANCELLATION_NOT_CONFIGURED");
  }

  async trackShipment(payload) {
    throw new Error("PORTER_TRACKING_NOT_CONFIGURED");
  }

  verifyWebhook({ rawBody, signature }) {
    throw new Error("PORTER_WEBHOOK_NOT_CONFIGURED");
  }
}

module.exports = PorterProvider;
