/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useTheme } from './context/ThemeContext';
import { Book, Loan, PendingPickup, Penalty, UserDiscount, Member } from './types';
import { BOOKS_DATA, INITIAL_LOANS, INITIAL_PICKUPS, INITIAL_PENALTIES, INITIAL_MEMBERS } from './data';
import PhoneFrame from './components/PhoneFrame';
import BrowseView from './components/BrowseView';
import BookDetailView from './components/BookDetailView';
import MyBooksView from './components/MyBooksView';
import PenaltiesView from './components/PenaltiesView';
import ProfileView from './components/ProfileView';
import PromosView from './components/PromosView';
import EVersionReader from './components/EVersionReader';
import MpesaModal from './components/MpesaModal';
import AdminView from './components/AdminView';
import MemberSignup from './components/auth/MemberSignup';
import MemberLogin from './components/auth/MemberLogin';
import StaffLogin from './components/auth/StaffLogin';
import { decodeToken, logout as apiLogout } from './api/auth';
import { getToken, ApiError } from './api/client';
import { fetchActiveBooks, fetchAllBooksAdmin } from './api/books';
import { issuePickupCode, fetchMemberPendingPickups, fetchAllPendingPickups } from './api/pickups';
import { fetchMemberActiveLoans, fetchAllActiveLoans } from './api/loans';
import { fetchMemberSavedBookIds, toggleSaveBook } from './api/savedBooks';
import { fetchMembers } from './api/members';
import { fetchFullLibraryLayout } from './api/shelf';
import { fetchMemberPenalties, payPenalties } from './api/penalties';
import { BookOpen, Bookmark, ShieldAlert, User, Bell, ChevronLeft, Shield } from 'lucide-react';

