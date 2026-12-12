import Dialog from '../components/Dialog';
import StudentDocuments from '../components/StudentDocuments';
import { useEffect, useState } from 'react';
import { GraduationCap, Search, Pencil, X } from 'lucide-react';
import { fetchProctorStudents, getErrorMessage, updateProctorStudentApi } from '../services/api';
import type { ProctorStudent } from '../types';
import { ALLOWED_BRANCHES, validateUsnAndBranch } from '../utils/profileValidation';
import { useToast } from '../context/ToastContext';

export default function ProctorStudentsPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<ProctorStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedStudent, setSelectedStudent] = useState<ProctorStudent | null>(null);
  const [editing, setEditing] = useState<ProctorStudent | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    usn: '',
    branch: 'CSE',
    semester: '',
    gradYear: '',
  });
  const [saving, setSaving] = useState(false);

  const openEdit = (st: ProctorStudent) => {
    setEditing(st);
    setEditForm({
      name: st.name,
      usn: st.usn ?? '',
      branch: st.branch ?? 'CSE',
      semester: st.semester ? String(st.semester) : '',
      gradYear: st.gradYear ? String(st.gradYear) : '',
    });
  };

  const editValidationErr = editing
    ? validateUsnAndBranch(editForm.usn.trim() || null, editForm.branch.trim() || null)
    : null;

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editValidationErr) {
      showToast(editValidationErr, 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProctorStudentApi(editing.id, {
        name: editForm.name.trim(),
        usn: editForm.usn.trim() ? editForm.usn.trim().toUpperCase() : null,
        branch: editForm.branch.trim() ? editForm.branch.trim().toUpperCase() : null,
        semester: editForm.semester ? Number(editForm.semester) : null,
        gradYear: editForm.gradYear ? Number(editForm.gradYear) : null,
      });
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showToast(`Updated ${updated.name}'s profile`, 'success');
      setEditing(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProctorStudents(searchQuery, branchFilter)
      .then((rows) => {
        if (!active) return;
        setStudents(rows);
        setError('');
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, branchFilter, revision]);

  const branches = ['ALL', ...ALLOWED_BRANCHES];

  return (
    <div className="space-y-6">
      <div className="campus-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
              <GraduationCap size={16} />
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              Student Directory &amp; Activity Ledger
            </h1>
          </div>
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            Select a student’s name to view their submitted documents and event certificates.
          </p>
        </div>

        <div className="text-xs font-mono bg-[var(--surface-secondary)] text-[var(--text-primary)] px-3.5 py-2 border border-[var(--border)] rounded-full shrink-0">
          Showing: <strong className="text-indigo-600 dark:text-indigo-400">{students.length} Students</strong>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {branches.map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setBranchFilter(br)}
              className={`text-xs font-mono font-bold px-3.5 py-1.5 rounded-full shrink-0 ${
                branchFilter === br ? 'campus-chip-active shadow-sm' : 'campus-chip'
              }`}
            >
              {br}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={13} className="absolute left-3.5 top-2.5 text-[var(--text-secondary)]" />
          <input
            type="text"
            aria-label="Search name, USN, email…" placeholder="Search name, USN, email…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-mono campus-input rounded-full pl-9 pr-3 py-2"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-800 dark:text-rose-300">
          {error}
          <button className="ml-3 underline" onClick={() => { setLoading(true); setRevision((n) => n + 1); }}>Retry</button>
        </div>
      )}

      <div className="campus-card overflow-hidden">
        <div className="grid grid-cols-12 px-3 sm:px-5 py-3 text-xs font-mono font-bold text-[var(--text-secondary)] uppercase tracking-wider bg-[var(--surface-secondary)] border-b border-[var(--border)]">
          <div className="col-span-5 sm:col-span-5">Student</div>
          <div className="col-span-3 sm:col-span-3"><span className="sm:hidden">Dept.</span><span className="hidden sm:inline">Department</span></div>
          <div className="col-span-4 sm:col-span-4 text-right"><span className="sm:hidden">Points</span><span className="hidden sm:inline">Verified / Target</span></div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">Loading students…</div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
            No students match this filter.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {students.map((st) => {
              const pct = Math.min(100, (st.activityPoints / st.targetPoints) * 100);
              const cleared = st.activityPoints >= st.targetPoints;
              return (
                <div
                  key={st.id}
                  className="grid grid-cols-12 px-3 sm:px-5 py-3.5 items-center hover:bg-[var(--surface-secondary)]/50 transition-colors"
                >
                  <div className="col-span-5 sm:col-span-5 min-w-0 pr-2">
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                      <button type="button" aria-haspopup="dialog" onClick={() => setSelectedStudent(st)}
                        className="text-sm text-left break-words max-w-full py-1 font-semibold text-[var(--accent)] underline underline-offset-4">
                        {st.name}
                      </button>
                      {st.role === 'COORDINATOR' && st.coordinatorClub && (
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shrink-0">
                          {st.coordinatorClub.code} Coord
                        </span>
                      )}
                    </div>
                    <span className="block text-xs font-mono text-[var(--text-secondary)] truncate">
                      {st.usn ?? 'No USN'} • {st.email}
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-3 text-xs font-mono">
                    <span className="font-bold text-[var(--text-primary)]">
                      {st.branch ?? '—'}
                    </span>
                    <span className="block text-xs text-[var(--text-secondary)]">
                      {st.semester ? `Sem ${st.semester}` : ''}
                      {st.gradYear ? ` • '${String(st.gradYear).slice(-2)}` : ''}
                    </span>
                  </div>

                  <div className="col-span-4 sm:col-span-4 flex items-center justify-end gap-1 sm:gap-3">
                    <div className="hidden sm:block w-28 bg-[var(--surface-secondary)] h-2 rounded-full overflow-hidden border border-[var(--border)]">
                      <div
                        className={`h-full ${cleared ? 'bg-emerald-800' : 'bg-[var(--action)]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-right whitespace-nowrap font-mono text-xs font-bold text-[var(--text-primary)]">
                      {st.activityPoints} <span className="text-[var(--text-secondary)] font-normal">/ {st.targetPoints}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(st)}
                      aria-label={`Edit ${st.name}'s profile`} title="Edit student details"
                      className="p-2 sm:px-2.5 sm:py-1 rounded-full campus-btn-secondary text-xs font-mono font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Pencil size={13} /> <span className="hidden sm:inline">Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedStudent && (
        <StudentDocuments key={selectedStudent.id} student={selectedStudent} onClose={() => setSelectedStudent(null)} />
      )}

      {editing && (
        <Dialog label="Correct student profile"
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onDismiss={() => setEditing(null)}
        >
          <div
            className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base">Correct Student Profile</h2>
              <button aria-label="Close"
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full campus-btn-secondary"
              >
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-3 text-xs font-mono">
              <div>
                <label htmlFor="proctorstudentspage-full-name" className="block font-bold mb-1 text-[var(--text-secondary)]">Full Name *</label>
                <input id="proctorstudentspage-full-name"
                  required
                  minLength={2}
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="proctorstudentspage-usn" className="block font-bold mb-1 text-[var(--text-secondary)]">USN</label>
                  <input id="proctorstudentspage-usn"
                    value={editForm.usn}
                    onChange={(e) => setEditForm({ ...editForm, usn: e.target.value.toUpperCase() })}
                    placeholder="1BM22CS142"
                    className="w-full campus-input rounded-xl p-2.5 uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="proctorstudentspage-branch" className="block font-bold mb-1 text-[var(--text-secondary)]">Branch</label>
                  <select id="proctorstudentspage-branch"
                    value={editForm.branch}
                    onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })}
                    className="w-full campus-input rounded-xl p-2.5"
                  >
                    {ALLOWED_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="proctorstudentspage-semester" className="block font-bold mb-1 text-[var(--text-secondary)]">Semester</label>
                  <input id="proctorstudentspage-semester"
                    type="number"
                    min={1}
                    max={8}
                    value={editForm.semester}
                    onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label htmlFor="proctorstudentspage-grad-year" className="block font-bold mb-1 text-[var(--text-secondary)]">Grad Year</label>
                  <input id="proctorstudentspage-grad-year"
                    type="number"
                    min={2020}
                    max={2040}
                    value={editForm.gradYear}
                    onChange={(e) => setEditForm({ ...editForm, gradYear: e.target.value })}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
              </div>

              {editValidationErr && (
                <p className="text-xs font-bold text-rose-800 dark:text-rose-400">
                  {editValidationErr}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-full campus-btn-secondary font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full bg-[var(--action)] text-white font-bold disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </Dialog>
      )}
    </div>
  );
}
