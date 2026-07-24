package com.emC.repository;

import com.emC.model.ShelfColumn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ShelfColumnRepository extends JpaRepository<ShelfColumn, Long> {
    List<ShelfColumn> findBySectionId(Long sectionId);
    long countBySectionId(Long sectionId);
}