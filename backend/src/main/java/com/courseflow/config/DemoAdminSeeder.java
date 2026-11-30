package com.courseflow.config;

import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Safely seeds a demo ADMIN account when app.seed.demo-data=true.
 * Idempotent: skips if the admin email already exists.
 */
@Component
@ConditionalOnProperty(name = "app.seed.demo-data", havingValue = "true")
public class DemoAdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-email:admin@courseflow.demo}")
    private String adminEmail;

    @Value("${app.seed.admin-password:DemoAdmin123!}")
    private String adminPassword;

    public DemoAdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String normalized = adminEmail.trim().toLowerCase();
        if (!userRepository.existsByEmailIgnoreCase(normalized)) {
            User admin = new User(
                    "Platform Admin",
                    normalized,
                    passwordEncoder.encode(adminPassword),
                    Role.ADMIN
            );
            userRepository.save(admin);
        }
    }
}
