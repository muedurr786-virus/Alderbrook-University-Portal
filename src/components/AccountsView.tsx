import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Unlink, Users, X } from 'lucide-react';
import type { AccountFormInput, UniversityAccount, UserRole } from '../types';
import {
  DEPARTMENTS,
  formatRoleLabel,
  generateNextUniversityId,
  LIMITS,
  validateAccountInput,
} from '../lib/validation';
import { ConfirmModal } from './ConfirmModal';

interface AccountsViewProps {
  accounts: UniversityAccount[];
  currentAccountId: string;
  loading: boolean;
  onCreateAccount: (input: AccountFormInput) => Promise<void>;
  onUpdateAccount: (accountId: string, input: AccountFormInput) => Promise<void>;
  onDeleteAccount: (account: UniversityAccount) => Promise<void>;
  onUnlinkAccount: (account: UniversityAccount) => Promise<void>;
}

const EMPTY_FORM = (existingIds: string[], role: UserRole = 'student'): AccountFormInput => ({
  universityId: generateNextUniversityId(role, existingIds),
  role,
  fullName: '',
  email: '',
  department: 'Computer Science',
  programOrTitle: role === 'teacher' ? 'Lecturer' : 'B.Sc. Computer Science',
  officeOrYear: role === 'teacher' ? '' : 'Year 1',
  phone: '',
  bio: '',
  status: 'active',
});

