import { useState } from "react";
import { useParams, useNavigate, Outlet } from "react-router-dom";
import SidebarContent from "../components/SidebarContent";
import { PAGES } from "../Config/Navigation";
import { Icon, Icons } from "../components/ui/Icons";

export default function AppShell() {
  const { pageId = "dashboard" } = useParams();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebar, setMobileSidebar] = useState(false);

  const setPage = (id) => navigate(`/home/${id}`);

  return (
    <div className="flex h-screen bg-zinc-950 text-white overflow-hidden">
      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col bg-zinc-900 border-r border-zinc-800 transition-all duration-300 ${sidebarOpen ? "w-64" : "w-16"}`}>
        <SidebarContent
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          setPage={setPage}
          page={pageId}
          setMobileSidebar={setMobileSidebar}
        />
      </aside>

      {/* Mobile sidebar */}
      {mobileSidebar && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileSidebar(false)} />
          <aside className="relative z-10 w-64 h-full bg-zinc-900 border-r border-zinc-800">
            <SidebarContent
              sidebarOpen={true}
              setSidebarOpen={setSidebarOpen}
              setPage={setPage}
              page={pageId}
              setMobileSidebar={setMobileSidebar}
            />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-zinc-900 border-b border-zinc-800 flex items-center px-4 gap-3">
          <button className="lg:hidden p-2 rounded-lg hover:bg-zinc-800 text-zinc-400" onClick={() => setMobileSidebar(true)}>
            <Icon d={Icons.menu} size={18} />
          </button>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-zinc-300 capitalize">
              {pageId.replace(/_/g, " ")}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs text-zinc-500 hidden sm:inline">API connectée</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6">
          {PAGES[pageId] ?? <div className="text-zinc-500">Page introuvable</div>}
        </main>
      </div>
    </div>
  );
}