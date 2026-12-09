import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'

const MainLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const closeSidebar = () => setIsSidebarOpen(false)

  return (
    <div className="app-shell">
      <Sidebar isOpen={isSidebarOpen} onNavigate={closeSidebar} />
      {isSidebarOpen && <button className="sidebar-backdrop" type="button" aria-label="Close navigation menu" onClick={closeSidebar} />}
      <div className="app-frame">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="app-main"><Outlet /></main>
      </div>
    </div>
  )
}

export default MainLayout