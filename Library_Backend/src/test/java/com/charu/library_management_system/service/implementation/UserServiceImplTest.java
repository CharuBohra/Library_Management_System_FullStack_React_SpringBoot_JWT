package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.UserSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.mapper.UserMapper;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    // ── Fakes for both dependencies ──
    @Mock private UserRepository userRepository;
    @Mock private UserMapper userMapper;

    @InjectMocks private UserServiceImpl userService;

    private User priya;
    private User admin;

    @BeforeEach
    void setUp() {
        priya = User.builder().id(7L).fullName("Priya Sharma").email("priya@test.com").role(UserRole.CUSTOMER).build();
        admin = User.builder().id(1L).fullName("Library Admin").email("admin@test.com").role(UserRole.ADMIN).build();
    }

    // A request with sensible defaults; each test changes only what it's about
    private UserSearchRequestDTO.UserSearchRequestDTOBuilder request() {
        return UserSearchRequestDTO.builder()
                .page(0)
                .size(20)
                .sortBy("createdAt")
                .sortDirection("DESC");
    }

    // Most tests don't care what comes back, only what was ASKED for
    private void stubEmptyResult() {
        when(userRepository.searchUsers(any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of()));
    }

    // ───────────────────────── Results ─────────────────────────

    @Test
    void searchUsers_validRequest_returnsMappedPageOfUsers() {
        // Arrange: the "database" finds two users
        when(userRepository.searchUsers(any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(priya, admin), PageRequest.of(0, 20), 2));

        UserDTO priyaDTO = UserDTO.builder().id(7L).fullName("Priya Sharma").build();
        UserDTO adminDTO = UserDTO.builder().id(1L).fullName("Library Admin").build();
        when(userMapper.toDTO(priya)).thenReturn(priyaDTO);
        when(userMapper.toDTO(admin)).thenReturn(adminDTO);

        // Act
        PageResponseDTO<UserDTO> result = userService.searchUsers(request().build());

        // Assert: entities became DTOs (password-free), in order, with the right total
        assertEquals(2, result.getContent().size());
        assertSame(priyaDTO, result.getContent().get(0));
        assertSame(adminDTO, result.getContent().get(1));
        assertEquals(2, result.getTotalElements());
    }

    // ───────────────────────── Search term cleaning ─────────────────────────

    @Test
    void searchUsers_blankSearchTerm_passesNullToRepository() {
        stubEmptyResult();

        userService.searchUsers(request().searchTerm("   ").build());

        // "   " must mean "no search", not "search for spaces"
        verify(userRepository).searchUsers(isNull(), any(), any(Pageable.class));
    }

    @Test
    void searchUsers_searchTermWithSpaces_isTrimmed() {
        stubEmptyResult();

        userService.searchUsers(request().searchTerm("  priya  ").build());

        verify(userRepository).searchUsers(eq("priya"), any(), any(Pageable.class));
    }

    @Test
    void searchUsers_roleFilter_isPassedThrough() {
        stubEmptyResult();

        userService.searchUsers(request().role(UserRole.ADMIN).build());

        verify(userRepository).searchUsers(any(), eq(UserRole.ADMIN), any(Pageable.class));
    }

    // ───────────────────────── Paging ─────────────────────────

    @Test
    void searchUsers_sizeAbove50_isClampedTo50() {
        stubEmptyResult();

        userService.searchUsers(request().size(500).build());

        // catch the Pageable the service built, and look inside it
        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(userRepository).searchUsers(any(), any(), captor.capture());
        assertEquals(50, captor.getValue().getPageSize());
    }

    // ───────────────────────── Sorting ─────────────────────────

    @Test
    void searchUsers_sortByFullNameAsc_buildsAscendingSort() {
        stubEmptyResult();

        userService.searchUsers(request().sortBy("fullName").sortDirection("ASC").build());

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(userRepository).searchUsers(any(), any(), captor.capture());
        Sort.Order order = captor.getValue().getSort().getOrderFor("fullName");
        assertNotNull(order);                         // sorted by fullName…
        assertTrue(order.isAscending());              // …A → Z
    }

    @Test
    void searchUsers_sortByPassword_throwsBadRequestAndNeverQueries() {
        // ⭐ security: you can't order users by their password hashes
        assertThrows(ResponseStatusException.class,
                () -> userService.searchUsers(request().sortBy("password").build()));

        verify(userRepository, never()).searchUsers(any(), any(), any(Pageable.class));
    }

    @Test
    void searchUsers_missingSort_defaultsToNewestFirst() {
        stubEmptyResult();

        // sortBy and sortDirection not sent at all
        UserSearchRequestDTO noSort = request().sortBy(null).sortDirection(null).build();

        userService.searchUsers(noSort);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(userRepository).searchUsers(any(), any(), captor.capture());
        Sort.Order order = captor.getValue().getSort().getOrderFor("createdAt");
        assertNotNull(order);
        assertTrue(order.isDescending());
    }
}