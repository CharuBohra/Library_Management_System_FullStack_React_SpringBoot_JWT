package com.charu.library_management_system.repository;

import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.models.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User,Long> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("select u from User u "+
            "where "+
            "(:searchTerm is null OR " +
                "lower(u.fullName) like lower(concat('%',:searchTerm,'%')) OR "+
                "lower(u.email) like lower(concat('%',:searchTerm,'%'))) AND " +
            "(:role is null or u.role = :role)")
    Page<User> searchUsers(
            @Param("searchTerm") String searchTerm,
            @Param("role")UserRole role,
            Pageable pageable
            );
}
