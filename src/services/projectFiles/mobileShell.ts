/** Marker appended to generated CSS so we can patch older projects. */
export const MOBILE_CSS_MARKER = '/* EXIST mobile */'

export const MOBILE_VIEWPORT =
  'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'

export function mobileIndexHtmlViewport(): string {
  return `<meta name="viewport" content="${MOBILE_VIEWPORT}" />`
}

export function patchIndexHtmlViewport(html: string): string {
  const viewport = mobileIndexHtmlViewport()
  if (html.includes('user-scalable=no')) return html
  if (html.includes('name="viewport"')) {
    return html.replace(/<meta\s+name="viewport"[^>]*>/i, viewport)
  }
  return html.replace(/<head>/i, `<head>\n    ${viewport}`)
}

/** Mobile-first base + responsive shell (tab bar on phone, top nav on desktop). */
export function mobileBaseCss(): string {
  return `${MOBILE_CSS_MARKER}
:root {
  --touch-min: 48px;
  --space-page: clamp(1rem, 4vw, 1.5rem);
  --text-body: clamp(0.9375rem, 2.8vw, 1rem);
  --text-lead: clamp(1rem, 3.5vw, 1.125rem);
  --text-title: clamp(1.5rem, 6vw, 2rem);
  --text-hero: clamp(1.75rem, 7.5vw, 2.75rem);
  --radius-btn: 0.75rem;
  --tabbar-h: calc(3.75rem + env(safe-area-inset-bottom, 0px));
  --topbar-h: calc(3.25rem + env(safe-area-inset-top, 0px));
}

html {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  touch-action: manipulation;
}

body {
  margin: 0;
  overflow-x: hidden;
  -webkit-tap-highlight-color: transparent;
  font-size: var(--text-body);
  line-height: 1.5;
}

.app-shell {
  min-height: 100dvh;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--text);
}

.app-topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: var(--topbar-h);
  padding: env(safe-area-inset-top, 0px) var(--space-page) 0;
  border-bottom: 1px solid #27272a;
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(12px);
}

.app-topbar .brand {
  font-weight: 600;
  font-size: clamp(0.95rem, 3.5vw, 1.05rem);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 55vw;
}

.desktop-nav {
  display: none;
  margin-left: auto;
  gap: 0.25rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.desktop-nav a {
  color: var(--muted);
  text-decoration: none;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
}

.desktop-nav a.active {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding-bottom: var(--tabbar-h);
}

.app-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  gap: 0.25rem;
  min-height: var(--tabbar-h);
  padding: 0.35rem var(--space-page) env(safe-area-inset-bottom, 0px);
  border-top: 1px solid #27272a;
  background: color-mix(in srgb, var(--bg) 94%, transparent);
  backdrop-filter: blur(16px);
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.15rem;
  min-height: var(--touch-min);
  padding: 0.25rem 0.15rem;
  color: var(--muted);
  text-decoration: none;
  font-size: clamp(0.625rem, 2.5vw, 0.7rem);
  font-weight: 500;
  border-radius: 0.65rem;
  transition: color 0.15s, background 0.15s;
}

.tab-item.active {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.tab-dot {
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.45;
}

.tab-item.active .tab-dot {
  opacity: 1;
  transform: scale(1.35);
}

.tab-label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

@media (min-width: 769px) {
  .app-tabbar { display: none; }
  .app-main { padding-bottom: 0; max-width: none; }
  .desktop-nav { display: flex; }
  .app-topbar .brand { max-width: none; }
}

.hero {
  padding: clamp(2rem, 8vw, 4rem) var(--space-page);
  text-align: center;
  max-width: 48rem;
  margin: 0 auto;
}

.hero h1 {
  font-size: var(--text-hero);
  line-height: 1.1;
  margin: 0 0 0.75rem;
  letter-spacing: -0.02em;
}

.hero p {
  font-size: var(--text-lead);
  color: var(--muted);
  line-height: 1.6;
  margin: 0 auto 1.25rem;
  max-width: 36rem;
}

.btn-primary,
.btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-min);
  padding: 0.75rem 1.25rem;
  font-size: 1rem;
  font-weight: 600;
  border-radius: var(--radius-btn);
  cursor: pointer;
  width: 100%;
  max-width: 22rem;
}

@media (min-width: 480px) {
  .btn-primary,
  .btn-ghost {
    width: auto;
    min-width: 10rem;
  }
}

.btn-primary {
  background: var(--accent);
  color: white;
  border: none;
  box-shadow: 0 6px 20px color-mix(in srgb, var(--accent) 35%, transparent);
}

.btn-ghost {
  background: transparent;
  color: var(--text);
  border: 1px solid #3f3f46;
}

.features {
  display: grid;
  gap: 0.85rem;
  padding: 1.25rem var(--space-page) 2rem;
  grid-template-columns: 1fr;
}

@media (min-width: 540px) {
  .features {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    max-width: 56rem;
    margin: 0 auto;
  }
}

.card {
  border: 1px solid #27272a;
  border-radius: 0.85rem;
  padding: 1rem 1.1rem;
}

.card h3 {
  margin: 0 0 0.35rem;
  font-size: clamp(0.95rem, 3.2vw, 1.05rem);
}

.page {
  padding: var(--space-page);
}

.page-title {
  font-size: var(--text-title);
  margin: 0 0 1rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  max-width: 22rem;
  margin: 0 auto;
}

.login-form input,
input[type='email'],
input[type='password'],
input[type='text'],
select,
textarea {
  width: 100%;
  min-height: var(--touch-min);
  padding: 0.75rem 0.9rem;
  font-size: 16px;
  border-radius: 0.65rem;
  border: 1px solid #3f3f46;
  background: #09090b;
  color: var(--text);
}

.login-form input:focus,
input:focus,
select:focus,
textarea:focus {
  outline: 2px solid color-mix(in srgb, var(--accent) 45%, transparent);
  border-color: var(--accent);
}

.booking-grid {
  display: grid;
  gap: 0.85rem;
}

.slots {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.slots span {
  min-height: var(--touch-min);
  min-width: var(--touch-min);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #3f3f46;
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .hero-premium { padding: 2.5rem var(--space-page) 2rem !important; }
  .hero-title { font-size: var(--text-hero) !important; }
  .hero-sub { font-size: var(--text-lead) !important; }
  .features-premium { grid-template-columns: 1fr !important; }
  .home-bold .bold-grid { grid-template-columns: 1fr !important; }
  .login-bold { grid-template-columns: 1fr !important; }
  .login-bold-left { padding: 1.5rem var(--space-page) !important; }
  .login-bold-form { padding: 1.5rem var(--space-page) 2rem !important; }
  .login-shell { padding: 1rem var(--space-page) !important; min-height: auto !important; }
  .login-card { padding: 1.5rem !important; }
  .login-glass-wrap { padding: 1rem !important; }
  .glass-panel { padding: 1.5rem !important; }
  .home-professional .hp-hero { padding: 2rem var(--space-page) !important; }
  .home-professional .hp-grid { grid-template-columns: 1fr !important; }
}
`
}

