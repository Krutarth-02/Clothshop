import { useState } from "react";
import { readStorage, writeStorage } from "../redux/api/baseQueryWithAuth";

export default function useProductLayout() {
  const [layout, setLayout] = useState(() => readStorage("productLayout") === "list" ? "list" : "grid");
  const selectLayout = (next) => {
    setLayout(next);
    writeStorage("productLayout", next);
  };
  return [layout, selectLayout];
}
