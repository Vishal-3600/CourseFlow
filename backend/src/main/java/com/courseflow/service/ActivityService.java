package com.courseflow.service;

import com.courseflow.dto.ActivityLogResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ActivityService {

    private final CourseActivityLogRepository activityLogRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    public ActivityService(CourseActivityLogRepository activityLogRepository,
                           CourseRepository courseRepository,
                           EnrollmentRepository enrollmentRepository,
                           UserRepository userRepository) {
        this.activityLogRepository = activityLogRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> getCourseActivity(Long courseId, Long userId, Role role) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        validateActivityAccess(course, userId, role);

        return activityLogRepository.findByCourseIdOrderByCreatedAtDesc(courseId)
                .stream()
                .map(ActivityLogResponse::from)
                .toList();
    }

    @Transactional
    public ActivityLogResponse addComment(Long courseId, String content, Long userId, Role role) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        validateActivityAccess(course, userId, role);

        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        CourseActivityLog log = new CourseActivityLog(course, actor, ActivityAction.COMMENT_ADDED, content.trim());
        log = activityLogRepository.save(log);
        return ActivityLogResponse.from(log);
    }

    private void validateActivityAccess(Course course, Long userId, Role role) {
        if (role == Role.INSTRUCTOR) {
            if (!course.getInstructor().getId().equals(userId)) {
                throw new AccessDeniedException("You do not own this course.");
            }
            return;
        }
        if (role == Role.LEARNER) {
            if (!enrollmentRepository.existsByLearnerIdAndCourseId(userId, course.getId())) {
                throw new AccessDeniedException("Only enrolled learners can view or comment on course activity.");
            }
            return;
        }
        throw new AccessDeniedException("Access denied.");
    }
}
