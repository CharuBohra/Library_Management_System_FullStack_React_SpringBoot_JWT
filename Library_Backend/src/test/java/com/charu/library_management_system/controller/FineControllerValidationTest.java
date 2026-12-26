package com.charu.library_management_system.controller;

import com.charu.library_management_system.security.CustomUserDetailsService;
import com.charu.library_management_system.security.JwtService;
import com.charu.library_management_system.security.SecurityConfig;
import com.charu.library_management_system.service.FineService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FineController.class)
@Import(SecurityConfig.class)
@ActiveProfiles("test")
public class FineControllerValidationTest {

    // Passes every rule in CreateFineRequestDTO. Each invalid test breaks ONE field.
    private static final String VALID_CREATE_FINE_JSON = """
        {
          "bookLoanId": 1,
          "type": "DAMAGE",
          "amount": 250.00,
          "reason": "Cover torn on return",
          "notes": "Reported at the desk"
        }
        """;

    // Passes every rule in WaiveFineRequestDTO (and the new min-5 rule you'll add).
    private static final String VALID_WAIVE_FINE_JSON = """
        {
          "fineId": 1,
          "reason": "Book damaged in the flood, not the member's fault"
        }
        """;

    @MockitoBean
    FineService fineService;
    @MockitoBean
    JwtService jwtService;
    @MockitoBean
    CustomUserDetailsService customUserDetailsService;

    @Autowired private MockMvc mockMvc;

    @Test
    @WithMockUser(roles = "ADMIN")
    void createFine_validBody_returns201() throws Exception{
        mockMvc.perform(post("/api/fines").contentType(MediaType.APPLICATION_JSON).content(VALID_CREATE_FINE_JSON))
                .andExpect(status().isCreated());
        verify(fineService).createFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_validBody_returns201() throws Exception{
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(VALID_WAIVE_FINE_JSON))
                .andExpect(status().isOk());
        verify(fineService).waiveFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_missingFineId_returns400() throws Exception{
        String json = VALID_WAIVE_FINE_JSON.replace("\"fineId\": 1,","");
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("fineId")));

        verify(fineService,never()).waiveFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createFine_zeroAmount_returns400() throws Exception{
        String json = VALID_CREATE_FINE_JSON.replace("\"amount\": 250.00","\"amount\": 0");
        mockMvc.perform(post("/api/fines").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("amount")));

        verify(fineService,never()).createFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void createFine_missingType_returns400() throws Exception{
        String json = VALID_CREATE_FINE_JSON.replace("\"type\": \"DAMAGE\",","");
        mockMvc.perform(post("/api/fines").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("type")));
        verify(fineService,never()).createFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_blankReason_returns400() throws Exception{
        String json = VALID_WAIVE_FINE_JSON.replace("\"reason\": \"Book damaged in the flood, not the member's fault\"","\"reason\": \"\"");
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("reason")));
        verify(fineService,never()).waiveFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_tooShortReason_returns400() throws Exception{
        String json = VALID_WAIVE_FINE_JSON.replace("\"reason\": \"Book damaged in the flood, not the member's fault\"","\"reason\": \"abc\"");
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("reason")));
        verify(fineService,never()).waiveFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_whitespaceReason_returns400() throws Exception {
        String json = """
            { "fineId": 1, "reason": "      " }
            """;
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("reason")));
        verify(fineService,never()).waiveFine(any());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void waiveFine_missingReason_returns400() throws Exception {
        String json = """
            { "fineId": 1 }
            """;
        mockMvc.perform(post("/api/fines/waive").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("reason")));
        verify(fineService,never()).waiveFine(any());
    }
}
