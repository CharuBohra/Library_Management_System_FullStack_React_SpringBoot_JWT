package com.charu.library_management_system.controller;

import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.FineService;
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

@WebMvcTest(FineController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class FineControllerSecurityTest {

    @MockitoBean
    FineService fineService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired private MockMvc mockMvc;

    @Test
    @WithMockUser(roles="CUSTOMER")
    void listFines_customer_returns403() throws Exception{
        mockMvc.perform(get("/api/fines"))
                .andExpect(status().isForbidden());
    }

    @Test
    void listFines_anonymous_returns401() throws Exception{
        mockMvc.perform(get("/api/fines"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void listFines_admin_returns200() throws Exception{
        mockMvc.perform(get("/api/fines"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void waiveFines_customer_returns403() throws Exception{
        mockMvc.perform(post("/api/fines/waive"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void myFines_customer_returns200() throws Exception{
        mockMvc.perform(get("/api/fines/my"))
                .andExpect(status().isOk());
    }
}
