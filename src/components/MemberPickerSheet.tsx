import { useEffect } from 'react';
import {
  FAMILY_MEMBERS,
  getMemberInitial,
  type FamilyMember,
} from '../lib/members';

type MemberPickerSheetProps = {
  selectedMember: FamilyMember | null;
  onSelect: (member: FamilyMember) => void;
  onClose: () => void;
};

export function MemberPickerSheet({
  selectedMember,
  onSelect,
  onClose,
}: MemberPickerSheetProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Wybierz osobę"
      onClick={onClose}
    >
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__handle" aria-hidden="true" />
        <div className="sheet__header">
          <h2 className="sheet__title">Kto korzysta z apki?</h2>
          <button
            type="button"
            className="sheet__close"
            onClick={onClose}
            aria-label="Zamknij"
          >
            ✕
          </button>
        </div>

        <p className="sheet__time">
          Zapiszemy wybór na tym urządzeniu (podpis przy edycji i przyszłe „NIE JEM”).
        </p>

        <div className="member-list">
          {FAMILY_MEMBERS.map((name) => {
            const active = selectedMember === name;
            return (
              <button
                key={name}
                type="button"
                className={`member-option ${active ? 'member-option--active' : ''}`}
                onClick={() => {
                  onSelect(name);
                  onClose();
                }}
              >
                <span className="member-avatar member-avatar--sm">
                  {getMemberInitial(name)}
                </span>
                <span className="member-option__name">{name}</span>
                {active && <span className="member-option__check">✓</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}