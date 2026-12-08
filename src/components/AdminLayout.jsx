import { useEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Mail,
  Users,
  Activity,
  Database,
  ShieldCheck,
  ScrollText,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'

const TABS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true, roles: ['admin', 'editor', 'viewer'] },
  { to: '/admin/data/enquiries', label: 'Enquiries', icon: Mail, roles: ['admin', 'editor', 'viewer'] },
  { to: '/admin/data/unique_visitors_daily', label: 'Unique Visitors', icon: Users, roles: ['admin', 'editor', 'viewer'] },
  { to: '/admin/data/visitor_events', label: 'Visitor Events', icon: Activity, roles: ['admin', 'editor', 'viewer'] },
  { to: '/admin/tables', label: 'Tables', icon: Database, roles: ['admin'] },
  { to: '/admin/permissions', label: 'Permissions', icon: ShieldCheck, roles: ['admin'] },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, roles: ['admin'] },
]

export default function AdminLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeTabRef = useRef(null)

  const visibleTabs = TABS.filter((t) => !t.roles || t.roles.includes(user?.role))

  useEffect(() => {
    if (activeTabRef.current && typeof activeTabRef.current.scrollIntoView === 'function') {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      })
    }
  }, [pathname])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <section className="sec alt admin-shell">
      <div className="wrap">
        <div className="admin-topbar">
          <div className="admin-topbar-meta">
            <div className="admin-role-pill">
              <Database size={13} aria-hidden="true" />
              <span>Role: <strong>{user?.role || 'user'}</strong> · {user?.email}</span>
            </div>
            <h1 className="admin-title">{title}</h1>
            {subtitle && <p className="admin-sub">{subtitle}</p>}
          </div>
          <button type="button" className="btn sm admin-signout-btn" onClick={handleLogout}>
            <LogOut size={15} aria-hidden="true" /> Sign Out
          </button>
        </div>

        <div className="admin-tabs-shell">
          <nav className="admin-tabs" role="tablist" aria-label="Management Dashboard Tabs">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon
              const isActive = tab.end ? pathname === tab.to : pathname.startsWith(tab.to)
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  role="tab"
                  aria-selected={isActive}
                  ref={isActive ? activeTabRef : null}
                  className={isActive ? 'admin-tab active' : 'admin-tab'}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="admin-active-tab-indicator"
                      className="admin-tab-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <motion.div
          key={pathname}
          className="admin-panel-motion"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      </div>
    </section>
  )
}
