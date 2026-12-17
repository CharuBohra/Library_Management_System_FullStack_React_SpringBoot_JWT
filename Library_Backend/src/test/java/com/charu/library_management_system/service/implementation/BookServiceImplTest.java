package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.exception.NoDamagedCopiesException;
import com.charu.library_management_system.mapper.BookMapper;
import com.charu.library_management_system.models.Book;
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

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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
                .id(1L).isbn("978-0261102217").title("The Hobbit").author("J.R.R. Tolkien").totalCopies(5).availableCopies(3).damagedCopies(1).active(true).build();
    }

    @Test
    void repairDamagedCopy_onDamaged_movesItBackToAvailable(){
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
}
