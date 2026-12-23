import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[80vh] flex-col justify-center pt-24">
      <p className="font-mono text-ink-3">404 · route not in index</p>
      <h1 className="display mt-6 max-w-[12ch]">This signal went nowhere.</h1>
      <p className="lede mt-6">The page doesn&apos;t exist. Try the projects, demos, or press Ctrl K to search.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/" className="inline-flex min-h-12 items-center rounded-full bg-signal px-6 font-medium text-signal-ink">Back home</Link>
        <Link href="/projects" className="inline-flex min-h-12 items-center rounded-full border border-rule-strong px-6">See projects</Link>
      </div>
    </section>
  );
}
