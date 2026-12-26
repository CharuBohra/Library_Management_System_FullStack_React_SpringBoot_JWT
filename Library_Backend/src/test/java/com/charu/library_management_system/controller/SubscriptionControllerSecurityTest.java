package com.charu.library_management_system.controller;

import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.SubscriptionService;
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

@WebMvcTest(SubscriptionController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class SubscriptionControllerSecurityTest {

    @MockitoBean
    SubscriptionService subscriptionService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired
    private MockMvc mockMvc;

    @Test
    void listSubscriptions_anonymous_returns401() throws Exception {
        mockMvc.perform(get("/api/subscriptions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void listSubscriptions_customer_returns403() throws Exception {
        mockMvc.perform(get("/api/subscriptions"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void listSubscriptions_admin_returns200() throws Exception {
        mockMvc.perform(get("/api/subscriptions"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void deactivateExpired_customer_returns403() throws Exception {
        mockMvc.perform(post("/api/subscriptions/deactivate-expired"))
                .andExpect(status().isForbidden());
    }
}