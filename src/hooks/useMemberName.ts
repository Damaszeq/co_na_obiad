import { useCallback, useState } from 'react';
import { FAMILY_MEMBERS, type FamilyMember } from '../lib/members';

const STORAGE_KEY = 'co-na-obiad:selected-member';

function readStoredMember(): FamilyMember | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return FAMILY_MEMBERS.includes(raw as FamilyMember)
      ? (raw as FamilyMember)
      : null;
  } catch {
    return null;
  }
}

export function useMemberName() {
  const [member, setMemberState] = useState<FamilyMember | null>(readStoredMember);

  const setMember = useCallback((next: FamilyMember | null) => {
    setMemberState(next);
    try {
      if (next) {
        localStorage.setItem(STORAGE_KEY, next);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { member, setMember };
}