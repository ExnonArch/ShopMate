import { createContext, useContext, type ReactNode } from "react";
import { useWebMCPRegistration, type McpRegistration } from "./useWebMCP";

const McpContext = createContext<McpRegistration>({
  status: "pending",
  registeredTools: [],
  error: null,
});

export function McpProvider({ children }: { children: ReactNode }) {
  const registration = useWebMCPRegistration();
  return <McpContext.Provider value={registration}>{children}</McpContext.Provider>;
}

export function useMcp() {
  return useContext(McpContext);
}
