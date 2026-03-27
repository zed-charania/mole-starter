/**
 * In-memory metrics store. In production, swap this out for
 * a real metrics sink (Datadog, Prometheus, etc.).
 */

interface Counter {
  name: string;
  value: number;
  labels: Record<string, string>;
}

interface Histogram {
  name: string;
  observations: number[];
  labels: Record<string, string>;
}

class MetricsRegistry {
  private counters = new Map<string, Counter>();
  private histograms = new Map<string, Histogram>();

  increment(name: string, labels: Record<string, string> = {}): void {
    const key = this.key(name, labels);
    const existing = this.counters.get(key);
    if (existing) {
      existing.value++;
    } else {
      this.counters.set(key, { name, value: 1, labels });
    }
  }

  observe(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.key(name, labels);
    const existing = this.histograms.get(key);
    if (existing) {
      existing.observations.push(value);
    } else {
      this.histograms.set(key, { name, observations: [value], labels });
    }
  }

  snapshot(): { counters: Counter[]; histograms: Histogram[] } {
    return {
      counters: Array.from(this.counters.values()),
      histograms: Array.from(this.histograms.values()),
    };
  }

  private key(name: string, labels: Record<string, string>): string {
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(",");
    return `${name}{${labelStr}}`;
  }
}

export const metrics = new MetricsRegistry();
