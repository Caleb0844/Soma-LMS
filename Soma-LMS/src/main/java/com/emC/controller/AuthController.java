package com.emC.controller;

import com.emC.dto.AuthResponse;
import com.emC.dto.LoginRequest;
import com.emC.dto.RegisterRequest;
import com.emC.model.User;
import com.emC.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserService userService;

    // MEMBER SELF REGISTRATION
    // POST /api/auth/register
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(userService.registerMember(request));
    }

    // LOGIN — both members and staff
    // POST /api/auth/login
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(userService.login(request));
    }

    // LOOK UP MEMBER BY PHONE — walk-in desk flow
    // GET /api/auth/members/by-phone/{phone}
    @GetMapping("/members/by-phone/{phone}")
    public ResponseEntity<User> findMemberByPhone(@PathVariable String phone) {
        User user = userService.findMemberByPhone(phone)
                .orElseThrow(() -> new RuntimeException("No member found with this phone number"));
        return ResponseEntity.ok(user);
    }

    // GET ALL MEMBERS — admin only
    // GET /api/auth/members
    @GetMapping("/members")
    public ResponseEntity<List<User>> getAllMembers() {
        return ResponseEntity.ok(userService.getAllMembers());
    }

    // SUSPEND A MEMBER — super admin only
    // PUT /api/auth/suspend/{id}
    @PutMapping("/suspend/{id}")
    public ResponseEntity<User> suspendMember(@PathVariable Long id) {
        return ResponseEntity.ok(userService.suspendMember(id));
    }

    // DEACTIVATE STAFF — super admin only
    // PUT /api/auth/deactivate/{id}
    @PutMapping("/deactivate/{id}")
    public ResponseEntity<User> deactivateStaff(@PathVariable Long id) {
        return ResponseEntity.ok(userService.deactivateStaff(id));
    }

    // DELETE USER — super admin only
    // DELETE /api/auth/delete/{id}
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<String> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok("User deleted successfully");
    }

    // CREATE STAFF ACCOUNT — super admin only
    // POST /api/auth/staff?createdBy=1
    @PostMapping("/staff")
    public ResponseEntity<User> createStaffAccount(
            @Valid @RequestBody RegisterRequest request,
            @RequestParam Long createdBy) {
        return ResponseEntity.ok(userService.createStaffAccount(request, createdBy));
    }
    

    // GET ALL STAFF — super admin only
    // GET /api/auth/staff
    @GetMapping("/staff")
    public ResponseEntity<List<User>> getAllStaff() {
        return ResponseEntity.ok(userService.getAllStaff());
    }
}