import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-card/50">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          ShopMate — an agent-native shopping demo built on the WebMCP imperative API. Local catalog
          only; no payments, no accounts.
        </p>
        <div className="flex gap-4">
          <Link to="/webmcp" className="hover:text-foreground">
            Tools
          </Link>
          <Link to="/relations" className="hover:text-foreground">
            Architecture
          </Link>
        </div>
      </div>
    </footer>
  );
}
