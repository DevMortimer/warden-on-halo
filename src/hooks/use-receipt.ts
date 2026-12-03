import { createContext, useContext } from "react";

export const ReceiptContext = createContext<(id: string) => void>(() => {});

export const useOpenReceipt = () => useContext(ReceiptContext);
