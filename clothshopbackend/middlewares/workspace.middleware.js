const Workspace = require("../models/Workspace");

const checkWorkspaceAccess = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({
        message: "Workspace not found",
      });
    }

    // Superadmin can access all workspaces
    if (req.user.role === "superadmin") {
      req.workspace = workspace;
      return next();
    }

    // Admin can access only their own workspace
    if (
      req.user.role === "admin" &&
      workspace.owner.toString() === req.user._id.toString()
    ) {
      if (workspace.status !== "active") {
        return res.status(403).json({
          message: "Workspace is suspended",
        });
      }

      req.workspace = workspace;
      return next();
    }

    return res.status(403).json({
      message: "You cannot access this workspace",
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = checkWorkspaceAccess;
