package com.charu.library_management_system.repository;

import com.charu.library_management_system.models.Book;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book,Long> {

    Optional<Book> findByIsbn(String isbn);

    Boolean existsByIsbn(String isbn);

    @Query("select b from Book b "+
            "left join b.genre g " +
            "left join g.parentGenre pg " +
            "where " +
            "(:searchTerm is null OR "+
                "lower(b.title) like lower(concat('%', :searchTerm, '%')) OR "+
                "lower(b.isbn) like lower(concat('%', :searchTerm, '%')) OR "+
                "lower(b.author) like lower(concat('%', :searchTerm, '%'))) AND " +
            "(:genreId is null or b.genre.id = :genreId OR pg.id = :genreId) AND "+
            "(:availableOnly = false or b.availableCopies > 0) AND "+
            "(:includeInactive = true OR b.active = true)")
    Page<Book> searchBooksWithFilters(
            @Param("searchTerm") String searchTerm,
            @Param("genreId") Long genreId,
            @Param("availableOnly") Boolean availableOnly,
            @Param("includeInactive") Boolean includeInactive,
            Pageable pageable
    );

    Long countByActiveTrue();

    @Query("select count(b) from Book b where b.availableCopies>0 and b.active=true")
    Long countAvailableBooks();
}
