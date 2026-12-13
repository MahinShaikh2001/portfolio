import type { Metric } from "@/content/projects";

export function MetricReadout({ metrics }: { metrics: Metric[] }) {
  return (
    <section aria-label="Verified figures" className="py-5">
      <dl className="grid grid-cols-2 gap-x-4 lg:grid-cols-3">
        {metrics.map((metric) => (
          <div key={metric.label} className="flex flex-col gap-2 py-4 sm:pr-8">
            <dt className="font-semibold leading-tight sm:text-[1.2rem]">{metric.label}</dt>
            <dd>
              <span className="block text-[clamp(2.65rem,5vw,5rem)] font-semibold leading-none tracking-tighter text-ink [font-stretch:108%]">
                {metric.value}
              </span>
              <span className="mt-2 block text-sm text-ink-3">{metric.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
