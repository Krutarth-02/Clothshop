const express = require("express");
const router = express.Router();

const { searchProductsController } = require("../controllers/searchController");

// Public search
router.get("/products", searchProductsController);

module.exports = router;
