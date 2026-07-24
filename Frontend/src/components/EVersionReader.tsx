/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, BookOpen, Clock, ShieldCheck, Lock, AlertCircle, Copy, Eye, EyeOff, FileText, Sparkles, HelpCircle } from 'lucide-react';
import { Book } from '../types';

interface EVersionReaderProps {
  book: Book;
  isAlreadyPaid: boolean;
  userEmail: string;
  onBack: () => void;
  onInitiatePayment: (payload: { amount: number; description: string; book: Book; durationText: string; isPhysical: boolean; days: number }) => void;
  getBookPrice: (book: Book) => number;
}

type DurationOption = '12h' | '1d' | '2d' | '3d' | '1w' | 'custom';

// Detailed book content with rich chapters and paragraphs to make the reading feel real
const BOOK_CHRONICLES: Record<string, { chapters: { title: string; paragraphs: string[] }[] }> = {
  'b1': {
    chapters: [
      {
        title: "Chapter I: The Sound of the Horn",
        paragraphs: [
          "In my younger and more vulnerable years my father gave me some advice that I’ve been turning over in my mind ever since. 'Whenever you feel like criticizing any one,' he told me, 'just remember that all the people in this world haven't had the advantages that you've had.'",
          "He didn't say any more, but we've always been unusually communicative in a reserved way, and I understood that he meant a great deal more than that. In consequence, I’m inclined to reserve all judgments, a habit that has opened up many curious natures to me and also made me the victim of not a few veteran bores.",
          "The abnormal mind is quick to detect and attach itself to this quality when it appears in a normal person, and so it came about that in college I was unjustly accused of being a politician, because I was privy to the secret griefs of wild, unknown men. Most of the confidences were unsought—frequently I have feigned sleep, preoccupation, or a hostile levity when I realized by some unmistakable sign that an intimate revelation was quivering on the horizon.",
          "And, after boasting this way of my tolerance, I come to the admission that it has a limit. Conduct may be founded on the hard rock or the wet marshes, but after a certain point I don’t care what it’s founded on. When I came back from the East last autumn I felt that I wanted the world to be in uniform and at a sort of moral attention forever; I wanted no more riotous excursions with privileged glimpses into the human heart.",
          "Only Gatsby, the man who gives his name to this book, was exempted from my reaction—Gatsby, who represented everything for which I have an unaffected scorn. If personality is an unbroken series of successful gestures, then there was something gorgeous about him, some heightened sensitivity to the promises of life, as if he were related to one of those intricate machines that register earthquakes ten thousand miles away."
        ]
      },
      {
        title: "Chapter II: The Valley of Ashes",
        paragraphs: [
          "About half way between West Egg and New York the motor road hastily joins the railroad and runs beside it for a quarter of a mile, so as to shrink away from a certain desolate area of land. This is a valley of ashes—a fantastic farm where ashes grow like wheat into ridges and hills and grotesque gardens; where ashes take the forms of houses and chimneys and rising smoke and, finally, with a transcendent effort, of men who move dimly and already crumbling through the powdery air.",
          "Occasionally a line of gray cars crawls along an invisible track, gives an obscene creak, and comes to rest, and immediately the ash-gray men swarm up with leaden spades and stir up an impenetrable cloud, which screens their obscure operations from your sight.",
          "But above the gray land and the spasms of bleak dust which drift endlessly over it, you perceive, after a moment, the eyes of Doctor T. J. Eckleburg. The eyes of Doctor T. J. Eckleburg are blue and gigantic—their retinas are one yard high. They look out of no face, but, instead, from a pair of enormous yellow spectacles which pass over a non-existent nose.",
          "Evidently some wild wag of an oculist set them there to fatten his practice in the borough of Queens, and then sank down himself into the eternal blindness, or forgot them and moved away. But his eyes, dimmed a little by many painless days under sun and rain, brood on over the solemn dumping ground."
        ]
      }
    ]
  },
  'b2': {
    chapters: [
      {
        title: "Chapter I: Our Picture of the Universe",
        paragraphs: [
          "A well-known scientist (some say it was Bertrand Russell) once gave a public lecture on astronomy. He described how the earth orbits around the sun and how the sun, in turn, orbits around the center of a vast collection of stars called our galaxy. At the end of the lecture, a little old lady at the back of the room stood up and said: 'What you have told us is rubbish. The world is really a flat plate supported on the back of a giant tortoise.'",
          "The scientist gave a superior smile before replying, 'What is the tortoise standing on?' 'You're very clever, young man, very clever,' said the old lady. 'But it's turtles all the way down!'",
          "Most people would find the picture of our universe as an infinite tower of turtles rather ridiculous, but why do we think we know better? What do we know about the universe, and how do we know it? Where did the universe come from, and where is it going? Did the universe have a beginning, and if so, what happened before then? What is the nature of time? Will it ever come to an end?",
          "Recent breakthroughs in physics, made possible in part by fantastic new technologies, suggest answers to some of these longstanding questions. Someday these answers may seem as obvious to us as the earth orbiting the sun—or perhaps as ridiculous as a tower of turtles. Only time (whatever that may be) will tell."
        ]
      },
      {
        title: "Chapter II: Space and Time",
        paragraphs: [
          "Our present ideas about the motion of bodies date back to Galileo and Newton. Before them, people believed Aristotle, who said that the natural state of a body was to be at rest and that it moved only if driven by a force or impulse. It followed that a heavy body should fall faster than a light one because it had a greater pull toward the earth.",
          "The Aristotelian tradition also held that one could work out all the laws that govern the universe by pure thought: it was not necessary to confirm them by observation. So no one until Galileo bothered to see whether bodies of different weights did in fact fall at different speeds.",
          "Galileo was an aggressive experimenter. It is said that he dropped weights from the Leaning Tower of Pisa to prove Aristotle wrong. While this story is likely apocryphal, Galileo did perform systematic measurements on balls rolling down inclined planes, finding that they accelerated at the same rate regardless of mass."
        ]
      }
    ]
  },
  'b3': {
    chapters: [
      {
        title: "Chapter I: An Animal of No Significance",
        paragraphs: [
          "About 13.5 billion years ago, matter, energy, time and space came into being in what is known as the Big Bang. The story of these fundamental features of our universe is called physics.",
          "About 300,000 years after their appearance, matter and energy started to coalesce into complex structures, called atoms, which then organized into molecules. The story of atoms, molecules and their interactions is called chemistry.",
          "About 3.8 billion years ago, on a planet called Earth, certain molecules coalesced into particularly large and intricate structures called organisms. The story of organisms is called biology.",
          "About 70,000 years ago, organisms belonging to the species Homo sapiens started to form even more elaborate structures called cultures. The subsequent development of these human cultures is called history. Three important revolutions shaped the course of history: the Cognitive Revolution kick-started history about 70,000 years ago. The Agricultural Revolution sped it up about 12,000 years ago. The Scientific Revolution, which got under way only 500 years ago, may well end history and start something completely different."
        ]
      }
    ]
  },
  'b20': {
    chapters: [
      {
        title: "Book I: Of Temper and Gratitude",
        paragraphs: [
          "From my grandfather Verus I learned good morals and the government of my temper. From the reputation and memory of my father, modesty and a manly character. From my mother, piety and beneficence, and abstinence, not only from evil deeds, but even from evil thoughts; and further, simplicity in my way of living, far removed from the habits of the rich.",
          "From my great-grandfather, not to have frequented public schools, and to have had good teachers at home, and to know that on such things a man should spend liberally.",
          "From my governor, to be neither of the green nor of the blue party at the games in the Circus, nor a partizan either of the parmularius or the scutarius at the gladiators' fights; from him too I learned endurance of labour, and to want little, and to work with my own hands, and not to meddle with other people's affairs, and not to be ready to listen to slander.",
          "From Diognetus, not to busy myself about trifling things, and not to give credit to what was said by writers on magic and wonder-workers about exorcisms and the driving away of demons and such things; and not to breed quails for fighting, nor to give myself up to such interest; and to endure freedom of speech."
        ]
      },
      {
        title: "Book II: On Daily Intent",
        paragraphs: [
          "Begin the morning by saying to thyself, I shall meet with the busybody, the ungrateful, arrogant, deceitful, envious, unsocial. All these things happen to them by reason of their ignorance of what is good and evil.",
          "But I who have seen the nature of the good that it is beautiful, and of the bad that it is ugly, and of him who does wrong, that it is akin to me, not only of the same blood or seed, but that it participates in the same intelligence and the same portion of the divinity, I can neither be injured by any of them, for no one can fix on me what is ugly, nor can I be angry with my kinsman, nor hate him."
        ]
      }
    ]
  }
};

