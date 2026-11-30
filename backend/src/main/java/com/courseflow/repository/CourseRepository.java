package com.courseflow.repository;

import com.courseflow.entity.Course;
import com.courseflow.entity.CourseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {
    Optional<Course> findByIdAndInstructorId(Long id, Long instructorId);
    long countByInstructorIdAndStatus(Long instructorId, CourseStatus status);
    long countByStatus(CourseStatus status);

    @EntityGraph(attributePaths = {"instructor"})
    java.util.List<Course> findAllByOrderByCreatedAtDesc();

    @Override
    @EntityGraph(attributePaths = {"instructor"})
    Page<Course> findAll(Specification<Course> spec, Pageable pageable);
}
