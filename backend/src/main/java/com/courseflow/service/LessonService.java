package com.courseflow.service;

import com.courseflow.dto.LessonRequest;
import com.courseflow.dto.LessonResponse;
import com.courseflow.dto.ReorderRequest;
import com.courseflow.entity.*;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.exception.ResourceNotFoundException;
import com.courseflow.repository.CourseActivityLogRepository;
import com.courseflow.repository.CourseRepository;
import com.courseflow.repository.LessonRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final CourseService courseService;
    private final CourseActivityLogRepository activityLogRepository;

    public LessonService(LessonRepository lessonRepository,
                         CourseRepository courseRepository,
                         CourseService courseService,
                         CourseActivityLogRepository activityLogRepository) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.courseService = courseService;
        this.activityLogRepository = activityLogRepository;
    }

    @Transactional(readOnly = true)
    public List<LessonResponse> getLessons(Long courseId, Long userId, Role role) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        courseService.validateCourseVisibility(course, userId, role);
        return lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(courseId)
                .stream()
                .map(LessonResponse::from)
                .toList();
    }

    @Transactional
    public LessonResponse createLesson(Long courseId, LessonRequest request, Long instructorId) {
        Course course = courseService.getOwnedCourse(courseId, instructorId);

        long count = lessonRepository.countByCourseIdAndDeletedAtIsNull(courseId);
        int position = (int) count + 1;

        Lesson lesson = new Lesson(course, request.getTitle().trim(),
                request.getContent().trim(), position);
        lesson.setVideoUrl(trimOrNull(request.getVideoUrl()));
        lesson.setPdfUrl(trimOrNull(request.getPdfUrl()));
        lesson.setAssignmentTitle(trimOrNull(request.getAssignmentTitle()));
        lesson.setAssignmentDescription(trimOrNull(request.getAssignmentDescription()));
        lesson = lessonRepository.save(lesson);

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.LESSON_CREATED,
                "Lesson created: '" + lesson.getTitle() + "' at position " + position));

        return LessonResponse.from(lesson);
    }

    @Transactional
    public LessonResponse updateLesson(Long lessonId, LessonRequest request, Long instructorId) {
        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));
        Course course = courseService.getOwnedCourse(lesson.getCourse().getId(), instructorId);

        StringBuilder changes = new StringBuilder();
        if (!lesson.getTitle().equals(request.getTitle().trim())) {
            changes.append("title: '").append(lesson.getTitle()).append("' -> '").append(request.getTitle().trim()).append("'; ");
            lesson.setTitle(request.getTitle().trim());
        }
        if (!lesson.getContent().equals(request.getContent().trim())) {
            changes.append("content updated; ");
            lesson.setContent(request.getContent().trim());
        }
        String nextVideo = trimOrNull(request.getVideoUrl());
        if (!Objects.equals(lesson.getVideoUrl(), nextVideo)) {
            changes.append("video updated; ");
            lesson.setVideoUrl(nextVideo);
        }
        String nextPdf = trimOrNull(request.getPdfUrl());
        if (!Objects.equals(lesson.getPdfUrl(), nextPdf)) {
            changes.append("pdf updated; ");
            lesson.setPdfUrl(nextPdf);
        }
        String nextAssignTitle = trimOrNull(request.getAssignmentTitle());
        String nextAssignDesc = trimOrNull(request.getAssignmentDescription());
        if (!Objects.equals(lesson.getAssignmentTitle(), nextAssignTitle)
                || !Objects.equals(lesson.getAssignmentDescription(), nextAssignDesc)) {
            changes.append("assignment updated; ");
            lesson.setAssignmentTitle(nextAssignTitle);
            lesson.setAssignmentDescription(nextAssignDesc);
        }

        lesson = lessonRepository.save(lesson);

        if (!changes.isEmpty()) {
            activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                    ActivityAction.LESSON_EDITED,
                    "Lesson '" + lesson.getTitle() + "' edited: " + changes));
        }

        return LessonResponse.from(lesson);
    }

    @Transactional
    public void reorderLessons(Long courseId, ReorderRequest request, Long instructorId) {
        Course course = courseService.getOwnedCourse(courseId, instructorId);
        List<Lesson> activeLessons = lessonRepository.findByCourseIdAndDeletedAtIsNullOrderByPositionAsc(courseId);

        if (request.getLessonIds() == null || request.getLessonIds().isEmpty()) {
            throw new BusinessRuleException("Lesson IDs list is required for reordering.");
        }

        Set<Long> activeIds = activeLessons.stream().map(Lesson::getId).collect(Collectors.toSet());
        Set<Long> requestIds = new LinkedHashSet<>(request.getLessonIds());

        if (requestIds.size() != request.getLessonIds().size()) {
            throw new BusinessRuleException("Duplicate lesson IDs in reorder request.");
        }
        if (!activeIds.equals(requestIds)) {
            throw new BusinessRuleException("Reorder request must contain exactly all active lesson IDs for this course.");
        }

        Map<Long, Lesson> lessonMap = activeLessons.stream()
                .collect(Collectors.toMap(Lesson::getId, l -> l));

        int position = 1;
        for (Long id : request.getLessonIds()) {
            Lesson lesson = lessonMap.get(id);
            lesson.setPosition(position++);
        }
        lessonRepository.saveAll(lessonMap.values());

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.LESSON_REORDERED,
                "Lessons reordered: " + request.getLessonIds()));
    }

    @Transactional
    public void softDeleteLesson(Long lessonId, Long instructorId) {
        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));
        Course course = courseService.getOwnedCourse(lesson.getCourse().getId(), instructorId);

        lesson.setDeletedAt(Instant.now());
        lessonRepository.save(lesson);

        activityLogRepository.save(new CourseActivityLog(course, course.getInstructor(),
                ActivityAction.LESSON_REMOVED,
                "Lesson removed: '" + lesson.getTitle() + "'"));
    }

    private String trimOrNull(String val) {
        if (val == null || val.isBlank()) return null;
        return val.trim();
    }
}
