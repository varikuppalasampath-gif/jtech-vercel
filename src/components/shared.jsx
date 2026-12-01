import { motion } from 'framer-motion'
import { Mail, Phone, MapPin } from 'lucide-react'
import { STEPS, AUDIENCE, PHONE, rise, handleEmailClick } from '../constants.js'
import Enquiry from './Enquiry.jsx'

export function Approach() {
  return (
    <section className="sec dark">
      <div className="wrap split">
        <motion.div {...rise}>
          <h2>From first call to working system</h2>
          <p className="lead">A short, clear process so you always know what happens next.</p>
        </motion.div>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <motion.li key={t} {...rise} transition={{ duration: .5, delay: i * .1 }}>
              <div><h3>{t}</h3><p>{d}</p></div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Audience({ title = 'Built for the people who run plants', items = AUDIENCE }) {
  return (
    <section className="sec">
      <div className="wrap">
        <motion.h2 {...rise}>{title}</motion.h2>
        <div className="aud">
          {items.map(([t, d]) => (
            <motion.div key={t} className="aud-i" {...rise}>
              <b>{t}</b><span>{d}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function About({ showPhoto = false }) {
  if (!showPhoto) {
    return (
      <section className="sec alt">
        <div className="wrap split">
          <motion.h2 {...rise}>An engineering partner, not just a supplier</motion.h2>
          <motion.div {...rise}>
            <p className="lead first">Jtech Mechatronics and AI Solutions Pvt. Ltd. is led by Managing Director Pejjai Janardhan Reddy and based in Hyderabad. We combine electronics, control engineering and software so one team can take a product or plant system from idea to commissioning.</p>
            <p className="lead">Every project starts with a conversation about your actual requirement.</p>
          </motion.div>
        </div>
      </section>
    )
  }

  return (
    <section className="about-showcase" aria-labelledby="about-partner-heading">
      <div className="about-tech-bg" aria-hidden="true">
        <svg className="about-tech-svg" viewBox="0 0 1440 600" fill="none" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="about-dot-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.2" fill="#2563EB" fillOpacity="0.14" />
            </pattern>
            <linearGradient id="about-net-line" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#142B55" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <rect width="1440" height="600" fill="url(#about-dot-grid)" />
          <path d="M-40 120 L260 210 L540 90 L920 260 L1220 130 L1480 240" stroke="url(#about-net-line)" strokeWidth="1.25" />
          <path d="M80 490 L380 390 L760 480 L1080 340 L1410 430" stroke="url(#about-net-line)" strokeWidth="1.25" />
          <path d="M260 210 L380 390 M540 90 L760 480 M920 260 L1080 340" stroke="#2563EB" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="4 5" />
          <circle cx="260" cy="210" r="3.5" fill="#2563EB" fillOpacity="0.24" />
          <circle cx="540" cy="90" r="4" fill="#2563EB" fillOpacity="0.2" />
          <circle cx="920" cy="260" r="3.5" fill="#142B55" fillOpacity="0.2" />
          <circle cx="1220" cy="130" r="4" fill="#2563EB" fillOpacity="0.22" />
          <circle cx="380" cy="390" r="3.5" fill="#142B55" fillOpacity="0.18" />
          <circle cx="760" cy="480" r="3.5" fill="#2563EB" fillOpacity="0.2" />
          <circle cx="1080" cy="340" r="4" fill="#2563EB" fillOpacity="0.22" />
        </svg>
      </div>

      <div className="wrap about-showcase-grid">
        <motion.div
          className="about-col-left"
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="about-eyebrow">
            <span className="about-eyebrow-dot" aria-hidden="true" />
            Leadership &amp; Engineering
          </span>
          <h2 id="about-partner-heading" className="about-hero-title">
            An <span className="about-title-grad">engineering partner</span>, not just a supplier.
          </h2>
          <div className="about-accent-bar" aria-hidden="true" />
        </motion.div>

        <motion.div
          className="about-col-center"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <figure className="md-profile-card">
            <div className="md-photo-frame">
              <img
                src="/images/pejjai-janardhan-reddy.jpg"
                alt="Pejjai Janardhan Reddy, Managing Director of Jtech Mechatronics and AI Solutions Pvt. Ltd."
                className="md-photo"
              />
            </div>
            <figcaption className="md-profile-meta">
              <strong className="md-name">Pejjai Janardhan Reddy</strong>
              <span className="md-role">Managing Director</span>
            </figcaption>
          </figure>
        </motion.div>

        <motion.div
          className="about-col-right"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="about-intro-card">
            <p className="about-intro-lead">
              Jtech Mechatronics and AI Solutions Pvt. Ltd. is led by Managing Director Pejjai Janardhan Reddy and based in Hyderabad. We combine electronics, control engineering and software so one team can take a product or plant system from idea to commissioning.
            </p>
            <p className="about-intro-sub">
              Every project starts with a conversation about your actual requirement.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

const MAPS_LINK = 'https://www.google.com/maps/place/JTECH+Mechatronics+and+AI+Solutions+Pvt.Ltd./@17.4602994,78.6411545,740m/data=!3m1!1e3!4m6!3m5!1s0x3bcb9dce125c586b:0xd4c48f6eddaa4a60!8m2!3d17.4602748!4d78.642963!16s%2Fg%2F11nt_dds7s?authuser=0&entry=ttu'
const MAPS_EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d951.8!2d78.642963!3d17.4602748!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb9dce125c586b%3A0xd4c48f6eddaa4a60!2sJTECH%20Mechatronics%20and%20AI%20Solutions%20Pvt.Ltd.!5e0!3m2!1sen!2sin!4v1699999999999!5m2!1sen!2sin'

export function ContactSection({ topic, setTopic }) {
  return (
    <section className="sec contact">
      <div className="wrap">
        <motion.div {...rise}>
          <h2>Tell us what you need</h2>
          <p className="lead">Send a quotation request or technical enquiry. We reply by email or phone.</p>
        </motion.div>
        <div className="cgrid">
          <div className="cinfo">
            <a
              href="https://mail.google.com/mail/?view=cm&to=info@jtech-ai.com&su=Project%20Enquiry%20to%20Jtech"
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => handleEmailClick(e, 'Project Enquiry to Jtech')}
            >
              <Mail /><span><small>Email</small>info@jtech-ai.com</span>
            </a>
            <a href={`tel:${PHONE}`}>
              <Phone /><span><small>Phone</small>+91 77806 46425</span>
            </a>
            <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer">
              <MapPin /><span><small>Registered address</small>Plot No. 292, Srinivasa Nagar,<br />Rampally, Hyderabad – 501 301</span>
            </a>

            {/* Google Map Card placed directly below registered address: clicking anywhere opens Google Maps */}
            <a
              href={MAPS_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="map-card"
              title="Click to open Jtech in Google Maps"
              aria-label="Open Jtech Mechatronics location in Google Maps"
            >
              <iframe
                src={MAPS_EMBED}
                title="Jtech Mechatronics and AI Solutions location on Google Maps"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </a>
          </div>
          <Enquiry topic={topic} setTopic={setTopic} />
        </div>
      </div>
    </section>
  )
}

