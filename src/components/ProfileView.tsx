import { useEffect, useState } from 'react';
import { Check, Lock, Trash2 } from 'lucide-react';
import type { ProfileFormInput, UniversityAccount, UserRole } from '../types';
import {
  DEPARTMENTS,
  formatRoleLabel,
  LIMITS,
  validateProfileEditInput,
} from '../lib/validation';
import { ConfirmModal } from './ConfirmModal';

interface ProfileViewProps {
  account: UniversityAccount;
  effectiveRole: UserRole;
  realIsAdmin: boolean;
  onSaveProfile: (input: ProfileFormInput) => Promise<void>;
  onDeleteOwnAccount: () => Promise<void>;
}

export function ProfileView({
  account,
  effectiveRole,
  realIsAdmin,
  onSaveProfile,
  onDeleteOwnAccount,
}: ProfileViewProps) {
  const [form, setForm] = useState<ProfileFormInput>({
    fullName: account.fullName,
    department: account.department,
    programOrTitle: account.programOrTitle,
    officeOrYear: account.officeOrYear,
    phone: account.phone,
    bio: account.bio,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canDeleteOwn = realIsAdmin && effectiveRole === 'admin';

  useEffect(() => {
    setForm({
      fullName: account.fullName,
      department: account.department,
      programOrTitle: account.programOrTitle,
      officeOrYear: account.officeOrYear,
      phone: account.phone,
      bio: account.bio,
    });
  }, [account]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateProfileEditInput(form);
    if (validationError) {
      setError(validationError);
      setSavedNotice(false);
      return;
    }
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await onSaveProfile(form);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteOwn = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDeleteOwnAccount();
      setDeleteOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Re-authentication is required before deleting your account.'
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          Update your personal contact and academic information. Assigned roles and University IDs are locked.
        </p>
      </div>

      {/* Institutional Identity Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Institutional Identity</h2>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <dt className="text-xs text-slate-500">University ID</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900 mt-1">
              {account.universityId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Assigned Role</dt>
            <dd className="font-medium text-slate-900 mt-1">{formatRoleLabel(effectiveRole)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email Address</dt>
            <dd className="text-slate-800 mt-1 truncate">{account.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Account Status</dt>
            <dd
              className={`font-medium mt-1 ${
                account.status === 'active' ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {account.status === 'active' ? 'Active' : 'Inactive'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Edit Own Information Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-5">Personal Information</h2>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => {
                  setSavedNotice(false);
                  setForm((prev) => ({ ...prev, fullName: e.target.value }));
                }}
                maxLength={LIMITS.FULL_NAME_MAX}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>

            <div>
              <label htmlFor="profile-dept" className="block text-xs font-medium text-slate-700 mb-1">
                Department
              </label>
              <select
                id="profile-dept"
                value={form.department}
                onChange={(e) => {
                  setSavedNotice(false);
                  setForm((prev) => ({ ...prev, department: e.target.value }));
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-title" className="block text-xs font-medium text-slate-700 mb-1">
                {effectiveRole === 'student' ? 'Degree Program' : 'Title / Designation'}
              </label>
              <input
                id="profile-title"
                type="text"
                value={form.programOrTitle}
                onChange={(e) => {
                  setSavedNotice(false);
                  setForm((prev) => ({ ...prev, programOrTitle: e.target.value }));
                }}
                maxLength={LIMITS.PROGRAM_OR_TITLE_MAX}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>

            <div>
              <label htmlFor="profile-office" className="block text-xs font-medium text-slate-700 mb-1">
                {effectiveRole === 'student' ? 'Academic Year' : 'Office Location'}
              </label>
              <input
                id="profile-office"
                type="text"
                value={form.officeOrYear}
                onChange={(e) => {
                  setSavedNotice(false);
                  setForm((prev) => ({ ...prev, officeOrYear: e.target.value }));
                }}
                maxLength={LIMITS.OFFICE_OR_YEAR_MAX}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div className="sm:max-w-xs">
            <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="text"
              value={form.phone}
              onChange={(e) => {
                setSavedNotice(false);
                setForm((prev) => ({ ...prev, phone: e.target.value }));
              }}
              maxLength={LIMITS.PHONE_MAX}
              placeholder="+1 555-0100"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-700 mb-1">
              Bio / Academic Focus
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={form.bio}
              onChange={(e) => {
                setSavedNotice(false);
                setForm((prev) => ({ ...prev, bio: e.target.value }));
              }}
              maxLength={LIMITS.BIO_MAX}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
            <p className="text-xs text-slate-400 mt-1 text-right font-mono tabular-nums">
              {form.bio.length} / {LIMITS.BIO_MAX}
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Profile saved</span>
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Account Deletion Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-1">Account Deletion</h2>
        {canDeleteOwn ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
            <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
              As an Administrator, you can permanently delete your own account record ({account.universityId}). You will be signed out immediately.
            </p>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#B91C1C] bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete My Account</span>
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed mt-2">
            {formatRoleLabel(effectiveRole)} accounts cannot delete themselves. Contact a University Administrator if your record needs to be deactivated or removed.
          </p>
        )}
      </section>

      <ConfirmModal
        open={deleteOpen}
        title="Delete your own account?"
        description={`This will permanently remove your administrator record (${account.universityId}) from the university registry. You will be asked to re-verify your Google login and signed out immediately.`}
        confirmLabel="Verify & Delete Account"
        requireTypedText="DELETE"
        destructive
        busy={deleting}
        onConfirm={() => void handleConfirmDeleteOwn()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
