const { default: Workspace } = require("../models/Workspace");

// Create workspace
const createWorkspace = async (req, res) => {
  try {
    const { name, slug, description, logo } = req.body;

    const existing = await Workspace.findOne({ slug });

    if (existing) {
      return res.status(409).json({
        message: "Workspace slug already exists",
      });
    }

    const workspace = await Workspace.create({
      name,
      slug,
      description,
      logo,
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      workspace,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get my workspaces
const getMyWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find({
      owner: req.user._id,
    });

    res.status(200).json({
      success: true,
      workspaces,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get all workspaces - superadmin
const getAllWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find().populate(
      "owner",
      "fullName email",
    );

    res.status(200).json({
      success: true,
      workspaces,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = { createWorkspace, getMyWorkspaces, getAllWorkspaces };
