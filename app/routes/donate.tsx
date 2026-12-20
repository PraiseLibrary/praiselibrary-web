import { Link } from "react-router";
import { seo } from "../lib/seo";
import { CONTACT, DONATION_URL } from "../config";

// Same wording as the live Bubble Donate page. The "Give online" button appears once DONATION_URL is set in app/config.ts.
export function meta() {
  return seo({
    title: "Donate | Praise Library",
    description: "Help keep Praise Library online. Gifts pay for the website, the song database, the domain and the contact inbox.",
    path: "/donate/",
  });
}

const COSTS = [
  ["Website hosting", "Runs the pages, search and the song player."],
  ["Song database", "Holds every song with its recording links, books and Bible references."],
  ["Domain and email", "praiselibrary.com and the inbox that answers your corrections and questions."],
];

export default function Donate() {
  return (
    <article className="prose">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">Donate</span></nav>
      <p className="label">Support Praise Library</p>
      <h1>Help keep the songbook online</h1>
      <p>
        Praise Library is free, has no ads and is looked after by volunteers. Gifts pay the bills that keep it running.
        There's no pressure to give: using the site, and telling us when something's wrong, helps just as much.
      </p>

      <h2 className="label">Where it goes</h2>
      <h3>What gifts pay for</h3>
      <ul className="costs">
        {COSTS.map(([t, d]) => <li key={t}><strong>{t}</strong><br /><span className="muted">{d}</span></li>)}
      </ul>

      <h2 className="label">How to give</h2>
      {DONATION_URL ? (
        <>
          <p><a className="btn primary" href={DONATION_URL} target="_blank" rel="noopener">Give online</a></p>
          <p className="muted small">You'll finish on a secure payment page, by card or PayPal. One-off and monthly gifts are both welcome.</p>
        </>
      ) : (
        <p className="card">Online giving isn't open yet. Please check back soon.</p>
      )}

      <h3>Other ways to help</h3>
      <ul>
        <li>Tell us about a song, recording or sheet music we're missing.</li>
        <li>Report a broken link or a mistake: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</li>
        <li>Share a song with someone who'd enjoy it.</li>
      </ul>

      <h2 className="label">Questions</h2>
      <h3>Is my gift tax-deductible?</h3>
      <p>No. Praise Library isn't a deductible gift recipient, so gifts can't be claimed as a tax deduction.</p>
      <h3>Does giving change what I can use?</h3>
      <p>No. Every song, recording link and Bible reference stays free for everyone, whether or not you give.</p>
    </article>
  );
}
