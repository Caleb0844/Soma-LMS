package com.emC.dto;

import com.emC.enums.Roles;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Phone number is required")
    private String phoneNumber;

    private String nationalId;
    private String address;
    private String username;
    private String email;

    @NotBlank(message = "Password is required")
    private String password;

    private Roles role;
}