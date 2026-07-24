package com.emC.repository;

import com.emC.model.Section;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {
    List<Section> findAllByOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}