package com.emC.config;

import com.emC.security.JwtFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers("/error").permitAll()

                        // ---- GENRES ----
                        .requestMatchers(HttpMethod.GET, "/api/genres/**").hasAuthority("GENRE_READ")
                        .requestMatchers("/api/genres/**").hasAuthority("GENRE_MANAGE")

                        // ---- BOOKS ----
                        .requestMatchers(HttpMethod.GET, "/api/books/**").hasAuthority("BOOK_READ")
                        .requestMatchers(HttpMethod.POST, "/api/books").hasAuthority("BOOK_CREATE")
                        .requestMatchers(HttpMethod.PUT, "/api/books/*/confirm").hasAuthority("BOOK_CONFIRM")
                        .requestMatchers(HttpMethod.PUT, "/api/books/*/price").hasAuthority("BOOK_PRICE")
                        .requestMatchers(HttpMethod.PUT, "/api/books/*/deactivate").hasAuthority("BOOK_DEACTIVATE")
                        .requestMatchers(HttpMethod.PUT, "/api/books/*/copies").hasAuthority("BOOK_CREATE")
                        .requestMatchers(HttpMethod.PUT, "/api/books/**").hasAuthority("BOOK_UPDATE")
                        .requestMatchers(HttpMethod.DELETE, "/api/books/**").hasAuthority("BOOK_DELETE")

                        // ---- BORROWS ----
                        .requestMatchers(HttpMethod.GET, "/api/borrows/**").hasAuthority("BORROW_READ")
                        .requestMatchers(HttpMethod.POST, "/api/borrows").hasAuthority("BORROW_CREATE")
                        .requestMatchers(HttpMethod.PUT, "/api/borrows/*/return").hasAuthority("BORROW_RETURN")
                        .requestMatchers(HttpMethod.PUT, "/api/borrows/*/extend").hasAuthority("BORROW_EXTEND")
                        .requestMatchers("/api/borrows/**").hasAuthority("BORROW_READ")
                        .requestMatchers("/api/reports/**").hasAuthority("REPORTS_VIEW")

                        // ---- PICKUPS ----
                        .requestMatchers(HttpMethod.GET, "/api/pickups/**").hasAuthority("PICKUP_READ")
                        .requestMatchers(HttpMethod.POST, "/api/pickups").hasAuthority("PICKUP_ISSUE")
                        .requestMatchers(HttpMethod.PUT, "/api/pickups/*/confirm").hasAuthority("PICKUP_CONFIRM")
                        .requestMatchers(HttpMethod.PUT, "/api/pickups/code/*/confirm").hasAuthority("PICKUP_CONFIRM")
                        .requestMatchers(HttpMethod.PUT, "/api/pickups/*/cancel").hasAuthority("PICKUP_CANCEL")
                        .requestMatchers("/api/pickups/**").hasAuthority("PICKUP_READ")

                        // ---- PAYMENTS ----
                        .requestMatchers(HttpMethod.GET, "/api/payments/**").hasAuthority("PAYMENT_READ")
                        .requestMatchers(HttpMethod.POST, "/api/payments/refund").hasAuthority("PAYMENT_REFUND")
                        .requestMatchers(HttpMethod.POST, "/api/payments/**").hasAuthority("PAYMENT_CREATE")

                        // ---- PENALTIES ----
                        .requestMatchers(HttpMethod.GET, "/api/penalties/**").hasAuthority("PENALTY_READ")
                        .requestMatchers(HttpMethod.POST, "/api/penalties/pay").hasAuthority("PENALTY_PAY")
                        .requestMatchers(HttpMethod.PUT, "/api/penalties/*/settle").hasAuthority("PENALTY_SETTLE")
                        .requestMatchers(HttpMethod.POST, "/api/penalties/**").hasAuthority("PENALTY_CREATE")

                        // ---- DAMAGES ----
                        .requestMatchers(HttpMethod.GET, "/api/damages/**").hasAuthority("DAMAGE_READ")
                        .requestMatchers(HttpMethod.POST, "/api/damages").hasAuthority("DAMAGE_FLAG")
                        .requestMatchers("/api/damages/**").hasAuthority("DAMAGE_MANAGE")

                        // ---- DISCOUNTS ----
                        .requestMatchers(HttpMethod.GET, "/api/discounts/**").hasAuthority("DISCOUNT_READ")
                        .requestMatchers("/api/discounts/**").hasAuthority("DISCOUNT_CREATE")

                        // ---- SAVED BOOKS ----
                        .requestMatchers("/api/saved-books/**").hasAuthority("SAVED_BOOK_MANAGE")

                        // ---- SHELF ----
                        .requestMatchers(HttpMethod.GET, "/api/shelf/**").hasAuthority("SHELF_READ")
                        .requestMatchers("/api/shelf/**").hasAuthority("SHELF_MANAGE")

                        // ---- SETTINGS ----
                        .requestMatchers(HttpMethod.GET, "/api/settings/**").hasAuthority("SETTINGS_READ")
                        .requestMatchers("/api/settings/**").hasAuthority("SETTINGS_MANAGE")

                        // ---- REPORTS ----
                        .requestMatchers("/api/reports/**").hasAuthority("REPORTS_VIEW")

                        // ---- MEMBERS / STAFF ----
                        .requestMatchers(HttpMethod.GET, "/api/auth/members/**").hasAuthority("MEMBER_READ")
                        .requestMatchers("/api/auth/staff").hasAuthority("STAFF_MANAGE")
                        .requestMatchers("/api/auth/suspend/**").hasAuthority("MEMBER_MANAGE")
                        .requestMatchers("/api/auth/deactivate/**").hasAuthority("MEMBER_MANAGE")
                        .requestMatchers("/api/auth/delete/**").hasAuthority("MEMBER_MANAGE")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}