export default function EVersionReader({
  book,
  isAlreadyPaid,
  userEmail,
  onBack,
  onInitiatePayment,
  getBookPrice,
}: EVersionReaderProps) {
  const [activeChapter, setActiveChapter] = useState(0);
  const [isBlurred, setIsBlurred] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>('1d');
  const [customDays, setCustomDays] = useState<number>(5);
  const [securityToast, setSecurityToast] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Dynamic calculations
  const bookBaseRate = getBookPrice(book);
  const isDiscounted = book.discountPercentage > 0;
  const discountedRate = isDiscounted
    ? bookBaseRate - (bookBaseRate * book.discountPercentage) / 100
    : bookBaseRate;

  const durationLabels: Record<DurationOption, string> = {
    '12h': '12 Hours',
    '1d': '1 Day',
    '2d': '2 Days',
    '3d': '3 Days',
    '1w': '1 Week',
    'custom': 'Custom',
  };

  const { totalDays, totalCost, durationText } = useMemo(() => {
    let days = 1;
    let text = '1 Day';

    switch (selectedDuration) {
      case '12h':
        days = 0.5;
        text = '12 Hours';
        break;
      case '1d':
        days = 1;
        text = '1 Day';
        break;
      case '2d':
        days = 2;
        text = '2 Days';
        break;
      case '3d':
        days = 3;
        text = '3 Days';
        break;
      case '1w':
        days = 7;
        text = '1 Week';
        break;
      case 'custom':
        const safeDays = Math.max(1, customDays || 1);
        days = safeDays;
        text = `${safeDays} Days (Custom)`;
        break;
    }

    const chargeDays = days === 0.5 ? 1 : days;
    let cost = 0;
    if (isDiscounted) {
      if (chargeDays <= 14) {
        cost = Math.round(discountedRate * chargeDays);
      } else {
        const discountedCost = discountedRate * 14;
        const extraDays = chargeDays - 14;
        const standardCost = bookBaseRate * extraDays;
        cost = Math.round(discountedCost + standardCost);
      }
    } else {
      cost = Math.round(bookBaseRate * chargeDays);
    }

    return {
      totalDays: days,
      totalCost: cost,
      durationText: text,
    };
  }, [isDiscounted, discountedRate, bookBaseRate, selectedDuration, customDays]);

  // Load Book content or generate beautiful mock content
  const bookContent = useMemo(() => {
    if (BOOK_CHRONICLES[book.id]) {
      return BOOK_CHRONICLES[book.id];
    }
    // Generic high-quality mock e-book content
    return {
      chapters: [
        {
          title: "Chapter I: The Dawn of Wisdom",
          paragraphs: [
            `Welcome to the complete digital publication of "${book.title}". This literary work represents years of rigorous scholarship, creative inspiration, and precise drafting by the esteemed author, ${book.author}.`,
            "Literature serves as a mirror to our shared human experience, offering windows into distant worlds, profound philosophies, and scientific frontiers. As you embark on this reading journey, we invite you to immerse yourself in the prose, letting the arguments unfold chapter by chapter.",
            "In this introductory section, the author establishes the foundational principles that govern the rest of the work. Every theme introduced here acts as a seed, designed to germinate through consecutive pages and develop into a sophisticated analytical framework.",
            "Our relationship with books has transformed dramatically in the digital era, yet the core essence of reading remains unchanged: it is an intimate conversation between the mind of the author and the imagination of the reader, untethered by time or geography.",
            "We hope this digital presentation enhances your cognitive engagement, offering distraction-free viewing, clear editorial contrast, and a secure environment that honors the copyright of intellectual creators."
          ]
        },
        {
          title: "Chapter II: The Analytical Synthesis",
          paragraphs: [
            "Moving beyond initial assertions, we must confront the central paradox of this discipline. How does one reconcile theoretical purity with the chaotic variability of real-world application? This chapter explores the historical attempts to resolve this tension.",
            "From early classical theories to contemporary post-modern critiques, scholars have wrestled with the boundaries of definition. The author provides a comparative table and details several case studies highlighting success criteria.",
            "Ultimately, the synthesis suggests that absolute rigid formulas must yield to adaptive, localized frameworks. This insight prepares us for the structural breakthroughs explored in subsequent sections of this treatise."
          ]
        }
      ]
    };
  }, [book]);

  // Custom Security Warning Toaster
  const triggerSecurityWarning = (message: string) => {
    setSecurityToast(message);
    const audio = new Audio(); // optional fallback, but visually displaying alert is best
    if (navigator.vibrate) navigator.vibrate(100);
  };

  useEffect(() => {
    if (securityToast) {
      const timer = setTimeout(() => {
        setSecurityToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [securityToast]);

  // Anti-Piracy Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // Prevent Copy (Ctrl+C / Cmd+C)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        triggerSecurityWarning("Security Alert: Copying text is strictly disabled to prevent piracy.");
        return false;
      }

      // Prevent Print (Ctrl+P / Cmd+P)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        triggerSecurityWarning("Security Alert: Printing pages is blocked under Digital Rights Management.");
        return false;
      }

      // Prevent Save Page (Ctrl+S / Cmd+S)
      if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        triggerSecurityWarning("Security Alert: Local saving of e-book files is prohibited.");
        return false;
      }

      // Prevent Select All (Ctrl+A / Cmd+A)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        triggerSecurityWarning("Security Alert: Mass text selection is disabled.");
        return false;
      }

      // Prevent DevTools Shortcuts
      if (
        e.key === 'F12' || 
        (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'i') ||
        (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'c') ||
        (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'i')
      ) {
        e.preventDefault();
        triggerSecurityWarning("Security Block: Developer tools are restricted inside the secure reader.");
        return false;
      }
    };

    const handleFocus = () => {
      setIsBlurred(false);
    };

    const handleBlur = () => {
      // Blur the container immediately when focus shifts out (e.g. screenshot tool, print preview, or other tab)
      setIsBlurred(true);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsBlurred(true);
      } else {
        setIsBlurred(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleCheckoutSubmit = () => {
    const desc = `Reader Unlock: [${book.title}] (${durationText})`;
    onInitiatePayment({
      amount: totalCost,
      description: desc,
      book,
      durationText,
      isPhysical: false, // E-Book is always digital
      days: totalDays,
    });
  };

  // Extract paragraphs for preview vs complete reading
  const activeChapterData = bookContent.chapters[activeChapter] || bookContent.chapters[0];
  const renderedParagraphs = useMemo(() => {
    if (isAlreadyPaid) {
      return activeChapterData.paragraphs;
    }
    // Limit to just first 2 paragraphs for free preview
    return activeChapterData.paragraphs.slice(0, 2);
  }, [isAlreadyPaid, activeChapterData]);

  // Clean member username for dynamic watermark watermark
  const userNameIdentifier = useMemo(() => {
    if (!userEmail) return 'MEMBER-GUEST';
    return userEmail.split('@')[0].toUpperCase();
  }, [userEmail]);

  return (
    <div 
      className="flex-1 flex flex-col h-full bg-[#FAF7F2] relative select-none overflow-hidden print:hidden"
      ref={containerRef}
      onContextMenu={(e) => {
        e.preventDefault();
        triggerSecurityWarning("Security Notification: Right-click context menu disabled on secure text.");
      }}
      onCopy={(e) => {
        e.preventDefault();
        triggerSecurityWarning("Security Alert: Copy block active.");
      }}
      onDragStart={(e) => {
        e.preventDefault();
      }}
    >
      {/* 1. SECURE WATERMARK CONTAINER (Pointer-events-none, faint background overlay) */}
      <div className="absolute inset-0 pointer-events-none z-10 grid grid-cols-2 gap-y-24 gap-x-12 opacity-[0.02] rotate-12 scale-110 select-none">
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} className="text-[11px] font-mono font-black tracking-widest text-stone-900 whitespace-nowrap uppercase select-none">
            {userNameIdentifier} • COPYING PROHIBITED • SECURE READER
          </div>
        ))}
      </div>

      {/* 2. READER HEADER */}
      <div className="bg-white/80 backdrop-blur-md border-b border-[#EAE3D5] px-4 py-3 shrink-0 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 transition-colors active:scale-95"
            title="Return to Details"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div>
            <h2 className="text-xs font-serif font-extrabold text-stone-900 truncate max-w-[180px]">
              {book.title}
            </h2>
            <p className="text-[9px] text-stone-400 font-sans truncate">
              {book.author} • Secure E-Version
            </p>
          </div>
        </div>

        {/* Paid Status Indicator Badge */}
        <div className="flex items-center gap-1">
          {isAlreadyPaid ? (
            <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1 animate-pulse">
              <ShieldCheck className="w-2.5 h-2.5" />
              <span>Full Access</span>
            </span>
          ) : (
            <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
              <Lock className="w-2.5 h-2.5" />
              <span>Preview Mode</span>
            </span>
          )}
        </div>
      </div>

      {/* 3. MULTI-CHAPTER NAVIGATION SELECTOR (Only if book has multiple chapters and user paid) */}
      {isAlreadyPaid && bookContent.chapters.length > 1 && (
        <div className="bg-stone-50/55 border-b border-[#EAE3D5]/80 px-4 py-1.5 shrink-0 flex gap-2 overflow-x-auto scrollbar-none z-20">
          {bookContent.chapters.map((ch, idx) => (
            <button
              key={idx}
              onClick={() => setActiveChapter(idx)}
              className={`text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap transition-all ${
                activeChapter === idx
                  ? 'bg-stone-800 text-amber-400'
                  : 'bg-white border border-[#EAE3D5] text-stone-600 hover:text-stone-800'
              }`}
            >
              {ch.title.split(':')[0]}
            </button>
          ))}
        </div>
      )}

      {/* 4. MAIN SCROLLABLE E-BOOK BODY */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 relative font-serif z-10">
        
        {/* Active Focus Lost Blur Overlay */}
        {isBlurred && (
          <div className="absolute inset-0 bg-[#FAF7F2]/90 backdrop-blur-xl z-40 flex flex-col items-center justify-center p-6 text-center select-none">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <AlertCircle className="w-6 h-6 animate-bounce" />
            </div>
            <h4 className="text-xs font-serif font-extrabold text-stone-800">🔒 Content Hidden for Security</h4>
            <p className="text-[10px] text-stone-500 mt-1 max-w-xs leading-normal">
              Digital Rights Management (DRM) is active. Please click or tap back inside this browser tab to resume reading.
            </p>
          </div>
        )}

        {/* Chapter Title Header */}
        <div className="text-center space-y-1.5 pt-2 pb-4 border-b border-stone-200/40">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#C85A32] font-extrabold">
            {activeChapterData.title.split(':')[0]}
          </span>
          <h3 className="text-sm font-serif font-black text-stone-900 leading-snug">
            {activeChapterData.title.includes(':') ? activeChapterData.title.split(':')[1].trim() : activeChapterData.title}
          </h3>
        </div>

        {/* Chapter Paragraphs */}
        <div className="space-y-4 max-w-xl mx-auto text-left pb-16">
          {renderedParagraphs.map((para, i) => (
            <p 
              key={i} 
              className="text-xs text-stone-800 leading-relaxed indent-4 font-serif text-justify"
              style={{ wordBreak: 'break-word' }}
            >
              {para}
            </p>
          ))}

          {/* 5. PAY-WALL BLOCKER (Shown if not paid) */}
          {!isAlreadyPaid && (
            <div className="relative pt-24 mt-2 mb-4">
              {/* Fade out backdrop mask */}
              <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/90 to-transparent pointer-events-none" />

              {/* Secure Blocking Card Container */}
              <div className="bg-white border-2 border-dashed border-[#EAE3D5] rounded-3xl p-5 shadow-xl relative z-30 space-y-4 max-w-md mx-auto text-center animate-fadeIn">
                <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                  <Lock className="w-4.5 h-4.5" />
                </div>

                <div className="space-y-1.5">
                  <h4 className="font-serif font-black text-xs text-stone-800">
                    🔒 Premium Digital E-Book Locked
                  </h4>
                  <p className="text-[10px] text-stone-500 leading-relaxed font-sans max-w-sm mx-auto">
                    You have finished the free sample paragraphs. To continue scrolling and read the entire book, select your desired reading period below and unlock full digital access instantly.
                  </p>
                </div>

                {/* Period Selector Area */}
                <div className="border-t border-b border-stone-100 py-3.5 space-y-3 text-left">
                  <label className="block text-[9px] font-black text-stone-400 uppercase tracking-wider">
                    Select Digital Access Duration
                  </label>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(durationLabels) as DurationOption[]).map((opt) => {
                      const isSelected = selectedDuration === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedDuration(opt)}
                          className={`py-1.5 rounded-lg text-[9px] font-extrabold border transition-all text-center truncate ${
                            isSelected
                              ? 'bg-[#C85A32] border-[#C85A32] text-white shadow-sm'
                              : 'bg-stone-50 border-[#EAE3D5] text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {durationLabels[opt]}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Days Input field */}
                  {selectedDuration === 'custom' && (
                    <div className="bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3 space-y-1.5">
                      <span className="text-[8px] font-bold text-stone-400 uppercase tracking-wider block">Access Duration in Days</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={customDays}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 1;
                            setCustomDays(Math.min(90, Math.max(1, val)));
                          }}
                          className="w-16 px-2 py-1 bg-white border border-[#EAE3D5] rounded-md font-mono font-bold text-xs text-stone-800 focus:outline-none focus:border-[#C85A32]"
                        />
                        <span className="text-[10px] text-stone-500">Days (Flexible duration)</span>
                      </div>
                    </div>
                  )}

                  {/* Rate description & total cost */}
                  <div className="bg-[#FAF7F2] p-2.5 rounded-xl border border-[#EAE3D5]/75 flex justify-between items-center text-xs">
                    <div>
                      <span className="text-[8px] text-stone-400 font-bold block uppercase leading-none">TOTAL AMOUNT</span>
                      <span className="text-[10px] text-stone-500 font-sans mt-0.5 block leading-none">
                        {isDiscounted ? (
                          <span>KSh {discountedRate.toFixed(0)}/day (Discounted)</span>
                        ) : (
                          <span>KSh {bookBaseRate}/day Standard</span>
                        )}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-black text-[#C85A32]">
                      KSh {totalCost.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Secure checkout trigger */}
                <button
                  onClick={handleCheckoutSubmit}
                  className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-sans font-extrabold py-2.5 px-4 rounded-xl text-[10px] shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 uppercase tracking-wider"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Unlock Book • Pay KSh {totalCost.toLocaleString()}</span>
                </button>
              </div>
            </div>
          )}

          {/* Secure Reader Notice Footer */}
          {isAlreadyPaid && (
            <div className="bg-emerald-50/55 border border-emerald-100 rounded-xl p-3.5 flex items-start gap-2.5 max-w-md mx-auto text-left mt-8 font-sans">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-extrabold text-emerald-800 block">Digital Rights Management (DRM) Secured</span>
                <p className="text-[9px] text-stone-500 leading-normal mt-0.5">
                  You have active digital permission for this e-book. Printing, copying, and sharing are disabled. Personal watermark: <strong>{userEmail}</strong>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 6. SECURITY TOAST WARNING FLOATER */}
      {securityToast && (
        <div className="absolute top-16 left-4 right-4 bg-red-950/95 border border-red-800 text-red-200 p-3 rounded-xl shadow-2xl flex items-center gap-2 z-50 text-[10px] font-sans leading-tight animate-fadeIn">
          <AlertCircle className="w-4.5 h-4.5 text-red-500 shrink-0" />
          <div>
            <span className="font-bold text-white block uppercase tracking-wider text-[8px] mb-0.5">DRM Violation Blocked</span>
            <span>{securityToast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
