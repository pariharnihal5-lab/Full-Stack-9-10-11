
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../config/AxiosConfig";

import { AiOutlineLoading } from "react-icons/ai";
import { VscErrorCompact } from "react-icons/vsc";
import { TfiFaceSad } from "react-icons/tfi";
import { MdAdd } from "react-icons/md";

import ProductCard from "../components/ProductCard";

const Products = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await api.get("/products");
      setProducts(res.data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <>
      {loading ? (
        <div className="w-full h-[90vh] flex justify-center items-center">
          <AiOutlineLoading className="animate-spin text-green-500 text-6xl" />
        </div>

      ) : error ? (
        <div className="w-full h-[90vh] flex justify-center items-center">
          <div className="flex flex-col gap-4 items-center">
            <VscErrorCompact className="text-red-500 text-6xl" />
            {error}
          </div>
        </div>

      ) : products.length > 0 ? (
        <div className="bg-gray-100 min-h-screen p-6">

          <div className="flex justify-between items-center mb-8">

            <h1 className="text-3xl font-bold">
              Our New Arrivals
            </h1>

            <button
              onClick={() => navigate("/add-product")}
              className="bg-green-500 text-white px-5 py-3 rounded flex items-center gap-2 hover:bg-green-600"
            >
              <MdAdd className="text-xl" />
              Add Product
            </button>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

            {products.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}

          </div>
        </div>

      ) : (
        <div className="w-full h-[90vh] flex justify-center items-center">
          <div className="flex flex-col gap-4 items-center">
            <TfiFaceSad className="text-red-500 text-6xl" />
            No item Found
          </div>
        </div>
      )}
    </>
  );
};

export default Products;
