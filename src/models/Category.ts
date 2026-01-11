import { Schema, models, model } from "mongoose";

const CategorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    blurb: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export const Category = models.Category || model("Category", CategorySchema);
