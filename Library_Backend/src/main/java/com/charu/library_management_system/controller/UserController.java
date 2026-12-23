package com.charu.library_management_system.controller;

import com.charu.library_management_system.dto.UserDTO;
import com.charu.library_management_system.dto.requestDTO.UserSearchRequestDTO;
import com.charu.library_management_system.dto.responseDTO.PageResponseDTO;
import com.charu.library_management_system.enums.UserRole;
import com.charu.library_management_system.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/user")
public class UserController {

    private final UserService userService;

    @GetMapping("/profile")
    public ResponseEntity<UserDTO> getCurrentUser(){
        UserDTO userDTO = userService.getCurrentUser();
        return ResponseEntity.ok(userDTO);
    }

    @GetMapping("/list")
    public ResponseEntity<List<UserDTO>> getAllUsers(){
        List<UserDTO> list = userService.getAllUsers();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/search")
    public ResponseEntity<PageResponseDTO<UserDTO>> searchUsers(@Valid @ModelAttribute UserSearchRequestDTO userSearchRequestDTO){
        PageResponseDTO<UserDTO> usersList = userService.searchUsers(userSearchRequestDTO);
        return ResponseEntity.ok(usersList);
    }
}
