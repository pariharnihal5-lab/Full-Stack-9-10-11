
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/AxiosConfig";

const AddProduct = () => {
  const navigate = useNavigate();

  const [product, setProduct] = useState({
    title: "",
    price: "",
    description: "",
    category: "",
    image: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState({});

  // Handle Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setProduct((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Form Validation
  const handleValidation = () => {
    let tempError = {};

    if (product.title.trim().length < 5) {
      tempError.title = "Title must contain at least 5 characters";
    }

    if (Number(product.price) <= 0) {
      tempError.price = "Price must be greater than 0";
    }

    if (product.description.trim().length < 10) {
      tempError.description = "Description must contain at least 10 characters";
    }

    setError(tempError);

    return Object.keys(tempError).length === 0;
  };

  // Save Product
  const handleSaveProduct = async (e) => {
    e.preventDefault();

    if (!handleValidation()) {
      return;
    }

    setLoading(true);
    setError({});

    try {
      await api.post("/products", {
        ...product,
        price: Number(product.price),
      });

      alert("Product Added Successfully");

      setProduct({
        title: "",
        price: "",
        description: "",
        category: "",
        image: "",
      });

      navigate("/products");

    } catch (error) {
      setError({ general: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-[85vh] flex justify-center items-center p-4">

        <form
          className="rounded border shadow flex flex-col p-5 w-full max-w-xl gap-4"
          onSubmit={handleSaveProduct}
        >

          <h2 className="text-2xl font-bold text-center">
            Add New Product
          </h2>

          {error.general && (
            <p className="text-red-500 text-sm">
              {error.general}
            </p>
          )}

          {/* Product Title */}
          <div className="flex flex-col">
            <input
              type="text"
              name="title"
              placeholder="Product Title"
              value={product.title}
              onChange={handleChange}
              className="border border-gray-400 p-2 rounded focus:outline-green-400"
              required
            />

            {error.title && (
              <span className="text-red-500 text-sm">
                {error.title}
              </span>
            )}
          </div>

          {/* Product Price */}
          <div className="flex flex-col">
            <input
              type="number"
              name="price"
              placeholder="Price (in Dollars)"
              value={product.price}
              onChange={handleChange}
              className="border border-gray-400 p-2 rounded focus:outline-green-400"
              required
            />

            {error.price && (
              <span className="text-red-500 text-sm">
                {error.price}
              </span>
            )}
          </div>

          {/* Product Description */}
          <div className="flex flex-col">
            <textarea
              name="description"
              placeholder="Product Description"
              value={product.description}
              onChange={handleChange}
              rows={4}
              className="border border-gray-400 p-2 rounded focus:outline-green-400"
              required
            />

            {error.description && (
              <span className="text-red-500 text-sm">
                {error.description}
              </span>
            )}
          </div>

          {/* Product Category */}
          <input
            type="text"
            name="category"
            placeholder="Product Category"
            value={product.category}
            onChange={handleChange}
            className="border border-gray-400 p-2 rounded focus:outline-green-400"
            required
          />

          {/* Product Image */}
          <input
            type="url"
            name="image"
            placeholder="Product Image URL"
            value={product.image}
            onChange={handleChange}
            className="border border-gray-400 p-2 rounded focus:outline-green-400"
            required
          />

          {/* Buttons */}
          <div className="flex justify-between gap-3">

            <button
              type="button"
              onClick={() => navigate("/products")}
              disabled={loading}
              className="bg-gray-300 py-3 px-5 rounded hover:bg-gray-400 disabled:cursor-not-allowed"
            >
              Back to Products
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-green-300 py-3 px-5 rounded hover:bg-green-400 disabled:cursor-not-allowed"
            >
              {loading ? "Saving..." : "Save Product"}
            </button>

          </div>

        </form>
      </div>
    </>
  );
};

export default AddProduct;
