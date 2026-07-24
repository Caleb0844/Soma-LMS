/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Tag } from 'lucide-react';
import { Book } from '../types';
import BookCover from './BookCover';

interface PromosViewProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onBack: () => void;
  getBookPrice: (book: Book) => number;
}

export default function PromosView({ books, onSelectBook, onBack }: PromosViewProps) {
  const discountedBooks = books.filter((b) => b.discountPercentage > 0 && b.status !== 'DISCONTINUED' && b.status !== 'PENDING');

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2] overflow-y-auto px-4 pb-6 space-y-5">
      {/* Detail Header / Nav back */}
      <div className="flex items-center gap-2 mt-3">
        <button
          onClick={onBack}
          className="p-2 bg-white border border-[#EAE3D5] rounded-full text-stone-700 active:scale-95 transition-all"
          id="promos-back-button"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Discounts Catalog</span>
      </div>

      <div className="text-left">
        <h2 className="font-serif font-extrabold text-base text-stone-900 tracking-tight flex items-center gap-1.5" id="promos-title">
          <Tag className="w-5 h-5 text-emerald-600 fill-emerald-100" />
          Discounted Books
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {discountedBooks.map((book) => {
          return (
            <div
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="bg-white border border-[#EAE3D5] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#C85A32]/40 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group"
              id={`promo-book-${book.id}`}
            >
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
                <div className="absolute top-1.5 right-1.5 bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md shadow">
                  -{book.discountPercentage}%
                </div>
              </div>

              <div className="p-3 pt-2 space-y-2 flex-1 flex flex-col justify-between text-left">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-stone-800 font-sans leading-tight line-clamp-2 min-h-[2rem]">
                    {book.title}
                  </h4>
                  <div className="text-[9px] text-emerald-700 font-extrabold bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 inline-block">
                    Fixed 14-Day Loan
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectBook(book);
                  }}
                  className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white text-[10px] font-black py-2 rounded-xl text-center uppercase tracking-wider transition-all"
                  id={`promo-borrow-btn-${book.id}`}
                >
                  Borrow
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
