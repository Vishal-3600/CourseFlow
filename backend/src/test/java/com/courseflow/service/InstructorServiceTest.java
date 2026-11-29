package com.courseflow.service;

import com.courseflow.dto.RegisterRequest;
import com.courseflow.dto.UserResponse;
import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.exception.ConflictException;
import com.courseflow.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InstructorServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks
    private InstructorService instructorService;

    @Test
    void createInstructor_success() {
        RegisterRequest req = new RegisterRequest("Dr. Lee", "Lee@Company.com", "StrongPass123");
        when(userRepository.existsByEmailIgnoreCase("lee@company.com")).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(5L);
            u.setCreatedAt(Instant.now());
            return u;
        });

        UserResponse res = instructorService.createInstructor(req);

        assertEquals(5L, res.getId());
        assertEquals("Dr. Lee", res.getName());
        assertEquals("lee@company.com", res.getEmail());
        assertEquals(Role.INSTRUCTOR, res.getRole());
    }

    @Test
    void createInstructor_duplicateEmail_throwsConflict() {
        RegisterRequest req = new RegisterRequest("Dr. Lee", "lee@company.com", "StrongPass123");
        when(userRepository.existsByEmailIgnoreCase("lee@company.com")).thenReturn(true);

        assertThrows(ConflictException.class, () -> instructorService.createInstructor(req));
    }

    @Test
    void listInstructors_returnsAllInstructors() {
        User u = new User("Alex", "alex@company.com", "hash", Role.INSTRUCTOR);
        u.setId(1L);
        u.setCreatedAt(Instant.now());
        when(userRepository.findByRoleOrderByCreatedAtDesc(Role.INSTRUCTOR)).thenReturn(List.of(u));

        List<UserResponse> list = instructorService.listInstructors();
        assertEquals(1, list.size());
        assertEquals("Alex", list.get(0).getName());
    }
}
