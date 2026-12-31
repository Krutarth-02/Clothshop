const elasticClient = require("../config/elasticsearch");

const INDEX = process.env.ELASTICSEARCH_INDEX || "products";

// ======================================
// 1. CREATE INDEX
// ======================================

exports.createProductIndex = async () => {
  const exists = await elasticClient.indices.exists({
    index: INDEX,
  });

  if (exists) {
    console.log("Product index already exists");
    return;
  }

  await elasticClient.indices.create({
    index: INDEX,

    settings: {
      analysis: {
        analyzer: {
          product_analyzer: {
            tokenizer: "standard",
            filter: ["lowercase", "asciifolding"],
          },
        },
      },
    },

    mappings: {
      properties: {
        name: {
          type: "text",
          analyzer: "product_analyzer",
          fields: {
            keyword: {
              type: "keyword",
            },
          },
        },

        description: {
          type: "text",
          analyzer: "product_analyzer",
        },

        price: {
          type: "double",
        },

        stock: {
          type: "integer",
        },

        images: {
          type: "keyword",
        },

        category: {
          type: "keyword",
        },

        workspace: {
          type: "keyword",
        },

        workspaceName: {
          type: "text",
        },

        isActive: {
          type: "boolean",
        },

        workspaceStatus: {
          type: "keyword",
        },

        createdAt: {
          type: "date",
        },
      },
    },
  });

  console.log("Product index created successfully");
};

// ======================================
// 2. INDEX SINGLE PRODUCT
// ======================================

exports.indexProduct = async (product) => {
  const Product = require("../models/Product");
  const Workspace = require("../models/Workspace");

  const workspace = await Workspace.findById(product.workspace).select(
    "name status",
  );

  if (!product.isActive || !workspace || workspace.status !== "active") {
    await exports.removeProduct(product._id);
    return;
  }

  await elasticClient.index({
    index: INDEX,
    id: product._id.toString(),

    document: {
      name: product.name,
      description: product.description || "",
      price: product.price,
      stock: product.stock,
      images: product.image ? [product.image] : [],

      category: product.category ? product.category.toString() : "",

      workspace: product.workspace.toString(),

      workspaceName: workspace.name,

      isActive: product.isActive,

      workspaceStatus: workspace.status,

      createdAt: product.createdAt,
    },

    refresh: "wait_for",
  });
};

// ======================================
// 3. DELETE PRODUCT FROM INDEX
// ======================================

exports.removeProduct = async (productId) => {
  try {
    await elasticClient.delete({
      index: INDEX,
      id: productId.toString(),
      refresh: "wait_for",
    });
  } catch (error) {
    if (error.meta?.statusCode !== 404) {
      throw error;
    }
  }
};

// ======================================
// 4. SEARCH PRODUCTS
// ======================================

exports.searchProducts = async ({
  search,
  category,
  workspace,
  minPrice,
  maxPrice,
  sort,
  page,
  limit,
}) => {
  const must = [];
  const filters = [
    { term: { isActive: true } },
    { term: { workspaceStatus: "active" } },
  ];

  if (search) {
    // Forgives typos ("tshrit", "jens") and half-typed words ("shir"), best matches first.
    must.push({
      bool: {
        minimum_should_match: 1,
        should: [
          {
            multi_match: {
              query: search,
              fields: ["name^3", "description", "workspaceName^1.5"],
              fuzziness: "AUTO",
              fuzzy_transpositions: true,
              prefix_length: 0,
              operator: "or",
              minimum_should_match: "75%",
            },
          },
          {
            multi_match: {
              query: search,
              type: "phrase_prefix",
              fields: ["name^4", "workspaceName"],
              boost: 2,
            },
          },
        ],
      },
    });
  }

  if (category) {
    filters.push({
      term: {
        category,
      },
    });
  }

  if (workspace) {
    filters.push({
      term: {
        workspace: workspace,
      },
    });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceRange = {};

    if (minPrice !== undefined) {
      priceRange.gte = minPrice;
    }

    if (maxPrice !== undefined) {
      priceRange.lte = maxPrice;
    }

    filters.push({
      range: {
        price: priceRange,
      },
    });
  }

  let sortOption = [{ _score: "desc" }];

  if (sort === "price_low") {
    sortOption = [{ price: "asc" }];
  }

  if (sort === "price_high") {
    sortOption = [{ price: "desc" }];
  }

  if (sort === "newest") {
    sortOption = [{ createdAt: "desc" }];
  }

  const response = await elasticClient.search({
    index: INDEX,

    from: (page - 1) * limit,
    size: limit,

    query: {
      bool: {
        must,
        filter: filters,
      },
    },

    sort: sortOption,

    aggs: {
      categories: {
        terms: {
          field: "category",
          size: 50,
        },
      },
    },
  });

  return {
    products: response.hits.hits.map((hit) => ({
      _id: hit._id,
      ...hit._source,
    })),

    total: response.hits.total.value,

    categories: response.aggregations.categories.buckets,
  };
};
