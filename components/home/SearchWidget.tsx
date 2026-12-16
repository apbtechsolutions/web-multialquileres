"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { branches } from "@/data/branches";
import type { TripQuery } from "@/lib/trip";

const fieldClass = "min-w-0 rounded-lg border border-line bg-white px-3 py-2 text-sm";

export function SearchWidget({
  defaults,
  layout = "card",
}: {
  defaults?: Partial<TripQuery>;
  layout?: "card" | "bar";
}) {
  const router = useRouter();
  const initialEntrega = defaults?.entrega || "oficina-via-veneto";
  const initialDevolucion = defaults?.devolucion || initialEntrega;
  const [entrega, setEntrega] = useState(initialEntrega);
  const [devolucion, setDevolucion] = useState(initialDevolucion);
  const [otherPlace, setOtherPlace] = useState(initialDevolucion !== initialEntrega);
  const [formKey, setFormKey] = useState(0);

  function navigate(form: HTMLFormElement, action: "cotizar" | "reservar") {
    const data = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      if (typeof value === "string" && value) params.set(key, value);
    }
    if (!otherPlace) params.set("devolucion", entrega);
    const path = action === "reservar" ? "/es/buscar/" : "/es/cotizar/";
    router.push(`${path}?${params.toString()}`);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(event.currentTarget, "reservar");
  }

  function resetSearch() {
    setEntrega(initialEntrega);
    setDevolucion(initialEntrega);
    setOtherPlace(false);
    setFormKey((value) => value + 1);
  }

  const place = (
    <label className="grid gap-1 text-xs font-semibold text-muted">
      Lugar de entrega
      <select
        name="entrega"
        required
        className={fieldClass}
        value={entrega}
        onChange={(event) => {
          const next = event.target.value;
          setEntrega(next);
          if (!otherPlace) setDevolucion(next);
        }}
      >
        {branches.map((branch) => (
          <option key={branch.slug} value={branch.slug}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  );

  const returnPlace = otherPlace ? (
    <label className="grid gap-1 text-xs font-semibold text-muted">
      Lugar de devolución
      <select
        name="devolucion"
        required
        className={fieldClass}
        value={devolucion}
        onChange={(event) => setDevolucion(event.target.value)}
      >
        {branches.map((branch) => (
          <option key={branch.slug} value={branch.slug}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  ) : (
    <input type="hidden" name="devolucion" value={entrega} />
  );

  const dates = (
    <>
      <label className="grid gap-1 text-xs font-semibold text-muted">
        Fecha de entrega
        <span className="flex gap-1">
          <input name="desde" type="date" required defaultValue={defaults?.desde} className={`${fieldClass} flex-1`} />
          <input name="horaDesde" type="time" required aria-label="Hora de entrega" defaultValue={defaults?.horaDesde || "09:00"} className={`${fieldClass} w-[6.8rem]`} />
        </span>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-muted">
        Fecha de devolución
        <span className="flex gap-1">
          <input name="hasta" type="date" required defaultValue={defaults?.hasta} className={`${fieldClass} flex-1`} />
          <input name="horaHasta" type="time" required aria-label="Hora de devolución" defaultValue={defaults?.horaHasta || "09:00"} className={`${fieldClass} w-[6.8rem]`} />
        </span>
      </label>
    </>
  );

  const actions = (
    <div className={layout === "bar" ? "flex gap-2 lg:pb-0.5" : "grid gap-2 sm:grid-cols-2"}>
      <button
        type="button"
        className="rounded-lg border border-brand px-4 py-2.5 text-sm font-semibold text-brand hover:bg-surface"
        onClick={(event) => {
          const form = event.currentTarget.form;
          if (!form || !form.reportValidity()) return;
          navigate(form, "cotizar");
        }}
      >
        Cotizar
      </button>
      <button type="submit" className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
        Reservar
      </button>
    </div>
  );

  return (
    <form key={formKey} action="/es/buscar/" method="get" onSubmit={onSubmit} className={layout === "bar" ? "grid gap-3" : "grid gap-3 rounded-2xl bg-white p-4 text-ink shadow-xl sm:p-5"}>
      {layout === "card" ? <p className="text-sm font-semibold text-brand-dark">Entrega, devolución y fechas</p> : null}
      {layout === "bar" ? (
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1.15fr_1.15fr_auto] lg:items-end">
          {place}
          {dates}
          {actions}
        </div>
      ) : (
        <>
          {place}
          {returnPlace}
          <div className="grid gap-3 sm:grid-cols-2">{dates}</div>
          {actions}
        </>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={otherPlace}
            onChange={(event) => {
              const checked = event.target.checked;
              setOtherPlace(checked);
              if (!checked) setDevolucion(entrega);
            }}
          />
          Devolver en otro lugar
        </label>
        <button type="button" className="font-medium text-brand hover:underline" onClick={resetSearch}>
          Cancelar la reserva
        </button>
      </div>
      {layout === "bar" ? returnPlace : null}
    </form>
  );
}
