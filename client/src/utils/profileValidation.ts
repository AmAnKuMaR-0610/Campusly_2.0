export const ALLOWED_BRANCHES = ['CSE', 'ISE', 'ECE', 'AIML', 'MECH', 'EEE', 'CIVIL'] as const;
export type AllowedBranch = (typeof ALLOWED_BRANCHES)[number];

export const USN_REGEX = /^1BM\d{2}([A-Z]{2,3})\d{3}$/;

export const USN_CODE_TO_BRANCH: Record<string, AllowedBranch> = {
  CS: 'CSE',
  IS: 'ISE',
  EC: 'ECE',
  AI: 'AIML',
  AIM: 'AIML',
  ME: 'MECH',
  EE: 'EEE',
  CV: 'CIVIL',
};

export function validateUsnAndBranch(usn?: string | null, branch?: string | null): string | null {
  const normBranch = branch ? branch.trim().toUpperCase() : null;
  if (normBranch && !ALLOWED_BRANCHES.includes(normBranch as AllowedBranch)) {
    return `Branch must be one of: ${ALLOWED_BRANCHES.join(', ')}`;
  }

  const normUsn = usn ? usn.trim().toUpperCase() : null;
  if (!normUsn) return null;

  const match = normUsn.match(USN_REGEX);
  if (!match) {
    return 'Invalid USN format. Expected e.g. 1BM22CS123 (^1BM\\d{2}[A-Z]{2,3}\\d{3}$)';
  }

  const code = match[1];
  const expectedBranch = USN_CODE_TO_BRANCH[code];
  if (!expectedBranch) {
    return `Unrecognized USN branch code "${code}". Allowed: CS, IS, EC, AI, ME, EE, CV`;
  }

  if (normBranch && expectedBranch !== normBranch) {
    return `USN code "${code}" (${expectedBranch}) does not match selected branch (${normBranch})`;
  }
  return null;
}
