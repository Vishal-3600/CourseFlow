package com.courseflow.service;

import com.courseflow.dto.CourseRequest;
import com.courseflow.dto.CourseResponse;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;

    public CourseService(CourseRepository courseRepository,
                         LessonRepository lessonRepository,
                         EnrollmentRepository enrollmentRepository,
                         CourseActivityLogRepository activityLogRepository,
                         UserRepository userRepository) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CourseResponse createCourse(CourseRequest request, Long instructorId) {
        User instructor = userRepository.findById(instructorId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (instructor.getRole() != Role.INSTRUCTOR) {
            throw new AccessDeniedException("Only instructors can create courses.");
        }

        Course course = new Course(instructor, request.getTitle().trim(),
                request.getDescription().trim(), request.getCategory().trim());
        course = courseRepository.save(course);

        activityLogRepository.save(new CourseActivityLog(course, instructor,
                ActivityAction.COURSE_CREATED, "Course created: " + course.getTitle()));

        return toResponse(course);
    }

    @Transactional
    public CourseResponse updateCourse(Long courseId, CourseRequest request, Long instructorId) {
        Course course = getOwnedCourse(courseId, instructorId);
        User instructor = course.getInstructor();

        StringBuilder changes = new StringBuilder();
        if (!course.getTitle().equals(request.getTitle().trim())) {
            changes.append("title: '").append(course.getTitle()).append("' -> '").append(request.getTitle().trim()).append("'; ");
            course.setTitle(request.getTitle().trim());
        }
        if (!course.getDescription().equals(request.getDescription().trim())) {
            changes.append("description updated; ");
            course.setDescription(request.getDescription().trim());
        }
        if (!course.getCategory().equals(request.getCategory().trim())) {
            changes.append("category: '").append(course.getCategory()).append("' -> '").append(request.getCategory().trim()).append("'; ");
            course.setCategory(request.getCategory().trim());
        }

        course = courseRepository.save(course);

        if (!changes.isEmpty()) {
            activityLogRepository.save(new CourseActivityLog(course, instructor,
                    ActivityAction.COURSE_EDITED, changes.toString()));
        }

        return toResponse(course);
    }

    @Transactional(readOnly = true)
    public CourseResponse getCourse(Long courseId, Long userId, Role role) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        validateCourseVisibility(course, userId, role);
        return toResponse(course);
    }

    public void validateCourseVisibility(Course course, Long userId, Role role) {
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return;
        }
        if (role == Role.INSTRUCTOR && course.getInstructor().getId().equals(userId)) {
            return;
        }
        if (role == Role.LEARNER && course.getStatus() == CourseStatus.ARCHIVED
                && enrollmentRepository.existsByLearnerIdAndCourseId(userId, course.getId())) {
            return;
        }
        throw new ResourceNotFoundException("Course not found.");
    }

    @Transactional
    public CourseResponse publishCourse(Long courseId, Long instructorId) {
        Course course = getOwnedCourse(courseId, instructorId);

        if (course.getStatus() != CourseStatus.DRAFT) {
            throw new BusinessRuleException("Only draft courses can be published.");
        }
        long activeLessons = lessonRepository.countByCourseIdAndDeletedAtIsNull(courseId);
        if (activeLessons == 0) {
            throw new BusinessRuleException("Cannot publish a course without at least one lesson.");
        }

        course.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.save(course);

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.COURSE_PUBLISHED, "Course published."));

        return toResponse(course);
    }

    @Transactional
    public CourseResponse archiveCourse(Long courseId, Long instructorId) {
        Course course = getOwnedCourse(courseId, instructorId);

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new BusinessRuleException("Only published courses can be archived.");
        }

        course.setStatus(CourseStatus.ARCHIVED);
        course = courseRepository.save(course);

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.COURSE_ARCHIVED, "Course archived."));

        return toResponse(course);
    }

    @Transactional
    public CourseResponse restoreCourse(Long courseId, Long instructorId) {
        Course course = getOwnedCourse(courseId, instructorId);

        if (course.getStatus() != CourseStatus.ARCHIVED) {
            throw new BusinessRuleException("Only archived courses can be restored.");
        }

        course.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.save(course);

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.COURSE_RESTORED, "Course restored to published."));

        return toResponse(course);
    }

    public Course getOwnedCourse(Long courseId, Long instructorId) {
        return courseRepository.findByIdAndInstructorId(courseId, instructorId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found or you are not the owner."));
    }

    private CourseResponse toResponse(Course course) {
        long lessonCount = lessonRepository.countByCourseIdAndDeletedAtIsNull(course.getId());
        long enrollmentCount = enrollmentRepository.countByCourseId(course.getId());
        return CourseResponse.from(course, lessonCount, enrollmentCount);
    }
}
