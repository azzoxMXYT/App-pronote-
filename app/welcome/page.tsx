import Link from "next/link";

export const metadata = {
  title: "Steadyhall — share videos without the noise",
  description: "Upload, watch and talk about videos in a calm, uncluttered space.",
};

// Landing page. Copy follows replica/launch/landing.md. No testimonials or user counts
// are shown: none exist yet, and an empty proof section is better than a fake one.
export default function WelcomePage() {
  return (
    <div className="max-w-3xl mx-auto">
      <section className="py-12">
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
          Share your videos. Keep the noise out.
        </h1>
        <p className="text-text-muted mt-4 text-lg">
          Upload a video, give it a title, and let viewers watch, like and talk with you. Nothing is
          inserted into your videos, and nothing sits behind a paywall.
        </p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Link href="/register" className="px-5 py-2.5 rounded-pill bg-accent text-on-accent font-semibold">
            Create an account
          </Link>
          <Link href="/" className="px-5 py-2.5 rounded-pill bg-surface-2 font-semibold">
            Browse videos
          </Link>
        </div>
      </section>

      <section className="py-8 border-t border-border" aria-labelledby="problem">
        <h2 id="problem" className="text-xl font-semibold">Why another video app?</h2>
        <p className="text-text-muted mt-3">
          Public app reviews of other video services often complain about interruptions and about sign-in
          failing with no clear reason. Steadyhall is built to be quiet, and to say plainly what went wrong
          when something does.
        </p>
      </section>

      <section className="py-8 border-t border-border" aria-labelledby="how">
        <h2 id="how" className="text-xl font-semibold">How it works</h2>
        <ol className="mt-4 space-y-4 list-decimal list-inside text-text-muted">
          <li>Create an account in under a minute.</li>
          <li>Upload an MP4, WebM or MOV file up to 300 MB, with a title and a category.</li>
          <li>Your video appears in the feed, your channel page, and search.</li>
        </ol>
      </section>

      <section className="py-8 border-t border-border" aria-labelledby="features">
        <h2 id="features" className="text-xl font-semibold">What you get</h2>
        <ul className="mt-4 grid sm:grid-cols-2 gap-4">
          {[
            ["Plain sign-in errors", "When something fails, the message says what happened."],
            ["No ads in your videos", "Nothing is inserted before, during or after your video."],
            ["Seek anywhere", "Videos stream in ranges, so you can jump ahead."],
            ["Your channel page", "Subscribers, and one page with everything you have shared."],
          ].map(([t, d]) => (
            <li key={t} className="bg-surface border border-border rounded-card p-4">
              <h3 className="font-semibold">{t}</h3>
              <p className="text-text-muted text-sm mt-1">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="py-8 border-t border-border" aria-labelledby="pricing">
        <h2 id="pricing" className="text-xl font-semibold">Price</h2>
        <p className="text-text-muted mt-3">
          Steadyhall is free while it is in early access. Pricing will be set after we have used it
          with real creators. See the notes in <span className="font-mono text-sm">replica/launch/pricing.md</span>.
        </p>
      </section>

      <section className="py-8 border-t border-border" aria-labelledby="faq">
        <h2 id="faq" className="text-xl font-semibold">Questions</h2>
        <dl className="mt-4 space-y-4">
          <div>
            <dt className="font-semibold">Can I import videos from another service?</dt>
            <dd className="text-text-muted mt-1">Not yet. Uploads come from your device.</dd>
          </div>
          <div>
            <dt className="font-semibold">Can I delete my videos?</dt>
            <dd className="text-text-muted mt-1">Yes. Open Manage videos and delete any video you own.</dd>
          </div>
          <div>
            <dt className="font-semibold">Is this the same as another video service?</dt>
            <dd className="text-text-muted mt-1">No. Steadyhall is an independent app with its own code and design.</dd>
          </div>
        </dl>
      </section>

      <section className="py-10 border-t border-border text-center">
        <h2 className="text-xl font-semibold">Ready when you are</h2>
        <Link href="/register" className="inline-block mt-4 px-5 py-2.5 rounded-pill bg-accent text-on-accent font-semibold">
          Create an account
        </Link>
      </section>
    </div>
  );
}
