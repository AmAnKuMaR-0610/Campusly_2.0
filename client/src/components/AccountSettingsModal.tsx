import Dialog from './Dialog';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, User, Bell, Shield, LogOut, Check, KeyRound, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { changePasswordApi, getErrorMessage, updateProfileApi, type UpdateProfileInput } from '../services/api';
import { ALLOWED_BRANCHES, validateUsnAndBranch } from '../utils/profileValidation';
import type { AuthUser } from '../types';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AccountSettingsModal({ isOpen, onClose }: AccountSettingsModalProps) {
  const { user } = useAuth();
  if (!isOpen || !user) return null;
  return <AccountSettingsDialog key={user.id} user={user} onClose={onClose} />;
}

function AccountSettingsDialog({ user, onClose }: { user: AuthUser; onClose: () => void }) {
  const { logout, setUserState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'profile' | 'security'>('profile');
  const [usn, setUsn] = useState(user.usn ?? '');
  const [branch, setBranch] = useState(user.branch ?? '');
  const [semester, setSemester] = useState(user.semester ? String(user.semester) : '');
  const [gradYear, setGradYear] = useState(user.gradYear ? String(user.gradYear) : '');
  const [clashAlerts, setClashAlerts] = useState(user.clashWarnings);
  const [saving, setSaving] = useState(false);

  const isNameLocked = Boolean(user.name);
  const isUsnLocked = Boolean(user.usn);
  const isBranchLocked = Boolean(user.branch);
  const inlineValidationError =
    !isUsnLocked || !isBranchLocked
      ? validateUsnAndBranch(usn.trim() || null, branch.trim() || null)
      : null;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const initials = (user.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inlineValidationError) {
      showToast(inlineValidationError, 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: UpdateProfileInput = {
        semester: semester ? Number(semester) : null,
        gradYear: gradYear ? Number(gradYear) : null,
        clashWarnings: clashAlerts,
      };
      if (!isUsnLocked && usn.trim()) payload.usn = usn.trim().toUpperCase();
      if (!isBranchLocked && branch.trim()) payload.branch = branch.trim().toUpperCase();

      const updated = await updateProfileApi(payload);
      setUserState(updated);
      showToast('Profile & preferences saved', 'success');
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setChangingPwd(true);
    try {
      await changePasswordApi({ currentPassword, newPassword });
      showToast('Password updated successfully', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTab('profile');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleSignOut = () => {
    logout();
    onClose();
    navigate('/login');
  };

  return (
    <Dialog label="Account settings"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onDismiss={onClose}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--surface-secondary)] border-b border-[var(--border)] p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User size={16} className="text-[var(--accent)]" />
            <h3 className="font-bold text-sm uppercase tracking-wider font-mono text-[var(--text-primary)]">
              Account &amp; Settings
            </h3>
          </div>
          <button aria-label="Close"
            onClick={onClose}
            className="p-1.5 rounded-full campus-btn-secondary"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex border-b border-[var(--border)] bg-[var(--surface-secondary)]/50 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`flex-1 py-2.5 border-r border-[var(--border)] transition-colors ${
              tab === 'profile'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] border-b-2 border-b-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Profile &amp; Alerts
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`flex-1 py-2.5 transition-colors ${
              tab === 'security'
                ? 'bg-[var(--surface)] text-[var(--text-primary)] border-b-2 border-b-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Security
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs font-mono">
          <div className="flex items-center justify-between gap-3 p-3 bg-[var(--surface-secondary)] border border-[var(--border)] rounded-[14px]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[var(--action)] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <span className="block font-bold text-sm text-[var(--text-primary)] font-sans truncate">
                  {user.name}
                </span>
                <span className="block text-xs text-[var(--text-secondary)] truncate">
                  {user.email}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded-full border border-[var(--accent)]/30 bg-[var(--accent-light)] text-[var(--accent)] shrink-0">
              {user.role}
            </span>
          </div>

          {tab === 'profile' ? (
            <form id="profile-settings-form" onSubmit={handleSaveProfile} className="space-y-4">
              <div className="p-2.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] text-xs text-[var(--text-secondary)] flex items-center gap-2">
                <Lock size={13} className="text-[var(--accent)] shrink-0" />
                <span>Name, USN &amp; branch are locked once set. Contact your proctor to correct these.</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label htmlFor="accountsettingsmodal-full-name" className="block font-bold mb-1 text-[var(--text-secondary)]">Full Name</label>
                  <input id="accountsettingsmodal-full-name"
                    type="text"
                    disabled={isNameLocked}
                    value={user.name ?? ''}
                    className="w-full campus-input rounded-xl p-2.5 disabled:opacity-65 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label htmlFor="accountsettingsmodal-usn" className="block font-bold mb-1 text-[var(--text-secondary)]">USN</label>
                  <input id="accountsettingsmodal-usn"
                    type="text"
                    placeholder="1BM22CS142"
                    disabled={isUsnLocked}
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    className="w-full campus-input rounded-xl p-2.5 uppercase disabled:opacity-65 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label htmlFor="accountsettingsmodal-branch" className="block font-bold mb-1 text-[var(--text-secondary)]">Branch</label>
                  {isBranchLocked ? (
                    <input id="accountsettingsmodal-branch"
                      type="text"
                      disabled
                      value={branch}
                      className="w-full campus-input rounded-xl p-2.5 disabled:opacity-65 disabled:cursor-not-allowed"
                    />
                  ) : (
                    <select id="accountsettingsmodal-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full campus-input rounded-xl p-2.5"
                    >
                      <option value="">Select branch…</option>
                      {ALLOWED_BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {inlineValidationError && (
                  <div className="col-span-2 text-xs font-bold text-rose-800 dark:text-rose-400">
                    {inlineValidationError}
                  </div>
                )}
                <div>
                  <label htmlFor="accountsettingsmodal-semester-1-8" className="block font-bold mb-1 text-[var(--text-secondary)]">Semester (1–8)</label>
                  <input id="accountsettingsmodal-semester-1-8"
                    type="number"
                    min={1}
                    max={8}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label htmlFor="accountsettingsmodal-grad-year" className="block font-bold mb-1 text-[var(--text-secondary)]">Grad Year</label>
                  <input id="accountsettingsmodal-grad-year"
                    type="number"
                    min={2020}
                    max={2040}
                    value={gradYear}
                    onChange={(e) => setGradYear(e.target.value)}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <span className="font-bold text-[var(--text-secondary)] uppercase text-xs tracking-wider block">
                  Preferences
                </span>
                <label className="flex items-center justify-between p-2.5 border border-[var(--border)] rounded-xl hover:bg-[var(--surface-secondary)] cursor-pointer">
                  <div className="flex items-center gap-2 text-[var(--text-primary)]">
                    <Bell size={14} className="text-[var(--text-secondary)]" />
                    <span>Email reminders unavailable · In-app reminders only</span>
                  </div>
                  <input
                    type="checkbox"
                    disabled checked={false}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 border border-[var(--border)] rounded-xl hover:bg-[var(--surface-secondary)] cursor-pointer">
                  <div className="flex items-center gap-2 text-[var(--text-primary)]">
                    <Shield size={14} className="text-[var(--text-secondary)]" />
                    <span>Warn before booking overlapping events</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={clashAlerts}
                    onChange={(e) => setClashAlerts(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                </label>
              </div>
            </form>
          ) : (
            <form id="password-settings-form" onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label htmlFor="accountsettingsmodal-current-password" className="block font-bold mb-1 text-[var(--text-secondary)]">Current Password</label>
                <input id="accountsettingsmodal-current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
              <div>
                <label htmlFor="accountsettingsmodal-new-password-min-8-chars" className="block font-bold mb-1 text-[var(--text-secondary)]">New Password (min 8 chars)</label>
                <input id="accountsettingsmodal-new-password-min-8-chars"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
              <div>
                <label htmlFor="accountsettingsmodal-confirm-new-password" className="block font-bold mb-1 text-[var(--text-secondary)]">Confirm New Password</label>
                <input id="accountsettingsmodal-confirm-new-password"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
            </form>
          )}

          <div className="pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 text-rose-800 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 rounded-xl font-bold"
            >
              <LogOut size={13} /> Sign Out of Campusly
            </button>
          </div>
        </div>

        <div className="p-3.5 bg-[var(--surface-secondary)]/70 border-t border-[var(--border)] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-mono font-bold rounded-full campus-btn-secondary"
          >
            Cancel
          </button>
          {tab === 'profile' ? (
            <button
              type="submit"
              form="profile-settings-form"
              disabled={saving}
              className="px-5 py-2 campus-btn-dark text-xs font-mono font-bold rounded-full flex items-center gap-1.5 disabled:opacity-60"
            >
              <Check size={13} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          ) : (
            <button
              type="submit"
              form="password-settings-form"
              disabled={changingPwd}
              className="px-5 py-2 bg-[var(--action)] text-white text-xs font-mono font-bold rounded-full flex items-center gap-1.5 disabled:opacity-60 hover:opacity-95"
            >
              <KeyRound size={13} /> {changingPwd ? 'Updating…' : 'Update Password'}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
