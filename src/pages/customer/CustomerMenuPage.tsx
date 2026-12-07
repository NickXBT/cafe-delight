import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  BellRing,
  ChevronRight,
  Info,
  Layers,
  Leaf,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useTadkaStore } from '../../context/TadkaStoreContext';
import { MENU_CATEGORIES, type MenuCategory, type MenuItem } from '../../types/domain';
import { formatCurrency } from '../../utils/formatters';
import { CafeDelightLogo } from '../../components/brand/CafeDelightLogo';
import { BurgerHeroFallback } from '../../components/customer/BurgerHeroFallback';
import { MenuItemModal } from '../../components/customer/MenuItemModal';
import { WaiterCallModal } from '../../components/customer/WaiterCallModal';
import { RestaurantInfoModal } from '../../components/customer/RestaurantInfoModal';
import {
  TableQrValidationView,
  validateTableQr,
} from '../../components/customer/TableQrValidationView';

const BurgerHero3D = lazy(() => import('../../components/customer/BurgerHero3D'));

const HERO_INGREDIENTS = [
  { key: 'bun', label: 'Glazed Sesame Brioche' },
  { key: 'lettuce', label: 'Crisp Oakleaf Lettuce' },
  { key: 'tomato', label: 'Heirloom Tomato' },
  { key: 'cheese', label: 'Aged Cheddar Melt' },
  { key: 'sauce', label: 'Black Truffle Aioli' },
  { key: 'patty', label: 'Flame-Seared Patty' },
];

