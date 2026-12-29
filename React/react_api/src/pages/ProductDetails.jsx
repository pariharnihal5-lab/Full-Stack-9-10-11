
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../config/AxiosConfig";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Fetch single product
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await api.get(`/products/${id}`);
        setProduct(res.data);
      } catch (err) {
        setError("Unable to load product details.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // Loading
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-xl animate-pulse">Loading product...</p>
      </div>
    );
  }

  // Error
  if (error || !product) {
    return (
      <div className="text-center mt-20">
        <h2 className="text-2xl text-red-500">
          {error || "Product not found"}
        </h2>
        <button
          onClick={() => navigate("/products")}
          className="bg-blue-600 text-white px-5 py-2 mt-5 rounded"
        >
          Back to Products
        </button>
      </div>
    );
  }

  const originalPrice = product.price * 100;
  const sellingPrice = product.price * 85;

  return (
    <div className="bg-gray-100 min-h-screen p-4 md:p-8">

      {/* Back Button */}
      <button
        onClick={() => navigate("/products")}
        className="text-blue-600 mb-5 hover:underline"
      >
        ← Back to Products
      </button>

      <div className="bg-white rounded-lg shadow-md p-5 md:p-8">

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">

          {/* LEFT: Product Image */}
          <div className="md:col-span-4 flex justify-center items-start">
            <img
              src={product.image}
              alt={product.title}
              className="w-full max-w-sm h-96 object-contain"
            />
          </div>

          {/* MIDDLE: Product Information */}
          <div className="md:col-span-5">

            <p className="text-gray-500 uppercase text-sm mb-2">
              {product.category}
            </p>

            <h1 className="text-2xl font-semibold text-gray-900">
              {product.title}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-2 mt-3">
              <span className="bg-green-700 text-white px-2 py-1 rounded text-sm">
                {product.rating?.rate || "N/A"} ★
              </span>

              <span className="text-blue-600 text-sm">
                {product.rating?.count || 0} ratings
              </span>
            </div>

            <hr className="my-4" />

            {/* Price */}
            <p className="text-red-600 text-lg">Special Price</p>

            <div className="flex items-center gap-3 mt-2">
              <span className="text-3xl font-bold">
                ₹{sellingPrice.toFixed(0)}
              </span>

              <span className="line-through text-gray-500">
                ₹{originalPrice.toFixed(0)}
              </span>

              <span className="text-green-700 font-semibold">
                15% off
              </span>
            </div>

            <p className="text-green-700 mt-2 font-medium">
              Inclusive of all taxes
            </p>

            <hr className="my-5" />

            {/* Description */}
            <h2 className="text-xl font-semibold mb-3">
              About this product
            </h2>

            <p className="text-gray-600 leading-7">
              {product.description}
            </p>

            <hr className="my-5" />

            {/* Product Details */}
            <h2 className="font-semibold text-lg mb-3">
              Product Information
            </h2>

            <p className="text-gray-700 mb-2">
              <b>Category:</b> {product.category}
            </p>

            <p className="text-gray-700 mb-2">
              <b>Rating:</b> {product.rating?.rate || "N/A"} / 5
            </p>

            <p className="text-gray-700">
              <b>Reviews:</b> {product.rating?.count || 0}
            </p>

          </div>

          {/* RIGHT: Purchase Box */}
          <div className="md:col-span-3">

            <div className="border rounded-lg p-5 shadow-sm">

              <p className="text-3xl font-bold">
                ₹{sellingPrice.toFixed(0)}
              </p>

              <p className="text-green-700 mt-3 font-semibold">
                In Stock
              </p>

              <p className="text-gray-600 text-sm mt-3">
                FREE delivery on your order.
                Order now to get fast delivery.
              </p>

              <p className="mt-4 text-sm">
                <b>Delivery to your location</b>
              </p>

              <p className="text-green-700 text-sm mt-2">
                Usually dispatched within 2-3 days.
              </p>

              {/* Quantity */}
              <label className="block mt-5 font-medium">
                Quantity:
              </label>

              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="border rounded p-2 w-full mt-2"
              >
                {[1, 2, 3, 4, 5].map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>

              {/* Add to Cart */}
              <button
                onClick={() => setAdded(true)}
                className="bg-yellow-400 hover:bg-yellow-500 rounded-full w-full py-3 mt-5 font-semibold"
              >
                Add to Cart
              </button>

              {added && (
                <p className="text-green-700 text-center mt-2">
                  ✓ Added to cart successfully!
                </p>
              )}

              {/* Buy Now */}
              <button
                onClick={() => alert("Buy Now feature coming soon!")}
                className="bg-orange-500 hover:bg-orange-600 text-white rounded-full w-full py-3 mt-3 font-semibold"
              >
                Buy Now
              </button>

              <p className="text-gray-500 text-xs mt-5 text-center">
                Secure transaction | Easy returns
              </p>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