export function AccountsView({
  accounts,
  currentAccountId,
  loading,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
  onUnlinkAccount,
}: AccountsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UniversityAccount | null>(null);
  const [form, setForm] = useState<AccountFormInput>(() => EMPTY_FORM([]));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<UniversityAccount | null>(null);
  const [pendingUnlink, setPendingUnlink] = useState<UniversityAccount | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unlinking, setUnlinking] = useState(false);

  const existingIds = useMemo(() => accounts.map((a) => a.universityId), [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.universityId.toLowerCase().includes(q) ||
        acc.fullName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.department.toLowerCase().includes(q)
      );
    });
  }, [accounts, roleFilter, searchTerm]);

  const openCreateModal = (role: UserRole = 'student') => {
    setEditingAccount(null);
    setForm(EMPTY_FORM(existingIds, role));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (account: UniversityAccount) => {
    setEditingAccount(account);
    setForm({
      universityId: account.universityId,
      role: account.role,
      fullName: account.fullName,
      email: account.email,
      department: account.department,
      programOrTitle: account.programOrTitle,
      officeOrYear: account.officeOrYear,
      phone: account.phone,
      bio: account.bio,
      status: account.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleRoleSwitchInCreate = (nextRole: UserRole) => {
    setForm((prev) => ({
      ...prev,
      role: nextRole,
      universityId: editingAccount
        ? prev.universityId
        : generateNextUniversityId(nextRole, existingIds),
      programOrTitle:
        editingAccount
          ? prev.programOrTitle
          : nextRole === 'teacher'
            ? 'Assistant Professor'
            : nextRole === 'admin'
              ? 'Administrator'
              : 'B.Sc. Computer Science',
      officeOrYear:
        editingAccount
          ? prev.officeOrYear
          : nextRole === 'student'
            ? 'Year 1'
            : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateAccountInput(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const normalizedId = form.universityId.trim().toUpperCase();
    const duplicate = accounts.find(
      (a) => a.universityId === normalizedId && a.id !== editingAccount?.id
    );
    if (duplicate) {
      setFormError(`University ID ${normalizedId} is already assigned.`);
      return;
    }

    const normalizedEmail = form.email.trim().toLowerCase();
    const duplicateEmail = accounts.find(
      (a) => a.email === normalizedEmail && a.id !== editingAccount?.id
    );
    if (duplicateEmail) {
      setFormError(`Email ${normalizedEmail} is already assigned to another account.`);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingAccount) {
        await onUpdateAccount(editingAccount.id, form);
      } else {
        await onCreateAccount(form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save account record.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteAccount(pendingDelete);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const confirmUnlink = async () => {
    if (!pendingUnlink) return;
    setUnlinking(true);
    try {
      await onUnlinkAccount(pendingUnlink);
      setPendingUnlink(null);
    } finally {
      setUnlinking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            IDs &amp; Accounts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create Student and Teacher IDs, update records, or remove any account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openCreateModal('teacher')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Teacher ID</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('student')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Student ID</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by ID, name, email, or department"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['all', 'student', 'teacher', 'admin'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                roleFilter === r
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === 'all' ? 'All Roles' : `${formatRoleLabel(r)}s`}
            </button>
          ))}
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-800">No matching accounts found</p>
            <p className="text-xs text-slate-500 mt-1">
              {accounts.length === 0
                ? 'Provision your first Student or Teacher ID using the buttons above.'
                : 'Try adjusting your search query or role filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">University ID</th>
                  <th className="py-3 px-4">Account Holder</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAccounts.map((acc) => {
                  const isSelf = acc.id === currentAccountId;
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs font-medium text-slate-900 whitespace-nowrap">
                        {acc.universityId}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">
                          {acc.fullName}
                          {isSelf ? (
                            <span className="text-xs font-normal text-slate-500 ml-1.5">
                              (You)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500">{acc.email}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {formatRoleLabel(acc.role)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <p className="truncate max-w-[180px]">{acc.department}</p>
                        {acc.programOrTitle && (
                          <p className="text-xs text-slate-500 truncate max-w-[180px]">
                            {acc.programOrTitle}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            acc.status === 'active'
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-500 font-medium'
                          }
                        >
                          {acc.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-slate-500">
                          {acc.linkedUid ? 'Linked' : 'Pending login'}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {acc.linkedUid && !isSelf && (
                            <button
                              type="button"
                              onClick={() => setPendingUnlink(acc)}
                              aria-label={`Unlink login for ${acc.fullName}`}
                              title="Revoke linked Google sign-in"
                              className="p-2 text-slate-500 hover:text-[#B45309] hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Unlink className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            aria-label={`Edit ${acc.fullName}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(acc)}
                            aria-label={`Delete ${acc.fullName}`}
                            className="p-2 text-slate-500 hover:text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Account Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-6 my-8">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="account-modal-title" className="text-lg font-semibold text-slate-900">
                  {editingAccount ? 'Edit Account Record' : 'Create Institutional ID'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingAccount
                    ? 'Update account metadata, status, or department details.'
                    : 'Assign a unique Student or Teacher ID linked to their Google email address.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => handleRoleSwitchInCreate(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    University ID
                  </label>
                  <input
                    type="text"
                    required
                    value={form.universityId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, universityId: e.target.value.toUpperCase() }))
                    }
                    maxLength={LIMITS.UNIVERSITY_ID_MAX}
                    placeholder="STU-2026-001"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    maxLength={LIMITS.FULL_NAME_MAX}
                    placeholder="Maya Lin"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    maxLength={LIMITS.EMAIL_MAX}
                    placeholder="name@alderbrook.edu"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {form.role === 'student' ? 'Degree Program' : 'Title / Designation'}
                  </label>
                  <input
                    type="text"
                    value={form.programOrTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, programOrTitle: e.target.value }))
                    }
                    maxLength={LIMITS.PROGRAM_OR_TITLE_MAX}
                    placeholder={
                      form.role === 'student' ? 'B.Sc. Computer Science' : 'Associate Professor'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {form.role === 'student' ? 'Academic Year' : 'Office Location'}
                  </label>
                  <input
                    type="text"
                    value={form.officeOrYear}
                    onChange={(e) => setForm((prev) => ({ ...prev, officeOrYear: e.target.value }))}
                    maxLength={LIMITS.OFFICE_OR_YEAR_MAX}
                    placeholder={form.role === 'student' ? 'Year 2' : 'Hall B, 204'}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    maxLength={LIMITS.PHONE_MAX}
                    placeholder="+1 555-0100"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as 'active' | 'inactive',
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes / Bio
                </label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  maxLength={LIMITS.BIO_MAX}
                  placeholder="Academic focus or administrative notes"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingAccount ? 'Save Changes' : 'Create ID'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation */}
      <ConfirmModal
        open={pendingDelete !== null}
        title={
          pendingDelete?.id === currentAccountId
            ? 'Delete your own admin account?'
            : 'Delete account record?'
        }
        description={
          pendingDelete
            ? pendingDelete.id === currentAccountId
              ? `This will permanently remove your administrator record (${pendingDelete.universityId}) and sign you out of the portal.`
              : `This will permanently delete ${pendingDelete.fullName} (${pendingDelete.universityId}) from the university registry.`
            : ''
        }
        confirmLabel="Delete Account"
        requireTypedText="DELETE"
        destructive
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Revoke Linked Login Confirmation */}
      <ConfirmModal
        open={pendingUnlink !== null}
        title="Revoke linked sign-in?"
        description={
          pendingUnlink
            ? `This will unlink the Google login currently attached to ${pendingUnlink.fullName} (${pendingUnlink.universityId}). They will need to re-verify their email on next login.`
            : ''
        }
        confirmLabel="Revoke Link"
        busy={unlinking}
        onConfirm={() => void confirmUnlink()}
        onCancel={() => setPendingUnlink(null)}
      />
    </div>
  );
}