export function appendMobileCss(css: string): string {
  if (css.includes(MOBILE_CSS_MARKER)) return css
  return `${css}\n${mobileBaseCss()}`
}

export function generateAppShellTsx(): string {
  return `import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { appConfig } from './config/appConfig'
import { Home } from './pages/Home'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="app-topbar">
          <span className="brand">{appConfig.appName}</span>
          <nav className="desktop-nav" aria-label="Main">
            {appConfig.navItems.map((item) => (
              <NavLink key={item.id} to={item.path}>{item.label}</NavLink>
            ))}
          </nav>
        </header>
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            {/* EXIST routes */}
          </Routes>
        </main>
        <nav className="app-tabbar" aria-label="Mobile">
          {appConfig.navItems.map((item) => (
            <NavLink key={item.id} to={item.path} className="tab-item">
              <span className="tab-dot" aria-hidden />
              <span className="tab-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  )
}
`
}

export function generateAppShellTsxWithPages(
  pageImports: string,
  routes: string,
): string {
  return `import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { appConfig } from './config/appConfig'
${pageImports}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="app-topbar">
          <span className="brand">{appConfig.appName}</span>
          <nav className="desktop-nav" aria-label="Main">
            {appConfig.navItems.map((item) => (
              <NavLink key={item.id} to={item.path}>{item.label}</NavLink>
            ))}
          </nav>
        </header>
        <main className="app-main">
          <Routes>
${routes}
          </Routes>
        </main>
        <nav className="app-tabbar" aria-label="Mobile">
          {appConfig.navItems.map((item) => (
            <NavLink key={item.id} to={item.path} className="tab-item">
              <span className="tab-dot" aria-hidden />
              <span className="tab-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  )
}
`
}
