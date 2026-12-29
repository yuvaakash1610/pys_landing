export function NextMoveSection({ id }: { id?: string }) {
  return (
    <section id={id} className="about-final" aria-labelledby={id ? `${id}-title` : undefined}>
      <span className="feature-kicker">YOUR NEXT MOVE</span>
      <h2 id={id ? `${id}-title` : undefined}>
        Make your next move<br />
        <em>with Pick Your Slot.</em>
      </h2>
      <p className="about-final-intro">
        One simple flow for the people booking the moment and the venues making it happen.
      </p>
      <div className="about-final-actions">
        <a
          className="about-final-card about-final-player"
          href="https://play.google.com/store/search?q=pick%20your%20slot&c=apps&hl=en_IN"
          target="_blank"
          rel="noreferrer"
        >
          <span className="about-final-card-art" aria-hidden="true">
            <img src="/assets/about-cta-player.webp" alt="" decoding="async" />
          </span>
          <span className="about-final-card-kicker">FOR PLAYERS</span>
          <strong>Find your next slot.</strong>
          <small>Download the app and book in seconds.</small>
          <b>Download the App ↗</b>
        </a>
        <a
          className="about-final-card about-final-vendor"
          href="https://wa.me/917200008383?text=I%20am%20a%20vendor%20and%20I%20want%20to%20enrol"
          target="_blank"
          rel="noreferrer"
        >
          <span className="about-final-card-art" aria-hidden="true">
            <img src="/assets/about-cta-vendor.webp" alt="" decoding="async" />
          </span>
          <span className="about-final-card-kicker">FOR VENUE OWNERS</span>
          <strong>Grow with Pick Your Slot.</strong>
          <small>Put your venue in front of more people.</small>
          <b>Enroll Now on WhatsApp ↗</b>
        </a>
      </div>
    </section>
  )
}
