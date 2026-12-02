import { Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'

function Brand({ light = false }) {
  return (
    <Link className={`brand${light ? ' brand-light' : ''}`} to="/" aria-label="GoodRoots home">
      <span className="brand-mark" aria-hidden="true">
        <Sprout size={21} strokeWidth={2.2} />
      </span>
      <span className="brand-name">goodroots<span>.</span></span>
    </Link>
  )
}

export default Brand
