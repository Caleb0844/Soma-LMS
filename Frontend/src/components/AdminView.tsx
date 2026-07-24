/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import AdminDashboard from './dashboard/AdminDashboard';
import RecordsPanel, { AuditLog } from './dashboard/RecordsPanel';
import StatCardDrilldown from './dashboard/StatCardDrilldown';
import LibraryLayoutManager from './dashboard/LibraryLayoutManager';
import MasterBooksTable from './dashboard/MasterBooksTable';
import OutstandingPenaltiesPanel from './OutstandingPenaltiesPanel';
import ActiveMembersPanel from './ActiveMembersPanel';
import { 
  BooksOutsideLibraryTracker,
  LibraryManagerCombinedActionPanel,
  LibrarianNewBookEntry,
  FinanceOfficerConsole,
  AdminManagement
} from './AdminPanels';
import { 
  Shield, 
  BookOpen, 
  Tag, 
  Settings, 
  UserCheck, 
  CheckCircle, 
  Plus, 
  DollarSign, 
  RefreshCw, 
  Users, 
  AlertTriangle,
  History,
  TrendingUp,
  Clock,
  Sun,
  Moon,
  Search
} from 'lucide-react';
import { Book, Loan, PendingPickup, Penalty, Genre, UserDiscount, Member } from '../types';

export type AdminRole = 'Library Manager' | 'Librarian' | 'Finance Officer' | 'Super Admin';

