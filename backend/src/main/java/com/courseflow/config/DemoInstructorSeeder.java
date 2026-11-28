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
 * Safely creates a demo instructor account when explicitly enabled via app.seed.demo-instructor=true.
 * Public registration never allows creating instructor accounts.
 */
@Component
@ConditionalOnProperty(name = "app.seed.demo-instructor", havingValue = "true")
public class DemoInstructorSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.instructor-email:instructor@courseflow.demo}")
    private String instructorEmail;

    @Value("${app.seed.instructor-password:DemoInstructor123!}")
    private String instructorPassword;

    public DemoInstructorSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String normalized = instructorEmail.trim().toLowerCase();
        if (!userRepository.existsByEmailIgnoreCase(normalized)) {
            User instructor = new User(
                    "Alex Morgan",
                    normalized,
                    passwordEncoder.encode(instructorPassword),
                    Role.INSTRUCTOR
            );
            userRepository.save(instructor);
        }
    }
}
