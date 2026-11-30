package com.courseflow.service;

import com.courseflow.dto.AdminAnalyticsResponse;
import com.courseflow.dto.AdminCreateUserRequest;
import com.courseflow.dto.AdminUpdateUserRequest;
import com.courseflow.dto.UserResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private CourseActivityLogRepository courseActivityLogRepository;
    @Mock private PlatformAuditLogRepository platformAuditLogRepository;
    @Mock private ProfileChangeRequestRepository profileChangeRequestRepository;
    @Mock private EmailNotificationService emailNotificationService;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AdminService adminService;

    private User admin;
    private User instructor;

    @BeforeEach
    void setUp() {
        admin = new User("Admin", "admin@courseflow.demo", "hash", Role.ADMIN);
        admin.setId(1L);
        admin.setCreatedAt(Instant.now());

        instructor = new User("Instructor", "inst@courseflow.demo", "hash", Role.INSTRUCTOR);
        instructor.setId(2L);
        instructor.setCreatedAt(Instant.now());
    }

    @Test
    void createUser_createsInstructorAndLogsAudit() {
        AdminCreateUserRequest req = new AdminCreateUserRequest();
        req.setName("New Teacher");
        req.setEmail("teacher@courseflow.demo");
        req.setPassword("Secret123!");
        req.setRole(Role.INSTRUCTOR);

        when(userRepository.existsByEmailIgnoreCase("teacher@courseflow.demo")).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(passwordEncoder.encode("Secret123!")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            u.setCreatedAt(Instant.now());
            return u;
        });

        UserResponse res = adminService.createUser(req, 1L);

        assertEquals(Role.INSTRUCTOR, res.getRole());
        assertTrue(res.isActive());
        verify(platformAuditLogRepository).save(any(PlatformAuditLog.class));
    }

    @Test
    void toggleUserActive_cannotDeactivateSelf() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThrows(BusinessRuleException.class,
                () -> adminService.toggleUserActive(1L, 1L));
    }

    @Test
    void toggleUserActive_deactivatesOtherUser() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(userRepository.findById(2L)).thenReturn(Optional.of(instructor));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse res = adminService.toggleUserActive(2L, 1L);

        assertFalse(res.isActive());
        verify(platformAuditLogRepository).save(any(PlatformAuditLog.class));
    }

    @Test
    void updateUser_cannotDemoteSelf() {
        AdminUpdateUserRequest req = new AdminUpdateUserRequest();
        req.setName("Admin");
        req.setEmail("admin@courseflow.demo");
        req.setRole(Role.LEARNER);
        req.setActive(true);

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThrows(BusinessRuleException.class,
                () -> adminService.updateUser(1L, req, 1L));
    }

    @Test
    void getPlatformAnalytics_returnsCounts() {
        when(userRepository.count()).thenReturn(10L);
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);
        when(userRepository.countByRole(Role.INSTRUCTOR)).thenReturn(2L);
        when(userRepository.countByRole(Role.LEARNER)).thenReturn(7L);
        when(userRepository.countByActiveTrue()).thenReturn(9L);
        when(courseRepository.count()).thenReturn(4L);
        when(courseRepository.countByStatus(CourseStatus.DRAFT)).thenReturn(1L);
        when(courseRepository.countByStatus(CourseStatus.PUBLISHED)).thenReturn(2L);
        when(courseRepository.countByStatus(CourseStatus.ARCHIVED)).thenReturn(1L);
        when(enrollmentRepository.count()).thenReturn(5L);
        when(enrollmentRepository.countByProgressStatus(ProgressStatus.NOT_STARTED)).thenReturn(1L);
        when(enrollmentRepository.countByProgressStatus(ProgressStatus.IN_PROGRESS)).thenReturn(2L);
        when(enrollmentRepository.countByProgressStatus(ProgressStatus.COMPLETED)).thenReturn(2L);
        when(enrollmentRepository.countAllEnrollmentsGroupedByCourse()).thenReturn(List.of());

        AdminAnalyticsResponse res = adminService.getPlatformAnalytics();

        assertEquals(10L, res.getTotalUsers());
        assertEquals(7L, res.getTotalLearners());
        assertEquals(2L, res.getPublishedCourses());
        assertEquals(2L, res.getCompletedEnrollments());
    }

    @Test
    void approveProfileChangeRequest_updatesUserAndSendsEmail() {
        ProfileChangeRequest req = new ProfileChangeRequest(
                instructor, "Instructor", "inst@courseflow.demo",
                "Dr. Instructor", "dr.inst@courseflow.demo", "Name update");
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(profileChangeRequestRepository.findById(50L)).thenReturn(Optional.of(req));
        when(userRepository.existsByEmailIgnoreCase("dr.inst@courseflow.demo")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(profileChangeRequestRepository.save(any(ProfileChangeRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        var res = adminService.approveProfileChangeRequest(50L, null, 1L);

        assertEquals(ProfileChangeStatus.APPROVED, res.getStatus());
        assertEquals("Dr. Instructor", instructor.getName());
        assertEquals("dr.inst@courseflow.demo", instructor.getEmail());
        verify(emailNotificationService).sendProfileChangeApprovedEmail(
                "dr.inst@courseflow.demo", "inst@courseflow.demo", "Dr. Instructor", "dr.inst@courseflow.demo");
    }
}
