import { characters } from '../data/characters'

const APK_URL = '/download/aura.apk'

const perks = [
  {
    title: 'Alternative à PolyBuzz, gratuite',
    text: 'Discute avec des personnages IA, sans payer d’abonnement.',
  },
  {
    title: 'Zéro pub',
    text: 'Pas de publicité, pas de pop-up. Juste l’application.',
  },
  {
    title: 'Nouveaux personnages toutes les semaines',
    text: 'De nouveaux visages et de nouvelles histoires arrivent chaque semaine.',
  },
  {
    title: 'Des personnages encore plus réalistes',
    text: 'Des discussions naturelles, avec des réponses qui donnent l’impression de parler à un ami.',
  },
]

const picks = characters.filter((c) =>
  ['luna', 'elara', 'kaito', 'nino', 'sora', 'axel', 'mila', 'ken'].includes(c.id),
)

export default function Download() {
  return (
    <div className="dl-page">
      <header className="dl-top">
        <div className="brand">
          <span className="spark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l1.8 5.8L20 9.6l-6.2 1.8L12 17.3l-1.8-5.9L4 9.6l6.2-1.8L12 2z" />
            </svg>
          </span>
          Aura
          <span className="no-ads">Sans pub</span>
        </div>
        <a className="dl-mini" href="#installer">Installer</a>
      </header>

      <section className="dl-hero">
        <span className="dl-eyebrow">Alternative à PolyBuzz · Gratuite</span>
        <h1>Discute avec des personnages IA, sans pub et sans payer.</h1>
        <p>
          Aura te donne des personnages réalistes, des histoires à vivre et de nouveaux
          personnages toutes les semaines. Télécharge l’application et commence à discuter
          en moins d’une minute.
        </p>
        <a id="installer" className="dl-btn" href={APK_URL} download="aura.apk">
          Installer Aura
        </a>
        <span className="dl-sub">Android · gratuit · sans pub</span>

        <div className="dl-row" aria-hidden="true">
          {picks.map((c) => (
            <img key={c.id} src={c.image} alt="" loading="lazy" />
          ))}
        </div>
      </section>

      <section className="dl-perks">
        <h2>Pourquoi Aura ?</h2>
        <div className="dl-grid">
          {perks.map((p) => (
            <article key={p.title} className="dl-card">
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="dl-how">
        <h2>Comment installer ?</h2>
        <ol>
          <li><b>1.</b> Appuie sur « Installer Aura ».</li>
          <li><b>2.</b> Ouvre le fichier téléchargé sur ton téléphone.</li>
          <li><b>3.</b> Autorise l’installation, puis crée ton compte.</li>
        </ol>
        <a className="dl-btn" href={APK_URL} download="aura.apk">Installer Aura</a>
      </section>

      <footer className="dl-foot">
        <p>Aura · Sans pub · Gratuit</p>
      </footer>
    </div>
  )
}
