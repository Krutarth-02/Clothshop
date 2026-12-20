const DeliveryProvider = require("../models/DeliveryProvider");

const { saveProviderConfig } = require("../services/delivery/providerConfigService");

const getWorkspaceId = (req) => req.user.workspaceId;

// CREATE / UPDATE PROVIDER CONFIG
const configureDeliveryProvider = async (req, res, next) => {
  try {
    const {
      provider,
      displayName,
      credentials,
      environment,
      accountType = "workspace",
    } = req.body;

    // Workspace admins can only manage their own account.
    if (accountType === "platform" && req.user.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Only super admin can configure platform accounts.",
      });
    }

    const config = await saveProviderConfig({
      provider,
      accountType,
      workspaceId: accountType === "workspace" ? getWorkspaceId(req) : null,
      displayName,
      credentials,
      environment,
    });

    return res.status(201).json({
      success: true,
      message: "Provider configuration saved.",
      data: {
        id: config._id,
        provider: config.provider,
        accountType: config.accountType,
        displayName: config.displayName,
        status: config.status,
        isEnabled: config.isEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET PROVIDER CONFIGURATIONS
const getDeliveryProviders = async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);

    const configs = await DeliveryProvider.find({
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
      .sort({ priority: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: configs,
    });
  } catch (error) {
    next(error);
  }
};

// ENABLE / DISABLE PROVIDER
const toggleDeliveryProvider = async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);

    const config = await DeliveryProvider.findOne({
      _id: req.params.id,
      $or: [
        {
          accountType: "workspace",
          workspaceId,
        },
        ...(req.user.role === "super_admin"
          ? [{ accountType: "platform" }]
          : []),
      ],
    });

    if (!config) {
      return res.status(404).json({
        success: false,
        message: "Provider configuration not found.",
      });
    }

    const { isEnabled } = req.body;

    if (typeof isEnabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isEnabled must be boolean.",
      });
    }

    if (isEnabled && !config.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Verify provider credentials before enabling.",
      });
    }

    config.isEnabled = isEnabled;

    await config.save();

    return res.status(200).json({
      success: true,
      message: "Provider settings updated.",
      data: {
        isEnabled: config.isEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  configureDeliveryProvider,
  getDeliveryProviders,
  toggleDeliveryProvider,
};