interface AdminViewProps {
  activeRole: AdminRole;
  onChangeActiveRole?: (role: any) => void;
  books: Book[];
  loans: Loan[];
  pickups: PendingPickup[];
  penalties: Penalty[];
  userDiscounts: UserDiscount[];
  onUpdateUserDiscounts: React.Dispatch<React.SetStateAction<UserDiscount[]>>;
  pricingConfig: {
    globalBasePrice: number;
    genrePrices: Record<string, number>;
    bookPrices: Record<string, number>;
  };
  onUpdatePricing: (config: {
    globalBasePrice: number;
    genrePrices: Record<string, number>;
    bookPrices: Record<string, number>;
  }) => void;
  onAddBook: (newBook: Book) => void;
  onUpdateBook: (updatedBook: Book) => void;
  onIssueBook: (pickupId: string) => void;
  onCheckInBook: (loanId: string) => void;
  onSimulateOverdue: () => void;
  onSimulatePickupExpiration?: () => void;
  onAddSystemLog: (log: string) => void;
  systemLogs: string[];
  staffAccounts: any[];
  onUpdateStaffAccounts: React.Dispatch<React.SetStateAction<any[]>>;
  transactions: any[];
  onUpdateTransactions: React.Dispatch<React.SetStateAction<any[]>>;
  onUpdateBooks: React.Dispatch<React.SetStateAction<Book[]>>;
  onUpdateLoans: React.Dispatch<React.SetStateAction<Loan[]>>;
  onUpdatePickups: React.Dispatch<React.SetStateAction<PendingPickup[]>>;
  onUpdatePenalties?: React.Dispatch<React.SetStateAction<Penalty[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  libraryLayout?: {
    sections: { id: string; name: string }[];
    columns: { id: string; sectionId: string; name: string }[];
    rows: { id: string; columnId: string; name: string; bookId?: string }[];
  };
  onUpdateLibraryLayout?: React.Dispatch<React.SetStateAction<any>>;
  onNavigate?: (path: string) => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  members?: Member[];
  onUpdateMembers?: React.Dispatch<React.SetStateAction<Member[]>>;
  onDeactivateBook?: (bookId: string) => void;
  currentUserId?: number | null;
  staffApplications?: any[];
  onUpdateStaffApplications?: React.Dispatch<React.SetStateAction<any[]>>;
  simulatedEmails?: any[];
  onUpdateSimulatedEmails?: React.Dispatch<React.SetStateAction<any[]>>;
  adminUsernames?: Record<string, string>;
  onUpdateAdminUsernames?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export default function AdminView({
  activeRole,
  onChangeActiveRole,
  books,
  loans,
  pickups,
  penalties,
  userDiscounts,
  onUpdateUserDiscounts,
  pricingConfig,
  onUpdatePricing,
  onAddBook,
  onUpdateBook,
  onIssueBook,
  onCheckInBook,
  onSimulateOverdue,
  onSimulatePickupExpiration,
  onAddSystemLog,
  systemLogs,
  staffAccounts,
  onUpdateStaffAccounts,
  staffApplications = [],
  onUpdateStaffApplications,
  simulatedEmails = [],
  onUpdateSimulatedEmails,
  transactions,
  onUpdateTransactions,
  onUpdateBooks,
  onUpdateLoans,
  onUpdatePickups,
  onUpdatePenalties,
  showToast,
  libraryLayout = { sections: [], columns: [], rows: [] },
  onUpdateLibraryLayout = () => {},
  onNavigate,
  darkMode = false,
  onToggleDarkMode,
  members = [],
  onUpdateMembers = () => {},
  onDeactivateBook,
  currentUserId,
  adminUsernames: propAdminUsernames,
  onUpdateAdminUsernames,
}: AdminViewProps) {
  // Active Tab state for Dashboard Overview vs Actions
  const [activeTab, setActiveTab] = useState<'dashboard' | 'console'>('dashboard');
  const [activeDrilldown, setActiveDrilldown] = useState<string | null>(null);
  const [isApplicationsOpen, setIsApplicationsOpen] = useState(false);
  const [shelfSearchQuery, setShelfSearchQuery] = useState('');

  const getBookShelfCoordinates = (book: Book) => {
    let shelf_section = book.shelf_section;
    let shelf_column = book.shelf_column;
    let shelf_row = book.shelf_row;

    if (!shelf_section) {
      const numId = parseInt(book.id, 10) || 0;
      if (book.genre === 'Fiction' || book.genre === 'Classic') {
        shelf_section = 'General Fiction Section';
        shelf_column = 'Column A';
        shelf_row = `Row ${Math.floor((numId % 4) + 1)}`;
      } else if (book.genre === 'Science' || book.genre === 'Technology') {
        shelf_section = 'Science Section';
        shelf_column = 'Column A';
        shelf_row = `Row ${Math.floor((numId % 3) + 1)}`;
      } else {
        shelf_section = 'Humanities Section';
        shelf_column = 'Column A';
        shelf_row = `Row ${Math.floor((numId % 4) + 1)}`;
      }
    }
    return {
      section: shelf_section,
      column: shelf_column,
      row: shelf_row
    };
  };

  const shelfFilteredBooks = useMemo(() => {
    if (!shelfSearchQuery.trim()) return [];
    const query = shelfSearchQuery.toLowerCase();
    return books.filter(b => {
      const title = b.title.toLowerCase();
      const author = b.author.toLowerCase();
      const isbn = b.isbn?.toLowerCase() || '';
      const coords = getBookShelfCoordinates(b);
      const section = (coords.section || '').toLowerCase();
      const column = (coords.column || '').toLowerCase();
      const row = (coords.row || '').toLowerCase();
      return title.includes(query) || 
             author.includes(query) || 
             isbn.includes(query) || 
             section.includes(query) || 
             column.includes(query) || 
             row.includes(query);
    });
  }, [books, shelfSearchQuery]);

  const pendingApplications = useMemo(() => {
    return (staffApplications || []).filter((app: any) => app.status === 'Pending');
  }, [staffApplications]);

  const [localAdminUsernames, setLocalAdminUsernames] = useState<Record<string, string>>({
    'Super Admin': 'superadmin',
    'Library Manager': 'manager',
    'Librarian': 'librarian',
    'Finance Officer': 'finance'
  });

  const adminUsernames = propAdminUsernames || localAdminUsernames;
  const setAdminUsernames = onUpdateAdminUsernames || setLocalAdminUsernames;

  // Change Password States
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);
  const [isEditingAdminUsername, setIsEditingAdminUsername] = useState(false);
  const [tempAdminUsername, setTempAdminUsername] = useState('');

  const handleAcceptApplication = (app: any) => {
    const prefix = app.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const generatedUsername = `${prefix}_${randomSuffix}`;
    const generatedPassword = `soma${Math.floor(1000 + Math.random() * 9000)}`;

    const newAccount = {
      id: `st-${Date.now()}`,
      fullName: `${app.role} (${app.email.split('@')[0]})`,
      role: app.role,
      username: generatedUsername,
      password: generatedPassword,
      status: 'Active',
      email: app.email
    };
    onUpdateStaffAccounts(prev => [...prev, newAccount]);

    if (onUpdateStaffApplications) {
      onUpdateStaffApplications(prev => prev.map(a => a.id === app.id ? { 
        ...a, 
        status: 'Approved', 
        username: generatedUsername, 
        password: generatedPassword,
        approvedAt: new Date().toISOString()
      } : a));
    }

    const newEmail = {
      id: `mail-${Date.now()}`,
      to: app.email,
      subject: '📚 Soma LMS - Staff Access Approved!',
      body: `Hello,

Your application to join the Soma Library Management System as a "${app.role}" has been approved!

Here are your system-generated login credentials:
• Portal URL: (Staff Portal -> Sign In tab)
• Username: ${generatedUsername}
• Password: ${generatedPassword}

You can use these credentials to sign in to the Staff Console.

Warm regards,
System Administration Department
SOMA Library Management System`,
      sentAt: new Date().toISOString()
    };
    if (onUpdateSimulatedEmails) {
      onUpdateSimulatedEmails(prev => [newEmail, ...prev]);
    }

    showToast(`Staff access approved for ${app.email}! Password generated: ${generatedPassword}`, 'success');
    onAddSystemLog(`[Super Admin] Accepted staff applicant ${app.email} as ${app.role}. Generated username: @${generatedUsername}`);
  };

  const handleDeclineApplication = (appId: string, email: string) => {
    if (onUpdateStaffApplications) {
      onUpdateStaffApplications(prev => prev.map(a => a.id === appId ? { ...a, status: 'Declined' } : a));
    }
    showToast(`Application declined for ${email}.`, 'info');
    onAddSystemLog(`[Super Admin] Declined staff applicant ${email}`);
  };

  const handleSendPasswordCode = () => {
    if (!newPassword.trim()) {
      showToast('Please enter a new password first.', 'error');
      return;
    }

    // Find current account email
    const currentAccount = staffAccounts.find(
      (acc) => acc.username?.toLowerCase() === adminUsernames[activeRole]?.toLowerCase() || acc.role === activeRole
    );
    const email = currentAccount?.email || `${activeRole.replace(/\s+/g, '').toLowerCase()}@soma.org`;

    // Generate a secure 6-digit random code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedCode(code);

    // Create the simulated email
    const newEmail = {
      id: `mail-${Date.now()}`,
      to: email,
      subject: '📚 Soma LMS - Password Change Verification Code',
      body: `Hello,

A password change request was initiated for your staff account: @${adminUsernames[activeRole] || 'admin'} (${activeRole}).

Your 6-digit verification code is: ${code}

Please enter this code in the password change panel to confirm your new password.

If you did not request this change, please contact your Super Admin immediately.

Warm regards,
Security Operations Department
SOMA Library Management System`,
      sentAt: new Date().toISOString()
    };

    if (onUpdateSimulatedEmails) {
      onUpdateSimulatedEmails(prev => [newEmail, ...prev]);
    }

    setIsCodeSent(true);
    showToast(`Verification code sent to ${email}!`, 'success');
    onAddSystemLog(`[Security] Sent password reset verification code to ${email} for @${adminUsernames[activeRole]}`);
  };

  const handleConfirmPasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredCode !== generatedCode) {
      showToast('Invalid verification code. Please check your simulated outbox.', 'error');
      return;
    }

