package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.BookDTO;
import com.charu.library_management_system.dto.GenreDTO;
import com.charu.library_management_system.dto.requestDTO.BookSearchRequestDTO;
import com.charu.library_management_system.dto.requestDTO.UpdateBookRequestDTO;
import com.charu.library_management_system.exception.BookNotFoundException;
import com.charu.library_management_system.exception.DuplicateIsbnException;
import com.charu.library_management_system.exception.InvalidStockUpdateException;
import com.charu.library_management_system.exception.NoDamagedCopiesException;
import com.charu.library_management_system.mapper.BookMapper;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.Genre;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.GenreRepository;
import com.charu.library_management_system.service.ReservationQueueService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BookServiceImplTest {

    @Mock private BookRepository bookRepository;
    @Mock private GenreRepository genreRepository;
    @Mock private BookMapper bookMapper;
    @Mock private BookLoanRepository bookLoanRepository;
    @Mock private ReservationQueueService reservationQueueService;

    @InjectMocks private BookServiceImpl bookService;

    private Book book;

    @BeforeEach
    void buildBook (){
        book = Book.builder()
                .id(1L)
                .isbn("978-0261102217")
                .title("The Hobbit")
                .author("J.R.R. Tolkien")
                .totalCopies(5)
                .availableCopies(3)
                .damagedCopies(1)
                .active(true)
                .build();
    }

    @Test
    void repairDamagedCopy_oneDamaged_movesItBackToAvailable(){
        //Arrange the "database" finds our book, and save hands back what it's given
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        when(bookRepository.save(any(Book.class))).thenAnswer(call->call.getArgument(0));

        //Act
        bookService.repairDamagedCopy(1L);

        //Assert:  the book's numbers changed correctly
        assertEquals(0,book.getDamagedCopies());
        assertEquals(4,book.getAvailableCopies());
        assertEquals(5,book.getTotalCopies());

        //Assert: the service tried  to give the copy to someone waiting
        verify(reservationQueueService).promoteNextInQueue(1L);
    }

    @Test
    void repairDamagedCopy_noDamagedCopies_throws(){
        //Arrange
        book.setDamagedCopies(0);
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));

        //Act+Assert
        assertThrows(NoDamagedCopiesException.class,()->bookService.repairDamagedCopy((1L)));

        verify(bookRepository,never()).save(any());
    }

    @Test
    void writeOffDamagedCopy_oneDamaged_reducesTotalNotAvailable(){
        //Arrange
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        when(bookRepository.save(any(Book.class))).thenAnswer(call->call.getArgument(0));

        //Act
        bookService.writeOffDamagedCopy(1L);

        //Assert
        assertEquals(0,book.getDamagedCopies());
        assertEquals(3,book.getAvailableCopies());
        assertEquals(4,book.getTotalCopies());

        //Assert: the service tried  to give the copy to someone waiting
        verify(reservationQueueService,never()).promoteNextInQueue(anyLong());
    }

    @Test
    void writeOffDamagedCopy_noDamagedCopies_throws(){
        //Arrange
        book.setDamagedCopies(0);
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));

        //Act+Assert
        assertThrows(NoDamagedCopiesException.class,()->bookService.writeOffDamagedCopy((1L)));

        verify(bookRepository,never()).save(any());
    }

    @Test
    void restoreBook_inactiveBook_becomesActive(){
        book.setActive(false);
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        when(bookRepository.save(any(Book.class))).thenAnswer(call->call.getArgument(0));

        bookService.restoreBook(1L);

        //Assert
        assertTrue(book.isActive());

        verify(reservationQueueService).promoteNextInQueue(1L);
    }

    @Test
    void deleteBook_activeBook_becomesInactive(){
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        //when(bookRepository.save(any(Book.class))).thenAnswer(call->call.getArgument(0));

        bookService.deleteBook(1L);

        assertFalse(book.isActive());
    }

    @Test
    void repairDamagedCopy_unknownBook_throwsNotFound(){
        when(bookRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(BookNotFoundException.class,()->bookService.repairDamagedCopy(99L));

        verify(bookRepository,never()).save(any());
    }

    @Test
    void updateBook_raiseTotal_increasesAvailableAndServesQueue(){
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));

        UpdateBookRequestDTO updateBook = UpdateBookRequestDTO.builder()
                .title("The Hobbit")
                .author("J.R.R Tolkien")
                .totalCopies(7)
                .build();

        bookService.updateBook(1L,updateBook);

        assertEquals(7,book.getTotalCopies());
        assertEquals(5,book.getAvailableCopies());

        verify(reservationQueueService).promoteNextInQueue(1L);
    }

    @Test
    void updateBook_lowerTotalWithinLimit_reducesAvailable(){
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));

        UpdateBookRequestDTO updateBook = UpdateBookRequestDTO.builder()
                .title("The Hobbit")
                .author("J.R.R Tolkien")
                .totalCopies(4)
                .build();

        bookService.updateBook(1L,updateBook);

        assertEquals(4,book.getTotalCopies());
        assertEquals(2,book.getAvailableCopies());

        verify(reservationQueueService,never()).promoteNextInQueue(1L);
    }

    @Test
    void updateBook_totalBelowCopiesOut_throwsAndSavesNothing(){
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));

        UpdateBookRequestDTO updateBook = UpdateBookRequestDTO.builder()
                .title("The Hobbit")
                .author("J.R.R Tolkien")
                .totalCopies(1)
                .build();

        assertThrows(InvalidStockUpdateException.class,()->bookService.updateBook(1L,updateBook));

        verify(bookRepository,never()).save(any());
    }

    @Test
    void createBook_newIsbn_setsAvailableEqualToTotal(){

        BookDTO bookDTO = BookDTO.builder()
                .isbn("98765432109")
                .title("Charu")
                .author("Charu")
                .genreId(5L)
                .genreCode("Fiction")
                .genreName("Mystery")
                .totalCopies(5)
                .build();

        Genre genre = Genre.builder().id(5L).code("Fiction").name("Mystery").build();

        Book newBook = Book.builder().isbn("98765432109")
                .title("Charu")
                .totalCopies(5)
                .availableCopies(0)
                .damagedCopies(0)
                .active(true)
                .build();

        when(bookRepository.existsByIsbn("98765432109")).thenReturn(false);   // ① ISBN is new
        when(genreRepository.findById(5L)).thenReturn(Optional.of(genre));    // ② genre exists
        when(bookMapper.toEntity(bookDTO)).thenReturn(newBook);               // ③ DTO → entity

        bookService.createBook(bookDTO);

        // ── Assert ──
        assertEquals(5, newBook.getAvailableCopies());    // rule: available = total
        assertEquals(genre, newBook.getGenre());          // genre was attached

        verify(bookRepository).save(newBook);
    }

    @Test
    void createBook_duplicateIsbn_throwsAndSavesNothing() {
        // Arrange: a book with this ISBN already exists
        BookDTO bookDTO = BookDTO.builder()
                .isbn("978-0261102217")
                .title("The Hobbit")
                .author("J.R.R. Tolkien")
                .genreId(5L)
                .totalCopies(5)
                .build();
        when(bookRepository.existsByIsbn("978-0261102217")).thenReturn(true);

        // Act + Assert: rejected
        assertThrows(DuplicateIsbnException.class,
                () -> bookService.createBook(bookDTO));

        // Assert: nothing was written
        verify(bookRepository, never()).save(any());
    }

    @Test
    void restoreBook_threeWaiting_servesUntilQueueEmpty() {
        // Arrange: an inactive book, and a queue where two people get a copy, then nobody's left
        book.setActive(false);
        when(bookRepository.findById(1L)).thenReturn(Optional.of(book));
        when(bookRepository.save(any(Book.class))).thenAnswer(call -> call.getArgument(0));
        when(reservationQueueService.promoteNextInQueue(1L))
                .thenReturn(true, true, false);   // 1st: promoted, 2nd: promoted, 3rd: none left

        // Act
        bookService.restoreBook(1L);

        // Assert: the loop asked 3 times, then stopped
        verify(reservationQueueService, times(3)).promoteNextInQueue(1L);
    }

    @Test
    void searchBooksWithFilters_invalidSortField_throwsBadRequest() {
        // Arrange: a sort field that isn't on the whitelist
        BookSearchRequestDTO searchDTO = BookSearchRequestDTO.builder()
                .page(0)
                .pageSize(20)
                .sortBy("password")       // not allowed
                .sortDirection("ASC")
                .build();

        // Act + Assert: rejected before touching the database
        assertThrows(ResponseStatusException.class,
                () -> bookService.searchBooksWithFilters(searchDTO));

        verify(bookRepository, never()).searchBooksWithFilters(any(), any(), anyBoolean(), anyBoolean(), any());
    }
}
