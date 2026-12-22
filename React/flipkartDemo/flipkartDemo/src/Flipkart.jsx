import products from "./products.json";

const imageFor = (fileName) => new URL(`./assets/${fileName}`, import.meta.url).href;

function Flipkart() {
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3">
          <a href="/" className="text-2xl font-extrabold italic tracking-tight text-blue-600">
            flipkart<span className="text-yellow-500">Demo</span>
          </a>

          <div className="min-w-[220px] flex-1">
            <input
              type="search"
              placeholder="Search for Products, Brands and More"
              className="w-full rounded-lg border-2 border-sky-400 bg-sky-50/40 px-4 py-3 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <button className="rounded-md px-5 py-2 font-semibold text-slate-700 hover:bg-slate-100">
            Login
          </button>
          <button className="px-3 py-2 font-medium text-slate-700 hover:text-blue-600">
            More
          </button>
          <button className="px-3 py-2 font-medium text-slate-700 hover:text-blue-600">
            🛒 Cart
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Laptop offers</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Power Up With Intel Laptops
            </h1>
          </div>
          <span className="text-sm text-slate-500">8 products</span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative flex h-52 items-center justify-center bg-gradient-to-br from-slate-50 to-slate-200 p-4">
                <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                  {product.badge}
                </span>
                <img
                  src={imageFor(product.image)}
                  alt={product.name}
                  className="h-full w-full object-contain mix-blend-multiply"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                    event.currentTarget.nextElementSibling.style.display = "flex";
                  }}
                />
                <div className="hidden h-full w-full flex-col items-center justify-center text-slate-400">
                  <span className="text-5xl">💻</span>
                  <span className="mt-2 text-xs">{product.image}</span>
                </div>
              </div>

              <div className="p-4">
                <h2 className="line-clamp-1 text-lg font-bold text-slate-900">{product.name}</h2>
                <p className="mt-1 min-h-10 text-sm text-slate-500">{product.processor}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-xl font-extrabold text-slate-900">{product.price}*</p>
                  <span className="rounded bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Offer</span>
                </div>
                <button className="mt-4 w-full rounded-lg bg-yellow-400 px-4 py-2.5 font-bold text-slate-900 transition hover:bg-yellow-300">
                  View Product
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-500">
          *Demo prices for layout practice. Replace them with the prices you want to display.
        </p>
      </section>
    </main>
  );
}

export default Flipkart;
