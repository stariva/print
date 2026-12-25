"use client";

import type { Catalog } from "@acme/catalog";
import { createContext, useContext } from "react";

export const CatalogContext = createContext<Catalog | null>(null);
export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Missing catalog provider");
  return catalog;
}
