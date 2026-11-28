package com.courseflow.repository;

import com.courseflow.entity.Course;
import com.courseflow.entity.CourseStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {
    Optional<Course> findByIdAndInstructorId(Long id, Long instructorId);
    long countByInstructorIdAndStatus(Long instructorId, CourseStatus status);
}
