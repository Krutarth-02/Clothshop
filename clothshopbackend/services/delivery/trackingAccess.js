const DeliveryBoy = require("../../models/DeliveryBoy");
const Workspace = require("../../models/Workspace");

// Who may watch a delivery: its customer, its assigned rider, the owner of its workspace, or a super admin.
// Used by both the REST endpoint and the socket subscription so the rules can't drift apart.
const canTrackDelivery = async (user, delivery) => {
  const userId = String(user._id || user.userId || user.id);
  if (user.role === "super_admin") return true;
  if (String(delivery.customerId) === userId) return true;
  if (user.role === "delivery_boy" && delivery.assignedTo) {
    const rider = await DeliveryBoy.findOne({ _id: delivery.assignedTo, userId }).select("_id");
    return Boolean(rider);
  }
  if (user.role === "admin") {
    const workspace = await Workspace.findOne({ _id: delivery.workspaceId, owner: userId }).select("_id");
    return Boolean(workspace);
  }
  return false;
};

const FINISHED_STATUSES = ["delivered", "cancelled", "failed", "returned"];
const deliveryRoom = (deliveryId) => `delivery:${deliveryId}`;

module.exports = { canTrackDelivery, FINISHED_STATUSES, deliveryRoom };
