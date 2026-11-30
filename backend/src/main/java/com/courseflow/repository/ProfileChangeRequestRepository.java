package com.courseflow.repository;

import com.courseflow.entity.ProfileChangeRequest;
import com.courseflow.entity.ProfileChangeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProfileChangeRequestRepository extends JpaRepository<ProfileChangeRequest, Long> {

    List<ProfileChangeRequest> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserIdAndStatus(Long userId, ProfileChangeStatus status);

    List<ProfileChangeRequest> findByStatusOrderByCreatedAtDesc(ProfileChangeStatus status);

    List<ProfileChangeRequest> findAllByOrderByCreatedAtDesc();

    long countByStatus(ProfileChangeStatus status);
}
