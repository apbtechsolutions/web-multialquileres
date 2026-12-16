"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { site } from "@/lib/site";
import type { FleetCategory, Vehicle } from "@/types/content";

type Bounds = { min: number; max: number };

export function FleetExplorer({ fleet }: { fleet: FleetCategory[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<"precio" | "categorias" | "marcas" | null>(null);
  const [categoriesSelected, setCategoriesSelected] = useState<string[]>([]);
  const [brandsSelected, setBrandsSelected] = useState<string[]>([]);

  const vehicles = useMemo(() => fleet.flatMap((category) => category.vehicles), [fleet]);
  const categories = useMemo(
    () =>
      fleet
        .map((category) => ({ slug: category.slug, name: category.name }))
        .sort((left, right) => left.name.localeCompare(right.name, "es")),
    [fleet],
  );
  const brands = useMemo(() => {
    const names = new Set<string>();
    for (const vehicle of vehicles) {
      const brand = vehicle.brand.trim();
      if (brand) names.add(brand);
    }
    return [...names].sort((left, right) => left.localeCompare(right, "es"));
  }, [vehicles]);
  const bounds = useMemo(() => priceBounds(vehicles), [vehicles]);
  const [low, setLow] = useState(bounds?.min ?? 0);
  const [high, setHigh] = useState(bounds?.max ?? 0);

  useEffect(() => {
    if (!bounds) return;
    setLow((value) => Math.min(Math.max(value, bounds.min), bounds.max));
    setHigh((value) => Math.min(Math.max(value, bounds.min), bounds.max));
  }, [bounds]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const priceActive = bounds != null && (low > bounds.min || high < bounds.max);
  const filtered = useMemo(() => {
    return vehicles.filter((vehicle) => {
      if (categoriesSelected.length && !categoriesSelected.includes(vehicle.categorySlug)) return false;
      if (brandsSelected.length && !brandsSelected.includes(vehicle.brand.trim())) return false;
      if (priceActive) {
        if (vehicle.fromPrice == null) return false;
        if (vehicle.fromPrice < low || vehicle.fromPrice > high) return false;
      }
      return true;
    });
  }, [vehicles, categoriesSelected, brandsSelected, priceActive, low, high]);

  const summary = filterSummary(categories, categoriesSelected, brandsSelected, priceActive, low, high);
  const dirty = categoriesSelected.length > 0 || brandsSelected.length > 0 || priceActive;

  function clearFilters() {
    setCategoriesSelected([]);
    setBrandsSelected([]);
    if (bounds) {
      setLow(bounds.min);
      setHigh(bounds.max);
    }
    setOpen(null);
  }

  return (
    <div ref={rootRef}>
      <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar vehículos">
        {bounds ? (
          <FilterMenu
            label="Precio"
            icon={<DollarIcon />}
            open={open === "precio"}
            active={priceActive}
            onToggle={() => setOpen((value) => (value === "precio" ? null : "precio"))}
          >
            <PricePanel
              bounds={bounds}
              low={low}
              high={high}
              onLow={(value) => setLow(Math.min(value, high))}
              onHigh={(value) => setHigh(Math.max(value, low))}
            />
          </FilterMenu>
        ) : null}
        {categories.length ? (
          <FilterMenu
            label={categoriesSelected.length ? `Categorías (${categoriesSelected.length})` : "Categorías"}
            icon={<CarIcon />}
            open={open === "categorias"}
            active={categoriesSelected.length > 0}
            onToggle={() => setOpen((value) => (value === "categorias" ? null : "categorias"))}
          >
            <CheckList
              name="Categorías"
              options={categories.map((category) => ({ value: category.slug, label: category.name }))}
              selected={categoriesSelected}
              onToggle={(value) => setCategoriesSelected((current) => toggle(current, value))}
            />
          </FilterMenu>
        ) : null}
        {brands.length ? (
          <FilterMenu
            label={brandsSelected.length ? `Marcas (${brandsSelected.length})` : "Marcas"}
            icon={<TagIcon />}
            open={open === "marcas"}
            active={brandsSelected.length > 0}
            onToggle={() => setOpen((value) => (value === "marcas" ? null : "marcas"))}
          >
            <CheckList
              name="Marcas"
              options={brands.map((brand) => ({ value: brand, label: brand }))}
              selected={brandsSelected}
              onToggle={(value) => setBrandsSelected((current) => toggle(current, value))}
            />
          </FilterMenu>
        ) : null}
        {dirty ? (
          <button type="button" className="px-2 text-sm font-medium text-brand hover:underline" onClick={clearFilters}>
            Limpiar
          </button>
        ) : null}
        <p className="ml-auto text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? "vehículo" : "vehículos"}
        </p>
      </div>
      {summary ? <p className="mt-3 text-sm font-medium text-ink">{summary}</p> : null}
      {filtered.length ? (
        <ul className="mt-5 grid list-none grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((vehicle) => (
            <li key={`${vehicle.categorySlug}-${vehicle.slug}`}>
              <VehicleCard vehicle={vehicle} variant="catalog" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-muted">No hay vehículos para esta combinación de precio, categoría y marca.</p>
      )}
      <p className="mt-6 text-xs leading-5 text-muted">{site.priceDisclaimer}</p>
    </div>
  );
}

function FilterMenu({
  label,
  icon,
  open,
  active,
  onToggle,
  children,
}: {
  label: string;
  icon: ReactNode;
  open: boolean;
  active: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = useId();
  return (
    <div className="relative">
      <button
        type="button"
        className={`inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-ink shadow-sm ${
          active || open ? "border-brand text-brand" : "border-[#d9e0ea]"
        }`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        {icon}
        {label}
        <Chevron open={open} />
      </button>
      {open ? (
        <div id={panelId} className="absolute left-0 z-30 mt-2 w-72 rounded-xl border border-line bg-white p-4 shadow-lg">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function PricePanel({
  bounds,
  low,
  high,
  onLow,
  onHigh,
}: {
  bounds: Bounds;
  low: number;
  high: number;
  onLow: (value: number) => void;
  onHigh: (value: number) => void;
}) {
  const span = bounds.max - bounds.min || 1;
  const left = ((low - bounds.min) / span) * 100;
  const right = ((high - bounds.min) / span) * 100;
  return (
    <div>
      <div className="relative mx-1 h-8">
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-[#d9e2f2]" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand"
          style={{ left: `${left}%`, width: `${Math.max(right - left, 0)}%` }}
        />
        <input
          className="dual-range"
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={low}
          aria-label="Precio mínimo"
          style={{ zIndex: low >= high ? 5 : 4 }}
          onChange={(event) => onLow(Math.min(Number(event.target.value), high))}
        />
        <input
          className="dual-range"
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={high}
          aria-label="Precio máximo"
          style={{ zIndex: 3 }}
          onChange={(event) => onHigh(Math.max(Number(event.target.value), low))}
        />
      </div>
      <div className="mt-3 grid gap-2">
        <PriceField label="Mínimo" value={low} min={bounds.min} max={high} onChange={onLow} />
        <PriceField label="Máximo" value={high} min={low} max={bounds.max} onChange={onHigh} />
      </div>
    </div>
  );
}

function PriceField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(usd(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(usd(value));
  }, [focused, value]);

  return (
    <label className="block rounded-lg border border-line px-3 py-2">
      <span className="text-xs text-muted">{label}</span>
      <input
        className="mt-0.5 w-full bg-transparent text-sm font-medium text-ink outline-none"
        value={text}
        inputMode="decimal"
        aria-label={`${label} en dólares`}
        onFocus={() => {
          setFocused(true);
          setText(value.toFixed(2));
        }}
        onBlur={() => {
          setFocused(false);
          const parsed = Number(text.replace(/[^0-9.]/g, ""));
          if (!Number.isFinite(parsed)) {
            setText(usd(value));
            return;
          }
          onChange(Math.min(max, Math.max(min, Math.round(parsed * 100) / 100)));
        }}
        onChange={(event) => setText(event.target.value)}
      />
    </label>
  );
}

function CheckList({
  name,
  options,
  selected,
  onToggle,
}: {
  name: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset className="max-h-64 space-y-1 overflow-auto">
      <legend className="sr-only">{name}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm hover:bg-surface">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-line accent-brand"
            checked={selected.includes(option.value)}
            onChange={() => onToggle(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

function priceBounds(vehicles: Vehicle[]): Bounds | null {
  const prices = vehicles.map((vehicle) => vehicle.fromPrice).filter((price): price is number => price != null);
  if (!prices.length) return null;
  return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
}

function filterSummary(
  categories: Array<{ slug: string; name: string }>,
  selectedCategories: string[],
  selectedBrands: string[],
  priceActive: boolean,
  low: number,
  high: number,
) {
  const parts: string[] = [];
  if (priceActive) parts.push(`Precio ${usd(low)} – ${usd(high)}`);
  if (selectedCategories.length) {
    const names = categories.filter((category) => selectedCategories.includes(category.slug)).map((category) => category.name);
    parts.push(names.length === 1 ? `Categoría ${names[0]}` : `Categorías ${names.join(", ")}`);
  }
  if (selectedBrands.length) {
    parts.push(selectedBrands.length === 1 ? `Marca ${selectedBrands[0]}` : `Marcas ${selectedBrands.join(", ")}`);
  }
  return parts.join(" · ");
}

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function usd(value: number) {
  return `USD ${value.toFixed(2)}`;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 text-slate-500 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m5 8 5 5 5-5" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v10M15 9.2c-.5-.8-1.4-1.2-3-1.2-1.8 0-2.8.8-2.8 1.9 0 2.6 6 1.3 6 3.8 0 1.2-1.1 2-2.9 2-1.6 0-2.6-.5-3.2-1.4" />
    </svg>
  );
}

function CarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 14h16l-1.2-4.2a2 2 0 0 0-1.9-1.4H7.1a2 2 0 0 0-1.9 1.4L4 14Z" />
      <path d="M6.5 14.5v1.2a1 1 0 0 0 1 1h.4a1 1 0 0 0 1-1V15M15.1 15v.7a1 1 0 0 0 1 1h.4a1 1 0 0 0 1-1v-1.2" />
      <circle cx="7.5" cy="16.5" r="0.7" fill="currentColor" />
      <circle cx="16.5" cy="16.5" r="0.7" fill="currentColor" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12.5 11.5 5H19v7.5L11.5 20 4 12.5Z" />
      <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
    </svg>
  );
}
