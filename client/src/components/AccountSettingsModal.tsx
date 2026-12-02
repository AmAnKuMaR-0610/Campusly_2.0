import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, User, Bell, Shield, LogOut, Check, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { changePasswordApi, getErrorMessage, updateProfileApi } from '../services/api';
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
  const [name, setName] = useState(user.name ?? '');
  const [usn, setUsn] = useState(user.usn ?? '');
  const [branch, setBranch] = useState(user.branch ?? '');
  const [semester, setSemester] = useState(user.semester ? String(user.semester) : '');
  const [gradYear, setGradYear] = useState(user.gradYear ? String(user.gradYear) : '');
  const [emailNotify, setEmailNotify] = useState(user.emailReminders);
  const [clashAlerts, setClashAlerts] = useState(user.clashWarnings);
  const [saving, setSaving] = useState(false);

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
    setSaving(true);
    try {
      const updated = await updateProfileApi({
        name: name.trim(),
        usn: usn.trim() ? usn.trim().toUpperCase() : null,
        branch: branch.trim() || null,
        semester: semester ? Number(semester) : null,
        gradYear: gradYear ? Number(gradYear) : null,
        emailReminders: emailNotify,
        clashWarnings: clashAlerts,
      });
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User size={16} className="text-ink dark:text-zinc-100" />
            <h3 className="font-bold text-sm uppercase tracking-wider font-mono text-ink dark:text-zinc-100">
              Account & Settings
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-[4px] border border-ink bg-white dark:bg-zinc-800 text-ink dark:text-zinc-100"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`flex-1 py-2.5 border-r border-zinc-200 dark:border-zinc-700 ${
              tab === 'profile'
                ? 'bg-white dark:bg-zinc-900 text-ink dark:text-white border-b-2 border-b-ink'
                : 'text-zinc-500'
            }`}
          >
            Profile & Alerts
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`flex-1 py-2.5 ${
              tab === 'security'
                ? 'bg-white dark:bg-zinc-900 text-ink dark:text-white border-b-2 border-b-ink'
                : 'text-zinc-500'
            }`}
          >
            Security
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs font-mono">
          <div className="flex items-center justify-between gap-3 p-3 bg-zinc-50 dark:bg-zinc-800 border-[1.5px] border-ink rounded-[6px]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-[4px] bg-ink text-white font-bold text-sm flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <span className="block font-bold text-sm text-ink dark:text-zinc-100 font-sans truncate">
                  {user.name}
                </span>
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {user.email}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-[4px] border border-ink bg-[#FFF3EE] text-[#9A2C14] shrink-0">
              {user.role}
            </span>
          </div>

          {tab === 'profile' ? (
            <form id="profile-settings-form" onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">USN</label>
                  <input
                    type="text"
                    placeholder="1BM22CS142"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100 uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Branch</label>
                  <input
                    type="text"
                    placeholder="CSE"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Semester (1–8)</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Grad Year</label>
                  <input
                    type="number"
                    min={2020}
                    max={2040}
                    value={gradYear}
                    onChange={(e) => setGradYear(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <span className="font-bold text-zinc-400 uppercase text-[10px] tracking-wider block">
                  Preferences
                </span>
                <label className="flex items-center justify-between p-2.5 border border-zinc-200 dark:border-zinc-700 rounded-[4px] hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer">
                  <div className="flex items-center gap-2 text-ink dark:text-zinc-200">
                    <Bell size={14} className="text-zinc-500" />
                    <span>Event Reminders via Email</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailNotify}
                    onChange={(e) => setEmailNotify(e.target.checked)}
                    className="accent-ink w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 border border-zinc-200 dark:border-zinc-700 rounded-[4px] hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer">
                  <div className="flex items-center gap-2 text-ink dark:text-zinc-200">
                    <Shield size={14} className="text-zinc-500" />
                    <span>Automatic Clash Warnings</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={clashAlerts}
                    onChange={(e) => setClashAlerts(e.target.checked)}
                    className="accent-ink w-4 h-4"
                  />
                </label>
              </div>
            </form>
          ) : (
            <form id="password-settings-form" onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-zinc-600 dark:text-zinc-300">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
            </form>
          )}

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-[4px] font-bold"
            >
              <LogOut size={13} /> Sign Out of Campusly
            </button>
          </div>
        </div>

        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/70 border-t border-zinc-200 dark:border-zinc-700 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-mono font-bold text-zinc-600 dark:text-zinc-300 hover:text-ink"
          >
            Cancel
          </button>
          {tab === 'profile' ? (
            <button
              type="submit"
              form="profile-settings-form"
              disabled={saving}
              className="px-4 py-2 bg-ink text-white text-xs font-mono font-bold rounded-[4px] border border-ink shadow-[2px_2px_0px_#2b2622] flex items-center gap-1.5 disabled:opacity-60"
            >
              <Check size={13} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          ) : (
            <button
              type="submit"
              form="password-settings-form"
              disabled={changingPwd}
              className="px-4 py-2 bg-[#c2553a] text-white text-xs font-mono font-bold rounded-[4px] border border-ink shadow-[2px_2px_0px_#2b2622] flex items-center gap-1.5 disabled:opacity-60"
            >
              <KeyRound size={13} /> {changingPwd ? 'Updating…' : 'Update Password'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
