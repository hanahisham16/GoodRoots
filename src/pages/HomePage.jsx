import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Check,
  HandHeart,
  Heart,
  Leaf,
  MapPin,
  PackageCheck,
  Truck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const steps = [
  {
    number: '01',
    icon: Building2,
    title: 'Share your surplus',
    text: 'Restaurants and grocers post fresh, unsold food that is ready to find a new home.',
  },
  {
    number: '02',
    icon: HandHeart,
    title: 'Match with a local cause',
    text: 'Nearby community organizations claim what they need for the people they support.',
  },
  {
    number: '03',
    icon: Truck,
    title: 'Deliver a little good',
    text: 'Volunteers make the handoff simple, safe, and right on time.',
  },
]

const impactStats = [
  { value: '12,480', label: 'meals shared', icon: HandHeart },
  { value: '3.2 tons', label: 'food rescued', icon: Leaf },
  { value: '86', label: 'local partners', icon: Building2 },
]

function HomePage() {
  return (
    <>
      <section className="hero-section" id="top">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> GOOD FOOD. GOOD NEIGHBORS.</div>
            <h1>Food is too good<br />to <span>go to waste.</span></h1>
            <p className="hero-description">
              We bring local food businesses, community organizations, and caring volunteers together to get good food where it belongs.
            </p>
            <div className="hero-actions">
              <Link className="button button-green" to="/register">Be part of the good <ArrowUpRight size={17} /></Link>
              <a className="text-link" href="#how-it-works">See how it works <ArrowDown size={16} /></a>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>J</span><span>M</span><span>A</span><span><Heart size={14} fill="currentColor" /></span>
              </div>
              <p><strong>A community that cares</strong><br />Making every good thing count.</p>
            </div>
          </div>
          <div className="hero-visual">
            <img
              className="hero-photo"
              src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1200&q=85"
              alt="A fresh bowl of seasonal vegetables and greens"
            />
            <div className="photo-caption"><span className="photo-caption-icon"><Leaf size={17} /></span><span><strong>Picked with purpose</strong><small>Fresh food, shared locally</small></span></div>
            <div className="impact-float"><span className="impact-icon"><PackageCheck size={18} /></span><span><strong>2,400+</strong><small>meals rescued this month</small></span><ArrowUpRight size={17} /></div>
            <div className="hero-sprout" aria-hidden="true"><Leaf size={24} /></div>
          </div>
        </div>
        <div className="container hero-bottom">
          <span>ROOTED IN COMMUNITY</span>
          <span className="hero-scroll"><span /> SCROLL TO EXPLORE</span>
          <span>GROWING A BETTER FOOD SYSTEM</span>
        </div>
      </section>

      <section className="impact-section" id="our-impact">
        <div className="container impact-inner">
          <div className="impact-heading">
            <span className="section-kicker">SMALL ACTS. REAL IMPACT.</span>
            <h2>Good things grow<br />when we <em>share.</em></h2>
          </div>
          <div className="impact-stats">
            {impactStats.map(({ value, label, icon: Icon }) => (
              <div className="impact-stat" key={label}>
                <span className="stat-icon"><Icon size={19} /></span>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="how-section section-space" id="how-it-works">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-kicker">A SIMPLE WAY TO MAKE A DIFFERENCE</span>
              <h2>From extra to <em>essential.</em></h2>
            </div>
            <p>It takes a neighborhood to nourish one.<br />Here’s how we make it happen.</p>
          </div>
          <div className="steps-grid">
            {steps.map(({ number, icon: Icon, title, text }) => (
              <article className="step-card" key={number}>
                <div className="step-card-top"><span>{number} / 03</span><span className="step-icon"><Icon size={21} /></span></div>
                <h3>{title}</h3>
                <p>{text}</p>
                <div className="step-line"><span /></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="feature-section" id="partners">
        <div className="container feature-grid">
          <div className="feature-photo-wrap">
            <img
              src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85"
              alt="A colorful, nourishing meal prepared with fresh ingredients"
              loading="lazy"
            />
            <div className="feature-note"><span><MapPin size={16} /></span><div><strong>Good food, close to home</strong><small>Neighbors helping neighbors</small></div></div>
          </div>
          <div className="feature-copy">
            <span className="section-kicker">BETTER TOGETHER</span>
            <h2>One shared table.<br /><em>More room for all.</em></h2>
            <p>Whether you have food to give, people to feed, or a few hours to help, there’s a place for you in this community.</p>
            <ul className="feature-list">
              <li><span><Check size={14} /></span> Keep good food in the community</li>
              <li><span><Check size={14} /></span> Make local giving simple and reliable</li>
              <li><span><Check size={14} /></span> Create meaningful connections nearby</li>
            </ul>
            <Link className="button button-outline" to="/register">Find your place <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-panel">
          <span className="cta-leaf" aria-hidden="true"><Leaf size={25} /></span>
          <div><span className="section-kicker">A BETTER KIND OF LEFTOVER</span><h2>There’s good in every extra.</h2><p>Join the neighbors turning surplus into something meaningful.</p></div>
          <Link className="button button-cream" to="/register">Join the community <ArrowUpRight size={17} /></Link>
          <span className="cta-decoration cta-decoration-one" aria-hidden="true"><Boxes size={36} /></span>
        </div>
      </section>
    </>
  )
}

export default HomePage