    // Find the current account
    const currentAccount = staffAccounts.find(
      (acc) => acc.username?.toLowerCase() === adminUsernames[activeRole]?.toLowerCase() || acc.role === activeRole
    );

    if (onUpdateStaffAccounts && currentAccount) {
      onUpdateStaffAccounts(prev => prev.map(acc => {
        if (acc.id === currentAccount.id) {
          return { ...acc, password: newPassword };
        }
        return acc;
      }));
    }

    showToast('Password changed successfully!', 'success');
    onAddSystemLog(`[Security] Successfully changed password for @${adminUsernames[activeRole]}`);

    // Reset password change states
    setIsChangingPassword(false);
    setIsCodeSent(false);
    setNewPassword('');
    setEnteredCode('');
    setGeneratedCode('');
  };

  const getAdminFullName = (username: string, role: string) => {
    switch (role) {
      case 'Super Admin':
        return 'System Super Administrator';
      case 'Library Manager':
        return 'Chief Library Manager';
      case 'Finance Officer':
        return 'Head of Catalog & Intake';
      case 'Librarian':
        return 'Librarian In-Charge';
      default:
        return 'Soma Administrator';
    }
  };

  const handleSaveAdminUsername = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempAdminUsername.trim()) return;
    const cleanUn = tempAdminUsername.trim().toLowerCase();
    
    // Update acting usernames dictionary
    setAdminUsernames(prev => ({
      ...prev,
      [activeRole]: cleanUn
    }));

    // Update staff accounts directory
    if (onUpdateStaffAccounts) {
      onUpdateStaffAccounts(prev => prev.map(acc => {
        if (acc.role === activeRole) {
          return { ...acc, username: cleanUn };
        }
        return acc;
      }));
    }

    setIsEditingAdminUsername(false);
    showToast(`Username updated successfully to @${cleanUn}!`, 'success');
    onAddSystemLog(`[${activeRole}] Modified operator username to @${cleanUn}`);
  };

  // Parse systemLogs into structured AuditLog elements
  const parsedAuditLogs = useMemo<AuditLog[]>(() => {
    return systemLogs.map((log, idx) => {
      let cleanLog = log;
      let timePart = new Date().toISOString(); // Default fallback
      
      const timeMatch = log.match(/^\[([^\]]+)\]\s+(.*)$/);
      if (timeMatch) {
        const firstToken = timeMatch[1];
        const rest = timeMatch[2];
        if (firstToken.includes(':') || firstToken.toLowerCase().includes('am') || firstToken.toLowerCase().includes('pm')) {
          cleanLog = rest;
          try {
            const today = new Date().toLocaleDateString();
            timePart = new Date(`${today} ${firstToken}`).toISOString();
          } catch (e) {
            timePart = new Date(Date.now() - (systemLogs.length - idx) * 60000).toISOString();
          }
        } else {
          timePart = new Date(Date.now() - (systemLogs.length - idx) * 3600000).toISOString();
        }
      }

      let action: any = 'Other';
      let performedBy = 'System';
      let target = 'Global Config';

      if (cleanLog.includes('[Finance]')) {
        performedBy = 'Finance Officer';
        if (cleanLog.includes('Set pricing') || cleanLog.includes('adjusted price')) {
          action = 'Price Changed';
          const titleMatch = cleanLog.match(/"([^"]+)"/);
          target = titleMatch ? titleMatch[1] : 'Pricing Config';
        } else if (cleanLog.includes('discount') || cleanLog.includes('promo')) {
          action = 'Discount Assigned';
          const titleMatch = cleanLog.match(/"([^"]+)"/);
          target = titleMatch ? titleMatch[1] : 'Promotions';
        }
      } else if (cleanLog.includes('[Librarian]')) {
        performedBy = 'Librarian';
        if (cleanLog.includes('Registered') || cleanLog.includes('acquisition') || cleanLog.includes('Added')) {
          action = 'Book Added';
          const titleMatch = cleanLog.match(/"([^"]+)"/);
          target = titleMatch ? titleMatch[1] : 'Inventory';
        }
      } else if (cleanLog.includes('[Super Admin]')) {
        performedBy = 'Super Admin';
        if (cleanLog.includes('username') || cleanLog.includes('Modified operator username')) {
          action = 'Other';
          target = 'Staff Profile';
        } else if (cleanLog.includes('operator') || cleanLog.includes('Account')) {
          if (cleanLog.includes('Create') || cleanLog.includes('created')) action = 'Account Created';
          else if (cleanLog.includes('Deactivate') || cleanLog.includes('deactivated')) action = 'Account Deactivated';
          else if (cleanLog.includes('Delete') || cleanLog.includes('deleted')) action = 'Account Deleted';
          target = 'Operator';
        } else if (cleanLog.includes('late-return')) {
          action = 'Other';
          target = 'Simulated Overdue';
        }
      } else if (cleanLog.includes('[Library Manager]')) {
        performedBy = 'Library Manager';
        if (cleanLog.includes('Approved') || cleanLog.includes('pickup') || cleanLog.includes('Issue') || cleanLog.includes('Confirms pickup')) {
          action = 'Book Confirmed';
          target = 'Borrow Request';
        }
      } else if (cleanLog.includes('[System]')) {
        performedBy = 'System';
        action = 'Other';
        target = 'LMS System';
      }

      return {
        id: `LOG-${1000 + idx}`,
        action,
        performedBy,
        target,
        timestamp: timePart
      };
    });
  }, [systemLogs]);

  const handleAssignBookToRow = (bookId: string, sectionName: string, columnName: string, rowName: string) => {
    onUpdateLibraryLayout((prev: any) => {
      const sec = prev.sections.find((s: any) => s.name === sectionName);
      if (!sec) return prev;
      const col = prev.columns.find((c: any) => c.name === columnName && c.sectionId === sec.id);
      if (!col) return prev;
      const updatedRows = prev.rows.map((r: any) => {
        if (r.name === rowName && r.columnId === col.id) {
          return { ...r, bookId };
        }
        return r;
      });
      return { ...prev, rows: updatedRows };
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2] overflow-y-auto px-4 pb-6 space-y-5">
      
      {/* Admin Role Status Header */}
      <div className="pt-3 flex items-center justify-between border-b border-stone-200/65 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div className="text-left">
            <span className="text-[9px] uppercase tracking-wider text-stone-400 font-bold">Authorized Session</span>
            <h2 className="text-xs font-black text-stone-900 font-mono flex items-center gap-1">
              <select
                value={activeRole}
                onChange={(e) => {
                  const selected = e.target.value as any;
                  setActiveDrilldown(null);
                  if (onChangeActiveRole) {
                    onChangeActiveRole(selected);
                  }
                  showToast(`Switched acting role to: ${selected}`, 'info');
                }}
                className="bg-stone-100 hover:bg-stone-200 border border-stone-300/80 rounded-md px-1.5 py-0.5 font-black text-stone-900 focus:outline-none cursor-pointer font-mono text-[11px] leading-tight transition-all"
              >
                <option value="Member">Caleb (Member)</option>
                <option value="Library Manager">Library Manager</option>
                <option value="Librarian">Librarian</option>
                <option value="Finance Officer">Finance Officer</option>
                <option value="Super Admin">Super Admin</option>
              </select>
            </h2>
          </div>
        </div>
        {/* Admin Profile Dropdown trigger & panel */}
        <div className="flex items-center gap-2.5">
          {activeRole === 'Super Admin' && (
            <div className="relative">
              <button
                id="super-admin-applications-trigger"
                onClick={() => setIsApplicationsOpen(!isApplicationsOpen)}
                className={`p-1.5 rounded-lg border transition-all active:scale-95 flex items-center gap-2 px-3 py-1.5 cursor-pointer ${
                  isApplicationsOpen 
                    ? 'bg-amber-100 border-amber-300 text-amber-900 font-extrabold shadow-sm'
                    : 'bg-stone-100 hover:bg-stone-200 border-stone-300/80 text-stone-700 hover:text-stone-900'
                }`}
                title="Review Staff Access Applications"
              >
                <UserCheck className="w-4 h-4 text-[#C85A32]" />
                <span className="text-xs font-bold hidden sm:inline">Staff Requests</span>
                {pendingApplications.length > 0 && (
                  <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                    {pendingApplications.length}
                  </span>
                )}
              </button>

              {isApplicationsOpen && (
                <div 
                  id="super-admin-applications-dropdown"
                  className="absolute right-0 mt-2 w-96 max-h-[480px] overflow-y-auto bg-white border border-stone-200 rounded-2xl shadow-2xl p-4 z-50 text-stone-800 animate-slideDown"
                >
                  <div className="flex justify-between items-center border-b border-stone-100 pb-2 mb-3">
                    <h4 className="font-serif font-black text-stone-900 text-sm flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#C85A32]" />
                      <span>Pending Staff Sign-Ups</span>
                    </h4>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                      {staffApplications.length} Total
                    </span>
                  </div>

                  {/* List of Applications */}
                  <div className="space-y-3">
                    {staffApplications.length === 0 ? (
                      <div className="text-center py-6 text-stone-400 text-xs">
                        No sign-up applications in the system.
                      </div>
                    ) : (
                      staffApplications.map((app: any) => (
                        <div 
                          key={app.id} 
                          className={`p-3 rounded-xl border text-left text-xs transition-all ${
                            app.status === 'Pending'
                              ? 'bg-amber-50/40 border-amber-100'
                              : app.status === 'Approved'
                              ? 'bg-emerald-50/20 border-emerald-100'
                              : 'bg-stone-50 border-stone-100 opacity-60'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1.5">
                            <div className="min-w-0">
                              <span className="font-mono text-[11px] font-bold text-stone-800 block truncate" title={app.email}>
                                {app.email}
                              </span>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="bg-stone-100 text-stone-700 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                                  {app.role}
                                </span>
                                <span className="text-[10px] text-stone-400">
                                  {new Date(app.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                            <div>
                              {app.status === 'Pending' ? (
                                <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                                  Pending
                                </span>
                              ) : app.status === 'Approved' ? (
                                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                                  Approved
                                </span>
                              ) : (
                                <span className="bg-stone-200 text-stone-600 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                                  Declined
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action panel if pending */}
                          {app.status === 'Pending' && (
                            <div className="mt-2.5 flex items-center gap-2 pt-2.5 border-t border-stone-100">
                              <button
                                onClick={() => handleAcceptApplication(app)}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-2.5 rounded text-[10px] transition-all cursor-pointer flex items-center justify-center gap-0.5"
                              >
                                <span>Accept & Email Credentials</span>
                              </button>
                              <button
                                onClick={() => handleDeclineApplication(app.id, app.email)}
                                className="bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold py-1 px-2.5 rounded text-[10px] transition-all cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          )}

                          {/* Credentials summary if approved */}
                          {app.status === 'Approved' && (
                            <div className="mt-2 bg-emerald-50/50 p-2 rounded-lg border border-emerald-100 text-[11px] space-y-0.5">
                              <div className="text-emerald-800 font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                                <span>Email Sent Automatically!</span>
                              </div>
                              <p className="text-stone-500">
                                Username: <span className="font-mono font-bold text-stone-800">@{app.username}</span>
                              </p>
                              <p className="text-stone-500">
                                Password: <span className="font-mono font-bold text-stone-800">{app.password}</span>
                              </p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Simulated Mail log subsection to easily verify everything */}
                  {simulatedEmails.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-stone-200">
                      <div className="flex items-center gap-1 mb-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <h5 className="font-serif font-black text-stone-900 text-xs">Simulated Outbox (Sent)</h5>
                      </div>
                      <div className="space-y-2 max-h-40 overflow-y-auto bg-stone-50 p-2 rounded-xl border border-stone-100 text-left">
                        {simulatedEmails.map((email: any) => (
                          <div key={email.id} className="text-[10px] border-b border-stone-100 pb-1.5 last:border-0 last:pb-0">
                            <div className="flex justify-between font-bold text-stone-700">
                              <span className="truncate">To: {email.to}</span>
                              <span className="text-stone-400 shrink-0">Sent</span>
                            </div>
                            <p className="text-stone-800 font-semibold mt-0.5 truncate">{email.subject}</p>
                            <pre className="text-[9px] text-stone-500 bg-white p-1 rounded border border-stone-100 mt-1 whitespace-pre-wrap font-mono max-h-24 overflow-y-auto">
                              {email.body}
                            </pre>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Dark Mode Toggle */}
          <button
            onClick={() => onToggleDarkMode?.()}
            className="p-1.5 text-stone-500 hover:text-stone-800 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300/80 transition-all active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
            id="admin-dark-mode-toggle"
            title="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>

          <div className="relative">
          <button
            id="admin-profile-trigger"
            onClick={() => {
              setTempAdminUsername(adminUsernames[activeRole] || '');
              setIsEditingAdminUsername(false);
              setIsAdminProfileOpen(!isAdminProfileOpen);
            }}
            className="bg-stone-800 hover:bg-stone-700 text-stone-100 px-3 py-1.5 rounded-lg border border-stone-700 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            title="View Admin Profile"
          >
            <div className="w-5 h-5 rounded-full bg-amber-500 text-stone-950 font-extrabold flex items-center justify-center text-[10px]">
              {activeRole.charAt(0)}
            </div>
            <span className="text-xs font-semibold">@{adminUsernames[activeRole] || 'admin'}</span>
          </button>

          {isAdminProfileOpen && (
            <div 
              id="admin-profile-dropdown"
              className="absolute right-0 mt-2 w-72 bg-stone-900 border border-stone-800 rounded-xl shadow-2xl p-4 z-50 text-stone-100 animate-slideDown"
            >
              <div className="flex items-center gap-3 border-b border-stone-800 pb-3 mb-3 text-left">
                <div className="w-10 h-10 rounded-full bg-amber-500 text-stone-950 flex items-center justify-center font-black text-lg">
                  {activeRole.charAt(0)}
                </div>
                <div>
                  <h4 className="font-semibold text-[10px] text-stone-500 uppercase tracking-wider">Logged in as</h4>
                  <h3 className="font-serif font-bold text-stone-100 leading-tight">
                    {getAdminFullName(adminUsernames[activeRole] || '', activeRole)}
                  </h3>
                  <p className="text-[10px] font-mono text-amber-400 font-bold uppercase mt-0.5">
                    {activeRole}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {!isEditingAdminUsername ? (
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
                      <span>Username:</span>
                      <span className="font-mono text-stone-200">@{adminUsernames[activeRole]}</span>
                    </div>
                    <button
                      onClick={() => setIsEditingAdminUsername(true)}
                      className="w-full bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs py-1.5 rounded-lg border border-stone-700 transition-all font-semibold cursor-pointer"
                    >
                      Change Username
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSaveAdminUsername} className="space-y-2">
                    <label className="block text-[10px] font-bold text-stone-400 uppercase text-left">New Username</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tempAdminUsername}
                        onChange={(e) => setTempAdminUsername(e.target.value)}
                        className="bg-stone-800 border border-stone-700 rounded-lg px-2 py-1 text-xs text-stone-100 focus:outline-none focus:border-amber-400 flex-1 font-mono"
                        placeholder="e.g. manager1"
                        autoFocus
                        required
                      />
                      <button
                        type="submit"
                        className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs px-3 py-1 rounded-lg transition-all cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingAdminUsername(false)}
                      className="text-[10px] text-stone-500 hover:text-stone-300 underline cursor-pointer block text-left"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                {/* Change Password Section */}
                <div className="border-t border-stone-800 pt-3">
                  {!isChangingPassword ? (
                    <button
                      onClick={() => {
                        setIsChangingPassword(true);
                        setIsCodeSent(false);
                        setNewPassword('');
                        setEnteredCode('');
                      }}
                      className="w-full bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs py-1.5 rounded-lg border border-stone-700 transition-all font-semibold cursor-pointer"
                    >
                      Change Password
                    </button>
                  ) : (
                    <div className="space-y-2 text-left">
                      <div className="flex justify-between items-center">
                        <label className="block text-[10px] font-bold text-stone-400 uppercase">Change Password</label>
                        <button
                          type="button"
                          onClick={() => setIsChangingPassword(false)}
                          className="text-[10px] text-stone-500 hover:text-stone-300 underline"
                        >
                          Cancel
                        </button>
                      </div>

                      {!isCodeSent ? (
                        <div className="space-y-2">
                          <div className="relative">
                            <input
                              type={showNewPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Enter new password"
                              className="w-full bg-stone-800 border border-stone-700 rounded-lg pl-3 pr-10 py-1.5 text-xs text-stone-100 focus:outline-none focus:border-amber-400 font-mono"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 hover:text-stone-200"
                            >
                              {showNewPassword ? 'Hide' : 'Show'}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={handleSendPasswordCode}
                            className="w-full bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs py-1.5 rounded-lg transition-all cursor-pointer"
                          >
                            Send Verification Code
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleConfirmPasswordChange} className="space-y-2 animate-fadeIn">
                          <p className="text-[9px] text-stone-400 leading-normal">
                            Code sent to your email. Check the simulated outbox under "Staff Requests" or below.
                          </p>
                          <div>
                            <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">New Password (read-only)</label>
                            <input
                              type="text"
                              value={newPassword}
                              disabled
                              className="w-full bg-stone-800/50 border border-stone-700 rounded-lg px-2.5 py-1 text-xs text-stone-400 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">Enter 6-Digit Code</label>
                            <input
                              type="text"
                              value={enteredCode}
                              onChange={(e) => setEnteredCode(e.target.value)}
                              placeholder="e.g. 123456"
                              className="w-full bg-stone-800 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none focus:border-amber-400 font-mono text-center tracking-widest font-black"
                              maxLength={6}
                              required
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsCodeSent(false)}
                              className="bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs px-2.5 py-1.5 rounded-lg border border-stone-700"
                            >
                              Back
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-stone-800 pt-3">
                  <button
                    onClick={() => {
                      setIsAdminProfileOpen(false);
                      if (onChangeActiveRole) {
                        onChangeActiveRole('Member');
                      }
                      showToast('Successfully signed out from Soma Staff Console', 'success');
                      if (onNavigate) {
                        onNavigate('/staff/login');
                      }
                    }}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2 rounded-lg transition-all shadow-sm cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Live Physical Storage & Shelf Finder Search Bar */}
      {activeRole === 'Librarian' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-sm text-left space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-wider text-[#C85A32] font-mono">Real-time Location Index</h3>
              <h2 className="text-sm font-serif font-black text-stone-900">Physical Storage & Shelf Locator</h2>
            </div>
            <div className="p-1.5 rounded-lg bg-[#C85A32]/10 text-[#C85A32]">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              value={shelfSearchQuery}
              onChange={(e) => setShelfSearchQuery(e.target.value)}
              placeholder="Search book title, author, section, column, row, or ISBN..."
              className="w-full pl-9 pr-8 py-2 border border-stone-300/80 rounded-xl text-xs bg-stone-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C85A32]/50 focus:border-[#C85A32]/60 font-medium text-stone-800 transition-all shadow-sm"
            />
            <div className="absolute left-3 top-2.5 text-stone-400">
              <Search className="w-3.5 h-3.5" />
            </div>
            {shelfSearchQuery && (
              <button
                onClick={() => setShelfSearchQuery('')}
                className="absolute right-3 top-2 text-stone-400 hover:text-stone-600 font-black text-xs px-1"
              >
                ×
              </button>
            )}
          </div>

          {/* Results list */}
          {shelfSearchQuery.trim() !== '' && (
            <div className="border border-stone-100 rounded-xl divide-y divide-stone-100 overflow-hidden bg-stone-50/50 max-h-[220px] overflow-y-auto scrollbar-none">
              {shelfFilteredBooks.length === 0 ? (
                <div className="p-4 text-center text-xs text-stone-400 font-medium font-mono">
                  No matching books or shelf locations found.
                </div>
              ) : (
                shelfFilteredBooks.map((b) => {
                  const loc = getBookShelfCoordinates(b);
                  const isLoaned = loans.some(l => l.bookId === b.id);
                  return (
                    <div key={b.id} className="p-3 hover:bg-white flex items-center justify-between gap-4 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-stone-400 font-mono">#{b.id}</span>
                          <h4 className="text-xs font-bold text-stone-900 truncate">{b.title}</h4>
                        </div>
                        <p className="text-[10px] text-stone-500 italic truncate">by {b.author}</p>
                      </div>
                      
                      <div className="flex items-center gap-3 shrink-0">
                        {/* Location Badge */}
                        <div className="bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1 text-right">
                          <div className="text-[9px] font-black uppercase tracking-wider text-amber-700 font-mono">Shelf Coordinates</div>
                          <div className="text-[10px] font-bold text-stone-700 font-mono">
                            {loc.section} &rarr; {loc.column} &rarr; {loc.row}
                          </div>
                        </div>

                        {/* Status Indicator */}
                        <span className={`text-[9px] font-black font-mono px-2 py-0.5 rounded-full ${
                          isLoaned 
                            ? 'bg-rose-100 text-rose-700 border border-rose-200' 
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}>
                          {isLoaned ? 'OUT ON LOAN' : 'ON SHELF'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Multi-Tab Selector: Dashboard Overview vs Actions */}
      {activeRole !== 'Super Admin' && (
        <div className="bg-stone-200/50 p-1 rounded-xl flex items-center text-xs font-bold font-mono shrink-0 select-none">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'dashboard'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-700'
            }`}
          >
            <span>Overview Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('console')}
            className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'console'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-700'
            }`}
          >
            <span>Console Actions</span>
          </button>
        </div>
      )}

      {activeRole === 'Super Admin' ? (
        activeDrilldown ? (
          <StatCardDrilldown
            cardId={activeDrilldown}
            onBack={() => setActiveDrilldown(null)}
            books={books}
            loans={loans}
            pickups={pickups}
            penalties={penalties}
            onUpdatePenalties={onUpdatePenalties}
            role={activeRole}
            userDiscounts={userDiscounts}
            members={members}
            transactions={transactions}
          />
        ) : (
          <div className="space-y-8 pb-10">
            {/* 1. Admin Dashboard (Stat Cards & Charts) */}
            <AdminDashboard 
              books={books} 
              loans={loans} 
              role={activeRole} 
              onCardClick={(cardId) => {
                setActiveDrilldown(cardId);
              }}
              penalties={penalties}
              members={members}
              transactions={transactions}
              userDiscounts={userDiscounts}
              pickups={pickups}
            />

            {/* 2. Master Books Table (read only, no edit controls) */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm text-left space-y-4">
              <div>
                <h3 className="text-base font-serif font-black text-stone-900">Master Catalog</h3>
                <p className="text-xs text-stone-500">Full searchable catalog list of physical and digital items</p>
              </div>
              <MasterBooksTable books={books} loans={loans} role={activeRole} onDeactivateBook={onDeactivateBook} />
            </div>

            {/* 3. Books Borrowed summary (read only) */}
            <BooksOutsideLibraryTracker
              books={books}
              loans={loans}
              pickups={pickups}
              isDisabled={true}
              tooltipText="Read Only Summary"
            />

            {/* 4. Records panel (Transactions + Audit Log tabs) */}
            <RecordsPanel
              transactions={transactions}
              auditLogs={parsedAuditLogs}
            />

            {/* 4b. Member accounts — Super Admin is the only role that may
                deactivate or delete a member account. */}
            <ActiveMembersPanel
              members={members}
              onUpdateMembers={onUpdateMembers}
              activeRole={activeRole}
              onAddSystemLog={onAddSystemLog}
              showToast={showToast}
            />

            {/* 5. Admin Management panel (add, deactivate, delete staff accounts) */}
            <AdminManagement
              staffAccounts={staffAccounts}
              onUpdateStaffAccounts={onUpdateStaffAccounts}
              showToast={showToast}
              onAddSystemLog={onAddSystemLog}
              currentUserRole={activeRole}
              currentUsername={adminUsernames[activeRole]}
              currentUserId={currentUserId}
            />
          </div>
        )
      ) : activeTab === 'dashboard' ? (
        activeDrilldown ? (
          <StatCardDrilldown
            cardId={activeDrilldown}
            onBack={() => setActiveDrilldown(null)}
            books={books}
            loans={loans}
            pickups={pickups}
            penalties={penalties}
            onUpdatePenalties={onUpdatePenalties}
            role={activeRole}
            userDiscounts={userDiscounts}
            members={members}
            transactions={transactions}
          />
        ) : (
          <AdminDashboard 
            books={books} 
            loans={loans} 
            role={activeRole} 
            onCardClick={(cardId) => {
              setActiveDrilldown(cardId);
            }}
            penalties={penalties}
            members={members}
            transactions={transactions}
            userDiscounts={userDiscounts}
            pickups={pickups}
          />
        )
      ) : (
        <>
          {/* 1. LIBRARY MANAGER CONSOLE */}
          {activeRole === 'Library Manager' && (
            <div className="space-y-6">
              <LibraryManagerCombinedActionPanel
                books={books}
                loans={loans}
                pickups={pickups}
                onUpdateBooks={onUpdateBooks}
                onUpdateLoans={onUpdateLoans}
                onUpdatePickups={onUpdatePickups}
                showToast={showToast}
                onAddSystemLog={onAddSystemLog}
                confirmedByUserId={currentUserId ?? undefined}
              />
              <BooksOutsideLibraryTracker
                books={books}
                loans={loans}
                pickups={pickups}
                onUpdateBooks={onUpdateBooks}
                onUpdateLoans={onUpdateLoans}
                showToast={showToast}
                onAddSystemLog={onAddSystemLog}
              />

              {/* Desk settlement — full payment only, method recorded */}
              <OutstandingPenaltiesPanel
                penalties={penalties}
                onUpdatePenalties={onUpdatePenalties}
                onAddSystemLog={onAddSystemLog}
                showToast={showToast}
              />

              {/* Catalog with deactivation — the Manager may deactivate a
                  book independently of the Super Admin. */}
              <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl p-5 shadow-sm text-left space-y-4">
                <div>
                  <h3 className="text-base font-serif font-black text-stone-900 dark:text-stone-100">Catalog</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Deactivate a title to hide it from members</p>
                </div>
                <MasterBooksTable
                  books={books}
                  loans={loans}
                  role={activeRole}
                  onDeactivateBook={onDeactivateBook}
                />
              </div>
            </div>
          )}

          {/* 2. LIBRARIAN CONSOLE */}
          {activeRole === 'Librarian' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                <div>
                  <h4 className="text-sm font-serif font-black text-stone-900">Librarian Operations Desk</h4>
                  <p className="text-xs text-stone-500">Log new acquisitions or monitor currently borrowed catalog items</p>
                </div>
                <LibrarianNewBookEntry
                  books={books}
                  onAddBook={onAddBook}
                  onUpdateBook={onUpdateBook}
                  showToast={showToast}
                  onAddSystemLog={onAddSystemLog}
                  libraryLayout={libraryLayout}
                  onAssignBookToRow={handleAssignBookToRow}
                />
              </div>

              {/* Physical Layout Manager */}
              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
                <div className="mb-4 text-left border-b border-stone-100 pb-2">
                  <h3 className="text-base font-serif font-black text-stone-900">Physical Layout & Shelf Space Manager</h3>
                  <p className="text-xs text-stone-500">Design library sections, bookshelf standing columns, and book horizontal rows</p>
                </div>
                <LibraryLayoutManager
                  books={books}
                  onUpdateBooks={onUpdateBooks}
                  libraryLayout={libraryLayout}
                  onUpdateLibraryLayout={onUpdateLibraryLayout}
                  onAddSystemLog={onAddSystemLog}
                  showToast={showToast}
                />
              </div>
            </div>
          )}

          {/* 3. FINANCE OFFICER CONSOLE */}
          {activeRole === 'Finance Officer' && (
            <FinanceOfficerConsole
              books={books}
              onUpdateBooks={onUpdateBooks}
              showToast={showToast}
              onAddSystemLog={onAddSystemLog}
              transactions={transactions}
              onUpdateTransactions={onUpdateTransactions}
              userDiscounts={userDiscounts}
              onUpdateUserDiscounts={onUpdateUserDiscounts}
              currentUserId={currentUserId}
            />
          )}
        </>
      )}

    </div>
  );
}
