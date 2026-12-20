import { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { BookFormInput, LibraryBook, UserRole } from '../types';
import { BOOK_CATEGORIES, LIMITS, validateBookInput } from '../lib/validation';
import { ConfirmModal } from './ConfirmModal';

interface BooksViewProps {
  books: LibraryBook[];
  effectiveRole: UserRole;
  loading: boolean;
  onCreateBook: (input: BookFormInput) => Promise<void>;
  onUpdateBook: (bookId: string, input: BookFormInput) => Promise<void>;
  onDeleteBook: (book: LibraryBook) => Promise<void>;
}

const EMPTY_BOOK: BookFormInput = {
  isbn: '',
  title: '',
  author: '',
  category: 'Computer Science',
  publisher: '',
  publishedYear: new Date().getFullYear(),
  shelfLocation: '',
  totalCopies: 5,
  availableCopies: 5,
  description: '',
};

export function BooksView({
  books,
  effectiveRole,
  loading,
  onCreateBook,
  onUpdateBook,
  onDeleteBook,
}: BooksViewProps) {
  const canManageBooks = effectiveRole === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [viewingBook, setViewingBook] = useState<LibraryBook | null>(null);
  const [form, setForm] = useState<BookFormInput>(EMPTY_BOOK);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<LibraryBook | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>(BOOK_CATEGORIES);
    books.forEach((b) => set.add(b.category));
    return Array.from(set).sort();
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return books.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfLocation.toLowerCase().includes(q)
      );
    });
  }, [books, categoryFilter, searchTerm]);

  const openCreateModal = () => {
    setEditingBook(null);
    setForm(EMPTY_BOOK);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (book: LibraryBook) => {
    setEditingBook(book);
    setForm({
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      category: book.category,
      publisher: book.publisher,
      publishedYear: book.publishedYear,
      shelfLocation: book.shelfLocation,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      description: book.description,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateBookInput(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingBook) {
        await onUpdateBook(editingBook.id, form);
      } else {
        await onCreateBook(form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save book record.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteBook(pendingDelete);
      setPendingDelete(null);
      if (viewingBook?.id === pendingDelete.id) {
        setViewingBook(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Library Catalog
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {canManageBooks
              ? 'Add, edit, or delete volumes across the university collection.'
              : 'Browse titles, shelf locations, and copy availability (read-only).'}
          </p>
        </div>

        {canManageBooks && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Book</span>
          </button>
        )}
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, author, ISBN, or shelf code"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] self-start sm:self-auto"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <span className="text-xs text-slate-500 sm:ml-auto tabular-nums">
          {filteredBooks.length} {filteredBooks.length === 1 ? 'title' : 'titles'}
        </span>
      </div>

      {/* Books Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-800">No books found</p>
            <p className="text-xs text-slate-500 mt-1">
              {books.length === 0
                ? canManageBooks
                  ? 'Click Add Book to catalog your first volume.'
                  : 'The library catalog is currently empty.'
                : 'No books match your search or selected category.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">ISBN</th>
                  <th className="py-3 px-4">Title &amp; Author</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4 text-right">Copies</th>
                  <th className="py-3 px-4">Availability</th>
                  {canManageBooks && <th className="py-3 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBooks.map((book) => {
                  const statusLabel =
                    book.availableCopies === 0
                      ? 'Checked out'
                      : book.availableCopies <= 2
                        ? 'Low stock'
                        : 'Available';
                  const statusClass =
                    book.availableCopies === 0
                      ? 'text-[#B91C1C]'
                      : book.availableCopies <= 2
                        ? 'text-[#B45309]'
                        : 'text-emerald-700';

                  return (
                    <tr key={book.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {book.isbn}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setViewingBook(book)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-medium text-slate-900 group-hover:text-[#1E3A5F] group-hover:underline">
                            {book.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {book.author} · {book.publishedYear}
                          </p>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {book.category}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {book.shelfLocation}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                        {book.availableCopies} / {book.totalCopies}
                      </td>
                      <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${statusClass}`}>
                        {statusLabel}
                      </td>
                      {canManageBooks && (
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(book)}
                              aria-label={`Edit ${book.title}`}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(book)}
                              aria-label={`Delete ${book.title}`}
                              className="p-2 text-slate-500 hover:text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Book Detail Modal */}
      {viewingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-detail-title"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">
                  {viewingBook.category} · {viewingBook.publishedYear}
                </p>
                <h2 id="book-detail-title" className="text-xl font-semibold text-slate-900">
                  {viewingBook.title}
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">{viewingBook.author}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingBook(null)}
                aria-label="Close details"
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm py-4 border-y border-slate-100">
              <div>
                <dt className="text-xs text-slate-500">ISBN</dt>
                <dd className="font-mono text-slate-900 mt-0.5">{viewingBook.isbn}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Shelf Location</dt>
                <dd className="font-mono text-slate-900 mt-0.5">{viewingBook.shelfLocation}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Publisher</dt>
                <dd className="text-slate-900 mt-0.5">{viewingBook.publisher || 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Copies Available</dt>
                <dd className="font-mono tabular-nums text-slate-900 mt-0.5">
                  {viewingBook.availableCopies} of {viewingBook.totalCopies}
                </dd>
              </div>
            </dl>

            <p className="text-sm text-slate-600 leading-relaxed mt-4 mb-6">
              {viewingBook.description || 'No catalog description provided for this volume.'}
            </p>

            <div className="flex items-center justify-end gap-3">
              {canManageBooks && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingBook;
                    setViewingBook(null);
                    openEditModal(target);
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Edit Book
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingBook(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Book Modal */}
      {modalOpen && canManageBooks && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-modal-title"
        >
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-6 my-8">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="book-modal-title" className="text-lg font-semibold text-slate-900">
                  {editingBook ? 'Edit Library Book' : 'Add Library Book'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catalog metadata is visible to all signed-in students and teachers.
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  maxLength={LIMITS.BOOK_TITLE_MAX}
                  placeholder="Introduction to Algorithms"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Author</label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                    maxLength={LIMITS.BOOK_AUTHOR_MAX}
                    placeholder="Thomas H. Cormen"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ISBN</label>
                  <input
                    type="text"
                    required
                    value={form.isbn}
                    onChange={(e) => setForm((prev) => ({ ...prev, isbn: e.target.value }))}
                    maxLength={LIMITS.ISBN_MAX}
                    placeholder="978-0-262-04630-5"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  >
                    {BOOK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Shelf Code
                  </label>
                  <input
                    type="text"
                    required
                    value={form.shelfLocation}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, shelfLocation: e.target.value }))
                    }
                    maxLength={LIMITS.BOOK_SHELF_MAX}
                    placeholder="CS-101-A"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                  <input
                    type="number"
                    required
                    min={LIMITS.BOOK_YEAR_MIN}
                    max={LIMITS.BOOK_YEAR_MAX}
                    value={form.publishedYear}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        publishedYear: parseInt(e.target.value, 10) || 2024,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Publisher</label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setForm((prev) => ({ ...prev, publisher: e.target.value }))}
                    maxLength={LIMITS.BOOK_PUBLISHER_MAX}
                    placeholder="MIT Press"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Total Copies
                  </label>
                  <input
                    type="number"
                    required
                    min={LIMITS.BOOK_COPIES_MIN}
                    max={LIMITS.BOOK_COPIES_MAX}
                    value={form.totalCopies}
                    onChange={(e) => {
                      const total = parseInt(e.target.value, 10) || 1;
                      setForm((prev) => ({
                        ...prev,
                        totalCopies: total,
                        availableCopies: Math.min(prev.availableCopies, total),
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Available Copies
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={form.totalCopies}
                    value={form.availableCopies}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        availableCopies: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  maxLength={LIMITS.BOOK_DESC_MAX}
                  placeholder="Edition details or short synopsis"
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
                  {saving ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Book Confirmation */}
      <ConfirmModal
        open={pendingDelete !== null}
        title="Delete book from catalog?"
        description={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.title}" (ISBN ${pendingDelete.isbn}) from the university library catalog.`
            : ''
        }
        confirmLabel="Delete Book"
        destructive
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
