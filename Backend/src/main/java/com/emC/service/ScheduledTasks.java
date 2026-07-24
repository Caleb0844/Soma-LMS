package com.emC.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ScheduledTasks {

    private final BorrowRecordService borrowRecordService;
    private final PickupCodeService pickupCodeService;
    private final DiscountService discountService;
    private final PenaltyService penaltyService;

    // Every 15 minutes — flips ACTIVE borrows past their due date to OVERDUE.
    @Scheduled(fixedRate = 15 * 60 * 1000)
    public void markOverdueBorrows() {
        try {
            borrowRecordService.markOverdueBorrows();
            log.info("Scheduled sweep: overdue borrows checked");
        } catch (Exception e) {
            log.error("Overdue sweep failed: {}", e.getMessage());
        }
    }

    // Every 15 minutes — expires pickup codes past 24h, refunds 90%.
    @Scheduled(fixedRate = 15 * 60 * 1000)
    public void expirePendingPickups() {
        try {
            int count = pickupCodeService.expirePendingCodes();
            if (count > 0) log.info("Scheduled sweep: {} pickup code(s) expired", count);
        } catch (Exception e) {
            log.error("Pickup expiry sweep failed: {}", e.getMessage());
        }
    }

    // Every hour — retires discounts past their end date or copy limit.
    @Scheduled(fixedRate = 60 * 60 * 1000)
    public void sweepDiscounts() {
        try {
            int count = discountService.sweepInactive();
            if (count > 0) log.info("Scheduled sweep: {} discount(s) retired", count);
        } catch (Exception e) {
            log.error("Discount sweep failed: {}", e.getMessage());
        }
    }

    // Once a day — suspends/unsuspends members based on the 14-day
    // grace window. Runs after the sweeps above so a borrow that just
    // went overdue is reflected before suspension is recalculated.
    @Scheduled(cron = "0 0 1 * * *")   // 1:00 AM daily
    public void refreshSuspensions() {
        try {
            penaltyService.refreshAllSuspensions();
            log.info("Scheduled sweep: member suspensions refreshed");
        } catch (Exception e) {
            log.error("Suspension refresh failed: {}", e.getMessage());
        }
    }
}