export const CustomerMenuPage: React.FC = () => {
  const { tableToken = '' } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { db, getCartForTable, addToCart, requestWaiter } = useTadkaStore();

  const [exploded, setExploded] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [waiterOpen, setWaiterOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const menuRef = useRef<HTMLElement>(null);
  const specialsRef = useRef<HTMLElement>(null);

  const validation = useMemo(
    () => validateTableQr(db, tableToken, searchParams),
    [db, tableToken, searchParams],
  );
  const tableInfo = validation.status === 'valid' ? validation.table : null;
  const tableNumber = tableInfo?.number ?? 0;
  const formattedTableNum = String(tableNumber).padStart(2, '0');
  const cart = getCartForTable(tableToken);
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0);
  const cartSubtotal = cart.reduce(
    (s, l) =>
      s + (l.basePrice + l.selectedCustomizations.reduce((cs, c) => cs + c.priceDelta, 0)) * l.quantity,
    0,
  );

  const activeOrdersCount = db.orders.filter(
    (o) => o.tableToken === tableToken && o.status !== 'served',
  ).length;

  useEffect(() => {
    const onScroll = () => {
      const progress = Math.min(1, window.scrollY / Math.max(400, window.innerHeight * 0.85));
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const specialsAndPopular = useMemo(
    () => db.menuItems.filter((m) => m.available && (m.isSpecialOffer || m.isBestseller)).slice(0, 6),
    [db.menuItems],
  );

  const filteredItems = useMemo(() => {
    return db.menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.menuItems, selectedCategory, vegOnly, searchQuery]);

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (validation.status === 'invalid') {
    return (
      <TableQrValidationView
        reason="invalid"
        restaurantName={db.settings.name}
      />
    );
  }

  if (validation.status === 'inactive') {
    return (
      <TableQrValidationView
        reason="inactive"
        restaurantName={db.settings.name}
        tableLabel={validation.table.label}
      />
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 text-charcoal-950 pb-28">
      {/* ===================================================================== */}
      {/* CINEMATIC 3D BURGER HERO SECTION (Warm Golden-Orange + Dark Chocolate) */}
      {/* ===================================================================== */}
      <section className="relative min-h-[94vh] overflow-hidden bg-gradient-to-br from-espresso-950 via-espresso-900 to-[#2b170b] text-cream-50">
        {/* Ambient Studio Light Gradients */}
        <div className="pointer-events-none absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full bg-amber-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-[520px] w-[520px] rounded-full bg-orange-500/15 blur-[130px]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #f5b041 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Hero Navigation */}
        <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <CafeDelightLogo variant="light" name={db.settings.name} />
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
              Table {formattedTableNum} {tableInfo?.zone ? `• ${tableInfo.zone}` : ''}
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setWaiterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream-50/15 bg-white/5 px-3 py-2 text-xs font-semibold text-cream-100 backdrop-blur-md transition hover:border-amber-400/50 hover:bg-white/10"
            >
              <BellRing className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Call Waiter</span>
            </button>

            <Link
              to={`/menu/${tableToken}/orders${location.search}`}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-cream-50/15 bg-white/5 px-3 py-2 text-xs font-semibold text-cream-100 backdrop-blur-md transition hover:border-amber-400/50 hover:bg-white/10"
            >
              <ReceiptText className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Orders</span>
              {activeOrdersCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-espresso-950">
                  {activeOrdersCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cream-50/15 bg-white/5 text-cream-100 hover:bg-white/10"
              aria-label="Restaurant Information"
            >
              <Info className="h-4 w-4" />
            </button>

            <Link
              to={`/menu/${tableToken}/cart${location.search}`}
              className="inline-flex items-center gap-2 rounded-full bg-amber-gold px-3.5 py-2 text-xs font-bold text-espresso-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-warm"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{cartCount}</span>
            </Link>

            <Link
              to="/"
              className="hidden lg:inline-flex items-center rounded-full border border-cream-50/10 px-3 py-2 text-[11px] font-medium text-cream-200/70 hover:text-cream-50"
            >
              Demo Hub
            </Link>
          </nav>
        </header>

        {/* Mobile Table Badge */}
        <div className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-8 md:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-200">
            {db.settings.name} • Table {formattedTableNum}
          </span>
        </div>

        {/* Hero Split Composition */}
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 pt-4 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pt-6">
          {/* Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="order-2 lg:order-1 lg:col-span-6 space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold tracking-widest uppercase text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {db.settings.name} • Table {formattedTableNum}
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-cream-50 sm:text-5xl xl:text-6xl leading-[1.05]">
              GOOD FOOD.
              <span className="mt-1 block bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
                GREAT MOMENTS.
              </span>
            </h1>

            <p className="mx-auto max-w-lg text-base sm:text-lg text-cream-200/85 font-normal leading-relaxed lg:mx-0">
              {db.settings.tagline} Hand-crafted brioche burgers, wood-fired sourdough, and single-origin roasts delivered straight to your table.
            </p>

            {/* Interactive Layer Inspector Chips (Desktop + Tablet) */}
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {HERO_INGREDIENTS.map((ing) => (
                <button
                  key={ing.key}
                  type="button"
                  onMouseEnter={() => setActiveHighlight(ing.key)}
                  onMouseLeave={() => setActiveHighlight(null)}
                  onClick={() => setActiveHighlight((p) => (p === ing.key ? null : ing.key))}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${activeHighlight === ing.key
                      ? 'border-amber-300 bg-amber-400/25 text-amber-200'
                      : 'border-cream-100/15 bg-white/5 text-cream-200/75 hover:border-amber-400/40'
                    }`}
                >
                  {ing.label}
                </button>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 lg:justify-start">
              <button
                type="button"
                onClick={() => scrollToSection(menuRef)}
                className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-gold to-amber-warm px-7 py-3.5 text-sm font-extrabold text-espresso-950 shadow-[0_14px_34px_-8px_rgba(245,176,65,0.55)] transition hover:scale-[1.02] active:scale-[0.99]"
              >
                Explore Menu
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection(specialsRef)}
                className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-white/5 px-6 py-3.5 text-sm font-semibold text-cream-50 backdrop-blur-md transition hover:border-amber-300 hover:bg-white/10"
              >
                Our Specials
              </button>
            </div>
          </motion.div>

          {/* 3D Interactive Burger Visual Column */}
          <div className="order-1 lg:order-2 lg:col-span-6 relative">
            <Suspense fallback={<BurgerHeroFallback exploded={exploded} />}>
              <BurgerHero3D
                exploded={exploded}
                scrollProgress={scrollProgress}
                activeHighlight={activeHighlight}
              />
            </Suspense>

            {/* Interactive Explode / Assemble Control */}
            <div className="mt-1 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setExploded((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-espresso-950/75 px-4 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-md transition hover:border-amber-300 hover:bg-espresso-900"
              >
                <Layers className="h-3.5 w-3.5 text-amber-400" />
                {exploded ? 'Assemble Signature Burger' : 'Explode 3D Layers'}
              </button>
              <span className="hidden sm:inline text-[11px] text-cream-200/55">
                Move cursor or scroll to interact
              </span>
            </div>
          </div>
        </div>

        {/* Subtle Scroll Indicator */}
        <button
          type="button"
          onClick={() => scrollToSection(specialsRef)}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-[11px] font-medium tracking-widest uppercase text-amber-200/70 hover:text-amber-200 transition"
        >
          <span>Scroll to Order</span>
          <ArrowDown className="h-4 w-4 animate-bounce" />
        </button>
      </section>

      {/* ===================================================================== */}
      {/* OUR SPECIALS & POPULAR DISHES                                         */}
      {/* ===================================================================== */}
      <section ref={specialsRef} className="mx-auto max-w-7xl px-4 pt-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-forest-800">
              Curated Today
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-espresso-950">
              Chef&apos;s Specials &amp; Popular Plates
            </h2>
          </div>
          <span className="text-xs font-medium text-stone-500">
            No login required • Instant kitchen routing
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {specialsAndPopular.map((item) => (
            <motion.div
              key={item.id}
              whileHover={{ y: -4 }}
              onClick={() => setActiveItem(item)}
              className="group cursor-pointer flex items-center gap-4 rounded-2xl border border-amber-200/60 bg-white p-3.5 shadow-sm transition hover:border-amber-400 hover:shadow-lg"
            >
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-espresso-900">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {item.offerLabel && (
                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-espresso-950">
                    {item.offerLabel}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    {item.category}
                  </span>
                </div>
                <h3 className="mt-0.5 truncate font-semibold text-charcoal-950">{item.name}</h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{item.description}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-forest-900">
                    {formatCurrency(item.price, db.settings.currencySymbol)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      addToCart(tableToken, item, 1, [], '');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-2.5 py-1 text-xs font-bold text-cream-50 hover:bg-forest-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* FULL MENU EXPLORER                                                    */}
      {/* ===================================================================== */}
      <section ref={menuRef} className="mx-auto max-w-7xl px-4 pt-14 sm:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold text-espresso-950">
              Explore the Menu
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Tap any dish to customize toppings, spice levels, or add special notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-72 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search burgers, tiramisu, cold brew..."
                className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-charcoal-950 shadow-sm focus:border-forest-800 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold transition ${vegOnly
                  ? 'border-emerald-700 bg-emerald-700 text-white shadow-md'
                  : 'border-stone-200 bg-white text-charcoal-900 hover:border-emerald-600'
                }`}
            >
              <Leaf className="h-3.5 w-3.5" />
              Veg Only
            </button>
          </div>
        </div>

        {/* Sticky Category Tabs */}
        <div className="sticky top-0 z-30 -mx-4 mt-6 bg-cream-50/90 px-4 py-3 backdrop-blur-md sm:mx-0 sm:px-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${selectedCategory === 'All'
                  ? 'bg-espresso-950 text-amber-300 shadow-md'
                  : 'bg-white text-charcoal-800 border border-stone-200 hover:border-amber-400'
                }`}
            >
              All Dishes ({db.menuItems.length})
            </button>
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${selectedCategory === cat
                    ? 'bg-espresso-950 text-amber-300 shadow-md'
                    : 'bg-white text-charcoal-800 border border-stone-200 hover:border-amber-400'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredItems.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
            <UtensilsCrossed className="mx-auto h-10 w-10 text-stone-300" />
            <h3 className="mt-3 text-lg font-bold text-charcoal-950">No matching dishes found</h3>
            <p className="mt-1 text-sm text-stone-500">
              Try clearing your search query or switching category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setVegOnly(false);
              }}
              className="mt-4 rounded-full bg-forest-900 px-5 py-2 text-xs font-bold text-cream-50"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => (
              <motion.article
                key={item.id}
                layout
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
                onClick={() => setActiveItem(item)}
                className={`group cursor-pointer flex flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm transition hover:border-amber-300 hover:shadow-xl ${!item.available ? 'opacity-65' : ''
                  }`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-espresso-900">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/65 via-transparent to-transparent" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {item.isBestseller && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-espresso-950 shadow">
                        <Sparkles className="h-3 w-3" /> Bestseller
                      </span>
                    )}
                    {!item.isBestseller && item.isRecommended && (
                      <span className="rounded-full bg-forest-900/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cream-50 backdrop-blur-sm">
                        Recommended
                      </span>
                    )}
                  </div>

                  <span
                    className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-md border bg-white/95 shadow-sm ${item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                      }`}
                    title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}
                    />
                  </span>

                  {!item.available && (
                    <div className="absolute inset-0 flex items-center justify-center bg-espresso-950/70 backdrop-blur-[1px]">
                      <span className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-espresso-950">
                        Sold Out Today
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-espresso-950 leading-snug">
                      {item.name}
                    </h3>
                  </div>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-stone-500">
                    {item.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-stone-100">
                    <div>
                      <span className="text-base font-extrabold text-forest-900">
                        {formatCurrency(item.price, db.settings.currencySymbol)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-stone-400">
                        ~{item.prepTimeMinutes}m
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(tableToken, item, 1, [], '');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-bold text-cream-50 shadow-sm transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:bg-stone-300"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl">
          <button
            type="button"
            onClick={() => navigate(`/menu/${tableToken}/cart${location.search}`)}
            className="flex w-full items-center justify-between rounded-2xl bg-espresso-950 px-5 py-3.5 text-cream-50 shadow-[0_20px_45px_-10px_rgba(22,14,10,0.6)] border border-amber-400/35 transition hover:bg-espresso-900"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-gold text-espresso-950 font-extrabold">
                {cartCount}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-amber-200">
                  Table {formattedTableNum} Order
                </p>
                <p className="text-sm font-bold text-cream-50">
                  {formatCurrency(cartSubtotal, db.settings.currencySymbol)} + taxes
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-gold px-4 py-2 text-xs font-extrabold text-espresso-950">
              View Cart <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Modals */}
      <MenuItemModal
        item={activeItem}
        currencySymbol={db.settings.currencySymbol}
        onClose={() => setActiveItem(null)}
        onAddToCart={(item, qty, custs, notes) =>
          addToCart(tableToken, item, qty, custs, notes)
        }
      />

      <WaiterCallModal
        open={waiterOpen}
        tableNumber={tableNumber}
        onClose={() => setWaiterOpen(false)}
        onSubmit={(reason) => requestWaiter(tableToken, reason)}
      />

      <RestaurantInfoModal
        open={infoOpen}
        settings={db.settings}
        tableNumber={tableNumber}
        onClose={() => setInfoOpen(false)}
      />
    </div>
  );
};

