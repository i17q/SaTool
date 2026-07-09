import { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-card border-b border-border p-4">
        <div className="container mx-auto">
          <h1 className="text-xl font-bold">SaTool</h1>
        </div>
      </header>
      <main className="container mx-auto p-4">
        {children}
      </main>
      <footer className="bg-card border-t border-border p-4 mt-auto">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          SaTool © 2024
        </div>
      </footer>
    </div>
  );
}