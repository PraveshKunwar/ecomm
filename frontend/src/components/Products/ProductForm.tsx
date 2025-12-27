"use client";

import { useState, useEffect } from "react";
import { ProductCreate, ProductUpdate, Category } from "@/src/types";

interface ProductFormProps {
  initialData?: ProductCreate | null;
  categories: Category[];
  onSubmit: (data: ProductCreate | ProductUpdate) => void;
  onCancel: () => void;
  isLoading?: boolean;
  isEditMode?: boolean;
}

interface FormErrors {
  name?: string;
  price?: string;
  stock_quantity?: string;
  sku?: string;
  category_id?: string;
}

export const ProductForm = ({
  initialData,
  categories,
  onSubmit,
  onCancel,
  isLoading = false,
  isEditMode = false,
}: ProductFormProps) => {
  const [formData, setFormData] = useState<ProductCreate>({
    name: "",
    description: "",
    price: 0,
    sku: "",
    stock_quantity: 0,
    category_id: undefined,
    is_active: true,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        description: initialData.description || "",
        price: initialData.price || 0,
        sku: initialData.sku || "",
        stock_quantity: initialData.stock_quantity || 0,
        category_id: initialData.category_id,
        is_active: initialData.is_active ?? true,
      });
    }
  }, [initialData]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "name is required";
    }

    if (formData.price <= 0) {
      newErrors.price = "price must be greater than 0";
    }

    if (formData.stock_quantity < 0) {
      newErrors.stock_quantity = "stock quantity cannot be negative";
    }

    if (!formData.sku?.trim()) {
      newErrors.sku = "sku is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    onSubmit(formData);
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;

    let parsedValue: string | number | boolean = value;

    if (type === "number") {
      parsedValue = value === "" ? 0 : parseFloat(value);
    }

    if (type === "checkbox") {
      parsedValue = (e.target as HTMLInputElement).checked;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: parsedValue,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      category_id: value ? parseInt(value, 10) : undefined,
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImagePreview(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">name *</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full px-4 py-2 border ${
              errors.name ? "border-red-500" : "border-black"
            } focus:outline-none focus:ring-2 focus:ring-black`}
            placeholder="enter product name"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={4}
            className="w-full px-4 py-2 border border-black focus:outline-none focus:ring-2 focus:ring-black resize-none"
            placeholder="enter product description"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">price *</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              $
            </span>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              step="0.01"
              min="0"
              className={`w-full pl-8 pr-4 py-2 border ${
                errors.price ? "border-red-500" : "border-black"
              } focus:outline-none focus:ring-2 focus:ring-black`}
              placeholder="0.00"
            />
          </div>
          {errors.price && (
            <p className="mt-1 text-sm text-red-600">{errors.price}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">sku *</label>
          <input
            type="text"
            name="sku"
            value={formData.sku}
            onChange={handleChange}
            className={`w-full px-4 py-2 border ${
              errors.sku ? "border-red-500" : "border-black"
            } focus:outline-none focus:ring-2 focus:ring-black`}
            placeholder="enter sku"
          />
          {errors.sku && (
            <p className="mt-1 text-sm text-red-600">{errors.sku}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            stock quantity *
          </label>
          <input
            type="number"
            name="stock_quantity"
            value={formData.stock_quantity}
            onChange={handleChange}
            min="0"
            className={`w-full px-4 py-2 border ${
              errors.stock_quantity ? "border-red-500" : "border-black"
            } focus:outline-none focus:ring-2 focus:ring-black`}
            placeholder="0"
          />
          {errors.stock_quantity && (
            <p className="mt-1 text-sm text-red-600">{errors.stock_quantity}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">category</label>
          <select
            name="category_id"
            value={formData.category_id || ""}
            onChange={handleCategoryChange}
            className="w-full px-4 py-2 border border-black focus:outline-none focus:ring-2 focus:ring-black bg-white"
          >
            <option value="">select a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">
            product image
          </label>
          <div className="flex items-start gap-4">
            {imagePreview ? (
              <div className="relative w-32 h-32 border border-black">
                <img
                  src={imagePreview}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center hover:bg-red-700"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ) : (
              <label className="w-32 h-32 border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-black transition-colors">
                <svg
                  className="w-8 h-8 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                <span className="text-xs text-gray-500 mt-1">upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
            <div className="text-sm text-gray-500">
              <p>accepted formats: jpg, png, gif</p>
              <p>max size: 5mb</p>
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className="w-4 h-4 accent-black"
            />
            <span className="text-sm font-medium">product is active</span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="px-6 py-2 border border-black hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-2 bg-black text-white hover:bg-gray-800 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {isLoading && (
            <svg
              className="w-4 h-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          )}
          {isEditMode ? "update product" : "create product"}
        </button>
      </div>
    </form>
  );
};
