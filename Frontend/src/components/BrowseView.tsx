/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Search, SlidersHorizontal, BookOpen, Star, Tag, ChevronRight, ArrowRight } from 'lucide-react';
import { Book, Genre } from '../types';
import BookCover from './BookCover';

interface BrowseViewProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onOpenProfile: () => void;
  onOpenPenalties: () => void;
  onViewAllPromos: () => void;
  getBookPrice: (book: Book) => number;
}

export default function BrowseView({
  books,
  onSelectBook,
  onOpenProfile,
  onOpenPenalties,
  onViewAllPromos,
  getBookPrice,
}: BrowseViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<Genre>('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'price-low' | 'price-high' | 'title'>('title');

  // Live timer tick for countdown displays and instant promo expiration updates
  const [tick, setTick] = useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Dynamic promo book display limit based on screen size (3 for mobile, up to 6 for desktop)
  const [promoLimit, setPromoLimit] = useState(3);
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setPromoLimit(6);
      } else if (window.innerWidth >= 768) {
        setPromoLimit(4);
      } else {
        setPromoLimit(3);
      }
    };
    handleResize(); // run on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDiscountActive = (b: Book) => {
    if (b.discountPercentage <= 0) return false;
    if (!b.discountExpiresAt) return true; // Standard discount with no limit
    return new Date(b.discountExpiresAt).getTime() > Date.now();
  };

  const formatRemainingTime = (isoString?: string) => {
    if (!isoString) return '';
    const diff = new Date(isoString).getTime() - Date.now();
    if (diff <= 0) return 'Expired';
    const secs = Math.floor(diff / 1000);
    const days = Math.floor(secs / 86400);
    const hours = Math.floor((secs % 86400) / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const remainingSecs = secs % 60;
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m ${remainingSecs}s`;
  };

  // Exact 15 genres required + 'All'
  const GENRES: Genre[] = [
    'All',
    'Fiction',
    'Science',
    'History',
    'Law',
    'Medicine',
    'Biography',
    'Technology',
    'Religion',
    'Politics',
    'Philosophy',
    'Poetry',
    'Drama',
    'Travel',
    'Children',
    'Art',
  ];

  // Filter & Search Logic
  const filteredBooks = useMemo(() => {
    return books
      .filter((book) => {
        // Book Visibility Rule — Price Gate:
        // Filter out books with null, zero, undefined, or placeholder (72) prices, or status PENDING
        const price = book.price;
        if (price === null || price === undefined || price === 0 || price === 72 || book.status === 'PENDING' || book.status === 'DISCONTINUED') {
          return false;
        }
        const matchesGenre = selectedGenre === 'All' || book.genre === selectedGenre;
        const matchesSearch =
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.genre.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesGenre && matchesSearch;
      })
      .sort((a, b) => {
        // Calculate dynamic discounted price for sorting based on dynamic rate
        const getEffectivePrice = (bk: Book) => {
          const rate = getBookPrice(bk);
          return isDiscountActive(bk)
            ? rate - (rate * bk.discountPercentage) / 100
            : rate;
        };

        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'price-low') return getEffectivePrice(a) - getEffectivePrice(b);
        if (sortBy === 'price-high') return getEffectivePrice(b) - getEffectivePrice(a);
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        return 0;
      });
  }, [books, searchQuery, selectedGenre, sortBy, getBookPrice, tick]);

  // Find all active discounted books dynamically (excluding unpriced/placeholder books)
  const discountedThree = useMemo(() => {
    const discounted = books.filter((b) => {
      const price = b.price;
      if (price === null || price === undefined || price === 0 || price === 72 || b.status === 'PENDING') {
        return false;
      }
      return isDiscountActive(b);
    });
    return discounted.slice(0, promoLimit);
  }, [books, tick, promoLimit]);

  const booksPerPage = 40;
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedGenre, sortBy]);

  const totalPages = Math.ceil(filteredBooks.length / booksPerPage);
  
  const paginatedBooks = useMemo(() => {
    const start = (currentPage - 1) * booksPerPage;
    return filteredBooks.slice(start, start + booksPerPage);
  }, [filteredBooks, currentPage, booksPerPage]);

  const getPageNumbers = (current: number, total: number) => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    
    const pages: (number | string)[] = [];
    pages.push(1);
    
    if (current > 3) {
      pages.push('...');
    }
    
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    if (current < total - 2) {
      pages.push('...');
    }
    
    pages.push(total);
    return pages;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2]">
      {/* Scrollable feed */}
      <div 
        className="flex-1 overflow-y-auto px-4 pb-6 space-y-6 scrollbar-none [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        
        {/* Horizontal Discounted Books Carousel (Three thumbnails scrolled to the right) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-emerald-600 fill-emerald-100" />
              <h3 className="font-serif font-black text-sm text-stone-900 tracking-tight">
                On Discounts
              </h3>
            </div>
            <button
              onClick={onViewAllPromos}
              className="text-xs font-black text-[#C85A32] hover:text-[#B34E29] flex items-center gap-0.5 transition-colors"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none snap-x">
            {discountedThree.map((promoBook) => {
              const bookBaseRate = getBookPrice(promoBook);
              const discountedPrice = bookBaseRate - (bookBaseRate * promoBook.discountPercentage) / 100;

              return (
                <div
                  key={promoBook.id}
                  onClick={() => onSelectBook(promoBook)}
                  className="flex-shrink-0 w-[145px] bg-white border border-[#EAE3D5] rounded-2xl overflow-hidden cursor-pointer shadow-xs hover:border-[#C85A32]/40 transition-all flex flex-col justify-between snap-start group"
                >
                  <div className="relative aspect-[3/4.2] w-full overflow-hidden">
                    <BookCover
                      title={promoBook.title}
                      author={promoBook.author}
                      genre=""
                      coverColor={promoBook.coverColor}
                      designType={promoBook.designType}
                      size="full"
                      coverImage={promoBook.coverImage}
                    />
                    <div className="absolute top-1.5 right-1.5 bg-emerald-600 text-white text-[8px] font-black px-1 py-0.2 rounded shadow">
                      -{promoBook.discountPercentage}%
                    </div>
                  </div>

                  <div className="p-2.5 pt-2 space-y-0.5 text-left">
                    <h4 className="text-[11px] font-bold text-stone-800 leading-tight truncate group-hover:text-[#C85A32] transition-colors">
                      {promoBook.title}
                    </h4>
                    <p className="text-[9px] text-stone-500 italic truncate">
                      {promoBook.author}
                    </p>
                    <div className="pt-1 flex items-baseline gap-1">
                      <span className="text-[8px] line-through text-stone-400">
                        KSh {bookBaseRate}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-600 font-mono">
                        KSh {discountedPrice.toFixed(0)}
                      </span>
                    </div>
                    {promoBook.discountExpiresAt && (
                      <div className="text-[8px] font-bold text-[#C85A32] font-mono mt-0.5">
                        Expires in: {formatRemainingTime(promoBook.discountExpiresAt)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Simulated interactive last item button */}
            <div
              onClick={onViewAllPromos}
              className="flex-shrink-0 w-[120px] aspect-[1/1.3] bg-[#F3ECE0]/40 border border-dashed border-[#C85A32]/40 rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2 text-[#C85A32] hover:bg-[#C85A32]/5 cursor-pointer transition-all snap-start"
            >
              <div className="w-8 h-8 rounded-full bg-[#C85A32]/10 flex items-center justify-center">
                <ArrowRight className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider leading-tight">
                View All<br />Promos
              </span>
            </div>
          </div>
        </div>

        {/* Search & Tool belt */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="Search title, author, or genre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white text-xs text-stone-800 border border-[#EAE3D5] rounded-full pl-10 pr-4 py-2.5 shadow-sm focus:outline-none focus:border-[#C85A32] focus:ring-1 focus:ring-[#C85A32] transition-all"
              />
            </div>

            {/* Filter Toggle Button */}
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`p-2.5 rounded-full border shadow-sm transition-all flex items-center justify-center relative shrink-0 ${
                isFilterOpen || selectedGenre !== 'All'
                  ? 'bg-[#C85A32] border-[#C85A32] text-white'
                  : 'bg-white border-[#EAE3D5] text-[#5C4D43] hover:bg-[#FAF7F2]'
              }`}
              title="Filter by Genre"
            >
              <SlidersHorizontal className="w-4.5 h-4.5" />
              {selectedGenre !== 'All' && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white font-extrabold text-[8px] rounded-full flex items-center justify-center shadow">
                  1
                </span>
              )}
            </button>
          </div>

          {/* Quick-pill genres when panel is closed */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {['All', 'Fiction', 'Science', 'Technology', 'Philosophy'].map((genre) => {
              const isSel = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre as Genre)}
                  className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition-all duration-200 shrink-0 ${
                    isSel
                      ? 'bg-[#2C2520] text-white border-[#2C2520] shadow-sm'
                      : 'bg-white text-stone-600 border-[#EAE3D5] hover:border-[#C85A32]/30'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
            <button
              onClick={() => setIsFilterOpen(true)}
              className="px-2.5 py-1.5 rounded-full border border-dashed border-[#C85A32]/40 text-[#C85A32] text-[11px] font-semibold flex items-center gap-0.5 shrink-0 hover:bg-[#C85A32]/5"
            >
              <span>+ More</span>
            </button>
          </div>
        </div>

        {/* Sliding Panel: Detailed Genre / Sort Overlay */}
        {isFilterOpen && (
          <div className="bg-white border border-[#EAE3D5] rounded-3xl p-4 shadow-xl space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <span className="font-serif font-bold text-xs text-stone-800 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-[#C85A32]" />
                Browse by Genre
              </span>
              <button
                onClick={() => setIsFilterOpen(false)}
                className="text-[11px] font-bold text-stone-400 hover:text-stone-600"
              >
                Close
              </button>
            </div>

            {/* Genre Grid list */}
            <div className="grid grid-cols-3 gap-1.5">
              {GENRES.map((g) => {
                const isSelected = selectedGenre === g;
                return (
                  <button
                    key={g}
                    onClick={() => {
                      setSelectedGenre(g);
                      setIsFilterOpen(false);
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold text-center truncate border transition-all ${
                      isSelected
                        ? 'bg-[#C85A32] border-[#C85A32] text-white shadow-sm'
                        : 'bg-[#FAF7F2] border-[#EAE3D5] text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>

            {/* Sort Options */}
            <div className="border-t border-stone-100 pt-3 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">Sort Catalog</span>
              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: 'price-low', label: 'KSh Low to High' },
                  { id: 'price-high', label: 'KSh High to Low' },
                  { id: 'title', label: 'Alphabetical' },
                ].map((sort) => (
                  <button
                    key={sort.id}
                    onClick={() => setSortBy(sort.id as any)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold shrink-0 transition-all ${
                      sortBy === sort.id
                        ? 'bg-neutral-800 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {sort.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Primary Library Header / Title */}
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif font-extrabold text-base text-stone-900 tracking-tight flex items-center gap-1.5">
                <BookOpen className="w-5 h-5 text-[#C85A32]" />
                <span>{selectedGenre === 'All' ? 'All Books' : `${selectedGenre} Catalog`}</span>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`p-1 rounded-md transition-all ${
                    isFilterOpen ? 'bg-[#C85A32]/20 text-[#C85A32]' : 'text-stone-400 hover:text-[#C85A32] hover:bg-[#C85A32]/10'
                  }`}
                  title="Filter and Sort"
                  id="library-catalog-filter-trigger"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
              </h2>
              <p className="text-[10px] text-stone-500 mt-0.5">
                Showing {filteredBooks.length} of {books.length} curated publications
              </p>
            </div>
          </div>

          {/* Book Cards Grid layout */}
          {filteredBooks.length === 0 ? (
            <div className="bg-white border border-[#EAE3D5] rounded-3xl p-10 text-center flex flex-col items-center gap-3 mt-4">
              <div className="w-12 h-12 rounded-full bg-stone-50 flex items-center justify-center text-stone-400">
                <Search className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-stone-800">No books found</h4>
                <p className="text-xs text-stone-400 mt-1 max-w-xs">
                  We couldn't find anything matching "{searchQuery}" in genre {selectedGenre}. Let's clear filters.
                </p>
              </div>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedGenre('All');
                }}
                className="bg-[#C85A32] text-white text-xs font-bold px-4 py-2 rounded-full shadow-md active:scale-98 transition-all"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-4">
                {paginatedBooks.map((book) => {
                  const hasDiscount = isDiscountActive(book);
                  const bookBasePrice = getBookPrice(book);
                  const discountedPrice = bookBasePrice - (bookBasePrice * book.discountPercentage) / 100;

                  return (
                    <div
                      key={book.id}
                      onClick={() => onSelectBook(book)}
                      className="bg-white border border-[#EAE3D5] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#C85A32]/40 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group"
                      id={`book-card-${book.id}`}
                    >
                      {/* Portrait Book Cover at top */}
                      <div className="relative aspect-[3/4.2] w-full overflow-hidden">
                        <BookCover
                          title={book.title}
                          author={book.author}
                          genre={book.genre}
                          coverColor={book.coverColor}
                          designType={book.designType}
                          size="full"
                          coverImage={book.coverImage}
                        />

                        {/* Discount Badge */}
                        {hasDiscount && (
                          <div className="absolute top-1.5 right-1.5 bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md shadow-md">
                            -{book.discountPercentage}%
                          </div>
                        )}
                      </div>

                      {/* Book Details */}
                      <div className="p-3 pt-2 space-y-1">
                        <div className="text-[10px] tracking-wider text-[#C85A32] font-extrabold uppercase truncate">
                          {book.genre}
                        </div>
                        <h4 className="text-xs font-bold text-stone-800 font-sans leading-tight line-clamp-1 group-hover:text-[#C85A32] transition-colors">
                          {book.title}
                        </h4>
                        <p className="text-[10px] text-stone-500 italic truncate">
                          by {book.author}
                        </p>

                        {/* Pricing Section - original vs discounted */}
                        <div className="pt-1 flex items-baseline gap-1.5 flex-wrap">
                          {hasDiscount ? (
                            <>
                              <span className="text-[10px] line-through text-stone-400 font-semibold">
                                KSh {bookBasePrice}
                              </span>
                              <span className="text-xs font-extrabold text-emerald-600 font-mono">
                                KSh {discountedPrice.toFixed(0)}
                                <span className="text-[8px] font-sans font-medium text-stone-400">/day</span>
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-extrabold text-stone-800 font-mono">
                              KSh {bookBasePrice}
                              <span className="text-[8px] font-sans font-medium text-stone-400">/day</span>
                            </span>
                          )}
                        </div>

                        {hasDiscount && book.discountExpiresAt && (
                          <div className="text-[8.5px] font-bold text-[#C85A32] font-mono mt-1">
                            Expires in: {formatRemainingTime(book.discountExpiresAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Elegant Pagination controls */}
              {totalPages > 0 && (
                <div className="mt-8 flex items-center justify-start gap-2 border-t border-[#EAE3D5] pt-5 select-none text-left">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-xl border border-[#EAE3D5] bg-white text-[11px] font-bold text-stone-600 hover:border-[#C85A32]/40 disabled:opacity-50 disabled:hover:border-[#EAE3D5] disabled:cursor-not-allowed transition-all"
                  >
                    Prev
                  </button>
                  
                  <span className="text-[11px] font-mono font-bold text-stone-500 px-1">
                    Page {currentPage}
                  </span>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-xl border border-[#EAE3D5] bg-white text-[11px] font-bold text-stone-600 hover:border-[#C85A32]/40 disabled:opacity-50 disabled:hover:border-[#EAE3D5] disabled:cursor-not-allowed transition-all"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
}
