package com.charu.library_management_system.service.implementation;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.UserSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.exception.UserNotFoundException;
import com.charu.library_management_system.mapper.UserMapper;
import com.charu.library_management_system.models.User;
import com.charu.library_management_system.repository.UserRepository;
import com.charu.library_management_system.service.UserService;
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

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("fullName","email","createdAt","lastLogin");

    @Override
    public UserDTO getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(()-> new UserNotFoundException("User not found with email "+email));

        return userMapper.toDTO(user);
    }

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDTO> getAllUsers() {
        List<UserDTO> users = userRepository.findAll()
                .stream()
                .map(userMapper::toDTO)
                .toList();

        return users;
    }

    @Override
    public UserDTO findById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(()->new UserNotFoundException("User not found for id "+userId));

        return userMapper.toDTO(user);
    }

    @Override
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponseDTO<UserDTO> searchUsers(UserSearchRequestDTO userSearchRequestDTO) {

        String rawTerm = userSearchRequestDTO.getSearchTerm();
        String searchTerm = (rawTerm == null || rawTerm.isBlank()) ? null : rawTerm.trim();

        Pageable pageable = createPageable(
            userSearchRequestDTO.getPage(),
            userSearchRequestDTO.getSize(),
            userSearchRequestDTO.getSortBy(),
            userSearchRequestDTO.getSortDirection()
        );

        Page<User> userPage = userRepository.searchUsers(searchTerm,userSearchRequestDTO.getRole(),pageable);

        return convertToPageResponse(userPage);
    }

    private Pageable createPageable(int page , int size, String sortBy , String sortDirection){
        page = Math.max(page,0);
        size = Math.min(size,50);
        size = Math.max(size,1);

        // Missing sort → newest first (never crash on null)
        if (sortBy == null || sortBy.isBlank()) {
            sortBy = "createdAt";
        }
        if (sortDirection == null || sortDirection.isBlank()) {
            sortDirection = "DESC";
        }

        if(!ALLOWED_SORT_FIELDS.contains(sortBy)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid sort field: "+sortBy);
        }

        Sort sort = sortDirection.equalsIgnoreCase("ASC")
                ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();

        return PageRequest.of(page,size,sort);
    }

    private PageResponseDTO<UserDTO> convertToPageResponse(Page<User> userPage){
        List<UserDTO> userDTOS = userPage.getContent()
                .stream()
                .map(userMapper::toDTO)
                .toList();

        PageResponseDTO<UserDTO> pageResponse = PageResponseDTO.<UserDTO>builder()
                .content(userDTOS)
                .pageNumber(userPage.getNumber())
                .pageSize(userPage.getSize())
                .totalPages(userPage.getTotalPages())
                .totalElements(userPage.getTotalElements())
                .first(userPage.isFirst())
                .last(userPage.isLast())
                .empty(userPage.isEmpty())
                .build();

        return pageResponse;
    }
}
