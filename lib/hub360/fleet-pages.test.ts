import assert from "node:assert/strict";
import test from "node:test";
import { chooseCatalog, fleetPageDone, nextFleetPath, takeFleetRows } from "./fleet-pages.ts";

function page(start: number, end: number, count: number) {
  const results = [];
  for (let id = start; id <= end; id += 1) results.push({ id: String(id) });
  return { count, results };
}

test("cincuenta de ciento treinta y cinco no es el catálogo completo", () => {
  const first = page(1, 50, 135);
  assert.equal(fleetPageDone(first, 50), false);
  assert.equal(takeFleetRows([first]).length, 50);
  assert.equal(takeFleetRows([first, page(51, 100, 135), page(101, 135, 135)]).length, 135);
});

test("la página siguiente sale del enlace o del número de página", () => {
  const origin = "https://apiprd-multi.apbhub360.com";
  const first = page(1, 50, 135);
  assert.equal(
    nextFleetPath("/api/v1/channel/vehicles/", first, 50, origin),
    "/api/v1/channel/vehicles/?page=2",
  );
  assert.equal(
    nextFleetPath("/api/v1/channel/vehicles/", { ...first, next: "/api/v1/channel/vehicles/?page=2" }, 50, origin),
    "/api/v1/channel/vehicles/?page=2",
  );
  assert.equal(nextFleetPath("/api/v1/channel/vehicles/", { count: 50, results: first.results }, 50, origin), null);
  assert.equal(
    nextFleetPath("/api/v1/channel/vehicles/", { ...first, next: "https://otro.example/vehicles/?page=2" }, 50, origin),
    "/api/v1/channel/vehicles/?page=2",
  );
});

test("cada visita muestra la lectura de producción, no el archivo de 49", () => {
  const published = ["archivo-49"];
  const previous = ["produccion-anterior"];
  const live = ["produccion-ahora"];
  assert.deepEqual(chooseCatalog({ configured: true, live, previous, published }), live);
  assert.deepEqual(chooseCatalog({ configured: true, live: null, previous, published }), previous);
  assert.deepEqual(chooseCatalog({ configured: true, live: null, previous: null, published }), published);
  assert.deepEqual(chooseCatalog({ configured: true, live: [], previous: null, published }), published);
  assert.deepEqual(chooseCatalog({ configured: false, live: null, previous: null, published }), published);
});

test("una segunda lectura de los mismos id no alarga el catálogo", () => {
  const first = page(1, 50, 135);
  assert.equal(takeFleetRows([first, first]).length, 50);
});
