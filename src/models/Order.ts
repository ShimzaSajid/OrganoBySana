import { Schema, models, model } from "mongoose";

const OrderItemSchema = new Schema(
  {
    lineId: String,
    productId: { type: String, required: true },
    slug: String,
    name: { type: String, required: true },
    sizeLabel: { type: String, default: null },
    category: String,
    image: String,
    bundle: {
      quantity: Number,
      price: Number,
      compareAtPrice: Number,
      badge: String,
      savings: String,
    },
    selectedOptions: {
      color: String,
      colors: [String],
    },
    kitSelectedOptions: Schema.Types.Mixed,
    unitPrice: { type: Number, required: true },
    unitCompareAtPrice: { type: Number, default: null },
    qty: { type: Number, required: true, min: 1 },
    isKit: { type: Boolean, default: false },
  },
  { _id: false }
);

const AddressSchema = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    company: String,
    address1: { type: String, required: true },
    city: { type: String, required: true },
    postal: String,
    phone: { type: String, required: true },
    country: String,
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },

    status: {
      type: String,
      enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },

    payment: {
      method: { type: String, enum: ["COD"], default: "COD" },
      status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    },

    contact: {
      emailOrPhone: { type: String, required: true },
      subscribe: { type: Boolean, default: false },
    },

    shippingAddress: { type: AddressSchema, required: true },
    billingAddress: { type: Schema.Types.Mixed, default: "same-as-shipping" },

    discountCode: { type: String, default: null },

    items: { type: [OrderItemSchema], required: true, validate: (v: unknown[]) => Array.isArray(v) && v.length > 0 },

    totals: {
      subtotal: { type: Number, required: true },
      shipping: { type: Number, required: true, default: 0 },
      total: { type: Number, required: true },
    },

    trackingId: { type: String, default: null },

    placedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Order = models.Order || model("Order", OrderSchema);
