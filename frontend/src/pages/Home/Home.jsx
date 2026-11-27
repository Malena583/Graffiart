import { useState } from "react";
import { Link } from "react-router";
import Feedback from "../../components/Feedback/Feedback";
import ProductCard from "../../components/ProductCard/ProductCard";
import StateMessage from "../../components/StateMessage/StateMessage";
import { MESSAGES } from "../../constants/MESSAGES";
import { ROUTES } from "../../constants/ROUTES";
import { useGabinetes } from "../../hooks/useGabinetes";
import useFetch from "../../hooks/useFetch";
import { listarCategorias } from "../../services/categoriaService";
import { useCartStore } from "../../store/cartStore";
import { gabineteToProduct, productoImageUrl } from "../../utils/gabinete";
import { formatPrice } from "../../utils/format";

// Página de inicio.
const Home = () => {
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const { gabinetes, loading: productsLoading, error: productsError } = useGabinetes();
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useFetch(
    "home-categories",
    listarCategorias,
    MESSAGES.homeCategories.loadCategoriesError,
  );
  const agregarAlCarrito = useCartStore((state) => state.agregarAlCarrito);
  const activeCategories = (categories ?? []).filter((category) => category.activo);
  const selectedCategory =
    activeCategories.find((category) => category.id === selectedCategoryId) ??
    activeCategories[0];
  const categoryProducts = selectedCategory
    ? gabinetes.filter((gabinete) => gabinete.categoriaId === selectedCategory.id)
    : [];
  const categoryCards = activeCategories.map((category) => {
    const products = gabinetes.filter(
      (gabinete) => gabinete.categoriaId === category.id,
    );
    const productsWithPrice = products
      .map((gabinete) => Number(gabinete.costoUnitario))
      .filter((price) => Number.isFinite(price));
    const startingPrice = productsWithPrice.length
      ? Math.min(...productsWithPrice)
      : null;
    const representative = products.find((gabinete) => gabinete.imagenUrl);

    return {
      category,
      startingPrice,
      imageUrl: representative
        ? productoImageUrl(representative.imagenUrl)
        : "",
    };
  });

  return (
    <main className="home-page">
      <section className="home-section home-section--categories">
        <div className="home-section__heading">
          <p className="home-section__eyebrow">
            {MESSAGES.homeCategories.pathTitle}
          </p>
          <h1 className="home-section__title">
            {MESSAGES.homeCategories.heading}
          </h1>
          <p className="home-section__intro">
            {MESSAGES.homeCategories.intro}
          </p>
        </div>

        {categoriesError && <Feedback type="error">{categoriesError}</Feedback>}

        {categoriesLoading ? (
          <StateMessage>{MESSAGES.homeCategories.loading}</StateMessage>
        ) : activeCategories.length === 0 ? (
          !categoriesError && (
            <StateMessage>
              {MESSAGES.homeCategories.emptyCategories}
            </StateMessage>
          )
        ) : (
          <div className="home-category-grid">
            {categoryCards.map(({ category, startingPrice, imageUrl }) => {
              const selected = category.id === selectedCategory?.id;
              return (
                <article
                  key={category.id}
                  className={`home-category-card${
                    selected ? " home-category-card--selected" : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedCategoryId(category.id)}
                    className="home-category-card__select"
                  >
                    <span className="home-category-card__image">
                      {imageUrl ? (
                        <img src={imageUrl} alt="" loading="lazy" />
                      ) : (
                        <span aria-hidden="true">
                          {category.nombre.slice(0, 1)}
                        </span>
                      )}
                    </span>
                    <span className="home-category-card__name">
                      {category.nombre}
                    </span>
                    <span className="home-category-card__price">
                      {startingPrice === null
                        ? MESSAGES.homeCategories.emptyProducts
                        : MESSAGES.homeCategories.fromPrice(
                            formatPrice(startingPrice),
                          )}
                    </span>
                  </button>
                  <Link
                    to={`${ROUTES.products}?categoria=${encodeURIComponent(category.id)}`}
                    className="home-category-card__all"
                  >
                    {MESSAGES.homeCategories.viewAll}
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="home-configurator-callout">
        <div>
          <p className="home-configurator-callout__eyebrow">
            {MESSAGES.homeCategories.configuratorEyebrow}
          </p>
          <h2>{MESSAGES.homeCategories.configuratorTitle}</h2>
          <p>{MESSAGES.homeCategories.configuratorText}</p>
        </div>
        <Link
          to={ROUTES.configurator}
          className="home-configurator-callout__button"
        >
          {MESSAGES.homeCategories.configuratorButton}
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      {selectedCategory && (
        <section className="home-section home-section--products">
          <div className="home-section__heading home-section__heading--products">
            <p className="home-section__eyebrow">
              {MESSAGES.homeCategories.productsEyebrow}
            </p>
            <h2 className="home-section__title">{selectedCategory.nombre}</h2>
          </div>

          {productsError && <Feedback type="error">{productsError}</Feedback>}
          {productsLoading ? (
            <StateMessage>{MESSAGES.catalog.loading}</StateMessage>
          ) : categoryProducts.length === 0 ? (
            !productsError && (
              <StateMessage>
                {MESSAGES.homeCategories.emptyProducts}
              </StateMessage>
            )
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {categoryProducts.slice(0, 4).map((gabinete) => (
                <ProductCard
                  key={gabinete.id}
                  product={gabineteToProduct(gabinete)}
                  detailsTo={ROUTES.productDetail(gabinete.id)}
                  onAddToCart={() => agregarAlCarrito(gabinete)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
};

export default Home;