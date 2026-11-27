import { useState } from "react";
import { Outlet } from "react-router";
import TecnicoSidebar from "./TecnicoSidebar";
import TecnicoTopNavbar from "./TecnicoTopNavbar";

const TecnicoLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <TecnicoSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TecnicoTopNavbar onMenuClick={() => setSidebarOpen((open) => !open)} />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default TecnicoLayout;
