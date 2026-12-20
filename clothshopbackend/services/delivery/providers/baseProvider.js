class BaseProvider {
  constructor(config) {
    this.config = config;
  }

  async validateCredentials() {
    throw new Error("Not implemented");
  }

  async checkServiceability() {
    throw new Error("Not implemented");
  }

  async getRates() {
    throw new Error("Not implemented");
  }

  async createShipment() {
    throw new Error("Not implemented");
  }

  async cancelShipment() {
    throw new Error("Not implemented");
  }

  async trackShipment() {
    throw new Error("Not implemented");
  }

  verifyWebhook() {
    throw new Error("Not implemented");
  }
}

module.exports = BaseProvider;