export default function App() {
  // Global States
  // Dark mode — shared across Member and Admin, persisted to localStorage
  const { isDark, toggleTheme } = useTheme();

  const [books, setBooks] = useState<Book[]>(BOOKS_DATA);
  const [loans, setLoans] = useState<Loan[]>(INITIAL_LOANS);
  const [pickups, setPickups] = useState<PendingPickup[]>(INITIAL_PICKUPS);
  const [penalties, setPenalties] = useState<Penalty[]>(INITIAL_PENALTIES);
  const [userDiscounts, setUserDiscounts] = useState<UserDiscount[]>([]);

  // Library members — populate from GET /api/auth/members
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  
  // Privileged staff accounts in the system
  const [staffAccounts, setStaffAccounts] = useState<any[]>([
    { id: 'st-1', fullName: 'Super Admin Operator', role: 'Super Admin', username: 'superadmin', password: 'admin123', email: 'superadmin@soma.org', status: 'Active' },
    { id: 'st-2', fullName: 'Finance Officer Lead', role: 'Finance Officer', username: 'finance', password: 'finance123', email: 'finance@soma.org', status: 'Active' },
    { id: 'st-3', fullName: 'Library Manager Supervisor', role: 'Library Manager', username: 'manager', password: 'manager123', email: 'manager@soma.org', status: 'Active' },
    { id: 'st-4', fullName: 'Desk Librarian In-Charge', role: 'Librarian', username: 'librarian', password: 'librarian123', email: 'librarian@soma.org', status: 'Active' }
  ]);

  // Staff Applications requested via StaffLogin sign up
  const [staffApplications, setStaffApplications] = useState<any[]>([
    { id: 'app-1', email: 'john.smith@soma.org', role: 'Librarian', status: 'Pending', createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString() },
    { id: 'app-2', email: 'jane.doe@soma.org', role: 'Finance Officer', status: 'Pending', createdAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString() }
  ]);

  // Simulated Sent Emails Logs for verification
  const [simulatedEmails, setSimulatedEmails] = useState<any[]>([]);

  // Financial transactions ledger — populate from GET /api/payments
  // or GET /api/reports once wired. Starts empty; no seed data.
  const [transactions, setTransactions] = useState<any[]>([]);

  // Acting Role mapped usernames
  const [adminUsernames, setAdminUsernames] = useState<Record<string, string>>({
    'Super Admin': 'superadmin',
    'Library Manager': 'manager',
    'Librarian': 'librarian',
    'Finance Officer': 'finance'
  });

  // Admin Profile dropdown state
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);
  const [isEditingAdminUsername, setIsEditingAdminUsername] = useState(false);
  const [tempAdminUsername, setTempAdminUsername] = useState('');

  const getAdminFullName = (username: string, role: string) => {
    switch (role) {
      case 'Super Admin':
        return 'System Director (Super Admin)';
      case 'Finance Officer':
        return 'Chief Financial Auditor';
      case 'Library Manager':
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
      [userRole]: cleanUn
    }));

    // Update staff accounts directory
    setStaffAccounts(prev => prev.map(acc => {
      if (acc.role === userRole) {
        return { ...acc, username: cleanUn };
      }
      return acc;
    }));

    setIsEditingAdminUsername(false);
    showToast(`Username updated successfully to @${cleanUn}!`, 'success');
    handleAddSystemLog(`[${userRole}] Modified operator username to @${cleanUn}`);
  };
  
  // Admin & Multi-role Management State
  const [userRole, setUserRole] = useState<'Member' | 'Library Manager' | 'Librarian' | 'Finance Officer' | 'Super Admin'>('Member');
  const [pricingConfig, setPricingConfig] = useState<{
    globalBasePrice: number;
    genrePrices: Record<string, number>;
    bookPrices: Record<string, number>;
  }>({
    globalBasePrice: 72,
    genrePrices: {
      'Science': 65,
      'Law': 85,
      'Medicine': 90,
      'Technology': 70,
      'Philosophy': 60,
    },
    bookPrices: {
      'b1': 45, // Gatsby standard fallback
    }
  });

  const [systemLogs, setSystemLogs] = useState<string[]>([
    '[System] Soma LMS online initialized.',
    '[System] Dynamic Multi-Tier Pricing Engine loaded.',
  ]);

  // Physical library layout structure (Sections -> Columns -> Rows)
  // Shelf hierarchy — populate from GET /api/shelf/sections (etc) once
  // signed in. Starts empty; no seed data.
  const [libraryLayout, setLibraryLayout] = useState<{
    sections: { id: string; name: string }[];
    columns: { id: string; sectionId: string; name: string }[];
    rows: { id: string; columnId: string; name: string; bookId?: string; copies?: number }[];
  }>({
    sections: [],
    columns: [],
    rows: [],
  });

  const handleAddSystemLog = (log: string) => {
    setSystemLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${log}`]);
  };

  // Dynamic pricing algorithm based on three tier fallback strategy
  const getBookPrice = (book: Book): number => {
    // Tier 3: Specific Book Title pricing
    if (pricingConfig.bookPrices[book.id] !== undefined) {
      return pricingConfig.bookPrices[book.id];
    }
    // Tier 2: Genre specific pricing
    if (pricingConfig.genrePrices[book.genre] !== undefined) {
      return pricingConfig.genrePrices[book.genre];
    }
    // Tier 1: Fallback Base rate
    return pricingConfig.globalBasePrice;
  };
  
  // Sign In session simulation
  const [isSignedIn, setIsSignedIn] = useState(false);
  // The backend numeric user id decoded from the JWT — everything that
  // calls the API on this user's behalf (borrow, pay, save book, etc.)
  // needs this rather than the display name/email.
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Synchronize router state with popstate
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
  };

  // Staff roles to paths helper
  const getStaffDashboardPath = (role: string) => {
    if (role === 'Super Admin') return '/admin/dashboard';
    if (role === 'Finance Officer') return '/finance/dashboard';
    if (role === 'Library Manager') return '/manager/dashboard';
    if (role === 'Librarian') return '/librarian/dashboard';
    return '/staff/login';
  };

  // Redirect / Guard logic
  useEffect(() => {
    const path = window.location.pathname;
    
    // Check if path matches any public routes
    const isPublicPath = path === '/member/login' || path === '/member/signup' || path === '/staff/login';
    
    if (!isSignedIn) {
      if (!isPublicPath) {
        // If unauthenticated trying to access a protected route, redirect to the appropriate login page
        if (path.startsWith('/member') || path === '/' || path === '') {
          navigate('/member/login');
        } else {
          navigate('/staff/login');
        }
      }
    } else {
      // Authenticated
      if (isPublicPath) {
        // Redirect logged-in users away from public pages
        if (userRole === 'Member') {
          navigate('/member/dashboard');
        } else {
          navigate(getStaffDashboardPath(userRole));
        }
      } else {
        // Protected paths
        if (userRole === 'Member') {
          if (!path.startsWith('/member/dashboard') && path !== '/') {
            navigate('/member/dashboard');
          }
        } else {
          // Staff
          if (path === '/member/dashboard' || path === '/') {
            navigate(getStaffDashboardPath(userRole));
          } else {
            // Check matching console role
            if (path.startsWith('/admin') && userRole !== 'Super Admin') {
              navigate(getStaffDashboardPath(userRole));
            } else if (path.startsWith('/finance') && userRole !== 'Finance Officer') {
              navigate(getStaffDashboardPath(userRole));
            } else if (path.startsWith('/manager') && userRole !== 'Library Manager') {
              navigate(getStaffDashboardPath(userRole));
            } else if (path.startsWith('/librarian') && userRole !== 'Librarian') {
              navigate(getStaffDashboardPath(userRole));
            }
          }
        }
      }
    }
  }, [currentPath, isSignedIn, userRole]);
  
  // Navigation Screens
  const [currentScreen, setCurrentScreen] = useState<'browse' | 'detail' | 'mybooks' | 'penalties' | 'profile' | 'promos' | 'reader'>('browse');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [activeReaderBook, setActiveReaderBook] = useState<Book | null>(null);
  const [savedBookIds, setSavedBookIds] = useState<string[]>([]);

  const handleToggleSave = async (bookId: string) => {
    if (currentUserId == null) {
      showToast('You must be logged in to save a book.', 'error');
      return;
    }
    try {
      const result = await toggleSaveBook(currentUserId, Number(bookId));
      setSavedBookIds((prev) =>
        result.saved ? [...prev, bookId] : prev.filter((id) => id !== bookId)
      );
      showToast(result.saved ? 'Book saved to bookmarks' : 'Removed book from saved bookmarks', result.saved ? 'success' : 'info');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to update saved books';
      showToast(message, 'error');
    }
  };
  
  // Tab inside mybooks
  const [myBooksActiveTab, setMyBooksActiveTab] = useState<'loans' | 'pickups'>('loans');

  // Member default settings
  const [userEmail, setUserEmail] = useState('');
  const [defaultPhone, setDefaultPhone] = useState('');

  // M-Pesa Modal trigger states
  const [mpesaState, setMpesaState] = useState<{
    isOpen: boolean;
    amount: number;
    description: string;
    type: 'borrow' | 'extend' | 'penalty';
    contextData: any;
  }>({
    isOpen: false,
    amount: 0,
    description: '',
    type: 'borrow',
    contextData: null,
  });

  // Simple Notification Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch the real book catalogue once someone is signed in. Members
  // get the already-filtered active/priced catalogue; any staff role
  // gets the full admin view including PENDING/DISCONTINUED titles.
  useEffect(() => {
    if (!isSignedIn) return;

    let cancelled = false;

    const loadBooks = async () => {
      try {
        const fetched = userRole === 'Member'
          ? await fetchActiveBooks()
          : await fetchAllBooksAdmin();
        if (!cancelled) setBooks(fetched);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load books';
          showToast(message, 'error');
        }
      }
    };

    loadBooks();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole]);

  // Fetch the member's real penalties once signed in. Staff roles don't
  // have personal penalties, so this only runs for Member.
  useEffect(() => {
    if (!isSignedIn || userRole !== 'Member' || currentUserId == null) return;

    let cancelled = false;

    const loadPenalties = async () => {
      try {
        const fetched = await fetchMemberPenalties(currentUserId);
        if (!cancelled) setPenalties(fetched);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load penalties';
          showToast(message, 'error');
        }
      }
    };

    loadPenalties();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole, currentUserId]);

  // Fetch the member's real active loans and pending pickups once
  // signed in — populates My Books with genuine backend data.
  useEffect(() => {
    if (!isSignedIn || userRole !== 'Member' || currentUserId == null) return;

    let cancelled = false;

    const loadMyBooks = async () => {
      try {
        const [realLoans, realPickups] = await Promise.all([
          fetchMemberActiveLoans(currentUserId),
          fetchMemberPendingPickups(currentUserId),
        ]);
        if (!cancelled) {
          setLoans(realLoans);
          setPickups(realPickups);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load My Books';
          showToast(message, 'error');
        }
      }
    };

    loadMyBooks();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole, currentUserId]);

  // Staff (any non-Member role) sees every member's pending pickups —
  // the real confirmation queue, not just what happens to be loaded
  // from a member session in the same browser tab.
  useEffect(() => {
    if (!isSignedIn || userRole === 'Member') return;

    let cancelled = false;

    const loadAllPickups = async () => {
      try {
        const allPickups = await fetchAllPendingPickups();
        if (!cancelled) setPickups(allPickups);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load pending pickups';
          showToast(message, 'error');
        }
      }
    };

    loadAllPickups();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole]);

  // Staff sees every member's active/overdue borrows — the real
  // "Borrowed" panel. Same reasoning as the pickups fetch above: without
  // this, staff screens only reflected whatever was loaded from a
  // single member's own session in the same browser tab.
  useEffect(() => {
    if (!isSignedIn || userRole === 'Member') return;

    let cancelled = false;

    const loadAllLoans = async () => {
      try {
        const allLoans = await fetchAllActiveLoans();
        if (!cancelled) setLoans(allLoans);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load borrowed books';
          showToast(message, 'error');
        }
      }
    };

    loadAllLoans();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole]);

  // Fetch the member's real saved/bookmarked books once signed in.
  useEffect(() => {
    if (!isSignedIn || userRole !== 'Member' || currentUserId == null) return;

    let cancelled = false;

    const loadSavedBooks = async () => {
      try {
        const ids = await fetchMemberSavedBookIds(currentUserId);
        if (!cancelled) setSavedBookIds(ids);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : 'Failed to load saved books';
          showToast(message, 'error');
        }
      }
    };

    loadSavedBooks();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole, currentUserId]);

  // Staff with MEMBER_READ (Super Admin, Library Manager) see the real
  // member list — used by ActiveMembersPanel for status management.
  useEffect(() => {
    if (!isSignedIn || userRole === 'Member') return;

    let cancelled = false;

    const loadMembers = async () => {
      try {
        const realMembers = await fetchMembers();
        if (!cancelled) setMembers(realMembers);
      } catch (err) {
        // Roles without MEMBER_READ (Librarian, Finance Officer) will
        // 403 here — that's expected, not an error worth surfacing.
      }
    };

    loadMembers();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole]);

  // Staff sees the real physical shelf hierarchy — used by the
  // Librarian's Library Layout panel.
  useEffect(() => {
    if (!isSignedIn || userRole === 'Member') return;

    let cancelled = false;

    const loadLayout = async () => {
      try {
        const fresh = await fetchFullLibraryLayout();
        if (!cancelled) setLibraryLayout(fresh);
      } catch (err) {
        // Roles without SHELF_READ will 403 here — expected, not worth surfacing.
      }
    };

    loadLayout();
    return () => { cancelled = true; };
  }, [isSignedIn, userRole]);

  // Derives a display name from the identifier used to log in
  // (username, phone, or email) until a dedicated profile-fetch
  // endpoint is wired to pull the member's real full name.
  const dynamicName = useMemo(() => {
    const handle = userEmail.includes('@') ? userEmail.split('@')[0] : userEmail;
    const cleaned = handle.replace(/[^a-zA-Z]/g, ' ').trim();
    if (!cleaned) return 'Member';
    return cleaned
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }, [userEmail]);

  const firstName = useMemo(() => {
    return dynamicName.split(' ')[0] || 'Member';
  }, [dynamicName]);

  const overdueLoans = useMemo(() => loans.filter((l) => l.isOverdue), [loans]);
  const activeLoansCount = useMemo(() => loans.filter((l) => !l.isOverdue).length, [loans]);

  const remainingPenaltiesCount = useMemo(() => {
    const unpaidPensCount = penalties.filter((p) => p.status === 'Unpaid').length;
    const overdueCount = loans.filter((l) => l.isOverdue).length;
    return unpaidPensCount + overdueCount;
  }, [penalties, loans]);

  const overdueFinesTotal = useMemo(() => {
    const unpaidPenaltiesTotal = penalties.filter((p) => p.status === 'Unpaid').reduce((sum, p) => sum + p.amount, 0);
    const overdueLoansTotal = loans.filter((l) => l.isOverdue).reduce((sum, l) => sum + Math.round(l.ratePerDay * Math.abs(l.daysRemaining)), 0);
    return unpaidPenaltiesTotal + overdueLoansTotal;
  }, [penalties, loans]);

  // Derived metrics for the profile page
  const profileStats = useMemo(() => {
    const totalBorrowed = loans.length + pickups.length + 9; // 9 represents past fully returned history
    const finesPaidCount = penalties.filter((p) => p.status === 'Paid').length + 3; // 3 represents historic payments
    
    // Sum savings across loans that are discounted
    const currentSavings = loans
      .filter((l) => l.isDiscountedLoan)
      .reduce((sum, l) => {
        const bk = books.find((b) => b.id === l.bookId);
        if (bk) {
          const discountDiff = getBookPrice(bk) * (bk.discountPercentage / 100);
          return sum + Math.round(discountDiff * 14);
        }
        return sum;
      }, 0);

    return {
      totalBorrowed,
      activeLoans: activeLoansCount,
      finesPaidCount,
      savingsAmount: currentSavings + 1150, // 1150 standard history savings
      overdueFinesTotal,
      remainingPenaltiesCount,
    };
  }, [loans, pickups, penalties, books, activeLoansCount, overdueFinesTotal, remainingPenaltiesCount]);

  // Check if there are any active overdue loans
  const hasOverdueLoans = useMemo(() => {
    return loans.some((l) => l.isOverdue);
  }, [loans]);

  // Automatic Expiration Checker for Pending Pickups (10% Penalty applied)
  useEffect(() => {
    const checkExpirations = () => {
      const now = Date.now();
      let expiredFound = false;
      const expiredPickups: PendingPickup[] = [];

      setPickups((prevPickups) => {
        const active: PendingPickup[] = [];
        prevPickups.forEach((p) => {
          if (now > new Date(p.expiresAt).getTime()) {
            expiredPickups.push(p);
            expiredFound = true;
          } else {
            active.push(p);
          }
        });
        return active;
      });

      if (expiredFound) {
        expiredPickups.forEach((pickup) => {
          const penaltyAmount = Math.round(pickup.amountPaid * 0.10);
          const refundAmount = Math.round(pickup.amountPaid * 0.90);

          const newPenalty: Penalty = {
            id: `pen-exp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            bookTitle: pickup.bookTitle,
            type: 'Pickup Reservation Expired',
            amount: penaltyAmount,
            accruedDays: 0,
            status: 'Paid',
            dateAdded: new Date().toISOString(),
          };

          setPenalties((prev) => [newPenalty, ...prev]);
          handleAddSystemLog(`[LMS System] Auto-Expired Pickup for "${pickup.bookTitle}". 10% penalty (KSh ${penaltyAmount}) withheld, 90% (KSh ${refundAmount}) refunded.`);
          showToast(`Notice: Pickup for "${pickup.bookTitle}" expired. 10% non-collection penalty applied.`, 'error');
        });
      }
    };

    const interval = setInterval(checkExpirations, 1000);
    return () => clearInterval(interval);
  }, [pickups]);

  const unpaidPenaltiesCount = useMemo(() => {
    // Both listed unpaid penalties and overdue loans count as unpaid penalties
    const unpaidPensCount = penalties.filter((p) => p.status === 'Unpaid').length;
    const overdueCount = loans.filter((l) => l.isOverdue).length;
    return unpaidPensCount + overdueCount;
  }, [penalties, loans]);

  // Handlers
  const handleSelectBook = (book: Book) => {
    setSelectedBook(book);
    setCurrentScreen('detail');
  };

  // Opens M-Pesa Modal with calculated properties
  const handleOpenMpesa = (payload: { amount: number; description: string; book: Book; durationText: string; isPhysical: boolean; days: number }) => {
    const book = payload.book;
    
    // Member Side Borrow Limits:
    const calebLoans = loans.filter(l => !l.memberName || (!l.memberName.startsWith("Walk-in") && !l.memberId?.startsWith("walkin")));
    const calebPickups = pickups; // Pickups are Caleb's
    
    // Rule 1: A user can borrow maximum of 3 books of same title at the same time.
    const activeSameTitle = calebLoans.filter(l => l.bookTitle.toLowerCase() === book.title.toLowerCase()).length + 
                            calebPickups.filter(p => p.bookTitle.toLowerCase() === book.title.toLowerCase()).length;
    if (activeSameTitle >= 3) {
      showToast(`You already have ${activeSameTitle} active borrows of "${book.title}". You can borrow a maximum of 3 copies of the same book at the same time.`, 'error');
      return;
    }
    
    // Rule 2: A user can only have maximum of 10 borrows at the same time.
    const totalActiveBorrows = calebLoans.length + calebPickups.length;
    if (totalActiveBorrows >= 10) {
      showToast(`You have ${totalActiveBorrows} active borrows. You cannot have more than 10 active borrows in total at the same time.`, 'error');
      return;
    }

    setMpesaState({
      isOpen: true,
      amount: payload.amount,
      description: payload.description,
      type: 'borrow',
      contextData: {
        book: payload.book,
        durationText: payload.durationText,
        isPhysical: payload.isPhysical,
        days: payload.days,
      },
    });
  };

  // Standard checkout complete callback on PIN confirmation
  const handleMpesaSuccess = async (txId: string) => {
    const { type, contextData, amount } = mpesaState;

    if (type === 'borrow') {
      const { book, isPhysical, days } = contextData;

      // Increment discount borrowed count and handle automatic deactivation
      if (book.discountPercentage > 0) {
        setBooks((prevBooks) =>
          prevBooks.map((b) => {
            if (b.id === book.id) {
              const prevCount = b.discountBorrowedCopiesCount || 0;
              const newCount = prevCount + 1;
              const maxCopies = b.discountAllocatedCopies || 1;
              const deactive = newCount >= maxCopies;
              if (deactive) {
                handleAddSystemLog(`[LMS System] Discount deactivation: All ${maxCopies} allocated promo copies of "${b.title}" have been borrowed. Pricing reverted to standard.`);
              }
              return {
                ...b,
                discountBorrowedCopiesCount: newCount,
                discountPercentage: deactive ? 0 : b.discountPercentage,
              };
            }
            return b;
          })
        );
      }

      if (isPhysical) {
        if (currentUserId == null) {
          showToast('You must be logged in to borrow a physical book.', 'error');
          return;
        }

        try {
          // Real pickup code from the backend. Stock is not decremented
          // yet — only when a Manager confirms collection at the desk.
          const backendPickup = await issuePickupCode(
            currentUserId,
            Number(book.id),
            days * 24,
            amount
          );

          const newPickup: PendingPickup = {
            id: String(backendPickup.id),
            bookId: book.id,
            bookTitle: book.title,
            author: book.author,
            coverColor: book.coverColor,
            coverImage: book.coverImage,
            designType: book.designType,
            pickupCode: backendPickup.code,
            expiresAt: backendPickup.expiresAt,
            amountPaid: backendPickup.amountPaid,
            memberName: dynamicName,
            memberId: String(currentUserId),
            paymentMethod: 'M-Pesa',
            selectedDurationDays: days,
          };

          setPickups((prev) => [newPickup, ...prev]);
          showToast(`Receipt: Physical pickup code ${backendPickup.code} generated. Collect inside 24h!`);
          setCurrentScreen('mybooks');
        } catch (err) {
          const message = err instanceof ApiError ? err.message : 'Failed to issue pickup code';
          showToast(message, 'error');
        }
      } else {
        // No backend endpoint exists yet for e-version access records —
        // this branch still simulates the loan locally until an
        // eversion_access API is built.
        const newLoan: Loan = {
          id: `loan-${Date.now()}`,
          bookId: book.id,
          bookTitle: book.title,
          author: book.author,
          coverColor: book.coverColor,
          coverImage: book.coverImage,
          designType: book.designType,
          borrowedDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
          daysRemaining: days,
          isOverdue: false,
          ratePerDay: book.discountPercentage > 0 ? getBookPrice(book) - (getBookPrice(book) * book.discountPercentage) / 100 : getBookPrice(book),
          isDiscountedLoan: book.discountPercentage > 0,
          originalDurationDays: days,
          isDigital: true,
        };

        setLoans((prev) => [newLoan, ...prev]);
        showToast(`Success: E-Book "${book.title}" is now active in library device!`);
        if (currentScreen !== 'reader') {
          setCurrentScreen('mybooks');
        }
      }
    } else if (type === 'extend') {
      const { loan, additionalDays } = contextData;

      setLoans((prev) =>
        prev.map((l) => {
          if (l.id === loan.id) {
            const currentDueDate = new Date(l.dueDate);
            const newDueDate = new Date(currentDueDate.getTime() + additionalDays * 24 * 3600 * 1000);
            
            const borrowedTime = new Date(l.borrowedDate).getTime();
            const elapsedDays = (Date.now() - borrowedTime) / (1000 * 24 * 3600);
            const isWithinDiscountWindow = elapsedDays <= 14;

            return {
              ...l,
              dueDate: newDueDate.toISOString(),
              daysRemaining: l.daysRemaining + additionalDays,
              hasExtendedDiscountLoan: (l.isDiscountedLoan && isWithinDiscountWindow) ? true : l.hasExtendedDiscountLoan,
              hasExtendedNormalLoan: (!l.isDiscountedLoan || !isWithinDiscountWindow) ? true : l.hasExtendedNormalLoan,
            };
          }
          return l;
        })
      );

      showToast(`Success: Loan extended by ${additionalDays} additional days!`);
      setCurrentScreen('mybooks');
    } else if (type === 'penalty') {
      const { penalty, loanId, isPayAllFines } = contextData;

      if (currentUserId == null) {
        showToast('You must be logged in to pay a penalty.', 'error');
      } else {
        try {
          // Real backend allocation — oldest unpaid penalty first.
          // "Pay all" and single-penalty payment both go through the
          // same call; the amount decides how much gets cleared.
          const amountToPay = isPayAllFines ? amount : penalty ? penalty.amount : amount;

          await payPenalties(currentUserId, amountToPay);

          // Refetch rather than guess the new state locally — the
          // backend's oldest-first allocation is the source of truth.
          const refreshed = await fetchMemberPenalties(currentUserId);
          setPenalties(refreshed);

          if (isPayAllFines) {
            showToast('Success: All outstanding penalties cleared! Privileges restored.');
            setCurrentScreen('browse');
          } else if (penalty) {
            showToast(`Success: Fine for "${penalty.bookTitle}" settled! Borrowing unlocked.`);
            setCurrentScreen('penalties');
          } else if (loanId) {
            showToast('Success: Overdue penalty paid! Status restored.');
            setCurrentScreen('mybooks');
          }
        } catch (err) {
          const message = err instanceof ApiError ? err.message : 'Failed to process payment';
          showToast(message, 'error');
        }
      }
    }

    setMpesaState((prev) => ({ ...prev, isOpen: false }));
  };

  // Cancel physical pickup with 10% penalty clawback
  const handleCancelPickup = (pickupId: string) => {
    const pickupObj = pickups.find((p) => p.id === pickupId);
    if (!pickupObj) return;

    const penaltyAmount = Math.round(pickupObj.amountPaid * 0.10);
    const refundAmount = Math.round(pickupObj.amountPaid * 0.90);

    // Remove from active pickups list
    setPickups((prev) => prev.filter((p) => p.id !== pickupId));

    // Append cancellation fee to penalty list as paid/completed fine
    const newPenalty: Penalty = {
      id: `pen-${Date.now()}`,
      bookTitle: pickupObj.bookTitle,
      type: 'Late Pickup Rejection',
      amount: penaltyAmount,
      accruedDays: 0,
      status: 'Paid',
      dateAdded: new Date().toISOString(),
    };

    setPenalties((prev) => [newPenalty, ...prev]);
    showToast(`Refund of KSh ${refundAmount.toLocaleString()} initiated to M-Pesa. 10% penalty charged.`, 'info');
  };

  // Direct active extend checkout trigger
  const handleExtendLoanTrigger = (loan: Loan, additionalDays: number, cost: number) => {
    setMpesaState({
      isOpen: true,
      amount: cost,
      description: `Extend loan [${loan.bookTitle}] by ${additionalDays} days`,
      type: 'extend',
      contextData: { loan, additionalDays },
    });
  };

  // Pay outstanding penalty fine trigger
  const handlePayPenaltyTrigger = (penalty: Penalty) => {
    setMpesaState({
      isOpen: true,
      amount: penalty.amount,
      description: `Settle fine for [${penalty.bookTitle}] (${penalty.type})`,
      type: 'penalty',
      contextData: { penalty },
    });
  };

  // Overdue loan direct penalty pay trigger
  const handlePayOverdueLoanPenaltyDirect = (loanId: string, amount: number) => {
    const loanObj = loans.find((l) => l.id === loanId);
    const title = loanObj ? loanObj.bookTitle : 'Overdue Book';
    setMpesaState({
      isOpen: true,
      amount,
      description: `Settle overdue penalty for [${title}]`,
      type: 'penalty',
      contextData: { loanId },
    });
  };

  // Pay all outstanding penalties trigger
  const handlePayAllFines = () => {
    if (overdueFinesTotal <= 0) {
      showToast('You have no outstanding penalties or overdue liabilities.', 'info');
      return;
    }
    setMpesaState({
      isOpen: true,
      amount: overdueFinesTotal,
      description: 'Settle ALL outstanding library fines & penalties',
      type: 'penalty',
      contextData: { isPayAllFines: true },
    });
  };

  const handleAddBook = (newBook: Book) => {
    setBooks((prev) => [newBook, ...prev]);
    showToast(`Success: Added "${newBook.title}" to catalog!`, 'success');
  };

  const handleUpdateBook = (updatedBook: Book) => {
    setBooks((prev) => prev.map((b) => b.id === updatedBook.id ? updatedBook : b));
    showToast(`Updated "${updatedBook.title}" configuration!`, 'success');
  };

  // Library Manager and Super Admin can each do this independently.
  // A DISCONTINUED book is filtered out of all member-facing views.
  const handleDeactivateBook = (bookId: string) => {
    const target = books.find((b) => b.id === bookId);
    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, status: 'DISCONTINUED' as const } : b))
    );
    handleAddSystemLog(
      `Book deactivated by ${userRole}: ${target?.title || bookId}`
    );
    showToast(`"${target?.title || 'Book'}" deactivated`, 'info');
  };

  const handleIssueBook = (pickupId: string) => {
    const pickupItem = pickups.find((p) => p.id === pickupId);
    if (!pickupItem) return;
    
    // Remove from pickups
    setPickups((prev) => prev.filter((p) => p.id !== pickupId));

    // Calculate dynamic rate for the book
    const bk = books.find((b) => b.id === pickupItem.bookId) || { id: pickupItem.bookId, genre: 'Fiction' } as Book;
    const basePrice = getBookPrice(bk);
    const isDiscounted = bk.discountPercentage > 0;
    const dynamicRate = isDiscounted ? basePrice - (basePrice * bk.discountPercentage) / 100 : basePrice;

    const durationDays = pickupItem.selectedDurationDays || 14;

    // Create active physical loan
    const newLoan: Loan = {
      id: `loan-${Date.now()}`,
      bookId: pickupItem.bookId,
      bookTitle: pickupItem.bookTitle,
      author: pickupItem.author,
      coverColor: pickupItem.coverColor,
      coverImage: pickupItem.coverImage,
      designType: pickupItem.designType,
      borrowedDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + durationDays * 24 * 3600 * 1000).toISOString(),
      daysRemaining: Math.ceil(durationDays),
      isOverdue: false,
      ratePerDay: dynamicRate,
      isDiscountedLoan: isDiscounted,
      originalDurationDays: Math.ceil(durationDays),
      memberName: pickupItem.memberName || 'Unknown Member',
      memberId: pickupItem.memberId || 'm-1',
      paymentMethod: pickupItem.paymentMethod || 'M-Pesa',
      amountPaid: pickupItem.amountPaid,
    };

    setLoans((prev) => [newLoan, ...prev]);
    handleAddSystemLog(`[Librarian] Issued copy of "${pickupItem.bookTitle}". Claim code matches.`);
    showToast(`Success: Issued physical copy of "${pickupItem.bookTitle}"!`, 'success');
  };

  const handleCheckInBook = (loanId: string) => {
    const loanObj = loans.find((l) => l.id === loanId);
    if (!loanObj) return;

    // Remove from active loans
    setLoans((prev) => prev.filter((l) => l.id !== loanId));
    handleAddSystemLog(`[Librarian] Processed returned check-in for "${loanObj.bookTitle}".`);
    showToast(`Success: Checked in copy of "${loanObj.bookTitle}"!`, 'success');
  };

  const handleSimulateOverdue = () => {
    if (loans.length === 0) {
      showToast('Error: No active loans in system to simulate overdue state.', 'error');
      return;
    }

    // Pick first loan and make it overdue
    setLoans((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      copy[0] = {
        ...copy[0],
        isOverdue: true,
        daysRemaining: -5, // overdue by 5 days
      };
      return copy;
    });

    const targetLoan = loans[0];
    const overduePenalty: Penalty = {
      id: `overdue-loan-${targetLoan.id}`,
      bookTitle: targetLoan.bookTitle,
      type: 'Overdue',
      amount: Math.round(targetLoan.ratePerDay * 5),
      accruedDays: 5,
      status: 'Unpaid',
      dateAdded: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    };

    setPenalties((prev) => {
      if (prev.some((p) => p.bookTitle === targetLoan.bookTitle && p.status === 'Unpaid')) return prev;
      return [overduePenalty, ...prev];
    });

    handleAddSystemLog(`[Super Admin] Simulating overdue penalty for "${targetLoan.bookTitle}".`);
    showToast(`Super Admin Mode: Set "${targetLoan.bookTitle}" to Overdue!`, 'info');
  };

  const handleSimulatePickupExpiration = () => {
    if (pickups.length === 0) {
      showToast('Error: No pending pickups in system to simulate expiration.', 'error');
      return;
    }

    // Set first pickup's expiresAt to a past date (e.g., 10 seconds ago)
    setPickups((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      copy[0] = {
        ...copy[0],
        expiresAt: new Date(Date.now() - 10 * 1000).toISOString(),
      };
      return copy;
    });

    handleAddSystemLog('[Super Admin] Manually forced pending pickup expiration simulation!');
  };

  // Screen routing engine
  const renderActiveScreen = () => {
    if (userRole !== 'Member') {
      return (
        <AdminView
          activeRole={userRole}
          onChangeActiveRole={setUserRole}
          onNavigate={navigate}
          darkMode={isDark}
          onToggleDarkMode={toggleTheme}
          members={members}
          onUpdateMembers={setMembers}
          onDeactivateBook={handleDeactivateBook}
          currentUserId={currentUserId}
          books={books}
          loans={loans}
          pickups={pickups}
          penalties={penalties}
          userDiscounts={userDiscounts}
          onUpdateUserDiscounts={setUserDiscounts}
          pricingConfig={pricingConfig}
          onUpdatePricing={setPricingConfig}
          onAddBook={handleAddBook}
          onUpdateBook={handleUpdateBook}
          onIssueBook={handleIssueBook}
          onCheckInBook={handleCheckInBook}
          onSimulateOverdue={handleSimulateOverdue}
          onSimulatePickupExpiration={handleSimulatePickupExpiration}
          onAddSystemLog={handleAddSystemLog}
          systemLogs={systemLogs}
          staffAccounts={staffAccounts}
          onUpdateStaffAccounts={setStaffAccounts}
          staffApplications={staffApplications}
          onUpdateStaffApplications={setStaffApplications}
          simulatedEmails={simulatedEmails}
          onUpdateSimulatedEmails={setSimulatedEmails}
          transactions={transactions}
          onUpdateTransactions={setTransactions}
          onUpdateBooks={setBooks}
          onUpdateLoans={setLoans}
          onUpdatePickups={setPickups}
          onUpdatePenalties={setPenalties}
          showToast={showToast}
          libraryLayout={libraryLayout}
          onUpdateLibraryLayout={setLibraryLayout}
          adminUsernames={adminUsernames}
          onUpdateAdminUsernames={setAdminUsernames}
        />
      );
    }

    switch (currentScreen) {
      case 'browse':
        return (
          <BrowseView
            books={books}
            onSelectBook={handleSelectBook}
            onOpenProfile={() => setCurrentScreen('profile')}
            onOpenPenalties={() => setCurrentScreen('penalties')}
            onViewAllPromos={() => setCurrentScreen('promos')}
            getBookPrice={getBookPrice}
          />
        );
      case 'detail':
        return selectedBook ? (
          <BookDetailView
            book={selectedBook}
            onBack={() => setCurrentScreen('browse')}
            onInitiatePayment={handleOpenMpesa}
            getBookPrice={getBookPrice}
            isSaved={savedBookIds.includes(selectedBook.id)}
            onToggleSave={handleToggleSave}
            onOpenReader={(book) => {
              setActiveReaderBook(book);
              setCurrentScreen('reader');
            }}
          />
        ) : (
          <BrowseView
            books={books}
            onSelectBook={handleSelectBook}
            onOpenProfile={() => setCurrentScreen('profile')}
            onOpenPenalties={() => setCurrentScreen('penalties')}
            onViewAllPromos={() => setCurrentScreen('promos')}
            getBookPrice={getBookPrice}
          />
        );
      case 'mybooks':
        return (
          <MyBooksView
            loans={loans}
            pickups={pickups}
            onCancelPickup={handleCancelPickup}
            onExtendLoan={handleExtendLoanTrigger}
            onPayPenalty={handlePayOverdueLoanPenaltyDirect}
            onReadEBook={(bookId) => {
              const bk = books.find((b) => b.id === bookId);
              if (bk) {
                setActiveReaderBook(bk);
                setCurrentScreen('reader');
              }
            }}
          />
        );
      case 'reader':
        return activeReaderBook ? (
          <EVersionReader
            book={activeReaderBook}
            isAlreadyPaid={loans.some(
              (l) => l.bookId === activeReaderBook.id && l.isDigital && !l.isOverdue
            )}
            userEmail={userEmail}
            onBack={() => {
              // Go back to where they came from
              if (loans.some((l) => l.bookId === activeReaderBook.id && l.isDigital)) {
                setCurrentScreen('mybooks');
              } else {
                setCurrentScreen('detail');
              }
            }}
            onInitiatePayment={handleOpenMpesa}
            getBookPrice={getBookPrice}
          />
        ) : (
          <BrowseView
            books={books}
            onSelectBook={handleSelectBook}
            onOpenProfile={() => setCurrentScreen('profile')}
            onOpenPenalties={() => setCurrentScreen('penalties')}
            onViewAllPromos={() => setCurrentScreen('promos')}
            getBookPrice={getBookPrice}
          />
        );
      case 'penalties':
        return (
          <PenaltiesView
            penalties={penalties}
            overdueLoans={overdueLoans}
            onPayPenalty={handlePayPenaltyTrigger}
            onPayOverdueLoan={handlePayOverdueLoanPenaltyDirect}
            onPayAllFines={handlePayAllFines}
            onBackToBrowse={() => setCurrentScreen('browse')}
          />
        );
      case 'profile':
        return (
          <ProfileView
            userEmail={userEmail}
            defaultPhone={defaultPhone}
            onUpdatePhone={setDefaultPhone}
            darkMode={isDark}
            onToggleDarkMode={toggleTheme}
            fullName={dynamicName}
            memberId={currentUserId != null ? String(currentUserId) : ''}
            stats={profileStats}
            onSignOut={() => {
              apiLogout();
              setCurrentUserId(null);
              setIsSignedIn(false);
              navigate('/member/login');
            }}
            onPayAllFines={handlePayAllFines}
            books={books}
            savedBookIds={savedBookIds}
            onSelectBook={(book) => {
              setSelectedBook(book);
              setCurrentScreen('detail');
            }}
            onSwitchToAdmin={() => {
              // Check if member email is associated with a staff account
              const matchedStaff = staffAccounts.find(
                (acc) => acc.email?.toLowerCase() === userEmail.toLowerCase() && acc.status === 'Active'
              );
              if (matchedStaff) {
                setIsSignedIn(true);
                setUserRole(matchedStaff.role);
                // Sync the acting username
                setAdminUsernames(prev => ({
                  ...prev,
                  [matchedStaff.role]: matchedStaff.username
                }));
                showToast(`Automatically signed in as ${matchedStaff.role} (@${matchedStaff.username})!`, 'success');
                // Navigate to their dashboard
                if (matchedStaff.role === 'Super Admin') navigate('/admin/dashboard');
                else if (matchedStaff.role === 'Finance Officer') navigate('/finance/dashboard');
                else if (matchedStaff.role === 'Library Manager') navigate('/manager/dashboard');
                else if (matchedStaff.role === 'Librarian') navigate('/librarian/dashboard');
              } else {
                setIsSignedIn(false);
                showToast('Email is not registered as staff. Redirecting to Staff Login...', 'info');
                navigate('/staff/login');
              }
            }}
          />
        );
      case 'promos':
        return (
          <PromosView
            books={books}
            onSelectBook={handleSelectBook}
            onBack={() => setCurrentScreen('browse')}
            getBookPrice={getBookPrice}
          />
        );
      default:
        return (
          <BrowseView
            books={books}
            onSelectBook={handleSelectBook}
            onOpenProfile={() => setCurrentScreen('profile')}
            onOpenPenalties={() => setCurrentScreen('penalties')}
            onViewAllPromos={() => setCurrentScreen('promos')}
            getBookPrice={getBookPrice}
          />
        );
    }
  };

  if (!isSignedIn) {
    if (currentPath === '/member/signup') {
      return (
        <PhoneFrame>
          <MemberSignup
            onNavigate={navigate}
            showToast={showToast}
          />
        </PhoneFrame>
      );
    }
    if (currentPath === '/staff/login') {
      return (
        <StaffLogin
          onNavigate={navigate}
          onSuccess={(un, role) => {
            const token = getToken();
            if (token) setCurrentUserId(decodeToken(token).userId);
            setIsSignedIn(true);
            setUserRole(role);
          }}
          showToast={showToast}
          staffAccounts={staffAccounts}
          staffApplications={staffApplications}
          onAddStaffApplication={(app) => {
            const newApp = {
              id: `app-${Date.now()}`,
              email: app.email,
              role: app.role,
              status: 'Pending',
              createdAt: new Date().toISOString()
            };
            setStaffApplications(prev => [newApp, ...prev]);
            handleAddSystemLog(`[System] New staff application received from ${app.email} for role ${app.role}`);
          }}
        />
      );
    }
    // Default to member login
    return (
      <PhoneFrame>
        <MemberLogin
          onNavigate={navigate}
          onSuccess={(email, role) => {
            const token = getToken();
            if (token) setCurrentUserId(decodeToken(token).userId);
            setIsSignedIn(true);
            setUserRole('Member');
            setUserEmail(email);
          }}
          showToast={showToast}
          defaultEmail={userEmail}
        />
      </PhoneFrame>
    );
  }

  if (userRole !== 'Member') {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-stone-800 flex flex-col font-sans select-none" id="soma-admin-desktop-view">
        {/* Background Ambience Decorations */}
        <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-[#EAE3D5] blur-3xl opacity-30 pointer-events-none z-0" />
        <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#C85A32]/5 blur-3xl opacity-40 pointer-events-none z-0" />

        {/* Desktop Toast popup overlay */}
        {toast && (
          <div className="fixed top-20 right-6 z-50 animate-fadeIn w-80 shadow-2xl">
            <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 ${
              toast.type === 'success' ? 'bg-emerald-600 border-emerald-500 text-white' :
              toast.type === 'error' ? 'bg-red-600 border-red-500 text-white' :
              'bg-zinc-900 border-zinc-800 text-zinc-100'
            }`}>
              <span className="text-sm">
                {toast.type === 'success' ? '✓' : 'ℹ'}
              </span>
              <p className="flex-1 leading-snug">{toast.message}</p>
            </div>
          </div>
        )}

        {/* Desktop Admin View Workspace Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 z-10 w-full max-w-[1600px] mx-auto flex flex-col">
          {renderActiveScreen()}
        </main>
      </div>
    );
  }

  return (
    <PhoneFrame>
      {/* Viewport App Header */}
      <div className="bg-[#FAF7F2] border-b border-[#EAE3D5]/80 px-5 py-3.5 flex flex-col gap-1.5 shrink-0 select-none z-30">
        {/* Top Row: Title & Icons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 
              className="font-serif font-black text-sm text-stone-900 tracking-tight select-none"
              id="app-header-title"
            >
              Soma LMS
            </h1>
          </div>

          {/* Notification and Profile icons on right */}
          <div className="flex items-center gap-2.5">
            <button 
              onClick={() => showToast("Tip: Tap 'Fines' to view outstanding late penalties.", "info")}
              className="p-1 text-stone-400 hover:text-stone-700 relative active:scale-95 transition-all"
              id="header-notif-btn"
            >
              <Bell className="w-4 h-4" />
              {unpaidPenaltiesCount > 0 && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white" />
              )}
            </button>

            <button
              onClick={() => setCurrentScreen('profile')}
              className={`w-7 h-7 rounded-full border flex items-center justify-center font-bold text-xs select-none hover:brightness-95 active:scale-95 transition-all uppercase ${
                currentScreen === 'profile'
                  ? 'border-[#C85A32] bg-[#C85A32] text-white shadow-sm'
                  : 'border-stone-200 bg-stone-100 text-stone-700'
              }`}
              id="header-profile-btn"
            >
              {firstName.charAt(0)}
            </button>
          </div>
        </div>

        {/* Bottom Row: Welcome first name */}
        <div className="text-left">
          <p className="text-xs font-serif font-black tracking-tight text-stone-600">
            Welcome back, {firstName}
          </p>
        </div>
      </div>

      {/* 2. Scrollable Toast Popup notifications overlay */}
      {toast && (
        <div className="absolute top-16 left-4 right-4 z-40 animate-fadeIn">
          <div className={`p-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 ${
            toast.type === 'success' ? 'bg-emerald-600 border-emerald-500 text-white' :
            toast.type === 'error' ? 'bg-red-600 border-red-500 text-white' :
            'bg-zinc-900 border-zinc-800 text-zinc-100'
          }`}>
            <span className="text-sm">
              {toast.type === 'success' ? '✓' : 'ℹ'}
            </span>
            <p className="flex-1 leading-snug">{toast.message}</p>
          </div>
        </div>
      )}

      {/* 3. Central Router Workspace View */}
      <div className="flex-1 overflow-hidden relative flex flex-col bg-[#FAF7F2]">
        {renderActiveScreen()}
      </div>

      {/* 4. Bottom Tab Navigation Bar */}
      <div className="bg-white border-t border-stone-100 px-3 py-1 flex justify-around items-center shrink-0 z-30 select-none">
        
        {/* TAB 1: BROWSE CATALOG */}
        <button
          onClick={() => setCurrentScreen('browse')}
          className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all ${
            currentScreen === 'browse' || currentScreen === 'detail'
              ? 'text-[#C85A32]'
              : 'text-stone-400 hover:text-stone-600'
          }`}
          style={{ minHeight: '44px', minWidth: '44px' }}
        >
          <BookOpen className="w-5 h-5 shrink-0" />
          <span className="text-[9px] font-black tracking-wide uppercase">Browse</span>
        </button>

        {/* TAB 2: MY BOOKS & PICKUPS */}
        <button
          onClick={() => setCurrentScreen('mybooks')}
          className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all relative ${
            currentScreen === 'mybooks'
              ? 'text-[#C85A32]'
              : 'text-stone-400 hover:text-stone-600'
          }`}
          style={{ minHeight: '44px', minWidth: '44px' }}
        >
          <Bookmark className="w-5 h-5 shrink-0" />
          <span className="text-[9px] font-black tracking-wide uppercase">Desk</span>
          
          {/* Active borrowing bubble badge indicator */}
          {(loans.length + pickups.length) > 0 && (
            <span className="absolute top-1 right-2.5 bg-[#C85A32] text-white text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center border border-white">
              {loans.length + pickups.length}
            </span>
          )}
        </button>

        {/* TAB 3: PENALTIES */}
        <button
          onClick={() => setCurrentScreen('penalties')}
          className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all relative ${
            currentScreen === 'penalties'
              ? 'text-red-600'
              : 'text-stone-400 hover:text-stone-600'
          }`}
          style={{ minHeight: '44px', minWidth: '44px' }}
        >
          <ShieldAlert className={`w-5 h-5 shrink-0 ${hasOverdueLoans || unpaidPenaltiesCount > 0 ? 'text-red-500' : ''}`} />
          <span className="text-[9px] font-black tracking-wide uppercase">Fines</span>
          
          {/* Flashing notification circle if unpaid liabilities exist */}
          {unpaidPenaltiesCount > 0 && (
            <span className="absolute top-1.5 right-3 bg-red-600 text-white text-[8px] font-black px-1 rounded-full border border-white">
              {unpaidPenaltiesCount}
            </span>
          )}
        </button>

        {/* TAB 4: MEMBER PROFILE */}
        <button
          onClick={() => setCurrentScreen('profile')}
          className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all ${
            currentScreen === 'profile'
              ? 'text-[#C85A32]'
              : 'text-stone-400 hover:text-stone-600'
          }`}
          style={{ minHeight: '44px', minWidth: '44px' }}
        >
          <User className="w-5 h-5 shrink-0" />
          <span className="text-[9px] font-black tracking-wide uppercase">Account</span>
        </button>
      </div>

      {/* 5. Simulated M-Pesa express API modal sheet overlay */}
      <MpesaModal
        isOpen={mpesaState.isOpen}
        amount={mpesaState.amount}
        description={mpesaState.description}
        onSuccess={handleMpesaSuccess}
        onClose={() => setMpesaState((prev) => ({ ...prev, isOpen: false }))}
      />
    </PhoneFrame>
  );
}
