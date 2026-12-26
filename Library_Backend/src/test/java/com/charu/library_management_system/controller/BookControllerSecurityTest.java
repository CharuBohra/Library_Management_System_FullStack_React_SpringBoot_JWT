package com.charu.library_management_system.controller;


import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.BookService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BookController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class BookControllerSecurityTest {

    @MockitoBean
    BookService bookService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void createBooks_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/books"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void updateBook_customer_return403() throws  Exception{
        mockMvc.perform(put("/api/books/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void softDeleteBook_customer_returns403() throws Exception{
        mockMvc.perform(delete("/api/books/1/soft-delete"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void repairDamagedCopies_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/books/1/damaged-copies/repair"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void restoreBook_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/books/1/restore"))
                .andExpect(status().isForbidden());
    }

    @Test
    void createBooks_anonymous_returns401() throws Exception{
        mockMvc.perform(post("/api/books"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void listBooks_customer_returns200() throws Exception{
        mockMvc.perform(get("/api/books"))
                .andExpect(status().isOk());
    }
}
