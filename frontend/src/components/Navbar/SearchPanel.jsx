import { useMemo } from "react";
import { Link } from "react-router";
import { Search } from "lucide-react";
import Feedback from "../Feedback/Feedback";
import { MESSAGES } from "../../constants/MESSAGES";
import { ROUTES } from "../../constants/ROUTES";
import { useGabinetes } from "../../hooks/useGabinetes";
import { formatPrice } from "../../utils/format";

const SearchPanel = ({ query, onQueryChange, onFocus }) => {
  const { gabinetes, loading, error } = useGabinetes();
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const results = useMemo(
    () =>
      normalizedQuery
        ? gabinetes.filter((gabinete) =>
            `${gabinete.nombre} ${gabinete.marca}`
              .toLocaleLowerCase()
              .includes(normalizedQuery),
          )
        : [],
    [gabinetes, normalizedQuery],
  );

  return (
    <div className="relative w-full">
      <label htmlFor="navbar-product-search" className="sr-only">
        {MESSAGES.navbarPanels.search}
      </label>
      <div className="relative">
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"
        />
        <input
          id="navbar-product-search"
          type="search"
          value={query}
          onFocus={onFocus}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={MESSAGES.navbarPanels.searchPlaceholder}
          className="w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 outline-none transition focus:border-neutral-500 focus:ring-2 focus:ring-white/30"
        />
      </div>
      {normalizedQuery && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-xl border border-neutral-200 bg-white text-neutral-900 shadow-xl">
          {loading ? (
            <p className="px-4 py-3 text-sm text-neutral-500">
              {MESSAGES.catalog.loading}
            </p>
          ) : error ? (
            <Feedback type="error">{error}</Feedback>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-neutral-500" role="status">
              {MESSAGES.navbarPanels.searchEmpty}
            </p>
          ) : (
            <div className="divide-y divide-neutral-200">
              {results.map((gabinete) => (
                <Link
                  key={gabinete.id}
                  to={ROUTES.productDetail(gabinete.id)}
                  onClick={() => onQueryChange("")}
                  className="flex items-center justify-between gap-4 p-4 transition hover:bg-neutral-50"
                >
                  <div>
                    <p className="font-medium text-neutral-900">
                      {gabinete.nombre}
                    </p>
                    <p className="mt-1 text-sm text-neutral-500">
                      {gabinete.marca}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-neutral-900">
                    {formatPrice(gabinete.costoUnitario)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchPanel;
