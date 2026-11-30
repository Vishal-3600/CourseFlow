package com.courseflow.service;

import com.courseflow.dto.*;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ConflictException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseActivityLogRepository courseActivityLogRepository;
    private final PlatformAuditLogRepository platformAuditLogRepository;
    private final ProfileChangeRequestRepository profileChangeRequestRepository;
    private final EmailNotificationService emailNotificationService;
    private final PasswordEncoder passwordEncoder;

    public AdminService(UserRepository userRepository,
                        CourseRepository courseRepository,
                        LessonRepository lessonRepository,
                        EnrollmentRepository enrollmentRepository,
                        CourseActivityLogRepository courseActivityLogRepository,
                        PlatformAuditLogRepository platformAuditLogRepository,
                        ProfileChangeRequestRepository profileChangeRequestRepository,
                        EmailNotificationService emailNotificationService,
                        PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseActivityLogRepository = courseActivityLogRepository;
        this.platformAuditLogRepository = platformAuditLogRepository;
        this.profileChangeRequestRepository = profileChangeRequestRepository;
        this.emailNotificationService = emailNotificationService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsResponse getPlatformAnalytics() {
        long totalUsers = userRepository.count();
        long totalAdmins = userRepository.countByRole(Role.ADMIN);
        long totalInstructors = userRepository.countByRole(Role.INSTRUCTOR);
        long totalLearners = userRepository.countByRole(Role.LEARNER);
        long activeUsers = userRepository.countByActiveTrue();

        long totalCourses = courseRepository.count();
        long draftCourses = courseRepository.countByStatus(CourseStatus.DRAFT);
        long publishedCourses = courseRepository.countByStatus(CourseStatus.PUBLISHED);
        long archivedCourses = courseRepository.countByStatus(CourseStatus.ARCHIVED);

        long totalEnrollments = enrollmentRepository.count();
        long notStarted = enrollmentRepository.countByProgressStatus(ProgressStatus.NOT_STARTED);
        long inProgress = enrollmentRepository.countByProgressStatus(ProgressStatus.IN_PROGRESS);
        long completed = enrollmentRepository.countByProgressStatus(ProgressStatus.COMPLETED);

        List<CourseEnrollmentCountResponse> topCourses = enrollmentRepository.countAllEnrollmentsGroupedByCourse()
                .stream()
                .limit(8)
                .map(row -> new CourseEnrollmentCountResponse(
                        (Long) row[0],
                        (String) row[1],
                        ((Number) row[2]).longValue()))
                .toList();

        return new AdminAnalyticsResponse(
                totalUsers, totalAdmins, totalInstructors, totalLearners, activeUsers,
                totalCourses, draftCourses, publishedCourses, archivedCourses,
                totalEnrollments, notStarted, inProgress, completed, topCourses
        );
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listUsers(Role role, String search) {
        List<User> users = (role != null)
                ? userRepository.findByRoleOrderByCreatedAtDesc(role)
                : userRepository.findAllByOrderByCreatedAtDesc();

        String q = search == null ? "" : search.trim().toLowerCase();
        return users.stream()
                .filter(u -> q.isEmpty()
                        || u.getName().toLowerCase().contains(q)
                        || u.getEmail().toLowerCase().contains(q))
                .map(UserResponse::from)
                .toList();
    }

    @Transactional
    public UserResponse createUser(AdminCreateUserRequest request, Long adminId) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }
        User admin = getUserOrThrow(adminId);

        User user = new User(
                request.getName().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.getPassword()),
                request.getRole()
        );
        user = userRepository.save(user);

        platformAuditLogRepository.save(new PlatformAuditLog(
                admin, "USER_CREATED", "USER", user.getId(),
                "Created " + user.getRole() + " account: " + user.getEmail()));

        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateUser(Long userId, AdminUpdateUserRequest request, Long adminId) {
        User admin = getUserOrThrow(adminId);
        User user = getUserOrThrow(userId);

        if (user.getId().equals(adminId)) {
            if (!request.isActive()) {
                throw new BusinessRuleException("You cannot deactivate your own admin account.");
            }
            if (request.getRole() != Role.ADMIN) {
                throw new BusinessRuleException("You cannot remove your own ADMIN role.");
            }
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (!user.getEmail().equalsIgnoreCase(normalizedEmail)
                && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        Role previousRole = user.getRole();
        boolean previousActive = user.isActive();

        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setRole(request.getRole());
        user.setActive(request.isActive());
        user = userRepository.save(user);

        StringBuilder summary = new StringBuilder("Updated user ").append(user.getEmail());
        if (previousRole != user.getRole()) {
            summary.append(" (role: ").append(previousRole).append(" -> ").append(user.getRole()).append(")");
        }
        if (previousActive != user.isActive()) {
            summary.append(" (active: ").append(previousActive).append(" -> ").append(user.isActive()).append(")");
        }

        platformAuditLogRepository.save(new PlatformAuditLog(
                admin, "USER_UPDATED", "USER", user.getId(), summary.toString()));

        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse toggleUserActive(Long userId, Long adminId) {
        User admin = getUserOrThrow(adminId);
        User user = getUserOrThrow(userId);

        if (user.getId().equals(adminId)) {
            throw new BusinessRuleException("You cannot deactivate your own admin account.");
        }

        boolean next = !user.isActive();
        user.setActive(next);
        user = userRepository.save(user);

        platformAuditLogRepository.save(new PlatformAuditLog(
                admin,
                next ? "USER_ACTIVATED" : "USER_DEACTIVATED",
                "USER",
                user.getId(),
                (next ? "Activated " : "Deactivated ") + user.getRole() + " account: " + user.getEmail()));

        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> listAllCourses(CourseStatus status, String search) {
        List<Course> courses = courseRepository.findAllByOrderByCreatedAtDesc();
        String q = search == null ? "" : search.trim().toLowerCase();

        List<Course> filtered = courses.stream()
                .filter(c -> status == null || c.getStatus() == status)
                .filter(c -> q.isEmpty()
                        || c.getTitle().toLowerCase().contains(q)
                        || c.getInstructor().getName().toLowerCase().contains(q))
                .toList();

        if (filtered.isEmpty()) {
            return List.of();
        }

        List<Long> courseIds = filtered.stream().map(Course::getId).toList();
        Map<Long, Long> lessonCounts = lessonRepository.countActiveLessonsByCourseIds(courseIds)
                .stream().collect(Collectors.toMap(r -> (Long) r[0], r -> ((Number) r[1]).longValue()));
        Map<Long, Long> enrollmentCounts = enrollmentRepository.countEnrollmentsByCourseIds(courseIds)
                .stream().collect(Collectors.toMap(r -> (Long) r[0], r -> ((Number) r[1]).longValue()));

        return filtered.stream()
                .map(c -> CourseResponse.from(
                        c,
                        lessonCounts.getOrDefault(c.getId(), 0L),
                        enrollmentCounts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public CourseResponse moderateArchiveCourse(Long courseId, Long adminId) {
        User admin = getUserOrThrow(adminId);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        if (course.getStatus() == CourseStatus.ARCHIVED) {
            throw new BusinessRuleException("Course is already archived.");
        }

        course.setStatus(CourseStatus.ARCHIVED);
        course = courseRepository.save(course);

        courseActivityLogRepository.save(new CourseActivityLog(
                course, admin, ActivityAction.COURSE_ARCHIVED, "Archived by Platform Admin."));
        platformAuditLogRepository.save(new PlatformAuditLog(
                admin, "COURSE_ARCHIVED", "COURSE", course.getId(),
                "Archived course '" + course.getTitle() + "'"));

        return CourseResponse.from(
                course,
                lessonRepository.countByCourseIdAndDeletedAtIsNull(courseId),
                enrollmentRepository.countByCourseId(courseId));
    }

    @Transactional
    public CourseResponse moderateRestoreCourse(Long courseId, Long adminId) {
        User admin = getUserOrThrow(adminId);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        if (course.getStatus() != CourseStatus.ARCHIVED) {
            throw new BusinessRuleException("Only archived courses can be restored.");
        }
        long activeLessons = lessonRepository.countByCourseIdAndDeletedAtIsNull(courseId);
        if (activeLessons == 0) {
            throw new BusinessRuleException("Cannot restore a course without at least one active lesson.");
        }

        course.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.save(course);

        courseActivityLogRepository.save(new CourseActivityLog(
                course, admin, ActivityAction.COURSE_RESTORED, "Restored by Platform Admin."));
        platformAuditLogRepository.save(new PlatformAuditLog(
                admin, "COURSE_RESTORED", "COURSE", course.getId(),
                "Restored course '" + course.getTitle() + "'"));

        return CourseResponse.from(
                course,
                activeLessons,
                enrollmentRepository.countByCourseId(courseId));
    }

    @Transactional(readOnly = true)
    public List<PlatformAuditLogResponse> getAuditLogs() {
        return platformAuditLogRepository.findTop100ByOrderByCreatedAtDesc()
                .stream()
                .map(PlatformAuditLogResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProfileChangeRequestResponse> listProfileChangeRequests(ProfileChangeStatus status) {
        List<ProfileChangeRequest> requests = (status != null)
                ? profileChangeRequestRepository.findByStatusOrderByCreatedAtDesc(status)
                : profileChangeRequestRepository.findAllByOrderByCreatedAtDesc();
        return requests.stream()
                .map(ProfileChangeRequestResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getPendingProfileChangeRequestCount() {
        return profileChangeRequestRepository.countByStatus(ProfileChangeStatus.PENDING);
    }

    @Transactional
    public ProfileChangeRequestResponse approveProfileChangeRequest(
            Long requestId, ProfileChangeReviewDto reviewDto, Long adminId) {
        User admin = getUserOrThrow(adminId);
        ProfileChangeRequest req = profileChangeRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile change request not found."));

        if (req.getStatus() != ProfileChangeStatus.PENDING) {
            throw new BusinessRuleException("Only pending profile change requests can be approved.");
        }

        User user = req.getUser();
        String previousEmail = user.getEmail();
        String newEmail = req.getRequestedEmail().trim().toLowerCase();

        if (!user.getEmail().equalsIgnoreCase(newEmail)
                && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ConflictException("Cannot approve: the requested email is already in use.");
        }

        user.setName(req.getRequestedName().trim());
        user.setEmail(newEmail);
        userRepository.save(user);

        req.setStatus(ProfileChangeStatus.APPROVED);
        req.setReviewedBy(admin);
        req.setReviewNote(reviewDto != null && reviewDto.getReviewNote() != null
                ? reviewDto.getReviewNote().trim() : null);
        req.setReviewedAt(java.time.Instant.now());
        req = profileChangeRequestRepository.save(req);

        platformAuditLogRepository.save(new PlatformAuditLog(
                admin,
                "PROFILE_CHANGE_APPROVED",
                "PROFILE_CHANGE_REQUEST",
                req.getId(),
                "Approved profile change for " + previousEmail + " -> " + newEmail));

        emailNotificationService.sendProfileChangeApprovedEmail(
                newEmail, previousEmail, user.getName(), newEmail);

        return ProfileChangeRequestResponse.from(req);
    }

    @Transactional
    public ProfileChangeRequestResponse rejectProfileChangeRequest(
            Long requestId, ProfileChangeReviewDto reviewDto, Long adminId) {
        User admin = getUserOrThrow(adminId);
        ProfileChangeRequest req = profileChangeRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile change request not found."));

        if (req.getStatus() != ProfileChangeStatus.PENDING) {
            throw new BusinessRuleException("Only pending profile change requests can be rejected.");
        }

        String note = reviewDto != null && reviewDto.getReviewNote() != null
                ? reviewDto.getReviewNote().trim() : null;
        req.setStatus(ProfileChangeStatus.REJECTED);
        req.setReviewedBy(admin);
        req.setReviewNote(note);
        req.setReviewedAt(java.time.Instant.now());
        req = profileChangeRequestRepository.save(req);

        platformAuditLogRepository.save(new PlatformAuditLog(
                admin,
                "PROFILE_CHANGE_REJECTED",
                "PROFILE_CHANGE_REQUEST",
                req.getId(),
                "Rejected profile change for " + req.getCurrentEmail()));

        emailNotificationService.sendProfileChangeRejectedEmail(
                req.getCurrentEmail(), req.getCurrentName(), note);

        return ProfileChangeRequestResponse.from(req);
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }
}
