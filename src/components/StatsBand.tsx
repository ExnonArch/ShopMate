import { Card } from "@/components/ui/card";
import { useInView } from "@/hooks/use-in-view";
import { useCountUp } from "@/hooks/use-count-up";
import { cn } from "@/lib/utils";

interface Stat {
  value: number;
  label: string;
  suffix?: string;
}

function StatTile({ stat, active, delay }: { stat: Stat; active: boolean; delay: number }) {
  const value = useCountUp(stat.value, active);

  return (
    <Card
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "card-lift reveal gap-1 border-border bg-background/60 p-5",
        active && "reveal-in",
      )}
    >
      <p className="text-3xl font-semibold text-primary">
        {value}
        {stat.suffix ?? ""}
      </p>
      <p className="text-sm text-muted-foreground">{stat.label}</p>
    </Card>
  );
}

/** Stats strip with numbers that count up once scrolled into view. */
export function StatsBand({ stats }: { stats: Stat[] }) {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section className="border-b border-border/70 bg-card/40">
      <div
        ref={ref}
        className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map((stat, i) => (
          <StatTile key={stat.label} stat={stat} active={inView} delay={i * 90} />
        ))}
      </div>
    </section>
  );
}
