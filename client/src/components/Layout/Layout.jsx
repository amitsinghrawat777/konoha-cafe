import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(() => {
    const saved = localStorage.getItem('sidebar-expanded');
    return saved !== 'false';
  });

  const toggleSidebar = () => {
    setIsSidebarExpanded(p => {
      const next = !p;
      localStorage.setItem('sidebar-expanded', next);
      return next;
    });
  };

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      <Sidebar isExpanded={isSidebarExpanded} setExpanded={setIsSidebarExpanded} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header toggleSidebar={toggleSidebar} isSidebarExpanded={isSidebarExpanded} />
        <main className="flex-1 overflow-y-auto p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
