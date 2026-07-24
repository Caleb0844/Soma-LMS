package com.emC.enums;

import java.util.EnumSet;
import java.util.Set;

public class RolePermissions {

    public static Set<Permission> forRole(Roles role) {
        return switch (role) {

            case MEMBER -> EnumSet.of(
                    Permission.BOOK_READ,
                    Permission.GENRE_READ,
                    Permission.BORROW_READ,
                    Permission.BORROW_CREATE,
                    Permission.BORROW_EXTEND,
                    Permission.PICKUP_READ,
                    Permission.PICKUP_ISSUE,
                    Permission.PICKUP_CANCEL,
                    Permission.PAYMENT_READ,
                    Permission.PAYMENT_CREATE,
                    Permission.PENALTY_READ,
                    Permission.PENALTY_PAY,
                    Permission.DISCOUNT_READ,
                    Permission.SAVED_BOOK_MANAGE
            );

            case LIBRARIAN -> EnumSet.of(
                    Permission.BOOK_READ,
                    Permission.BOOK_CREATE,
                    Permission.BOOK_UPDATE,
                    Permission.GENRE_READ,
                    Permission.SHELF_READ,
                    Permission.SHELF_MANAGE,
                    Permission.BORROW_READ
            );

            case LIBRARY_MANAGER -> EnumSet.of(
                    Permission.BOOK_READ,
                    Permission.BOOK_CONFIRM,
                    Permission.BOOK_DEACTIVATE,
                    Permission.GENRE_READ,
                    Permission.BORROW_READ,
                    Permission.BORROW_CREATE,
                    Permission.BORROW_RETURN,
                    Permission.PICKUP_READ,
                    Permission.PICKUP_CONFIRM,
                    Permission.PAYMENT_READ,
                    Permission.PAYMENT_CREATE,
                    Permission.PENALTY_READ,
                    Permission.PENALTY_SETTLE,
                    Permission.DAMAGE_READ,
                    Permission.DAMAGE_FLAG,
                    Permission.MEMBER_READ,
                    Permission.REPORTS_VIEW
            );

            case FINANCE_OFFICER -> EnumSet.of(
                    Permission.BOOK_READ,
                    Permission.BOOK_PRICE,
                    Permission.GENRE_READ,
                    Permission.PAYMENT_READ,
                    Permission.PAYMENT_REFUND,
                    Permission.PENALTY_READ,
                    Permission.DAMAGE_READ,
                    Permission.DAMAGE_MANAGE,
                    Permission.DISCOUNT_READ,
                    Permission.DISCOUNT_CREATE,
                    Permission.SETTINGS_READ,
                    Permission.SETTINGS_MANAGE,
                    Permission.REPORTS_VIEW
            );

            case SUPER_ADMIN -> EnumSet.of(
                    Permission.BOOK_READ,
                    Permission.BOOK_DEACTIVATE,
                    Permission.BOOK_DELETE,
                    Permission.GENRE_READ,
                    Permission.GENRE_MANAGE,
                    Permission.BORROW_READ,
                    Permission.PICKUP_READ,
                    Permission.PAYMENT_READ,
                    Permission.PENALTY_READ,
                    Permission.DAMAGE_READ,
                    Permission.DISCOUNT_READ,
                    Permission.SHELF_READ,
                    Permission.MEMBER_READ,
                    Permission.MEMBER_MANAGE,
                    Permission.STAFF_MANAGE,
                    Permission.SETTINGS_READ,
                    Permission.REPORTS_VIEW,
                    Permission.AUDIT_VIEW
            );
        };
    }
}