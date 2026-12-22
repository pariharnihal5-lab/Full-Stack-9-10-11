import products from "./products.json";

import phone from "./assets/phone.jpg";
import headphones from "./assets/headphones.jpg";
import smartwatch from "./assets/smartwatch.jpg";
import laptop from "./assets/laptop.jpg";

function Flipkart() {

  const images = {
    "phone.jpg": phone,
    "headphones.jpg": headphones,
    "smartwatch.jpg": smartwatch,
    "laptop.jpg": laptop
  };

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Navbar */}
      <nav className="bg-blue-600 text-white px-8 py-4 flex items-center justify-between shadow-md">

        <h1 className="text-3xl font-bold italic">
          Flipkart
        </h1>

        <input
          type="text"
          placeholder="Search for products..."
          className="w-1/2 p-3 rounded text-black bg-white outline-none"
        />

        <button className="bg-white text-blue-600 px-8 py-2 rounded font-bold hover:bg-gray-200">
          Login
        </button>

      </nav>

      {/* Heading */}
      <h2 className="text-2xl font-bold text-center mt-8 mb-6">
        Best Products For You
      </h2>

      {/* Product Cards */}
      <div className="flex flex-wrap justify-center gap-8 p-6">

        {products.map((product) => (

          <div
            key={product.id}
            className="bg-white w-64 p-5 rounded-lg shadow-md hover:shadow-xl hover:-translate-y-1 transition duration-300 text-center"
          >

            <img
              src={images[product.image]}
              alt={product.name}
              className="w-full h-44 object-contain mb-4"
            />

            <h3 className="text-lg font-semibold mb-3">
              {product.name}
            </h3>

            <h2 className="text-xl font-bold text-green-600 mb-4">
              ₹{product.price.toLocaleString("en-IN")}
            </h2>

            <button className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded font-semibold w-full">
              Add to Cart
            </button>

          </div>

        ))}

      </div>

    </div>
  );
}

export default Flipkart;