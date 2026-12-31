import { useSyncExternalStore } from "react";
import { getDisplayCurrency, subscribeDisplayCurrency } from "../components/product/productOptions";

// Re-renders the caller whenever the store currency changes.
export const useDisplayCurrency = () => useSyncExternalStore(subscribeDisplayCurrency, getDisplayCurrency, () => "INR");
