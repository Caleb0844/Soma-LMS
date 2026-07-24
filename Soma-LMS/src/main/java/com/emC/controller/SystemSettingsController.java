package com.emC.controller;

import com.emC.model.SystemSettings;
import com.emC.service.SystemSettingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SystemSettingsController {

    private final SystemSettingsService settingsService;

    // GET /api/settings
    @GetMapping
    public ResponseEntity<SystemSettings> getSettings() {
        return ResponseEntity.ok(settingsService.getSettings());
    }

    // UPDATE STANDARD RATE — finance officer
    // PUT /api/settings/standard-rate?rate=35&updatedBy=2
    @PutMapping("/standard-rate")
    public ResponseEntity<SystemSettings> updateStandardRate(
            @RequestParam Double rate,
            @RequestParam(required = false) Long updatedBy) {
        return ResponseEntity.ok(
                settingsService.updateStandardRate(rate, updatedBy));
    }
}