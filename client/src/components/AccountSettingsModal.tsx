import { useState } from 'react';
import { X, User, Bell, Shield, LogOut, Check } from 'lucide-react';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AccountSettingsModal({ isOpen, onClose }: AccountSettingsModalProps) {
  if (!isOpen) return null;

  const [emailNotify, setEmailNotify] = useState(true);
  const [clashAlerts, setClashAlerts] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = () => {
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 500);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="bg-white border-2 border-ink rounded-brutal-lg shadow-brutal-xl w-full max-w-md overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-canvas border-b-2 border-ink p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User size={16} className="text-ink" />
            <h3 className="font-bold text-sm uppercase tracking-wider font-mono">Account & Settings</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-zinc-200 rounded-brutal-sm border border-ink bg-white shadow-brutal-sm"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 text-xs font-mono">
          {/* Profile Card */}
          <div className="flex items-center gap-3.5 p-3.5 bg-zinc-50 border-2 border-ink rounded-brutal-sm">
            <div className="w-11 h-11 rounded-brutal-sm bg-ink text-white font-bold text-sm flex items-center justify-center border border-ink shadow-brutal-sm">
              RS
            </div>
            <div>
              <span className="block font-bold text-sm text-ink font-sans">Rahul S.</span>
              <span className="block text-zinc-500">1BM22CS142 • CS '26</span>
              <span className="text-[10px] text-zinc-400">rahul.cs22@bmsce.ac.in</span>
            </div>
          </div>

          {/* Preferences */}
          <div className="space-y-3">
            <span className="font-bold text-zinc-400 uppercase text-[10px] tracking-wider block">Preferences</span>
            
            <label className="flex items-center justify-between p-2.5 border border-zinc-200 rounded-brutal-sm hover:bg-zinc-50 cursor-pointer">
              <div className="flex items-center gap-2">
                <Bell size={14} className="text-zinc-600" />
                <span>Event Reminders via Email</span>
              </div>
              <input 
                type="checkbox" 
                checked={emailNotify} 
                onChange={(e) => setEmailNotify(e.target.checked)}
                className="accent-ink w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 border border-zinc-200 rounded-brutal-sm hover:bg-zinc-50 cursor-pointer">
              <div className="flex items-center gap-2">
                <Shield size={14} className="text-zinc-600" />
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

          {/* Danger zone / session */}
          <div className="pt-2 border-t border-zinc-200">
            <button 
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-brutal-sm font-bold"
            >
              <LogOut size={13} /> Sign Out of BMSCE SSO
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-zinc-50 border-t border-zinc-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-mono font-bold text-zinc-600 hover:text-ink"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-ink text-white text-xs font-mono font-bold rounded-brutal-sm border border-ink shadow-brutal-sm flex items-center gap-1.5"
          >
            {savedToast ? <Check size={13} /> : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}