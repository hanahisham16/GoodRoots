import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from './Brand.jsx'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-about">
          <Brand light />
          <p>Good food deserves a good home.<br />Together, we make that happen.</p>
        </div>
        <div className="footer-links">
          <div>
            <h3>Explore</h3>
            <a href="/#how-it-works">How it works</a>
            <a href="/#our-impact">Our impact</a>
          </div>
          <div>
            <h3>Get involved</h3>
            <Link to="/register">Become a partner</Link>
            <Link to="/login">Sign in</Link>
          </div>
          <div className="footer-social">
            <h3>Follow the good</h3>
            <a href="https://www.instagram.com/" aria-label="Instagram"><span className="social-monogram">ig</span></a>
            <a href="https://www.linkedin.com/" aria-label="LinkedIn"><span className="social-monogram">in</span></a>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 GoodRoots. Less waste, more good.</span>
        <a href="/#top">Back to top <ArrowUpRight size={14} /></a>
      </div>
    </footer>
  )
}

export default SiteFooter
