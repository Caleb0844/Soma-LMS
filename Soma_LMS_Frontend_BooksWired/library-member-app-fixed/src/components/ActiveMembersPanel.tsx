/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Users, Search, AlertTriangle } from 'lucide-react';
import { Member, MemberStatus } from '../types';
import { deactivateMember, deleteMember } from '../api/members';
import { ApiError } from '../api/client';

interface ActiveMembersPanelProps {
  members: Member[];
  onUpdateMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  activeRole: string;
  onAddSystemLog?: (log: string) => void;
  showToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const STATUS_STYLES: Record<MemberStatus, string> = {
  ACTIVE:
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  SUSPENDED: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  DEACTIVATED: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  DELETED: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
};

export default function ActiveMembersPanel({
  members,
  onUpdateMembers,
  activeRole,
  onAddSystemLog,
  showToast,
}: ActiveMembersPanelProps) {
  const [activeTab, setActiveTab] = useState<MemberStatus>('ACTIVE');
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Member | null>(null);

  // Only the Super Admin may change account status.
  const canEdit = activeRole === 'Super Admin';

  const counts = useMemo(
    () => ({
      ACTIVE: members.filter((m) => m.status === 'ACTIVE').length,
      SUSPENDED: members.filter((m) => m.status === 'SUSPENDED').length,
      DEACTIVATED: members.filter((m) => m.status === 'DEACTIVATED').length,
      DELETED: members.filter((m) => m.status === 'DELETED').length,
    }),
    [members]
  );

  const filtered = useMemo(() => {
    let list = members.filter((m) => m.status === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q)
      );
    }
    return list;
  }, [members, activeTab, search]);

  const handleAction = async (member: Member, action: 'DEACTIVATE' | 'DELETE') => {
    if (action === 'DELETE') {
      setConfirmDelete(member);
      return;
    }
    try {
      await deactivateMember(Number(member.id));
      onUpdateMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: 'DEACTIVATED' } : m))
      );
      onAddSystemLog?.(`Member account deactivated: ${member.name} (${member.id})`);
      showToast?.(`${member.name} deactivated`, 'info');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to deactivate member';
      showToast?.(message, 'error');
    }
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    try {
      // The backend performs a real, permanent deletion — there is no
      // "DELETED" status that persists afterward, so the member is
      // removed from the list entirely rather than re-tagged.
      await deleteMember(Number(confirmDelete.id));
      onUpdateMembers((prev) => prev.filter((m) => m.id !== confirmDelete.id));
      onAddSystemLog?.(
        `Member account deleted: ${confirmDelete.name} (${confirmDelete.id})`
      );
      showToast?.(`${confirmDelete.name} deleted`, 'error');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to delete member';
      showToast?.(message, 'error');
    } finally {
      setConfirmDelete(null);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-700 p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-[#C85A32]" />
        <h3 className="font-serif font-extrabold text-sm text-stone-900 dark:text-stone-100">
          Members
        </h3>
      </div>

      {/* Status tabs with live counts */}
      <div className="flex gap-1.5 flex-wrap">
        {(['ACTIVE', 'SUSPENDED', 'DEACTIVATED', 'DELETED'] as MemberStatus[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-colors ${
              activeTab === tab
                ? 'bg-[#C85A32] text-white'
                : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            {tab.charAt(0) + tab.slice(1).toLowerCase()} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or ID"
          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-100 placeholder:text-stone-400 outline-none focus:border-[#C85A32]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-8 text-xs text-stone-400 dark:text-stone-500">
          No {activeTab.toLowerCase()} members.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-700">
                <th className="text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-2 pr-3">
                  Name
                </th>
                <th className="text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-2 pr-3">
                  Member ID
                </th>
                <th className="text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-2 pr-3">
                  Email
                </th>
                <th className="text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-2 pr-3">
                  Status
                </th>
                {canEdit && (
                  <th className="text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-2">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-stone-100 dark:border-stone-800 last:border-0"
                >
                  <td className="py-2.5 pr-3 text-xs font-bold text-stone-800 dark:text-stone-100">
                    {member.name}
                  </td>
                  <td className="py-2.5 pr-3 text-[10px] font-mono text-stone-500 dark:text-stone-400">
                    {member.id}
                  </td>
                  <td className="py-2.5 pr-3 text-[10px] text-stone-500 dark:text-stone-400">
                    {member.email}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md ${STATUS_STYLES[member.status]}`}
                    >
                      {member.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="py-2.5">
                      {member.status === 'DELETED' ? (
                        <span className="text-[10px] text-stone-400">—</span>
                      ) : (
                        <select
                          value=""
                          onChange={(e) => {
                            if (!e.target.value) return;
                            handleAction(
                              member,
                              e.target.value as 'DEACTIVATE' | 'DELETE'
                            );
                            e.target.value = '';
                          }}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 outline-none cursor-pointer"
                        >
                          <option value="">Actions</option>
                          {member.status === 'ACTIVE' && (
                            <option value="DEACTIVATE">Deactivate</option>
                          )}
                          <option value="DELETE">Delete</option>
                        </select>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!canEdit && (
        <p className="text-[10px] text-stone-400 dark:text-stone-500">
          Account status is managed by the Super Admin.
        </p>
      )}

      {/* Delete is destructive — always confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-5 max-w-sm w-full space-y-4 border border-stone-200 dark:border-stone-700">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <h4 className="font-serif font-extrabold text-sm text-stone-900 dark:text-stone-100">
                Delete Account?
              </h4>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              Delete <span className="font-bold">{confirmDelete.name}</span>? This action
              is permanent.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 text-xs font-bold py-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteAction}
                className="flex-1 text-xs font-bold py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
