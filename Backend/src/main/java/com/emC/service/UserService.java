package com.emC.service;

import com.emC.dto.AuthResponse;
import com.emC.dto.LoginRequest;
import com.emC.dto.RegisterRequest;
import com.emC.enums.Roles;
import com.emC.enums.UserStatus;
import com.emC.model.User;
import com.emC.repository.UserRepository;
import com.emC.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import com.emC.enums.Permission;
import com.emC.enums.RolePermissions;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    // REGISTER — member self registration
    public AuthResponse registerMember(RegisterRequest request) {

        if (userRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new RuntimeException("Phone number already registered");
        }

        if (request.getUsername() != null &&
                userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already taken");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .nationalId(request.getNationalId())
                .address(request.getAddress())
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Roles.MEMBER)
                .status(UserStatus.ACTIVE)
                .build();

        User saved = userRepository.save(user);

        String token = jwtUtil.generateToken(
                saved.getUsername() != null ?
                        saved.getUsername() : saved.getPhoneNumber(),
                saved.getRole().name(),
                saved.getId()
        );

        return new AuthResponse(
                token,
                saved.getUsername(),
                saved.getRole(),
                saved.getId()
        );
    }

    // CREATE STAFF — super admin creates staff accounts
    public User createStaff(RegisterRequest request, User createdBy) {

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already taken");
        }

        User staff = User.builder()
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .nationalId(request.getNationalId())
                .address(request.getAddress())
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .status(UserStatus.ACTIVE)
                .createdBy(createdBy)
                .build();

        return userRepository.save(staff);
    }

    // CREATE STAFF ACCOUNT — wraps createStaff, looking up the creator user first
    public User createStaffAccount(RegisterRequest request, Long createdByUserId) {
        User createdBy = userRepository.findById(createdByUserId)
                .orElseThrow(() -> new RuntimeException("Creating staff user not found"));
        return createStaff(request, createdBy);
    }

    // LOGIN — works for both members and staff
    public AuthResponse login(LoginRequest request) {

        // Members self-register with just a phone number and may also
        // set a username or email, so login accepts any of the three.
        User user = userRepository.findByUsername(request.getUsername())
                .or(() -> userRepository.findByPhoneNumber(request.getUsername()))
                .or(() -> userRepository.findByEmail(request.getUsername()))
                .orElseThrow(() ->
                        new RuntimeException("Invalid username or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }

        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new RuntimeException("Account suspended. Contact administrator.");
        }

        if (user.getStatus() == UserStatus.DEACTIVATED) {
            throw new RuntimeException("Account deactivated. Contact administrator.");
        }

        java.util.List<String> permissions = RolePermissions.forRole(user.getRole())
                .stream().map(Enum::name).toList();

        String token = jwtUtil.generateToken(
                user.getUsername() != null ?
                        user.getUsername() : user.getPhoneNumber(),
                user.getRole().name(),
                user.getId(),
                permissions
        );

        return new AuthResponse(
                token,
                user.getUsername(),
                user.getRole(),
                user.getId()
        );
    }

    // GET ALL MEMBERS
    public List<User> getAllMembers() {
        return userRepository.findByRole(Roles.MEMBER);
    }

    // GET ALL STAFF
// GET ALL STAFF — every non-member role
    public List<User> getAllStaff() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() != Roles.MEMBER)
                .toList();
    }
    // GET USER BY ID
    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    // SUSPEND MEMBER
    public User suspendMember(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setStatus(UserStatus.SUSPENDED);
        return userRepository.save(user);
    }

    // DEACTIVATE STAFF
    public User deactivateStaff(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setStatus(UserStatus.DEACTIVATED);
        return userRepository.save(user);
    }

    // WALK-IN LOOKUP — find an existing member by phone before
    // registering a new one, so repeat walk-in clients reuse their
    // original account instead of getting duplicates.
    public Optional<User> findMemberByPhone(String phoneNumber) {
        return userRepository.findByPhoneNumber(phoneNumber)
                .filter(u -> u.getRole() == Roles.MEMBER);
    }

    // DELETE USER
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
}