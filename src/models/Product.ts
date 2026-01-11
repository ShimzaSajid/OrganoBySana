import { Schema, models, model } from "mongoose";

const GalleryItemSchema = new Schema(
  { src: String, alt: String },
  { _id: false }
);

const BundleSchema = new Schema(
  {
    quantity: Number,
    price: Number,
    compareAtPrice: Number,
    badge: String,
    savings: String,
  },
  { _id: false }
);

const HowToUseSchema = new Schema(
  {
    title: String,
    text: String,
  },
  { _id: false }
);

const FAQSchema = new Schema(
  {
    question: String,
    answer: String,
  },
  { _id: false }
);

const KitItemSchema = new Schema(
  {
    productId: String, // you used ids like "hc1", "sb1" in data.ts
    quantity: Number,
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    // your old data.ts fields
    kind: { type: String, enum: ["single", "kit"], required: true },

    id: { type: String, required: true, unique: true }, // hc1, sb1 etc
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },

    sizeLabel: { type: String, default: "" },

    colors: [{ type: String }],
    allowDuplicateColors: { type: Boolean, default: false },

    price: { type: Number, required: true },
    compareAtPrice: { type: Number, default: null },

    category: { type: String, required: true }, // e.g. "hair-care"
    image: { type: String, default: "" },

    gallery: [GalleryItemSchema],
    benefits: [{ type: String }],
    bundles: [BundleSchema],

    rating: { type: Number, default: null },
    reviewsCount: { type: Number, default: null },
    badges: [{ type: String }],

    description: { type: String, default: "" },
    keyFeatures: [{ type: String }],
    idealFor: [{ type: String }],
    howToUse: [HowToUseSchema],
    ingredients: [{ type: String }],
    faqs: [FAQSchema],

    stock: { type: Number, default: 0 },

    // for kits only
    items: [KitItemSchema],
  },
  { timestamps: true }
);

export const Product = models.Product || model("Product", ProductSchema);
