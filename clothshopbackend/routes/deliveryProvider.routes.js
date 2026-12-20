const express = require("express");

const authMiddleware = require("../middlewares/auth.middleware");

const { authorizeDeliveryAdmin, resolveDeliveryWorkspace } = require("../middlewares/deliveryAuthorization");

const {
  configureDeliveryProvider,
  getDeliveryProviders,
  toggleDeliveryProvider,
} = require("../controllers/deliveryProviderController");

const router = express.Router();

router.use(authMiddleware);
router.use(resolveDeliveryWorkspace);
router.use(authorizeDeliveryAdmin);

router.get("/", getDeliveryProviders);

router.post("/configure", configureDeliveryProvider);

router.patch("/:id/toggle", toggleDeliveryProvider);

module.exports = router;
