package com.courseflow.service;

import com.courseflow.dto.CourseResponse;
import com.courseflow.dto.PagedResponse;
import com.courseflow.entity.Course;
import com.courseflow.entity.CourseStatus;
import com.courseflow.entity.Role;
import com.courseflow.entity.User;
import com.courseflow.exception.BusinessRuleException;
import com.courseflow.repository.*;
import jakarta.persistence.criteria.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CourseSearchTest {

    @Mock private CourseRepository courseRepository;
    @Mock private LessonRepository lessonRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private CourseActivityLogRepository activityLogRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private CourseService courseService;

    private User instructor;
    private Course course1;
    private Course course2;

    @BeforeEach
    void setUp() {
        instructor = new User("Dr. Smith", "smith@example.com", "hash", Role.INSTRUCTOR);
        instructor.setId(1L);

        course1 = new Course(instructor, "Java Basics", "Learn Java", "Engineering");
        course1.setId(10L);
        course1.setStatus(CourseStatus.PUBLISHED);
        course1.setCreatedAt(Instant.now());
        course1.setUpdatedAt(Instant.now());

        course2 = new Course(instructor, "Spring Boot", "Learn Spring", "Engineering");
        course2.setId(11L);
        course2.setStatus(CourseStatus.DRAFT);
        course2.setCreatedAt(Instant.now());
        course2.setUpdatedAt(Instant.now());
    }

    @Test
    @SuppressWarnings("unchecked")
    void listCourses_learnerSeesPublishedWithBatchCounts() {
        Page<Course> springPage = new PageImpl<>(List.of(course1), PageRequest.of(0, 10), 1);
        when(courseRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(springPage);
        when(lessonRepository.countActiveLessonsByCourseIds(List.of(10L)))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 5L}));
        when(enrollmentRepository.countEnrollmentsByCourseIds(List.of(10L)))
                .thenReturn(List.<Object[]>of(new Object[]{10L, 12L}));

        PagedResponse<CourseResponse> result = courseService.listCourses(
                "Java", "Engineering", CourseStatus.DRAFT, null,
                "title", "asc", 0, 10, 2L, Role.LEARNER);

        assertEquals(1, result.getContent().size());
        assertEquals(0, result.getPage());
        assertEquals(10, result.getSize());
        assertEquals(1L, result.getTotalElements());
        assertEquals(1, result.getTotalPages());
        assertEquals(5L, result.getContent().get(0).getLessonCount());
        assertEquals(12L, result.getContent().get(0).getEnrollmentCount());

        // Verify batch queries used once (no N+1)
        verify(lessonRepository, times(1)).countActiveLessonsByCourseIds(List.of(10L));
        verify(enrollmentRepository, times(1)).countEnrollmentsByCourseIds(List.of(10L));
        verify(lessonRepository, never()).countByCourseIdAndDeletedAtIsNull(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void listCourses_instructorScopeAndSorting() {
        Page<Course> springPage = new PageImpl<>(List.of(course1, course2), PageRequest.of(0, 10), 2);
        when(courseRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(springPage);
        when(lessonRepository.countActiveLessonsByCourseIds(List.of(10L, 11L))).thenReturn(List.of());
        when(enrollmentRepository.countEnrollmentsByCourseIds(List.of(10L, 11L))).thenReturn(List.of());

        PagedResponse<CourseResponse> result = courseService.listCourses(
                null, null, null, 999L,
                "enrollmentCount", "desc", 0, 10, 1L, Role.INSTRUCTOR);

        assertEquals(2, result.getContent().size());

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(courseRepository).findAll(any(Specification.class), pageableCaptor.capture());
        Sort.Order order = pageableCaptor.getValue().getSort().getOrderFor("enrollmentCount");
        assertNotNull(order);
        assertEquals(Sort.Direction.DESC, order.getDirection());
    }

    @Test
    @SuppressWarnings("unchecked")
    void listCourses_emptyPage_skipsBatchCountQueries() {
        Page<Course> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 10), 0);
        when(courseRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(emptyPage);

        PagedResponse<CourseResponse> result = courseService.listCourses(
                "none", null, null, null, "createdAt", "desc", 0, 10, 2L, Role.LEARNER);

        assertTrue(result.getContent().isEmpty());
        assertEquals(0L, result.getTotalElements());
        verifyNoInteractions(lessonRepository, enrollmentRepository);
    }

    @Test
    void listCourses_invalidSortField_throwsBusinessRule() {
        assertThrows(BusinessRuleException.class, () ->
                courseService.listCourses(null, null, null, null,
                        "passwordHash", "asc", 0, 10, 2L, Role.LEARNER));
    }

    @Test
    void listCourses_invalidSortDirection_throwsBusinessRule() {
        assertThrows(BusinessRuleException.class, () ->
                courseService.listCourses(null, null, null, null,
                        "title", "sideways", 0, 10, 2L, Role.LEARNER));
    }

    @Test
    @SuppressWarnings("unchecked")
    void listCourses_sizeCappedAt50() {
        Page<Course> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 50), 0);
        when(courseRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(emptyPage);

        courseService.listCourses(null, null, null, null, "title", "asc", -2, 500, 2L, Role.LEARNER);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(courseRepository).findAll(any(Specification.class), pageableCaptor.capture());
        assertEquals(0, pageableCaptor.getValue().getPageNumber());
        assertEquals(50, pageableCaptor.getValue().getPageSize());
    }

    @Test
    @SuppressWarnings("unchecked")
    void specification_buildsAllPredicates() {
        Root<Course> root = mock(Root.class);
        CriteriaQuery<?> query = mock(CriteriaQuery.class);
        CriteriaBuilder cb = mock(CriteriaBuilder.class);

        Path<Object> titlePath = mock(Path.class);
        Path<Object> descPath = mock(Path.class);
        Path<Object> catPath = mock(Path.class);
        Path<Object> statusPath = mock(Path.class);
        Path<Object> instrPath = mock(Path.class);
        Path<Object> instrIdPath = mock(Path.class);

        when(root.get("title")).thenReturn(titlePath);
        when(root.get("description")).thenReturn(descPath);
        when(root.get("category")).thenReturn(catPath);
        when(root.get("status")).thenReturn(statusPath);
        when(root.get("instructor")).thenReturn(instrPath);
        when(instrPath.get("id")).thenReturn(instrIdPath);

        lenient().when(cb.lower(any())).thenReturn(mock(Expression.class));
        lenient().when(cb.like(any(), anyString())).thenReturn(mock(Predicate.class));
        lenient().when(cb.or(any(), any())).thenReturn(mock(Predicate.class));
        lenient().when(cb.equal(any(), any(Object.class))).thenReturn(mock(Predicate.class));
        lenient().when(cb.and(any(Predicate[].class))).thenReturn(mock(Predicate.class));

        Specification<Course> spec = CourseSpecification.withFilters("java", "Engineering", CourseStatus.PUBLISHED, 1L);
        Predicate result = spec.toPredicate(root, query, cb);

        assertNotNull(result);
        verify(cb).and(any(Predicate.class), any(Predicate.class), any(Predicate.class), any(Predicate.class));
    }
}
