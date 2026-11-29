import { Link } from 'react-router-dom';
import { MailIcon, GitHubIcon, XIcon, LinkedInIcon, SubstackIcon } from '../components/icons.jsx';
import LinkPills from '../components/LinkPills.jsx';
import { publications, me } from '../data/publications.js';

// Latest work, shown in this order. `media` is the image/video beside each entry.
const latest = [
  {
    pub: publications.find((p) => p.id === 'smallfm'),
    href: (p) => p.links.GitHub,
    linkLabel: 'Centauri on GitHub',
    media: {
      type: 'video',
      src: '/video/centauri.mp4',
      poster: '/img/centauri_poster.jpg',
      alt: 'Centauri — animated title card for Small Foundation Models of Human Cognition and Behaviour, styled as a classical painting of centaurs among Greek ruins.',
    },
  },
  {
    pub: publications.find((p) => p.id === 'discnets'),
    media: {
      type: 'image',
      src: '/img/discrimination_network.jpg',
      alt: 'A hand-drawn discrimination network: green and yellow nodes joined by arrows.',
    },
  },
];

const socials = [
  // No href: the address is shown obfuscated as plain text to deter scrapers.
  { label: 'Email', text: 'nick [dot] sh [dot] oh [at] socius.org', icon: MailIcon },
  { label: 'GitHub', href: 'https://github.com/nick-sh-oh', icon: GitHubIcon },
  { label: 'X', href: 'https://x.com/nickshoh', icon: XIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nick-sh-oh/', icon: LinkedInIcon },
  { label: 'Substack', href: 'https://rawlog.substack.com/', icon: SubstackIcon },
];

export default function About() {
  return (
    <article className="page about">
      <div className="about-header">
        <div className="about-intro">
          <h1>Nick (Seungheon) Oh</h1>
          <p className="subtitle">
            Researcher @ <a href="https://www.lse.ac.uk/cpnss">LSE</a>; <a href="https://www.socius.org/">socius labs</a>
          </p>
        </div>
        <img
          className="profile-img"
          src="/profile.jpg"
          alt="Nick (Seungheon) Oh"
          width="200"
          height="200"
        />
      </div>

      <div className="prose">
        <p>
          Hi there! I’m Nick (Seungheon) Oh, a researcher experimenting at the intersection between
          every field that ever studied “thinking” and every machine that’s trying to “think”
          (which is a long-winded way of saying cognitive science).
        </p>
        <p>
          These days, I’m advised by{' '}
          <a href="https://fernandgobet.com">
            Professor Fernand Gobet
          </a>
          , collaborating on bridging cognitive psychology and machine intelligence.
        </p>
        <p>
          <strong>A bit about myself</strong>: After studying Politics and Economics at{' '}
          <a href="https://www.lse.ac.uk/">LSE</a>, I worked as a Junior NLP Engineer at a
          London-based hedge fund while sketching out{' '}
          <a href="https://www.socialscience.ai">socialscience.ai</a>, a side project to bring ML
          models to social scientists (the domain now hosts{' '}
          <Link to="/teaching">HAI101</Link>, a lecture series at LSE). But building it revealed
          the more interesting question was
          the reverse. Instead of AI/ML serving social science, what if the disciplines that
          studied humans could advance machine intelligence? That flip became{' '}
          <a href="https://socius.org">socius labs</a>, now an independent research lab supported by
          LSE and LSE Generate exploring this convergence.
        </p>
        <p>
          <strong>Research interests</strong>: I use neural networks of varying scales and
          architectures (from RNNs to LLMs) as cognitive proxies, both to understand cognition at
          the individual level and to test social-scientific theories at scales impossible with
          human subjects. Increasingly, I’m interested in the representations these models form
          internally, and in what kind of evidence they provide. A neural network that reproduces a
          human behaviour is not yet an explanation of it, so I care about when, and on what grounds,
          an in-silico result licenses a claim about cognition or society.
        </p>
      </div>

      <section className="latest" aria-label="Latest work">
        <h2>Latest</h2>
        {latest.map(({ pub, href, linkLabel, media }) => {
          const isWorkshop = /workshop/i.test(pub.venueFull);
          const mediaEl =
            media.type === 'video' ? (
              <video
                className="latest-media"
                src={media.src}
                poster={media.poster}
                autoPlay
                muted
                loop
                playsInline
                aria-label={media.alt}
              />
            ) : (
              <img className="latest-media" src={media.src} alt={media.alt} loading="lazy" />
            );
          const url = href?.(pub);
          return (
            <div key={pub.id} className="latest-item">
              <div className="latest-body">
                <div className="latest-meta">
                  <span className={`badge ${isWorkshop ? 'badge-workshop' : 'badge-conference'}`}>
                    {pub.venue}
                  </span>
                  <span className="badge-type">{isWorkshop ? 'Workshop' : 'Main track'}</span>
                  {pub.award && (
                    <span className="badge-award" title={pub.awardNote}>
                      ★ {pub.award}
                    </span>
                  )}
                </div>
                <h3 className="pub-title">{pub.title}</h3>
                <span className="authors">
                  {pub.authors.map((a, i) => (
                    <span key={a}>
                      {me.includes(a) ? <strong>{a}</strong> : a}
                      {i < pub.authors.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </span>
                <LinkPills links={pub.links} title={pub.title} />
              </div>
              {url ? (
                <a
                  className="latest-media-link"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={linkLabel}
                  title={linkLabel}
                >
                  {mediaEl}
                </a>
              ) : (
                <div className="latest-media-link">{mediaEl}</div>
              )}
            </div>
          );
        })}
      </section>

      <div className="socials">
        {socials.map(({ label, href, text, icon: Icon }) =>
          href ? (
            <a
              key={label}
              className="social-link"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
            >
              <Icon />
              <span>{label}</span>
            </a>
          ) : (
            <span key={label} className="social-link" title={label}>
              <Icon />
              <span>{text}</span>
            </span>
          ),
        )}
      </div>
    </article>
  );
}
