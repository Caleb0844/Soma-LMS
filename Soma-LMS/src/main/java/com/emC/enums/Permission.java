package com.emC.enums;

public enum Permission {

    // Books
    BOOK_READ,
    BOOK_CREATE,
    BOOK_UPDATE,
    BOOK_CONFIRM,
    BOOK_PRICE,
    BOOK_DEACTIVATE,
    BOOK_DELETE,

    // Genres
    GENRE_READ,
    GENRE_MANAGE,

    // Borrows
    BORROW_READ,
    BORROW_CREATE,
    BORROW_RETURN,
    BORROW_EXTEND,

    // Pickups
    PICKUP_READ,
    PICKUP_ISSUE,
    PICKUP_CONFIRM,
    PICKUP_CANCEL,

    // Payments
    PAYMENT_READ,
    PAYMENT_CREATE,
    PAYMENT_REFUND,

    // Penalties
    PENALTY_READ,
    PENALTY_CREATE,
    PENALTY_PAY,        // member pays own
    PENALTY_SETTLE,     // manager settles at desk

    // Damage
    DAMAGE_READ,
    DAMAGE_FLAG,
    DAMAGE_MANAGE,

    // Discounts
    DISCOUNT_READ,
    DISCOUNT_CREATE,

    // Saved books
    SAVED_BOOK_MANAGE,

    // Shelf
    SHELF_READ,
    SHELF_MANAGE,

    // Members / users
    MEMBER_READ,
    MEMBER_MANAGE,      // suspend/deactivate/delete
    STAFF_MANAGE,       // super admin creates staff

    // Settings & reports
    SETTINGS_READ,
    SETTINGS_MANAGE,
    REPORTS_VIEW,
    AUDIT_VIEW
}