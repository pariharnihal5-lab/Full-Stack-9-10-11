import { FcRating } from "react-icons/fc";
const ProductCard = ({ item }) => {
  return (
    <div className="border rounded-xl shadow-md p-4 bg-white hover:shadow-xl transition">

     
      <div className="h-48 flex justify-center items-center">
        <img
          src={item.image}
          alt={item.title}
          className="h-full w-full object-contain"
        />
      </div>

      
      <h2 className="text-lg font-bold mt-4 line-clamp-2">
        {item.title}
      </h2>

      
      <p className="text-gray-500 text-sm mt-2 line-clamp-3">
        {item.description}
      </p>

      
      <p className="text-blue-600 text-sm mt-3 uppercase">
       Type: {item.category}
      </p>

      
      <div className="flex justify-between items-center mt-3">
        <h3 className="text-2xl font-bold text-green-600">
          ${item.price}
        </h3>

        <p className="text-yellow-500 font-semibold">
          <FcRating /> {item.rating?.rate}
        </p>
      </div>

   
      <p className="text-gray-400 text-xs mt-1">
        {item.rating?.count} Reviews
      </p>

      
      <button className="bg-purple-500 text-white w-full py-2 rounded-lg mt-4 hover:bg-purple-300 hover:text-purple-900">
        Add to Cart
      </button>

    </div>
  );
};

export default ProductCard;
