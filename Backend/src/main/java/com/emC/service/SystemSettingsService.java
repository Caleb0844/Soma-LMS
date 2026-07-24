package com.emC.service;

import com.emC.model.SystemSettings;
import com.emC.model.User;
import com.emC.repository.SystemSettingsRepository;
import com.emC.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SystemSettingsService {

    private final SystemSettingsRepository settingsRepository;
    private final UserRepository userRepository;

    private static final Long SETTINGS_ID = 1L;
    private static final double DEFAULT_STANDARD_RATE = 30.0;

    /**
     * Always returns the single settings row, creating it with a
     * sensible default on first access. Nothing else needs to know
     * whether it existed yet.
     */
    @Transactional
    public SystemSettings getSettings() {
        return settingsRepository.findById(SETTINGS_ID)
                .orElseGet(() -> settingsRepository.save(
                        SystemSettings.builder()
                                .id(SETTINGS_ID)
                                .standardBorrowingRate(DEFAULT_STANDARD_RATE)
                                .build()));
    }

    public Double getStandardRate() {
        return getSettings().getStandardBorrowingRate();
    }

    @Transactional
    public SystemSettings updateStandardRate(Double rate, Long updatedByUserId) {
        if (rate == null || rate < 0) {
            throw new RuntimeException("Standard rate must be zero or greater");
        }
        SystemSettings settings = getSettings();
        settings.setStandardBorrowingRate(rate);
        if (updatedByUserId != null) {
            User staff = userRepository.findById(updatedByUserId).orElse(null);
            settings.setUpdatedBy(staff);
        }
        return settingsRepository.save(settings);
    }
}