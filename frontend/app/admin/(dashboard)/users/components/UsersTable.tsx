"use client";

import { useRef, useState } from "react";
import { useUser } from "@/hooks/useUser";
import type {
  AdminUser,
  UserRoleFilter,
  UserStatusFilter,
} from "@/types/user.types";
import {
  IconChevronLeft,
  IconChevronRight,
  IconEye,
  IconPencil,
  IconSearch,
  IconShieldCheck,
} from "@/components/ui/icons";
import UserModal from "./UserModal";

export default function UsersTable() {
  const {
    loading,
    error,
    clearError,
    search,
    role,
    status,
    changeSearch,
    changeRole,
    changeStatus,
    roleOptions,
    statusOptions,
    users,
    totalFiltered,
    start,
    from,
    to,
    currentPage,
    totalPages,
    pageNumbers,
    setPage,
    modal,
    openModal,
    closeModal,
    saveUser,
    deleteUser,
    deletingId,
  } = useUser();

  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);

  function promptDeleteUser(user: AdminUser) {
    clearError();
    setUserToDelete(user);
    const dialog = deleteDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeDeleteDialog() {
    const dialog = deleteDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setUserToDelete(null);
  }

  async function confirmDeleteUser() {
    if (!userToDelete) return;
    const ok = await deleteUser(userToDelete.id);
    if (ok) {
      closeDeleteDialog();
    } else {
      closeDeleteDialog();
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
          Manajemen Pengguna
        </h1>
        <p className="mt-0.5 text-xs text-neutral-500">
          Kelola akun wisatawan dan pengelola, perbarui status akses, atau hapus akun.
        </p>
      </div>

      {/* Error Alert */}
      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            className="shrink-0 font-semibold underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Toolbar + Table Card */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-col gap-2.5 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />

            <input
              type="search"
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              placeholder="Cari nama atau email pengguna..."
              aria-label="Cari nama atau email pengguna"
              className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-9 pr-3 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-grove-600 focus:ring-2 focus:ring-grove-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={role}
              onChange={(event) =>
                changeRole(event.target.value as UserRoleFilter)
              }
              aria-label="Filter role"
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 outline-none transition focus:border-grove-600 focus:ring-2 focus:ring-grove-600/15"
            >
              {roleOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) =>
                changeStatus(event.target.value as UserStatusFilter)
              }
              aria-label="Filter status"
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 outline-none transition focus:border-grove-600 focus:ring-2 focus:ring-grove-600/15"
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Semantic Responsive Table */}
        {users.length === 0 ? (
          <div className="px-5 py-12 text-center text-xs text-neutral-400">
            {loading
              ? "Memuat data pengguna..."
              : "Tidak ada pengguna yang cocok dengan filter pencarian."}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Tabel daftar pengguna"
            className="data-table-wrapper focus:outline-none focus-visible:ring-2 focus-visible:ring-grove-600/40"
          >
            <table className="data-table text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/95 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Pengguna
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Email
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Role
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Status
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Terakhir Login
                  </th>
                  <th
                    scope="col"
                    className="border-b border-neutral-200 px-5 py-2.5 text-right"
                  >
                    Tindakan
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-200/70">
                {users.map((user, index) => {
                  const isAdmin = user.role === "Admin";
                  const isDeleting = deletingId === user.id;

                  return (
                    <tr
                      key={user.id}
                      className="text-[13px] text-neutral-600 transition hover:bg-neutral-50/60"
                    >
                      <th scope="row" className="px-5 py-3.5 text-left font-normal">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1 ${
                              isAdmin
                                ? "bg-grove-50 text-grove-800 ring-grove-200/80"
                                : "bg-neutral-100 text-neutral-700 ring-neutral-200/80"
                            }`}
                          >
                            {user.name.charAt(0).toUpperCase()}
                          </span>

                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
                              <span className="truncate">{user.name}</span>
                              {user.verified ? (
                                <IconShieldCheck
                                  className="h-3.5 w-3.5 shrink-0 text-grove-600"
                                  aria-label="Admin terverifikasi"
                                />
                              ) : null}
                            </p>
                            <p className="font-mono text-[11px] text-neutral-400 tabular-nums">
                              #{start + index + 1} • ID {user.id}
                            </p>
                          </div>
                        </div>
                      </th>

                      <td data-label="Email" className="px-5 py-3.5 text-neutral-700">
                        {user.email}
                      </td>

                      <td data-label="Role" className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            isAdmin
                              ? "border-grove-200 bg-grove-50 text-grove-800"
                              : "border-neutral-200 bg-neutral-50 text-neutral-700"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>

                      <td data-label="Status" className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            user.status === "Aktif"
                              ? "border-grove-200 bg-grove-50 text-grove-800"
                              : user.status === "Diblokir"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-neutral-200 bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              user.status === "Aktif"
                                ? "bg-grove-600"
                                : user.status === "Diblokir"
                                  ? "bg-red-500"
                                  : "bg-neutral-400"
                            }`}
                          />
                          {user.status}
                        </span>
                      </td>

                      <td
                        data-label="Terakhir Login"
                        className="whitespace-nowrap px-5 py-3.5 tabular-nums"
                      >
                        <span className="text-xs text-neutral-700">
                          {user.lastLogin === "-"
                            ? "Belum pernah login"
                            : user.lastLogin}
                        </span>
                      </td>

                      <td
                        data-actions="true"
                        className="whitespace-nowrap px-5 py-3.5 text-right"
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Lihat ${user.name}`}
                            title="Lihat detail"
                            onClick={() => openModal(user, "view")}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-neutral-500 transition hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                          >
                            <IconEye className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Edit ${user.name}`}
                            title="Edit pengguna"
                            onClick={() => openModal(user, "edit")}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-neutral-500 transition hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                          >
                            <IconPencil className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Hapus ${user.name}`}
                            title="Hapus pengguna"
                            disabled={isDeleting}
                            onClick={() => promptDeleteUser(user)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200/80 bg-white px-2.5 text-xs font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6M14 11v6" />
                              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            </svg>
                            <span>{isDeleting ? "..." : "Hapus"}</span>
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

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 text-xs text-neutral-500 sm:flex-row sm:px-5">
          <p className="tabular-nums">
            Menampilkan {from}–{to} dari {totalFiltered} pengguna
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            {pageNumbers.map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => setPage(number)}
                aria-current={number === currentPage ? "page" : undefined}
                className={`min-w-7 rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                  number === currentPage
                    ? "bg-neutral-900 text-white"
                    : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {number}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <IconChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* View / Edit User Modal */}
      {modal ? (
        <UserModal
          user={modal.user}
          mode={modal.mode}
          avatarClass={
            modal.user.role === "Admin"
              ? "bg-grove-700"
              : "bg-neutral-700"
          }
          onClose={closeModal}
          onSave={saveUser}
        />
      ) : null}

      {/* Native <dialog> Delete User Confirmation */}
      <dialog
        ref={deleteDialogRef}
        onClose={() => setUserToDelete(null)}
        aria-labelledby="delete-user-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-neutral-200 bg-white p-5 text-left shadow-xl"
      >
        <h1
          id="delete-user-dialog-title"
          className="text-sm font-bold text-neutral-900"
        >
          Hapus Pengguna?
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
          Akun <strong>{userToDelete?.name}</strong> (
          <span className="text-neutral-700">{userToDelete?.email}</span>) beserta
          riwayat pemesanan dan sesi terkaitnya akan dihapus permanen. Tindakan ini
          tidak dapat dibatalkan.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={closeDeleteDialog}
            disabled={deletingId !== null}
            className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void confirmDeleteUser()}
            disabled={deletingId !== null}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deletingId !== null ? "Menghapus..." : "Ya, Hapus"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
