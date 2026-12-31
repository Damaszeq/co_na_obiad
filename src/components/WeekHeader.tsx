import { formatWeekRange } from '../lib/dateUtils';
import { getMemberInitial, type FamilyMember } from '../lib/members';

export type AppTab = 'week' | 'stats';

type WeekHeaderProps = {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  weekStart: Date;
  member: FamilyMember | null;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onGoToday: () => void;
  onOpenMemberPicker: () => void;
};

export function WeekHeader({
  activeTab,
  onTabChange,
  weekStart,
  member,
  onPrevWeek,
  onNextWeek,
  onGoToday,
  onOpenMemberPicker,
}: WeekHeaderProps) {
  const isStats = activeTab === 'stats';

  return (
    <header className="week-header">
      <div className="week-header__top">
        <h1 className="week-header__title">Co na obiad</h1>
        <div className="week-header__actions">
          {!isStats && (
            <button
              type="button"
              className="btn-today"
              onClick={onGoToday}
            >
              Dziś
            </button>
          )}

          <button
            type="button"
            className={`icon-btn ${isStats ? 'icon-btn--active' : ''}`}
            onClick={() => onTabChange(isStats ? 'week' : 'stats')}
            aria-pressed={isStats}
            aria-label={isStats ? 'Wróć do planu tygodnia' : 'Otwórz statystyki'}
            title={isStats ? 'Wróć do planu tygodnia' : 'Statystyki'}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 3v18h18" />
              <path d="M7 16v-5" />
              <path d="M12 16V7" />
              <path d="M17 16v-8" />
            </svg>
          </button>

          <button
            type="button"
            className={`member-avatar ${member ? 'member-avatar--selected' : ''}`}
            onClick={onOpenMemberPicker}
            aria-label={
              member
                ? `Wybrana osoba: ${member}. Kliknij, aby zmienić`
                : 'Wybierz osobę'
            }
            title={member ?? 'Wybierz osobę'}
          >
            {member ? getMemberInitial(member) : '?'}
          </button>
        </div>
      </div>

      {!isStats && (
        <div className="week-nav">
          <button
            type="button"
            className="btn-nav"
            onClick={onPrevWeek}
            aria-label="Poprzedni tydzień"
          >
            ←
          </button>
          <span className="week-nav__range">{formatWeekRange(weekStart)}</span>
          <button
            type="button"
            className="btn-nav"
            onClick={onNextWeek}
            aria-label="Następny tydzień"
          >
            →
          </button>
        </div>
      )}
    </header>
  );
}