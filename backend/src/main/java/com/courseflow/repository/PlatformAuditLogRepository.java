package com.courseflow.repository;

import com.courseflow.entity.PlatformAuditLog;
import org.springframework.data.repository.Repository;

import java.util.List;

/**
 * Append-only repository for immutable platform audit logs.
 */
public interface PlatformAuditLogRepository extends Repository<PlatformAuditLog, Long> {
    PlatformAuditLog save(PlatformAuditLog log);
    List<PlatformAuditLog> findTop100ByOrderByCreatedAtDesc();
}
