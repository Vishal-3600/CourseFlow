package com.courseflow.config;

import com.courseflow.entity.*;
import com.courseflow.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Repeatable, idempotent demo seed data for reviewer evaluation.
 * Enabled only when app.seed.demo-data=true; never overwrites existing courses or users.
 */
@Component
@ConditionalOnProperty(name = "app.seed.demo-data", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final CourseActivityLogRepository activityLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(UserRepository userRepository,
                          CourseRepository courseRepository,
                          LessonRepository lessonRepository,
                          EnrollmentRepository enrollmentRepository,
                          LessonProgressRepository lessonProgressRepository,
                          CourseActivityLogRepository activityLogRepository,
                          PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.activityLogRepository = activityLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        User instructor = userRepository.findByEmailIgnoreCase("instructor@courseflow.demo")
                .orElseGet(() -> userRepository.save(new User(
                        "Alex Morgan",
                        "instructor@courseflow.demo",
                        passwordEncoder.encode("DemoInstructor123!"),
                        Role.INSTRUCTOR
                )));

        User alice = createLearnerIfAbsent("Alice Johnson", "alice@courseflow.demo");

        if (courseRepository.count() > 0) {
            return; // Idempotent: do not duplicate or overwrite existing courses
        }
        User bob = createLearnerIfAbsent("Bob Chen", "bob@courseflow.demo");
        User charlie = createLearnerIfAbsent("Charlie Patel", "charlie@courseflow.demo");

        // 1. Published Course A (with 3 lessons)
        Course secCourse = new Course(instructor, "Enterprise Cloud Security",
                "Core cloud security controls, IAM least privilege, and incident response workflows.", "Security");
        secCourse.setStatus(CourseStatus.PUBLISHED);
        secCourse = courseRepository.save(secCourse);

        Lesson s1 = lessonRepository.save(new Lesson(secCourse, "Zero Trust Architecture",
                "Understand identity-aware proxies, micro-segmentation, and continuous verification.", 1));
        Lesson s2 = lessonRepository.save(new Lesson(secCourse, "IAM & Least Privilege",
                "Designing role boundaries, short-lived credentials, and audit trails.", 2));
        Lesson s3 = lessonRepository.save(new Lesson(secCourse, "Incident Response Playbook",
                "Triage, containment, eradication, and post-incident review procedures.", 3));

        activityLogRepository.save(new CourseActivityLog(secCourse, instructor, ActivityAction.COURSE_CREATED, "Course created."));
        activityLogRepository.save(new CourseActivityLog(secCourse, instructor, ActivityAction.LESSON_CREATED, "Added 3 lessons."));
        activityLogRepository.save(new CourseActivityLog(secCourse, instructor, ActivityAction.COURSE_PUBLISHED, "Course published."));
        activityLogRepository.save(new CourseActivityLog(secCourse, instructor, ActivityAction.COMMENT_ADDED, "Welcome to Q3 Security Training!"));

        // 2. Published Course B (with 2 lessons)
        Course engCourse = new Course(instructor, "Java & Spring Boot Foundations",
                "Building production REST APIs with Spring Boot 3, JPA, and Flyway migrations.", "Engineering");
        engCourse.setStatus(CourseStatus.PUBLISHED);
        engCourse = courseRepository.save(engCourse);

        Lesson e1 = lessonRepository.save(new Lesson(engCourse, "Spring Boot Architecture",
                "Controller, service, and repository layering with constructor injection.", 1));
        Lesson e2 = lessonRepository.save(new Lesson(engCourse, "Database Migrations with Flyway",
                "Versioned SQL schema management and safe production rollouts.", 2));

        activityLogRepository.save(new CourseActivityLog(engCourse, instructor, ActivityAction.COURSE_CREATED, "Course created."));
        activityLogRepository.save(new CourseActivityLog(engCourse, instructor, ActivityAction.COURSE_PUBLISHED, "Course published."));

        // 3. Draft Course
        Course draftCourse = new Course(instructor, "AI Governance & Compliance",
                "Upcoming policy training on responsible AI usage across engineering teams.", "Operations");
        draftCourse = courseRepository.save(draftCourse);
        activityLogRepository.save(new CourseActivityLog(draftCourse, instructor, ActivityAction.COURSE_CREATED, "Draft course created."));

        // 4. Archived Course (with 1 lesson)
        Course archivedCourse = new Course(instructor, "Legacy VPN Onboarding (2024)",
                "Replaced by Zero Trust remote access.", "Operations");
        archivedCourse.setStatus(CourseStatus.ARCHIVED);
        archivedCourse = courseRepository.save(archivedCourse);
        lessonRepository.save(new Lesson(archivedCourse, "Legacy Client Setup", "Deprecated VPN setup instructions.", 1));
        activityLogRepository.save(new CourseActivityLog(archivedCourse, instructor, ActivityAction.COURSE_ARCHIVED, "Archived legacy course."));

        Instant now = Instant.now();

        // Enrollments in all 3 states:
        // Alice: COMPLETED secCourse
        Enrollment aliceSec = new Enrollment(alice, secCourse);
        aliceSec.setProgressStatus(ProgressStatus.COMPLETED);
        aliceSec.setStartedAt(now.minus(10, ChronoUnit.DAYS));
        aliceSec.setLastActivityAt(now.minus(2, ChronoUnit.DAYS));
        aliceSec.setCompletedAt(now.minus(2, ChronoUnit.DAYS));
        aliceSec = enrollmentRepository.save(aliceSec);
        lessonProgressRepository.save(new LessonProgress(aliceSec, s1, now.minus(8, ChronoUnit.DAYS)));
        lessonProgressRepository.save(new LessonProgress(aliceSec, s2, now.minus(5, ChronoUnit.DAYS)));
        lessonProgressRepository.save(new LessonProgress(aliceSec, s3, now.minus(2, ChronoUnit.DAYS)));

        // Bob: IN_PROGRESS secCourse AND inactive for 18 days (> 14 days -> triggers Inactivity Alert!)
        Enrollment bobSec = new Enrollment(bob, secCourse);
        bobSec.setProgressStatus(ProgressStatus.IN_PROGRESS);
        bobSec.setStartedAt(now.minus(20, ChronoUnit.DAYS));
        bobSec.setLastActivityAt(now.minus(18, ChronoUnit.DAYS));
        bobSec = enrollmentRepository.save(bobSec);
        lessonProgressRepository.save(new LessonProgress(bobSec, s1, now.minus(18, ChronoUnit.DAYS)));

        // Charlie: NOT_STARTED engCourse
        Enrollment charlieEng = new Enrollment(charlie, engCourse);
        enrollmentRepository.save(charlieEng);

        // Alice: IN_PROGRESS engCourse (active 1 day ago -> no alert)
        Enrollment aliceEng = new Enrollment(alice, engCourse);
        aliceEng.setProgressStatus(ProgressStatus.IN_PROGRESS);
        aliceEng.setStartedAt(now.minus(3, ChronoUnit.DAYS));
        aliceEng.setLastActivityAt(now.minus(1, ChronoUnit.DAYS));
        aliceEng = enrollmentRepository.save(aliceEng);
        lessonProgressRepository.save(new LessonProgress(aliceEng, e1, now.minus(1, ChronoUnit.DAYS)));
    }

    private User createLearnerIfAbsent(String name, String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> userRepository.save(new User(
                        name,
                        email,
                        passwordEncoder.encode("DemoLearner123!"),
                        Role.LEARNER
                )));
    }
}
