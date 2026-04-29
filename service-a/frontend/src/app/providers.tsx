"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
} from "react";
import { getRootStore, RootStore } from "@/stores/RootStore";

const StoreContext = createContext<RootStore | null>(null);

export function Providers({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<RootStore | null>(null);

  useEffect(() => {
    // Initialize store only on client side
    setStore(getRootStore());
  }, []);

  // Don't render children until store is initialized
  if (!store) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
  );
}

export function useStores() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStores must be used within StoreProvider");
  }
  return context;
}
