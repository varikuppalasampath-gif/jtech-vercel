import { useState, useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation } from 'react-router-dom'
import { Menu, X, MessageCircle, Users } from 'lucide-react'

import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Products from './pages/Products.jsx'
import Services from './pages/Services.jsx'
import Industries from './pages/Industries.jsx'
import Projects from './pages/Projects.jsx'
import Careers from './pages/Careers.jsx'
import Contact from './pages/Contact.jsx'
import PageHead from './components/PageHead.jsx'
import GoogleAnalytics from './components/GoogleAnalytics.jsx'
import CursorInteraction from './components/CursorInteraction.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { AdminCacheProvider } from './context/AdminCacheContext.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import DynamicTable from './pages/data/DynamicTable.jsx'
import TableManagement from './pages/admin/TableManagement.jsx'
import UserPermissions from './pages/admin/UserPermissions.jsx'
import AuditLogs from './pages/admin/AuditLogs.jsx'
import { getPublicVisitorStats, trackPublicVisitor } from './services/tableService.js'

import { PHONE, NAV, PAGE_METADATA } from './constants.js'

function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem('jtech_visitor_id')
    if (!id || id.length !== 64 || !/^[a-f0-9]{64}$/i.test(id)) {
      const bytes = new Uint8Array(32)
      crypto.getRandomValues(bytes)
      id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
      localStorage.setItem('jtech_visitor_id', id)
    }
    return id
  } catch (_) {
    return '0000000000000000000000000000000000000000000000000000000000000000'
  }
}

export function Shell() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [topic, setTopic] = useState('Request a quotation')
  const [visitorStats, setVisitorStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const lastTrackedRef = useRef('')
  const { pathname } = useLocation()

  const fetchStats = async (record = false, path = pathname) => {
    setStatsLoading(true)
    try {
      const vid = getOrCreateVisitorId()
      const data = record
        ? await trackPublicVisitor(vid, path)
        : await getPublicVisitorStats()

      if (data && (data.ok || data.total_unique_visitors != null || data.total_visitors != null)) {
        setVisitorStats(data)
      }
    } catch (err) {
      console.warn('Visitor stats unavailable:', err.message)
    } finally {
      setStatsLoading(false)
    }
  }

  useEffect(() => {
    setOpen(false)
    scrollTo(0, 0)
    const meta = PAGE_METADATA[pathname] || PAGE_METADATA['/']
    document.title = meta.title

    // Update meta tags dynamically on client-side route navigation
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc) metaDesc.setAttribute('content', meta.description)

    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.setAttribute('href', meta.canonical)

    const ogTitle = document.querySelector('meta[property="og:title"]')
    if (ogTitle) ogTitle.setAttribute('content', meta.title)

    const ogDesc = document.querySelector('meta[property="og:description"]')
    if (ogDesc) ogDesc.setAttribute('content', meta.description)

    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.setAttribute('content', meta.canonical)

    // Deduplicate tracking calls on public routes only
    const isAdminRoute =
      pathname === '/login' ||
      pathname === '/dashboard' ||
      pathname.startsWith('/admin')

    if (!isAdminRoute && lastTrackedRef.current !== pathname) {
      lastTrackedRef.current = pathname
      fetchStats(true, pathname)
    } else if (isAdminRoute && visitorStats === null) {
      fetchStats(false, pathname)
    }
  }, [pathname])

  useEffect(() => {
    const f = () => setScrolled(scrollY > 20)
    f()
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <CursorInteraction />

      <header className={scrolled ? 'hdr on' : 'hdr'}>
        <div className="wrap nav">
          <Link to="/" className="brand" aria-label="Jtech home">
            <img src="/logo.png" alt="Jtech Mechatronics and AI Solutions" width="280" height="62" />
          </Link>
          <button className="burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? 'open' : ''}>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
            ))}
            <NavLink to="/contact" className="btn sm">Contact Us</NavLink>
          </nav>
        </div>
      </header>

      <main id="main">
        <Routes>
          <Route path="/" element={<Home topic={topic} setTopic={setTopic} />} />
          <Route path="/about" element={<About />} />
          <Route path="/products" element={<Products setTopic={setTopic} />} />
          <Route path="/services" element={<Services setTopic={setTopic} />} />
          <Route path="/industries" element={<Industries />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/contact" element={<Contact topic={topic} setTopic={setTopic} />} />

          {/* Hidden admin & management routes (not listed in public navigation) */}
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['admin', 'editor', 'viewer']}>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/data/:table" element={
            <ProtectedRoute allowedRoles={['admin', 'editor', 'viewer']}>
              <DynamicTable />
            </ProtectedRoute>
          } />
          <Route path="/admin/tables" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <TableManagement />
            </ProtectedRoute>
          } />
          <Route path="/admin/permissions" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <UserPermissions />
            </ProtectedRoute>
          } />
          <Route path="/admin/audit-logs" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AuditLogs />
            </ProtectedRoute>
          } />
          <Route path="*" element={
            <>
              <PageHead title="Page not found" text="That page does not exist." />
              <section className="sec"><div className="wrap"><Link className="btn sm" to="/">Back to Home</Link></div></section>
            </>
          } />
        </Routes>
      </main>

      <footer>
        <div className="wrap foot">
          <img src="/logo.png" alt="Jtech" width="200" height="45" />
          <span>© {new Date().getFullYear()} Jtech Mechatronics and AI Solutions Pvt. Ltd. All rights reserved.</span>
          <div className="visitor-badge" aria-label="Total unique website visitors">
            <span className="live-dot" aria-hidden="true" />
            <Users size={14} aria-hidden="true" />
            <span>
              Visitors:{' '}
              <strong>
                {(visitorStats?.total_unique_visitors ?? visitorStats?.total_visitors) != null
                  ? Number(visitorStats.total_unique_visitors ?? visitorStats.total_visitors).toLocaleString()
                  : statsLoading
                    ? '...'
                    : '—'}
              </strong>
            </span>
          </div>
        </div>
      </footer>

      <a
        className="wa"
        href={`https://wa.me/${PHONE.slice(1)}?text=Hello%20Jtech%2C%20I%20would%20like%20to%20discuss%20a%20project.`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle size={26} />
      </a>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminCacheProvider>
          <GoogleAnalytics />
          <Shell />
        </AdminCacheProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
