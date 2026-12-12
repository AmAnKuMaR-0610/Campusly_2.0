export const ALLOWED_BRANCHES = ["CSE", "ISE", "ECE", "AIML", "MECH", "EEE", "CIVIL"] as const;
export type AllowedBranch = (typeof ALLOWED_BRANCHES)[number];

export const USN_REGEX = /^1BM\d{2}([A-Z]{2,3})\d{3}$/;

export const USN_CODE_TO_BRANCH: Record<string, AllowedBranch> = {
  CS: "CSE",
  IS: "ISE",
  EC: "ECE",
  AI: "AIML",
  AIM: "AIML",
  ME: "MECH",
  EE: "EEE",
  CV: "CIVIL",
};

export function validateUsnFormat(usn: string): { ok: true; code: string } | { ok: false; message: string } {
  const upper = usn.trim().toUpperCase();
  const match = upper.match(USN_REGEX);
  if (!match) {
    return {
      ok: false,
      message: "Invalid USN format. Expected e.g. 1BM22CS123 (^1BM\\d{2}[A-Z]{2,3}\\d{3}$)",
    };
  }
  const code = match[1];
  if (!USN_CODE_TO_BRANCH[code]) {
    return {
      ok: false,
      message: `Unrecognized USN branch code "${code}". Allowed codes: CS, IS, EC, AI, ME, EE, CV`,
    };
  }
  return { ok: true, code };
}

export function validateUsnBranchMatch(
  usn?: string | null,
  branch?: string | null
): string | null {
  const normBranch = branch ? branch.trim().toUpperCase() : null;
  if (normBranch && !ALLOWED_BRANCHES.includes(normBranch as AllowedBranch)) {
    return `Branch must be one of: ${ALLOWED_BRANCHES.join(", ")}`;
  }

  const normUsn = usn ? usn.trim().toUpperCase() : null;
  if (!normUsn) return null;

  const check = validateUsnFormat(normUsn);
  if (!check.ok) return check.message;

  const expectedBranch = USN_CODE_TO_BRANCH[check.code];
  if (normBranch && expectedBranch !== normBranch) {
    return `USN code "${check.code}" belongs to ${expectedBranch}, which does not match selected branch ${normBranch}`;
  }
  return null;
}
