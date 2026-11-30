package com.courseflow.service;

import com.courseflow.dto.AuthResponse;
import com.courseflow.dto.LoginRequest;
import com.courseflow.dto.RegisterRequest;
import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.exception.ConflictException;
import com.courseflow.repository.PlatformAuditLogRepository;
import com.courseflow.repository.ProfileChangeRequestRepository;
import com.courseflow.repository.UserRepository;
import com.courseflow.security.CustomUserDetails;
import com.courseflow.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private PlatformAuditLogRepository auditLogRepository;

    @Mock
    private ProfileChangeRequestRepository profileChangeRequestRepository;

    @Mock
    private EmailNotificationService emailNotificationService;

    private PasswordEncoder passwordEncoder;
    private JwtTokenProvider jwtTokenProvider;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtTokenProvider = new JwtTokenProvider("test-jwt-secret-key-for-unit-tests-only", 3600000L);
        authService = new AuthService(userRepository, passwordEncoder, authenticationManager, jwtTokenProvider,
                auditLogRepository, profileChangeRequestRepository, emailNotificationService);
    }

    @Test
    void registerLearnerAlwaysAssignsLearnerRoleAndHashesPassword() {
        when(userRepository.existsByEmailIgnoreCase("alice@company.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        AuthResponse response = authService.registerLearner(
                new RegisterRequest("Alice", "  Alice@Company.com ", "secret123")
        );

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();

        assertEquals(Role.LEARNER, saved.getRole());
        assertEquals("alice@company.com", saved.getEmail());
        assertTrue(passwordEncoder.matches("secret123", saved.getPasswordHash()));
        assertNotNull(response.getToken());
        assertTrue(jwtTokenProvider.validateToken(response.getToken()));
        assertEquals(Role.LEARNER, response.getUser().getRole());
    }

    @Test
    void registerDuplicateEmailThrowsConflict() {
        when(userRepository.existsByEmailIgnoreCase("alice@company.com")).thenReturn(true);

        assertThrows(ConflictException.class, () ->
                authService.registerLearner(new RegisterRequest("Alice", "alice@company.com", "secret123"))
        );
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginValidCredentialsReturnsJwtToken() {
        User user = new User("Bob", "bob@company.com", passwordEncoder.encode("pass123"), Role.INSTRUCTOR);
        user.setId(42L);
        CustomUserDetails details = new CustomUserDetails(user);
        Authentication auth = new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities());

        when(authenticationManager.authenticate(any())).thenReturn(auth);
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));

        AuthResponse response = authService.login(new LoginRequest("bob@company.com", "pass123"));

        assertNotNull(response.getToken());
        assertEquals("bob@company.com", jwtTokenProvider.extractEmail(response.getToken()));
        assertEquals(Role.INSTRUCTOR, response.getUser().getRole());
    }

    @Test
    void loginWrongPasswordPropagatesBadCredentials() {
        when(authenticationManager.authenticate(any()))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () ->
                authService.login(new LoginRequest("bob@company.com", "wrong"))
        );
    }
}
