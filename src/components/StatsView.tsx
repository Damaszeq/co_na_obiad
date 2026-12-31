import { useEffect, useMemo, useState } from 'react';
import { fetchMealsForRange } from '../lib/mealsApi';
import {
  computeMealStats,
  getPeriodRange,
  type RankedItem,
  type StatsPeriod,
}  from '../mealStats';
import type { Meal, MealPreset } from '../types/meal';

type StatsViewProps = {
  presets: MealPreset[];
};

function RankedCard({
  title,
  emptyText,
  items,
}: {
  title: string;
  emptyText: string;
  items: RankedItem[];
}) {
  const maxCount = items[0]?.count ?? 1;

  return (
    <section className="stats-card">
      <h2 className="stats-card__title">{title}</h2>
      {items.length === 0 ? (
        <p className="stats-card__empty">{emptyText}</p>
      ) : (
        <ul className="stats-list">
          {items.map((item) => {
            const width = Math.max(8, Math.round((item.count / maxCount) * 100));
            return (
              <li key={item.label} className="stats-row">
                <div className="stats-row__top">
                  <span className="stats-row__label">{item.label}</span>
                  <span className="stats-row__value">
                    {item.count}× ({item.percent}%)
                  </span>
                </div>
                <div className="stats-bar-track" aria-hidden="true">
                  <div
                    className="stats-bar-fill"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function StatsView({ presets }: StatsViewProps) {
  const now = new Date();
  const [period, setPeriod] = useState<StatsPeriod>('year');
  const [year, setYear] = useState<number>(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState<number>(now.getMonth());

  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(
    () => getPeriodRange(period, year, monthIndex),
    [period, year, monthIndex]
  );

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    fetchMealsForRange(range.fromIso, range.toIso)
      .then((data) => {
        if (!active) return;
        setMeals(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Nie udało się pobrać statystyk.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range.fromIso, range.toIso]);

  const stats = useMemo(
    () => computeMealStats(meals, presets, range.totalDays),
    [meals, presets, range.totalDays]
  );

  const handlePrev = () => {
    if (period === 'year') {
      setYear((y) => y - 1);
    } else if (period === 'month') {
      if (monthIndex === 0) {
        setMonthIndex(11);
        setYear((y) => y - 1);
      } else {
        setMonthIndex((m) => m - 1);
      }
    }
  };

  const handleNext = () => {
    if (period === 'year') {
      setYear((y) => y + 1);
    } else if (period === 'month') {
      if (monthIndex === 11) {
        setMonthIndex(0);
        setYear((y) => y + 1);
      } else {
        setMonthIndex((m) => m + 1);
      }
    }
  };

  return (
    <div className="stats-view">
      <div className="stats-periods" role="group" aria-label="Zakres statystyk">
        <button
          type="button"
          className={`chip ${period === 'month' ? 'chip--active' : ''}`}
          onClick={() => setPeriod('month')}
        >
          Miesiąc
        </button>
        <button
          type="button"
          className={`chip ${period === 'year' ? 'chip--active' : ''}`}
          onClick={() => setPeriod('year')}
        >
          Rok
        </button>
        <button
          type="button"
          className={`chip ${period === 'all' ? 'chip--active' : ''}`}
          onClick={() => setPeriod('all')}
        >
          Cały okres
        </button>
      </div>

      {period !== 'all' && (
        <div className="week-nav stats-nav">
          <button
            type="button"
            className="btn-nav"
            onClick={handlePrev}
            aria-label="Poprzedni okres"
          >
            ←
          </button>
          <span className="week-nav__range">{range.label}</span>
          <button
            type="button"
            className="btn-nav"
            onClick={handleNext}
            aria-label="Następny okres"
          >
            →
          </button>
        </div>
      )}

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <p className="status-text">Liczenie statystyk...</p>
      ) : stats.totalPlanned === 0 ? (
        <div className="stats-card">
          <p className="stats-card__empty">
            Brak zapisanych obiadów w wybranym okresie ({range.label}).
          </p>
        </div>
      ) : (
        <>
          <section className="stats-kpi-grid" aria-label="Podsumowanie okresu">
            <div className="stats-kpi">
              <span className="stats-kpi__value">{stats.totalPlanned}</span>
              <span className="stats-kpi__label">
                {stats.totalDaysInRange
                  ? `Zapisanych dni (${stats.coveragePercent}%)`
                  : 'Zapisanych obiadów'}
              </span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi__value">{stats.longestStreak}</span>
              <span className="stats-kpi__label">Najdłuższa seria dni</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi__value">
                {stats.customDishesPercent}%
              </span>
              <span className="stats-kpi__label">
                Własne dania ({stats.customDishesCount})
              </span>
            </div>
          </section>

          <RankedCard
            title="Najpopularniejsze dania"
            emptyText="Brak dań do wyświetlenia."
            items={stats.topDishes}
          />
          <RankedCard
            title="Najczęstsze dodatki"
            emptyText="Brak wpisanych dodatków w tym okresie."
            items={stats.topSides}
          />
          <RankedCard
            title="Aktywność domowników"
            emptyText="Brak wpisów z podanym autorem."
            items={stats.topAuthors}
          />
          <RankedCard
            title="Najczęstsze godziny"
            emptyText="Brak zapisanych godzin."
            items={stats.topTimes}
          />
        </>
      )}
    </div>
  );
}