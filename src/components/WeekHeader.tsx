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
  return (
    <header className="week-header">
      <div className="week-header__top">
        <h1 className="week-header__title">Co na obiad</h1>
        <div className="week-header__actions">
          {activeTab === 'week' && (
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

      <div className="tab-switcher" role="tablist" aria-label="Widok aplikacji">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'week'}
          className={`tab-btn ${activeTab === 'week' ? 'tab-btn--active' : ''}`}
          onClick={() => onTabChange('week')}
        >
          Tydzień
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stats'}
          className={`tab-btn ${activeTab === 'stats' ? 'tab-btn--active' : ''}`}
          onClick={() => onTabChange('stats')}
        >
          Statystyki
        </button>
      </div>

      {activeTab === 'week' && (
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