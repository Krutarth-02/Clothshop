const { Worker } = require("bullmq");
const mongoose = require("mongoose");

const redisConnection = require("../config/redis");

const Delivery = require("../models/Delivery");
const DeliveryProvider = require("../models/DeliveryProvider");

const {
  emitDeliveryUpdate,
  emitRiderUpdate,
} = require("../events/delivery.events");

// Import your existing notification service.
const notificationService = require("../services/notification.service");

// Import your existing provider booking service.
const providerBookingService = require("../services/delivery/providerBooking.service");

// Import your existing provider status service.
const providerService = require("../services/delivery/provider.service");

const worker = new Worker(
  "delivery-queue",

  async (job) => {
    switch (job.name) {
      case "delivery-notification": {
        const { deliveryId, event } = job.data;

        const delivery = await Delivery.findById(deliveryId);

        if (!delivery) {
          throw new Error("Delivery not found");
        }

        await notificationService.createNotification({
          workspaceId: delivery.workspaceId,
          userId: delivery.assignedTo || null,
          title: "Delivery update",
          message: `Delivery status: ${delivery.status}`,
          type: "delivery",
          referenceId: delivery._id,
        });

        emitDeliveryUpdate(delivery.workspaceId.toString(), {
          deliveryId: delivery._id,
          status: delivery.status,
          event,
        });

        return { success: true };
      }

      case "provider-booking": {
        const { deliveryId } = job.data;

        const delivery = await Delivery.findById(deliveryId);

        if (!delivery) {
          throw new Error("Delivery not found");
        }

        if (delivery.deliveryMode !== "third_party") {
          return { skipped: true };
        }

        if (delivery.externalOrderId) {
          return {
            skipped: true,
            reason: "Already booked",
          };
        }

        const result = await providerBookingService.bookDelivery(delivery);

        return {
          success: true,
          trackingNumber: result.trackingNumber,
        };
      }

      case "provider-status-sync": {
        const { deliveryId } = job.data;

        const delivery = await Delivery.findById(deliveryId);

        if (!delivery) {
          throw new Error("Delivery not found");
        }

        if (
          delivery.deliveryMode !== "third_party" ||
          !delivery.externalOrderId
        ) {
          return { skipped: true };
        }

        const result = await providerService.trackDelivery(delivery);

        if (result.status !== delivery.status) {
          delivery.status = result.status;

          delivery.statusHistory.push({
            status: result.status,
            source: "provider_sync",
            updatedAt: new Date(),
          });

          await delivery.save();

          emitDeliveryUpdate(delivery.workspaceId.toString(), {
            deliveryId: delivery._id,
            status: result.status,
          });
        }

        return { success: true };
      }

      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  },

  {
    connection: redisConnection,
    concurrency: 10,
  },
);

worker.on("completed", (job) => {
  console.log(`Delivery job completed: ${job.id}`);
});

worker.on("failed", (job, error) => {
  console.error(`Delivery job failed: ${job?.id}`, error.message);
});

worker.on("error", (error) => {
  console.error("Delivery worker error:", error);
});

module.exports = worker;
