package com.courseflow.service;

import com.courseflow.dto.RegisterRequest;
import com.courseflow.dto.UserResponse;
import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.exception.ConflictException;
import com.courseflow.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InstructorService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public InstructorService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listInstructors() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.INSTRUCTOR)
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    @Transactional
    public UserResponse createInstructor(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        User instructor = new User(
                request.getName().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.getPassword()),
                Role.INSTRUCTOR
        );
        instructor = userRepository.save(instructor);
        return UserResponse.from(instructor);
    }
}
