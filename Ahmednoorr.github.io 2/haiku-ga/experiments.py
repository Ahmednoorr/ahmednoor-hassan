"""
experiments.py -- answers the project's two research questions and makes the graphs.

  Q1  SPEEDUP:   How much faster does the program run with more CPU cores?
  Q2  MIGRATION: Does swapping poems between islands make haiku better,
                 or just make all the islands sound the same?

Run it with:  python experiments.py
Results go in results/ (numbers) and figures/ (graphs).
"""

import csv
import os
import statistics as stats
from multiprocessing import cpu_count

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from islands import run_islands, similarity_between_islands, theme_purity
from haiku_ga import haiku_to_text

os.makedirs("results", exist_ok=True)
os.makedirs("figures", exist_ok=True)

# Colors (colorblind-checked palette), used in the same order every time
BLUE, ORANGE, AQUA, YELLOW, MAGENTA = "#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"
GRAY_TEXT, GRID = "#666666", "#e6e6e6"


def style(ax, title, xlabel, ylabel):
    ax.set_title(title, loc="left", fontsize=13, color="#191919", pad=12)
    ax.set_xlabel(xlabel, color=GRAY_TEXT)
    ax.set_ylabel(ylabel, color=GRAY_TEXT)
    ax.grid(axis="y", color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    for side in ("left", "bottom"):
        ax.spines[side].set_color("#bbbbbb")
    ax.tick_params(colors=GRAY_TEXT)


# ======================================================================
# Q1: SPEEDUP
#   Keep the total work the same (8 islands) and change only the number of cores.
#   speedup = time on 1 core / time on N cores.   Perfect speedup on 4 cores = 4x.
# ======================================================================
def speedup_experiment(core_counts, repeats=3):
    rows = []
    for cores in core_counts:
        times = [run_islands(n_islands=8, pop_size=150, generations=200,
                             migration_interval=25, n_cores=cores, seed=r)["seconds"]
                 for r in range(repeats)]
        rows.append({"cores": cores, "seconds": stats.mean(times)})
        print(f"  {cores} core(s): {stats.mean(times):.2f} s")
    base = rows[0]["seconds"]
    for r in rows:
        r["speedup"] = base / r["seconds"]
    with open("results/speedup.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["cores", "seconds", "speedup"])
        w.writeheader()
        w.writerows(rows)
    return rows


def plot_speedup(rows, machine_cores):
    cores = [r["cores"] for r in rows]
    fig, ax = plt.subplots(figsize=(7, 4.5), dpi=150)
    ax.plot(cores, cores, linestyle="--", color="#999999", linewidth=1.5, label="Perfect speedup")
    ax.plot(cores, [r["speedup"] for r in rows], color=BLUE, linewidth=2,
            marker="o", markersize=8, label="Measured speedup")
    for r in rows:
        ax.annotate(f"{r['speedup']:.2f}x", (r["cores"], r["speedup"]),
                    textcoords="offset points", xytext=(8, -14), color="#191919", fontsize=10)
    ax.set_xticks(cores)
    style(ax, f"Q1: Speedup with more cores (this computer has {machine_cores} cores)",
          "Number of CPU cores used", "Speedup (times faster than 1 core)")
    ax.legend(frameon=False, loc="upper left")
    fig.tight_layout()
    fig.savefig("figures/speedup.png")
    plt.close(fig)


# ======================================================================
# Q2: MIGRATION
#   Try 5 migration settings, 10 random runs each, and measure:
#     - fitness: how good the best poems are
#     - similarity between islands: do they all use the same words now?
#     - theme purity: does the winter island still only use winter words?
# ======================================================================
SETTINGS = [("Never", None), ("Every 50", 50), ("Every 20", 20), ("Every 5", 5), ("Every gen", 1)]
COLORS = [BLUE, ORANGE, AQUA, YELLOW, MAGENTA]


def migration_experiment(seeds=10, generations=150, cores=2):
    summary, curves, poems = [], {}, {}
    for label, interval in SETTINGS:
        fits, sims, purities, runs_curves = [], [], [], []
        for s in range(seeds):
            res = run_islands(n_islands=4, pop_size=40, generations=generations,
                              migration_interval=interval, n_migrants=2, n_cores=cores, seed=100 + s)
            fits.append(stats.mean(res["best_fitness"]))
            sims.append(similarity_between_islands(res))
            purities.append(theme_purity(res))
            # average the 4 islands' curves into one curve for this run
            runs_curves.append([stats.mean(gen) for gen in zip(*res["histories"])])
            if s == 0:
                poems[label] = res
        curves[label] = [stats.mean(gen) for gen in zip(*runs_curves)]
        summary.append({"setting": label,
                        "fitness": stats.mean(fits), "fitness_sd": stats.stdev(fits),
                        "similarity": stats.mean(sims), "similarity_sd": stats.stdev(sims),
                        "theme_purity": stats.mean(purities), "theme_purity_sd": stats.stdev(purities),
                        "fitness_at_gen_20": curves[label][19]})
        print(f"  {label:10s} fitness {stats.mean(fits):.3f}  similarity {stats.mean(sims):.3f}"
              f"  purity {stats.mean(purities):.3f}")
    with open("results/migration.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(summary[0].keys()))
        w.writeheader()
        w.writerows(summary)
    return summary, curves, poems


def plot_curves(curves):
    fig, ax = plt.subplots(figsize=(7, 4.5), dpi=150)
    for (label, _), color in zip(SETTINGS, COLORS):
        ys = curves[label]
        ax.plot(range(1, len(ys) + 1), ys, color=color, linewidth=2, label=label)
    style(ax, "Q2: Best fitness over time, by how often islands swap poems",
          "Generation", "Fitness (average of best poems)")
    ax.legend(frameon=False, title="Migration", loc="lower right")
    fig.tight_layout()
    fig.savefig("figures/fitness_over_time.png")
    plt.close(fig)


def size_experiment(seeds=10, generations=150, cores=2):
    """Same idea, but change HOW MANY poems move each time (out of 40 per island).
    Migration happens every generation here, so the effect is as strong as possible."""
    summary = []
    for n_migrants in SIZES:
        fits, sims, purities = [], [], []
        for s in range(seeds):
            res = run_islands(n_islands=4, pop_size=40, generations=generations,
                              migration_interval=1, n_migrants=n_migrants, n_cores=cores, seed=100 + s)
            fits.append(stats.mean(res["best_fitness"]))
            sims.append(similarity_between_islands(res))
            purities.append(theme_purity(res))
        summary.append({"setting": f"{n_migrants} poems",
                        "fitness": stats.mean(fits), "fitness_sd": stats.stdev(fits),
                        "similarity": stats.mean(sims), "similarity_sd": stats.stdev(sims),
                        "theme_purity": stats.mean(purities), "theme_purity_sd": stats.stdev(purities)})
        print(f"  {n_migrants:2d} migrants  fitness {stats.mean(fits):.3f}  similarity {stats.mean(sims):.3f}"
              f"  purity {stats.mean(purities):.3f}")
    with open("results/migration_size.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(summary[0].keys()))
        w.writeheader()
        w.writerows(summary)
    return summary


SIZES = [0, 2, 5, 10, 20]


def plot_two_panels(summary, filename, xlabel, suptitle):
    """Left: poem quality.  Right: theme purity (does the winter island still sound like winter?)."""
    labels = [r["setting"] for r in summary]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(11, 4.5), dpi=150)
    for ax, key, title, ylab, lo in [
        (a1, "fitness", "Poem quality", "Final fitness (0 to 1)", 0.9),
        (a2, "theme_purity", "Do islands keep their own theme?", "Theme purity (1 = only own theme)", 0.5),
    ]:
        vals = [r[key] for r in summary]
        errs = [r.get(key + "_sd", 0) for r in summary]
        ax.bar(labels, vals, color=BLUE, width=0.6, yerr=errs, capsize=4,
               error_kw={"ecolor": "#999999", "linewidth": 1})
        for i, v in enumerate(vals):
            ax.text(i, v + errs[i] + 0.005, f"{v:.2f}", ha="center", color="#191919", fontsize=10)
        style(ax, title, xlabel, ylab)
        ax.set_ylim(lo, 1.02)
    fig.suptitle(suptitle, x=0.01, ha="left", fontsize=14, color="#191919")
    fig.tight_layout()
    fig.savefig(filename)
    plt.close(fig)


def save_poems(poems):
    with open("results/favorite_poems.txt", "w") as f:
        for label, res in poems.items():
            f.write(f"########## Migration: {label} ##########\n\n")
            for theme, poem, fit in zip(res["themes"], res["bests"], res["best_fitness"]):
                f.write(f"[{theme}]  fitness {fit:.2f}\n{haiku_to_text(poem)}\n\n")


if __name__ == "__main__":
    n = cpu_count()
    core_counts = sorted({1, 2, 4, n} | ({8} if n >= 8 else set()))
    print(f"Q1 speedup (this machine has {n} cores):")
    rows = speedup_experiment(core_counts)
    plot_speedup(rows, n)

    print("Q2 migration:")
    summary, curves, poems = migration_experiment(cores=min(4, n))
    plot_curves(curves)
    plot_two_panels(summary, "figures/migration_frequency.png",
                    "How often islands swap poems (2 poems each time)",
                    "Q2a: Does swapping MORE OFTEN help?")
    save_poems(poems)

    print("Q2 migration size:")
    size_summary = size_experiment(cores=min(4, n))
    plot_two_panels(size_summary, "figures/migration_size.png",
                    "How many poems swap each generation (out of 40)",
                    "Q2b: Does swapping MORE POEMS help?")
    print("Done! See results/ and figures/")
