import { formatWeekRange } from '../lib/dateUtils';
import { getMemberInitial, type FamilyMember } from '../lib/members';

type WeekHeaderProps = {
  weekStart: Date;
  member: FamilyMember | null;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onGoToday: () => void;
  onOpenMemberPicker: () => void;
};

export function WeekHeader({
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
          <button
            type="button"
            className="btn-today"
            onClick={onGoToday}
          >
            Dziś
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
    </header>
  );
}