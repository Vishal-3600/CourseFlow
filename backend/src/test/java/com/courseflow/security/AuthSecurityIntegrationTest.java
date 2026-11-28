package com.courseflow.security;

import com.courseflow.config.SecurityConfig;
import com.courseflow.controller.AuthController;
import com.courseflow.dto.AuthResponse;
import com.courseflow.dto.UserResponse;
import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.exception.GlobalExceptionHandler;
import com.courseflow.repository.UserRepository;
import com.courseflow.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AuthController.class, AuthSecurityIntegrationTest.TestProtectedController.class})
@Import({
        SecurityConfig.class,
        JwtTokenProvider.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        GlobalExceptionHandler.class,
        AuthSecurityIntegrationTest.TestProtectedController.class
})
@TestPropertySource(properties = {
        "jwt.secret=test-secret-for-security-mvc-tests",
        "jwt.expiration-ms=3600000"
})
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserRepository userRepository;

    @RestController
    static class TestProtectedController {
        @PreAuthorize("hasRole('INSTRUCTOR')")
        @GetMapping("/api/test/instructor-only")
        public String instructorOnly() {
            return "ok";
        }
    }

    @Test
    void registerIgnoresRoleInPayloadAndCreatesLearner() throws Exception {
        UserResponse user = new UserResponse(1L, "New Learner", "learner@company.com", Role.LEARNER, Instant.now());
        when(authService.registerLearner(any())).thenReturn(new AuthResponse("jwt-token", user));

        String payload = """
                {
                  "name": "New Learner",
                  "email": "learner@company.com",
                  "password": "password123",
                  "role": "INSTRUCTOR"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("LEARNER"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void loginWithWrongPasswordReturns401() throws Exception {
        when(authService.login(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@company.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
    }

    @Test
    void missingTokenIsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void invalidTokenIsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void learnerCannotAccessInstructorEndpoint() throws Exception {
        User learner = new User("Learner", "learner@company.com", "hash", Role.LEARNER);
        learner.setId(10L);
        when(userRepository.findByEmailIgnoreCase("learner@company.com")).thenReturn(Optional.of(learner));

        String learnerToken = jwtTokenProvider.generateToken(10L, "learner@company.com", Role.LEARNER);

        mockMvc.perform(get("/api/test/instructor-only")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void instructorCanAccessInstructorEndpoint() throws Exception {
        User instructor = new User("Instructor", "inst@company.com", "hash", Role.INSTRUCTOR);
        instructor.setId(20L);
        when(userRepository.findByEmailIgnoreCase("inst@company.com")).thenReturn(Optional.of(instructor));

        String instructorToken = jwtTokenProvider.generateToken(20L, "inst@company.com", Role.INSTRUCTOR);

        mockMvc.perform(get("/api/test/instructor-only")
                        .header("Authorization", "Bearer " + instructorToken))
                .andExpect(status().isOk());
    }
}
