package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.BookDTO;
import com.charu.library_management_system.dto.requestDTO.BookSearchRequestDTO;
import com.charu.library_management_system.dto.requestDTO.UpdateBookRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.exception.*;
import com.charu.library_management_system.mapper.BookMapper;
import com.charu.library_management_system.models.Book;
import com.charu.library_management_system.models.Genre;
import com.charu.library_management_system.repository.BookLoanRepository;
import com.charu.library_management_system.repository.BookRepository;
import com.charu.library_management_system.repository.GenreRepository;
import com.charu.library_management_system.service.BookService;
import com.charu.library_management_system.service.ReservationQueueService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class BookServiceImpl implements BookService {

    private final BookRepository bookRepository;
    private final GenreRepository genreRepository;
    private final BookMapper bookMapper;
    private final BookLoanRepository bookLoanRepository;
    private final ReservationQueueService reservationQueueService;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("createdAt", "title", "author", "publicationDate", "availableCopies");

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public BookDTO createBook(BookDTO bookDTO) {
        if(bookRepository.existsByIsbn(bookDTO.getIsbn())){
            throw new DuplicateIsbnException("Book already exists with isbn "+bookDTO.getIsbn());
        }

        Genre genre = genreRepository.findById(bookDTO.getGenreId())
                .orElseThrow(()->new GenreNotFoundException("Genre does not exist for id "+bookDTO.getGenreId()));

        Book book = bookMapper.toEntity(bookDTO);

        book.setGenre(genre);

        // A new book has nothing on loan or damaged, so every copy is available
        book.setAvailableCopies(book.getTotalCopies());

        Book savedBook = bookRepository.save(book);

        return bookMapper.toDTO(savedBook);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<BookDTO> createBooksBulk(List<BookDTO> bookDTOS) {
        List<BookDTO> createdBooks = new ArrayList<>();

        for(BookDTO bookDTO : bookDTOS){
            BookDTO book = createBook(bookDTO);
            createdBooks.add(book);
        }

        return createdBooks;
    }

    @Override
    public BookDTO getBookById(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()->new BookNotFoundException("Book not found with id "+bookId));

        return bookMapper.toDTO(book);
    }

    @Override
    public BookDTO getBookByISBN(String isbn) {
        Book book = bookRepository.findByIsbn(isbn)
                .orElseThrow(()->new BookNotFoundException("Book not found with isbn number "+isbn));

        return bookMapper.toDTO(book);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public BookDTO updateBook(Long id, UpdateBookRequestDTO updateBookDTO) {
        Book book = bookRepository.findById(id)
                .orElseThrow(()->new BookNotFoundException("Book does not exist with id "+id));

        int oldTotal = book.getTotalCopies();
        int newTotal = updateBookDTO.getTotalCopies();
        int oldAvailable = book.getAvailableCopies();
        int newAvailable = book.getAvailableCopies()+(newTotal-oldTotal);

        if(newAvailable<0)
        {
            throw new InvalidStockUpdateException("Cannot reduce total copies to "+newTotal+" for book id "+id+" : copies are on loan or damaged");
        }
        book.setTotalCopies(newTotal);
        book.setAvailableCopies(newAvailable);

        bookMapper.updateEntityFromDTO(updateBookDTO,book);

        if(updateBookDTO.getGenreId()!=null)
        {
            Genre genre = genreRepository.findById(updateBookDTO.getGenreId())
                    .orElseThrow(()->new GenreNotFoundException("Genre not found for id "+updateBookDTO.getGenreId()));
            book.setGenre(genre);
        }

        Book updatedBook = bookRepository.save(book);
        if(newAvailable>oldAvailable){
            serveQueue(book.getId());
        }

        return bookMapper.toDTO(updatedBook);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteBook(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()->new BookNotFoundException("Book does not exist with id "+bookId));

        book.setActive(false);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void hardDeleteBook(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()->new BookNotFoundException("Book does not exist with id "+bookId));

        if(bookLoanRepository.existsByBookId(bookId))
        {
            throw new BookHasLoanHistoryException(
                    "Book " + bookId + " has loan history and cannot be permanently deleted. Use soft delete instead.");
        }
        bookRepository.delete(book);
    }

    @Override
    public PageResponseDTO<BookDTO> searchBooksWithFilters(BookSearchRequestDTO bookSearchRequestDTO) {
        Pageable pageable = createPageable(
                bookSearchRequestDTO.getPage(),
                bookSearchRequestDTO.getPageSize(),
                bookSearchRequestDTO.getSortBy(),
                bookSearchRequestDTO.getSortDirection()
        );

        boolean includeInactive = Boolean.TRUE.equals(bookSearchRequestDTO.getIncludeInactive()) && isCurrentUserAdmin();
        Page<Book> bookPage = bookRepository.searchBooksWithFilters(bookSearchRequestDTO.getSearchTerm(),
                bookSearchRequestDTO.getGenreId(),
                Boolean.TRUE.equals(bookSearchRequestDTO.getAvailableOnly()),
                includeInactive,
                pageable);

        return convertToPageResponse(bookPage);
    }

    @Override
    public Long getTotalActiveBooks() {
        Long activeBookCount = bookRepository.countByActiveTrue();
        return activeBookCount;
    }

    @Override
    public Long getTotalAvailableBooks() {
        Long countAvailable = bookRepository.countAvailableBooks();
        return countAvailable;
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public BookDTO repairDamagedCopy(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()-> new BookNotFoundException("Book not found with id "+bookId));

        if(book.getDamagedCopies()<=0)
        {
            throw new NoDamagedCopiesException("No Damaged copies for the book with id "+bookId);
        }

        book.setDamagedCopies(book.getDamagedCopies()-1);
        book.setAvailableCopies(book.getAvailableCopies()+1);

        Book savedBook = bookRepository.save(book);
        serveQueue(savedBook.getId());
        return bookMapper.toDTO(savedBook);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public BookDTO writeOffDamagedCopy(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()-> new BookNotFoundException("Book not found with id "+bookId));

        if(book.getDamagedCopies()<=0)
        {
            throw new NoDamagedCopiesException("No Damaged copies for the book with id "+bookId);
        }

        book.setDamagedCopies(book.getDamagedCopies()-1);
        book.setTotalCopies(book.getTotalCopies()-1);

        Book savedBook = bookRepository.save(book);
        return bookMapper.toDTO(savedBook);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public BookDTO restoreBook(Long bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(()-> new BookNotFoundException("Book not found with id "+bookId));

        book.setActive(true);
        Book savedBook = bookRepository.save(book);
        serveQueue(savedBook.getId());
        return bookMapper.toDTO(savedBook);
    }

    private Boolean isCurrentUserAdmin(){
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth!=null && auth.getAuthorities().stream().anyMatch(a-> a.getAuthority().equals("ROLE_ADMIN"));
    }

    private void serveQueue(Long bookId){
        while (reservationQueueService.promoteNextInQueue(bookId)) {
            //Empty because promoteNext in Queue return boolean , when there is no book or no person to take book , it will return false for it
        }
    }

    private Pageable createPageable(int page , int pageSize , String sortBy , String sortDirection)
    {
        page = Math.max(page, 0);
        pageSize = Math.min(pageSize,50);
        pageSize = Math.max(pageSize,1);

        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sort field: " + sortBy);
        }

        Sort sort = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();

        return PageRequest.of(page,pageSize,sort);
    }

    private PageResponseDTO<BookDTO> convertToPageResponse(Page<Book> bookPage)
    {
        List<BookDTO> bookDTOS = bookPage.getContent()
                .stream()
                .map(bookMapper::toDTO)
                .toList();

        PageResponseDTO<BookDTO> pageResponse = PageResponseDTO.<BookDTO>builder()
                .content(bookDTOS)
                .pageNumber(bookPage.getNumber())
                .pageSize(bookPage.getSize())
                .totalPages(bookPage.getTotalPages())
                .totalElements(bookPage.getTotalElements())
                .first(bookPage.isFirst())
                .last(bookPage.isLast())
                .empty(bookPage.isEmpty())
                .build();

        return pageResponse;
    }

}
