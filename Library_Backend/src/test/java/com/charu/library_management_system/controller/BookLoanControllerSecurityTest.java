package com.charu.library_management_system.controller;


import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.BookLoanService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;


@WebMvcTest(BookLoanController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class BookLoanControllerSecurityTest {

    @MockitoBean
    BookLoanService bookLoanService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void listBookLoans_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/book-loans/search"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void checkoutBookForUser_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/book-loans/checkout/user/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    void listBookLoans_anonymous_returns401() throws Exception{
        mockMvc.perform(post("/api/book-loans/search"))
                .andExpect(status().isUnauthorized());
    }
}
